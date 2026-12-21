namespace Stellora.Api.Models;

public sealed class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public required string Email { get; set; }

    public required string NormalizedEmail { get; set; }

    public required string DisplayName { get; set; }

    public required string PasswordHash { get; set; }

    public string? GoogleSubject { get; set; }
    public string? PasswordResetHash { get; set; }
    public DateTime? PasswordResetExpiresAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    
    public string TimeZone { get; set; } = "UTC";
}