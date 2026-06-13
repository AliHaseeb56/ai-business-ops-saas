using System;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Http;

namespace CompanyOpsAssistant.Api.Services
{
    public class UserContext : IUserContext
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UserContext(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

        public bool IsAuthenticated => User?.Identity?.IsAuthenticated ?? false;

        public Guid UserId
        {
            get
            {
                var subClaim = User?.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                               ?? User?.FindFirst("sub")?.Value;
                
                return Guid.TryParse(subClaim, out var userId) ? userId : Guid.Empty;
            }
        }

        public string Email => User?.FindFirst(ClaimTypes.Email)?.Value 
                               ?? User?.FindFirst("email")?.Value 
                               ?? string.Empty;

        public string FullName
        {
            get
            {
                // Try from standard name claim first
                var nameClaim = User?.FindFirst(ClaimTypes.Name)?.Value 
                                ?? User?.FindFirst("name")?.Value;
                if (!string.IsNullOrEmpty(nameClaim)) return nameClaim;

                // Fallback: Parse from user_metadata JSON claim
                var userMetadata = GetMetadataProperty("user_metadata", "full_name");
                if (!string.IsNullOrEmpty(userMetadata)) return userMetadata;

                return GetMetadataProperty("user_metadata", "name") ?? string.Empty;
            }
        }

        public Guid OrganizationId
        {
            get
            {
                // Try to find a direct org_id claim first (if custom claims hook is configured)
                var orgClaim = User?.FindFirst("org_id")?.Value 
                               ?? User?.FindFirst("organization_id")?.Value;
                
                if (Guid.TryParse(orgClaim, out var orgId))
                {
                    return orgId;
                }

                // Fallback: Parse from user_metadata JSON claim
                var metadataOrgId = GetMetadataProperty("user_metadata", "org_id") 
                                    ?? GetMetadataProperty("user_metadata", "organization_id");

                return Guid.TryParse(metadataOrgId, out var parsedId) ? parsedId : Guid.Empty;
            }
        }

        private string? GetMetadataProperty(string claimType, string propertyName)
        {
            var metadataClaim = User?.FindFirst(claimType)?.Value;
            if (string.IsNullOrEmpty(metadataClaim)) return null;

            try
            {
                using var document = JsonDocument.Parse(metadataClaim);
                if (document.RootElement.TryGetProperty(propertyName, out var property))
                {
                    return property.GetString();
                }
            }
            catch (JsonException)
            {
                // Silent catch for invalid/malformed JSON claims
            }

            return null;
        }
    }
}
