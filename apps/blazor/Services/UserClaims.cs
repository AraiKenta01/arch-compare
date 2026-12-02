using System.Security.Claims;

namespace Conduit.Services;

public static class UserClaims
{
    public static long? GetUserId(this ClaimsPrincipal? user) =>
        long.TryParse(user?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;
}
