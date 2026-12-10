using System.ComponentModel.DataAnnotations;

namespace Stellora.Api.Contracts.Goals;

public sealed class CreateGoalRequest
{
    [Required]
    [StringLength(150, MinimumLength = 1)]
    public required string Title { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Required]
    public DateTime DeadlineUtc { get; set; }
}