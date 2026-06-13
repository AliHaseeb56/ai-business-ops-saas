using System;
using System.Collections.Generic;
using System.Data;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Npgsql;
using Google.GenAI;

namespace CompanyOpsAssistant.Api.Services
{
    public class GeminiRagService : IGeminiRagService
    {
        private readonly IConfiguration _configuration;
        private readonly string? _connectionString;

        public GeminiRagService(IConfiguration configuration)
        {
            _configuration = configuration;
            _connectionString = configuration.GetConnectionString("DefaultConnection");
        }

        public List<string> ChunkText(string text, int chunkSize = 800, int overlap = 100)
        {
            var chunks = new List<string>();
            if (string.IsNullOrEmpty(text)) return chunks;

            if (text.Length <= chunkSize)
            {
                chunks.Add(text);
                return chunks;
            }

            int start = 0;
            while (start < text.Length)
            {
                int end = Math.Min(start + chunkSize, text.Length);
                var chunk = text.Substring(start, end - start);
                chunks.Add(chunk);

                if (end == text.Length) break;

                start += chunkSize - overlap;

                if (chunkSize <= overlap)
                {
                    start += 1; // Safeguard
                }
            }

            return chunks;
        }

        public async Task<float[]> GenerateEmbeddingAsync(string text)
        {
            var apiKey = _configuration["Gemini:ApiKey"]
                         ?? _configuration["Google:ApiKey"]
                         ?? Environment.GetEnvironmentVariable("GOOGLE_API_KEY")
                         ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");

            if (string.IsNullOrEmpty(apiKey))
            {
                throw new InvalidOperationException("Gemini API key is not configured in appsettings or environment variables.");
            }

            // Set environment variable to ensure Client picks it up
            Environment.SetEnvironmentVariable("GOOGLE_API_KEY", apiKey);

            // Initialize the Google GenAI Client
            var client = new Client();

            // Call the embedding model (text-embedding-004 is standard 768-dim model)
            var response = await client.Models.EmbedContentAsync(
                model: "text-embedding-004",
                contents: text
            );

            if (response?.Embeddings == null || response.Embeddings.Count == 0)
            {
                throw new InvalidOperationException("Failed to generate embedding: empty values returned from Gemini API.");
            }

            var firstEmbedding = response.Embeddings[0];
            if (firstEmbedding?.Values == null)
            {
                throw new InvalidOperationException("Failed to generate embedding: null values inside first embedding.");
            }

            // Convert IList<double> to float[]
            var values = new List<float>();
            foreach (var val in firstEmbedding.Values)
            {
                values.Add((float)val);
            }

            return values.ToArray();
        }

        public async Task IngestDocumentChunksAsync(Guid documentId, Guid organizationId, List<string> chunks)
        {
            if (string.IsNullOrEmpty(_connectionString))
            {
                throw new InvalidOperationException("Database connection string is not configured.");
            }

            using var conn = new NpgsqlConnection(_connectionString);
            await conn.OpenAsync();

            for (int i = 0; i < chunks.Count; i++)
            {
                var chunkText = chunks[i];

                // 1. Generate Embedding for this chunk
                float[] embedding = await GenerateEmbeddingAsync(chunkText);

                // 2. Format embedding as pgvector text representation: '[val1, val2, ...]'
                var vectorString = $"[{string.Join(",", embedding)}]";

                // 3. Insert into public.document_chunks
                var sql = @"
                    INSERT INTO public.document_chunks 
                    (document_id, organization_id, content, chunk_index, embedding, metadata)
                    VALUES 
                    (@documentId, @organizationId, @content, @chunkIndex, @embedding::vector, @metadata::jsonb)";

                using var cmd = new NpgsqlCommand(sql, conn);
                cmd.Parameters.AddWithValue("documentId", documentId);
                cmd.Parameters.AddWithValue("organizationId", organizationId);
                cmd.Parameters.AddWithValue("content", chunkText);
                cmd.Parameters.AddWithValue("chunkIndex", i);
                cmd.Parameters.AddWithValue("embedding", vectorString);
                cmd.Parameters.AddWithValue("metadata", "{}"); // Default empty jsonb

                await cmd.ExecuteNonQueryAsync();
            }
        }

        public async IAsyncEnumerable<string> StreamChatCompletionAsync(Guid organizationId, string userQuery)
        {
            // 1. Generate embedding for user query
            float[]? queryEmbedding = null;
            string? queryError = null;
            try
            {
                queryEmbedding = await GenerateEmbeddingAsync(userQuery);
            }
            catch (Exception ex)
            {
                queryError = ex.Message;
            }

            if (queryError != null)
            {
                yield return $"[Error generating query embedding: {queryError}]";
                yield break;
            }

            if (queryEmbedding == null)
            {
                yield return "[Error: Query embedding was null.]";
                yield break;
            }

            // 2. Retrieve top matching chunks from Database (filtering by tenant organizationId)
            var retrievedChunks = new List<string>();
            string? dbError = null;
            try
            {
                using var conn = new NpgsqlConnection(_connectionString);
                await conn.OpenAsync();
                
                var sql = @"
                    SELECT content 
                    FROM public.match_document_chunks(@query_embedding::vector, @match_threshold, @match_count, @filter_organization_id)";

                using var cmd = new NpgsqlCommand(sql, conn);
                cmd.Parameters.AddWithValue("query_embedding", $"[{string.Join(",", queryEmbedding)}]");
                cmd.Parameters.AddWithValue("match_threshold", 0.3); // Broader threshold for context
                cmd.Parameters.AddWithValue("match_count", 5);       // Top 5 chunks
                cmd.Parameters.AddWithValue("filter_organization_id", organizationId);

                using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    retrievedChunks.Add(reader.GetString(0));
                }
            }
            catch (Exception ex)
            {
                dbError = ex.Message;
            }

            if (dbError != null)
            {
                yield return $"[Database retrieval error: {dbError}]";
                yield break;
            }

            // 3. Construct the RAG Prompt Context
            var promptBuilder = new System.Text.StringBuilder();
            promptBuilder.AppendLine("You are an enterprise AI Business Operations Assistant.");
            promptBuilder.AppendLine("Answer the user's question based strictly on the retrieved corporate document chunks below.");
            promptBuilder.AppendLine("If the context does not contain enough information to answer, state that you do not have sufficient information in the uploaded corporate documents.");
            promptBuilder.AppendLine("Maintain a professional, clear corporate tone.");
            promptBuilder.AppendLine();
            promptBuilder.AppendLine("RETRIEVED CONTEXT CHUNKS:");
            
            if (retrievedChunks.Count == 0)
            {
                promptBuilder.AppendLine("[No matching corporate document chunks found for this organization]");
            }
            else
            {
                for (int i = 0; i < retrievedChunks.Count; i++)
                {
                    promptBuilder.AppendLine($"--- Chunk {i+1} ---");
                    promptBuilder.AppendLine(retrievedChunks[i]);
                    promptBuilder.AppendLine();
                }
            }

            promptBuilder.AppendLine("USER QUESTION:");
            promptBuilder.AppendLine(userQuery);

            // 4. Initialize Client and Stream from Gemini API
            var apiKey = _configuration["Gemini:ApiKey"]
                         ?? _configuration["Google:ApiKey"]
                         ?? Environment.GetEnvironmentVariable("GOOGLE_API_KEY")
                         ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");

            if (string.IsNullOrEmpty(apiKey))
            {
                yield return "[Error: Gemini API key is not configured.]";
                yield break;
            }

            Environment.SetEnvironmentVariable("GOOGLE_API_KEY", apiKey);

            var client = new Client();
            var chatModel = _configuration["Gemini:ChatModel"] ?? "gemini-2.5-flash";

            // Initialize stream outside of try-catch block to allow compiler-inferred type iteration
            var stream = client.Models.GenerateContentStreamAsync(
                model: chatModel,
                contents: promptBuilder.ToString()
            );

            await foreach (var response in stream)
            {
                var text = response.Candidates?[0]?.Content?.Parts?[0]?.Text;
                if (!string.IsNullOrEmpty(text))
                {
                    yield return text;
                }
            }
        }
    }
}
