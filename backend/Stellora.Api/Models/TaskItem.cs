namespace Stellora.Api.Models;

public enum TaskItemStatus
{
    Created = 0,
    Active = 1,
    Scheduled = 2,
    Completed = 3
}

public sealed class TaskItem
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public int CategoryId { get; set; }

    public Guid? GoalId { get; set; }

    public required string Title { get; set; }

    public string? Description { get; set; }

    public DateTime? DeadlineUtc { get; set; }

    public TaskItemStatus Status { get; set; } = TaskItemStatus.Created;

    public int Progress { get; set; }

    public DateTime? CompletedAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAtUtc { get; set; }
}