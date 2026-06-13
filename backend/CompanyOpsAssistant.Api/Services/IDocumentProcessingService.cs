using System.IO;
using System.Threading.Tasks;

namespace CompanyOpsAssistant.Api.Services
{
    public interface IDocumentProcessingService
    {
        Task<string> UploadToStorageAsync(string storagePath, Stream fileStream, string contentType, string bucketName = "documents");
        Task<string> ExtractTextAsync(Stream fileStream, string contentType);
    }
}
