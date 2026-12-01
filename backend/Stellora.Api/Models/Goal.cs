namespace Stellora.Api.Models;

public enum GoalStatus
{
    Created = 0,
    Active = 1,
    ProgressUpdated = 2,
    Completed = 3
}

public sealed class Goal
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public int CategoryId { get; set; }

    public required string Title { get; set; }

    public string? Description { get; set; }

    public DateTime DeadlineUtc { get; set; }

    public GoalStatus Status { get; set; } = GoalStatus.Created;

    public int Progress { get; set; }

    public DateTime? CompletedAtUtc { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAtUtc { get; set; }


    public bool TryTransitionTo(GoalStatus nextStatus)
    {
        if (!Enum.IsDefined(nextStatus))
            return false;

        if (Status == nextStatus)
            return true;

        var isAllowed = (Status, nextStatus) switch
        {
            (GoalStatus.Created, GoalStatus.Active) => true,
            (GoalStatus.Created, GoalStatus.Completed) => true,

            (GoalStatus.Active, GoalStatus.ProgressUpdated) => true,
            (GoalStatus.Active, GoalStatus.Completed) => true,

            (GoalStatus.ProgressUpdated, GoalStatus.Active) => true,
            (GoalStatus.ProgressUpdated, GoalStatus.Completed) => true,

            (GoalStatus.Completed, GoalStatus.Active) => true,
            (GoalStatus.Completed, GoalStatus.ProgressUpdated) => true,

            _ => false
        };

        if (!isAllowed)
            return false;

        var now = DateTime.UtcNow;
        var wasCompleted = Status == GoalStatus.Completed;

        Status = nextStatus;
        UpdatedAtUtc = now;

        if (nextStatus == GoalStatus.Completed)
        {
            Progress = 100;
            CompletedAtUtc ??= now;
        }
        else
        {
            CompletedAtUtc = null;

            if (nextStatus == GoalStatus.Active)
            {
                Progress = 0;
            }
            else if (wasCompleted)
            {
                Progress = 0;
            }
        }

        return true;
    }
}