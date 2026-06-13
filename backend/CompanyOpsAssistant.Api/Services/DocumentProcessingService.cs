using System;
using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;

namespace CompanyOpsAssistant.Api.Services
{
    public class DocumentProcessingService : IDocumentProcessingService
    {
        private readonly HttpClient _httpClient;
        private readonly string? _supabaseUrl;
        private readonly string? _serviceRoleKey;

        public DocumentProcessingService(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _supabaseUrl = configuration["Supabase:Url"]?.TrimEnd('/');
            _serviceRoleKey = configuration["Supabase:JwtSecret"]; // Supabase secret key / service role key
        }

        public async Task<string> UploadToStorageAsync(string storagePath, Stream fileStream, string contentType, string bucketName = "documents")
        {
            if (string.IsNullOrEmpty(_supabaseUrl) || string.IsNullOrEmpty(_serviceRoleKey))
            {
                throw new InvalidOperationException("Supabase configurations are missing or incomplete in appsettings.");
            }

            var requestUrl = $"{_supabaseUrl}/storage/v1/object/{bucketName}/{storagePath}";
            using var request = new HttpRequestMessage(HttpMethod.Post, requestUrl);
            
            // Set required headers for Supabase Storage API bypass of RLS
            request.Headers.Add("Authorization", $"Bearer {_serviceRoleKey}");
            request.Headers.Add("apikey", _serviceRoleKey);
            
            // Set binary stream content
            fileStream.Position = 0; // Ensure reading from start
            var streamContent = new StreamContent(fileStream);
            streamContent.Headers.ContentType = new MediaTypeHeaderValue(contentType);
            request.Content = streamContent;

            var response = await _httpClient.SendAsync(request);
            if (!response.IsSuccessStatusCode)
            {
                var errorMsg = await response.Content.ReadAsStringAsync();
                throw new HttpRequestException($"Failed to upload to Supabase Storage: {response.StatusCode} - {errorMsg}");
            }

            // Return path reference inside the bucket
            return $"{bucketName}/{storagePath}";
        }

        public async Task<string> ExtractTextAsync(Stream fileStream, string contentType)
        {
            if (contentType.Equals("application/pdf", StringComparison.OrdinalIgnoreCase))
            {
                return ExtractTextFromPdf(fileStream);
            }
            else if (contentType.Equals("text/plain", StringComparison.OrdinalIgnoreCase) || contentType.StartsWith("text/", StringComparison.OrdinalIgnoreCase))
            {
                using var reader = new StreamReader(fileStream, leaveOpen: true);
                fileStream.Position = 0; // Ensure reading from start
                return await reader.ReadToEndAsync();
            }
            else
            {
                throw new NotSupportedException($"Content type '{contentType}' is not supported for text extraction.");
            }
        }

        private string ExtractTextFromPdf(Stream fileStream)
        {
            fileStream.Position = 0; // Reset position to start
            using var document = UglyToad.PdfPig.PdfDocument.Open(fileStream);
            var textBuilder = new System.Text.StringBuilder();

            foreach (var page in document.GetPages())
            {
                textBuilder.AppendLine(page.Text);
            }

            return textBuilder.ToString();
        }
    }
}
