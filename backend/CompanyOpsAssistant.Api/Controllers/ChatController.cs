using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using CompanyOpsAssistant.Api.Services;

namespace CompanyOpsAssistant.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly IGeminiRagService _geminiRagService;
        private readonly IUserContext _userContext;

        public ChatController(IGeminiRagService geminiRagService, IUserContext userContext)
        {
            _geminiRagService = geminiRagService;
            _userContext = userContext;
        }

        [HttpPost("ask")]
        public async Task AskQuestion([FromBody] ChatRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Query))
            {
                Response.StatusCode = StatusCodes.Status400BadRequest;
                Response.ContentType = "application/json";
                await Response.WriteAsync("{\"error\": \"Query cannot be empty.\"}");
                return;
            }

            var orgId = _userContext.OrganizationId;
            if (orgId == Guid.Empty)
            {
                Response.StatusCode = StatusCodes.Status403Forbidden;
                Response.ContentType = "application/json";
                await Response.WriteAsync("{\"error\": \"Forbidden: User is not associated with an organization context.\"}");
                return;
            }

            // Configure response for native, non-buffered streaming (SSE style / raw text chunking)
            Response.ContentType = "text/plain; charset=utf-8";
            Response.Headers.Append("Cache-Control", "no-cache");
            Response.Headers.Append("Connection", "keep-alive");

            var cancellationToken = HttpContext.RequestAborted;
            var textStream = _geminiRagService.StreamChatCompletionAsync(orgId, request.Query);

            try
            {
                await foreach (var chunk in textStream.WithCancellation(cancellationToken))
                {
                    await Response.WriteAsync(chunk, cancellationToken);
                    await Response.Body.FlushAsync(cancellationToken); // Flush buffer instantly to network stream
                }
            }
            catch (OperationCanceledException)
            {
                // Request cancelled by client (e.g. browser tab closed / query aborted), ignore
            }
            catch (Exception ex)
            {
                if (!cancellationToken.IsCancellationRequested)
                {
                    await Response.WriteAsync($"\n[Error while streaming completion: {ex.Message}]", cancellationToken);
                }
            }
        }
    }

    public class ChatRequest
    {
        public string Query { get; set; } = string.Empty;
    }
}
