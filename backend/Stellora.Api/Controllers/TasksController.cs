using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Tasks;
using Stellora.Api.Data;
using Stellora.Api.Models;

namespace Stellora.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/tasks")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class TasksController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public TasksController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create(
        [FromBody] SaveTaskRequest request,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        await ValidateFields(request, null, cancellationToken);

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var task = new TaskItem
        {
            UserId = userId,
            Title = request.Title,
            Description = request.Description,
            CategoryId = request.CategoryId,
            DeadlineUtc = request.DeadlineUtc?.UtcDateTime
        };

        _dbContext.Tasks.Add(task);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = task.Id },
            ToResponse(task));
    }

    [HttpGet]
    public async Task<ActionResult<TaskPageResponse>> GetAll(
        CancellationToken cancellationToken,
        [FromQuery, RegularExpression(
            "^(Created|Active|Scheduled|Completed)$")] string? status = null,
        [FromQuery, Range(1, int.MaxValue)] int? categoryId = null,
        [FromQuery, Range(1, 1_000_000)] int page = 1,
        [FromQuery, Range(1, 100)] int pageSize = 20)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var query = _dbContext.Tasks
            .AsNoTracking()
            .Where(task => task.UserId == userId);

        if (!string.IsNullOrEmpty(status))
        {
            var parsedStatus = ParseStatus(status);
            query = query.Where(task => task.Status == parsedStatus);
        }

        if (categoryId.HasValue)
        {
            var categoryExists = await _dbContext.Categories
                .AnyAsync(
                    category => category.Id == categoryId.Value,
                    cancellationToken);

            if (!categoryExists)
            {
                ModelState.AddModelError(
                    nameof(categoryId),
                    "Category does not exist.");

                return ValidationProblem(ModelState);
            }

            query = query.Where(
                task => task.CategoryId == categoryId.Value);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var tasks = await query
            .OrderByDescending(task => task.CreatedAtUtc)
            .ThenByDescending(task => task.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return Ok(new TaskPageResponse(
            tasks.Select(ToResponse).ToList(),
            page,
            pageSize,
            totalCount));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var task = await _dbContext.Tasks
            .AsNoTracking()
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (task is null)
        {
            return NotFound();
        }

        return Ok(ToResponse(task));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TaskResponse>> Update(
        Guid id,
        [FromBody] SaveTaskRequest request,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var task = await _dbContext.Tasks
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (task is null)
        {
            return NotFound();
        }

        await ValidateFields(request, task.DeadlineUtc, cancellationToken);

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        task.Title = request.Title;
        task.Description = request.Description;
        task.CategoryId = request.CategoryId;
        task.DeadlineUtc = request.DeadlineUtc?.UtcDateTime;
        task.UpdatedAtUtc = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return NotFound();
        }

        // Получаем актуальный статус, если его меняли параллельно.
        var saved = await _dbContext.Tasks
            .AsNoTracking()
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (saved is null)
        {
            return NotFound();
        }

        return Ok(ToResponse(saved));
    }

    [HttpPut("{id:guid}/status")]
    public async Task<IActionResult> ChangeStatus(
        Guid id,
        [FromBody] ChangeTaskStatusRequest request,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var status = ParseStatus(request.Status);
        var now = DateTime.UtcNow;

        var updatedCount = await _dbContext.Tasks
            .Where(task => task.Id == id && task.UserId == userId)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(
                        task => task.CompletedAtUtc,
                        task => status == TaskItemStatus.Completed
                            ? task.CompletedAtUtc ?? (DateTime?)now
                            : null)
                    .SetProperty(
                        task => task.Progress,
                        task => status == TaskItemStatus.Completed ? 100
                            : status == TaskItemStatus.Created ? 0
                            : task.Status == TaskItemStatus.Completed ? 0 : task.Progress)
                    .SetProperty(
                        task => task.UpdatedAtUtc,
                        task => task.Status == status ? task.UpdatedAtUtc : (DateTime?)now)
                    .SetProperty(task => task.Status, status),
                cancellationToken);

        return updatedCount == 0 ? NotFound() : NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var deletedCount = await _dbContext.Tasks
            .Where(task => task.Id == id && task.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        if (deletedCount == 0)
        {
            return NotFound();
        }

        return NoContent();
    }

    private async Task ValidateFields(
        SaveTaskRequest request,
        DateTime? existingDeadlineUtc,
        CancellationToken cancellationToken)
    {
        if (!await _dbContext.Categories.AnyAsync(
                category => category.Id == request.CategoryId, cancellationToken))
        {
            ModelState.AddModelError(nameof(request.CategoryId), "Category does not exist.");
        }

        var deadline = request.DeadlineUtc?.UtcDateTime;
        if (deadline.HasValue && deadline <= DateTime.UtcNow && deadline != existingDeadlineUtc)
        {
            ModelState.AddModelError(nameof(request.DeadlineUtc),
                "A new deadline must be in the future.");
        }
    }

    private static TaskItemStatus ParseStatus(string status) => status switch
    {
        "Created" => TaskItemStatus.Created,
        "Active" => TaskItemStatus.Active,
        "Scheduled" => TaskItemStatus.Scheduled,
        "Completed" => TaskItemStatus.Completed,
        _ => throw new ArgumentOutOfRangeException(nameof(status))
    };

    private static TaskResponse ToResponse(TaskItem task) => new(
        task.Id,
        task.Title,
        task.Description,
        task.CategoryId,
        task.GoalId,
        task.DeadlineUtc,
        task.Status.ToString(),
        task.Progress,
        task.CreatedAtUtc,
        task.UpdatedAtUtc,
        task.CompletedAtUtc);
}
