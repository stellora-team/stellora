namespace Stellora.Api.Models;

public enum PointEventType
{
    TaskCompleted = 1,
    GoalCompleted = 2,
    HabitCompleted = 3,
    MoodRecorded = 4,
    FocusCompleted = 5
}

public sealed class PointAccrual
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public int? CategoryId { get; set; }

    public PointEventType EventType { get; set; }

    public Guid ReferenceId { get; set; }

    public int Points { get; set; }

    public string? Description { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}