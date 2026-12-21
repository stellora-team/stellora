using System.ComponentModel.DataAnnotations;

namespace Stellora.Api.Contracts.Auth;

public sealed class GoogleLoginRequest
{
    [Required, StringLength(8192)]
    public string IdToken { get; set; } = string.Empty;
}

public sealed class ForgotPasswordRequest
{
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = string.Empty;
}

public sealed class ResetPasswordRequest
{
    [Required, EmailAddress, StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required, StringLength(64, MinimumLength = 64)]
    public string Token { get; set; } = string.Empty;

    [Required, StringLength(128, MinimumLength = 12)]
    public string NewPassword { get; set; } = string.Empty;
}
