using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using CompanyOpsAssistant.Api.Services;

namespace CompanyOpsAssistant.Api.Middleware
{
    public class SupabaseAuthMiddleware
    {
        private readonly RequestDelegate _next;

        public SupabaseAuthMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(HttpContext context, IUserContext userContext)
        {
            if (userContext.IsAuthenticated)
            {
                // Inject tenant context into request items for downstream logging / tracing
                context.Items["UserId"] = userContext.UserId;
                context.Items["OrganizationId"] = userContext.OrganizationId;
                context.Items["UserEmail"] = userContext.Email;

                // Enforce tenant boundary safety for any /api route
                if (context.Request.Path.StartsWithSegments("/api"))
                {
                    if (userContext.OrganizationId == Guid.Empty)
                    {
                        context.Response.StatusCode = StatusCodes.Status403Forbidden;
                        context.Response.ContentType = "application/json";
                        await context.Response.WriteAsync("{\"error\": \"Forbidden: User is not associated with any organization context.\"}");
                        return;
                    }
                }
            }

            await _next(context);
        }
    }
}
