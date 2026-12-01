using System.ComponentModel.DataAnnotations;

namespace Stellora.Api.Contracts.Tasks;

public sealed class ChangeTaskStatusRequest
{
    [Required]
    [RegularExpression("^(Created|Active|Scheduled|Completed)$")]
    public string Status { get; set; } = string.Empty;
}
