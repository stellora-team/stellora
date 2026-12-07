namespace Stellora.Api.Models;

public sealed class IdempotencyRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public required string Key { get; set; }

    public required string RequestMethod { get; set; }

    public required string RequestPath { get; set; }

    public required string RequestHash { get; set; }

    public int ResponseStatusCode { get; set; }

    public required string ResponseBody { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime ExpiresAtUtc { get; set; }
}