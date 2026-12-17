namespace Stellora.Api.Contracts.Goals;

public sealed record GoalPageResponse(
    IReadOnlyList<GoalResponse> Items,
    int Page,
    int PageSize,
    int TotalCount);