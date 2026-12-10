namespace Stellora.Api.Contracts.Tasks;

public sealed record TaskPageResponse(
    List<TaskResponse> Items,
    int Page,
    int PageSize,
    int TotalCount);
