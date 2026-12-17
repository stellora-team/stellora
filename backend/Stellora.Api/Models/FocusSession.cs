namespace Stellora.Api.Models;

public sealed class FocusSession
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? TaskId { get; set; }
    public Guid? GoalId { get; set; }
    public int? CategoryId { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? RunningSinceUtc { get; set; }
    public DateTime? FinishedAtUtc { get; set; }
    public long ElapsedSeconds { get; set; }
}
