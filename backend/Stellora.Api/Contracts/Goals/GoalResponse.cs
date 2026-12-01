namespace Stellora.Api.Contracts.Goals;

public sealed record GoalResponse(
    Guid Id,
    int CategoryId,
    string Title,
    string? Description,
    DateTime DeadlineUtc,
    string Status,
    int Progress,
    DateTime? CompletedAtUtc,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);