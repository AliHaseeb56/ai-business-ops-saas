using System;

namespace CompanyOpsAssistant.Api.Services
{
    public interface IUserContext
    {
        Guid UserId { get; }
        Guid OrganizationId { get; }
        string Email { get; }
        string FullName { get; }
        bool IsAuthenticated { get; }
    }
}
