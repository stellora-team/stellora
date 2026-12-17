namespace Stellora.Api.Contracts.Tasks;

public sealed record TaskResponse(
    Guid Id,
    string Title,
    string? Description,
    int CategoryId,
    Guid? GoalId,
    DateTime? DeadlineUtc,
    string Status,
    int Progress,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    DateTime? CompletedAtUtc);
