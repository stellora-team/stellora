using System.ComponentModel.DataAnnotations;

namespace Stellora.Api.Contracts.Tasks;

public sealed class SaveTaskRequest
{
    private string _title = string.Empty;
    private string? _description;

    [Required, StringLength(150)]
    public string Title
    {
        get => _title;
        set => _title = value?.Trim() ?? string.Empty;
    }

    [StringLength(2000)]
    public string? Description
    {
        get => _description;
        set => _description =
            string.IsNullOrWhiteSpace(value)
                ? null
                : value.Trim();
    }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    public Guid? GoalId { get; set; }

    public DateTimeOffset? DeadlineUtc { get; set; }
}