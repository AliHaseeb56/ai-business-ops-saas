using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CompanyOpsAssistant.Api.Services
{
    public interface IGeminiRagService
    {
        List<string> ChunkText(string text, int chunkSize = 800, int overlap = 100);
        Task<float[]> GenerateEmbeddingAsync(string text);
        Task IngestDocumentChunksAsync(Guid documentId, Guid organizationId, List<string> chunks);
        IAsyncEnumerable<string> StreamChatCompletionAsync(Guid organizationId, string userQuery);
    }
}
