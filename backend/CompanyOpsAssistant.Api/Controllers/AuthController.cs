using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CompanyOpsAssistant.Api.Services;

namespace CompanyOpsAssistant.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IUserContext _userContext;

        public AuthController(IUserContext userContext)
        {
            _userContext = userContext;
        }

        [HttpGet("me")]
        [Authorize]
        public IActionResult GetCurrentUser()
        {
            return Ok(new
            {
                UserId = _userContext.UserId,
                OrganizationId = _userContext.OrganizationId,
                Email = _userContext.Email,
                FullName = _userContext.FullName,
                IsAuthenticated = _userContext.IsAuthenticated
            });
        }
    }
}
