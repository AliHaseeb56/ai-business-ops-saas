using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Npgsql;
using CompanyOpsAssistant.Api.Services;

namespace CompanyOpsAssistant.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DocumentsController : ControllerBase
    {
        private readonly IDocumentProcessingService _documentProcessingService;
        private readonly IGeminiRagService _geminiRagService;
        private readonly IUserContext _userContext;
        private readonly IConfiguration _configuration;

        public DocumentsController(
            IDocumentProcessingService documentProcessingService,
            IGeminiRagService geminiRagService,
            IUserContext userContext,
            IConfiguration configuration)
        {
            _documentProcessingService = documentProcessingService;
            _geminiRagService = geminiRagService;
            _userContext = userContext;
            _configuration = configuration;
        }

        [HttpPost("upload")]
        public async Task<IActionResult> UploadDocument(IFormFile file)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { error = "No file was uploaded or file is empty." });
            }

            var orgId = _userContext.OrganizationId;
            if (orgId == Guid.Empty)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { error = "Forbidden: User is not associated with an organization context." });
            }

            try
            {
                // Create a unique storage path and document identifier
                var documentId = Guid.NewGuid();
                var safeFileName = Path.GetFileName(file.FileName);
                var storagePath = $"{orgId}/{documentId}_{safeFileName}";

                // 1. Upload raw file payload to Supabase Storage
                string storageUrl;
                using (var uploadStream = file.OpenReadStream())
                {
                    storageUrl = await _documentProcessingService.UploadToStorageAsync(storagePath, uploadStream, file.ContentType);
                }

                // 2. Extract plain text locally from file
                string extractedText;
                using (var extractStream = file.OpenReadStream())
                {
                    extractedText = await _documentProcessingService.ExtractTextAsync(extractStream, file.ContentType);
                }

                // 3. Persist the parent document metadata into PostgreSQL database
                var connectionString = _configuration.GetConnectionString("DefaultConnection");
                using (var conn = new NpgsqlConnection(connectionString))
                {
                    await conn.OpenAsync();
                    var sql = @"
                        INSERT INTO public.documents 
                        (id, organization_id, title, file_path, file_size, mime_type, metadata, created_by)
                        VALUES 
                        (@id, @organizationId, @title, @filePath, @fileSize, @mimeType, @metadata::jsonb, @createdBy)";
                    
                    using (var cmd = new NpgsqlCommand(sql, conn))
                    {
                        cmd.Parameters.AddWithValue("id", documentId);
                        cmd.Parameters.AddWithValue("organizationId", orgId);
                        cmd.Parameters.AddWithValue("title", safeFileName);
                        cmd.Parameters.AddWithValue("filePath", storageUrl);
                        cmd.Parameters.AddWithValue("fileSize", file.Length);
                        cmd.Parameters.AddWithValue("mimeType", file.ContentType);
                        cmd.Parameters.AddWithValue("metadata", "{}");
                        cmd.Parameters.AddWithValue("createdBy", _userContext.UserId == Guid.Empty ? DBNull.Value : _userContext.UserId);
                        
                        await cmd.ExecuteNonQueryAsync();
                    }
                }

                // 4. Chunk text & Ingest embeddings asynchronously into public.document_chunks
                var chunks = _geminiRagService.ChunkText(extractedText);
                await _geminiRagService.IngestDocumentChunksAsync(documentId, orgId, chunks);

                return Ok(new
                {
                    DocumentId = documentId,
                    Title = safeFileName,
                    StorageUrl = storageUrl,
                    FileSize = file.Length,
                    MimeType = file.ContentType,
                    OrganizationId = orgId,
                    TotalChunks = chunks.Count,
                    ExtractedTextLength = extractedText.Length
                });
            }
            catch (NotSupportedException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new
                {
                    error = "An error occurred while processing the document upload and RAG indexing.",
                    details = ex.Message
                });
            }
        }
    }
}
