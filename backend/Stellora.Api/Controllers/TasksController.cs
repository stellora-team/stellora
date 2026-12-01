using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Tasks;
using Stellora.Api.Data;
using Stellora.Api.Models;
using Stellora.Api.Services;
using Stellora.Api.Helpers;

namespace Stellora.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/tasks")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class TasksController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly GoalProgressService _goalProgressService;

    public TasksController(
        AppDbContext dbContext,
        GoalProgressService goalProgressService)
    {
        _dbContext = dbContext;
        _goalProgressService = goalProgressService;
    }
    [HttpPost]

    [HttpPost]
    public async Task<ActionResult<TaskResponse>> Create(
        [FromBody] SaveTaskRequest request,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                cancellationToken);

        await UserMutationLock.AcquireAsync(
            _dbContext, userId, cancellationToken);

        await ValidateFields(
            request, userId, null, cancellationToken);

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
            GoalId = request.GoalId,
            DeadlineUtc = request.DeadlineUtc?.UtcDateTime
        };

        _dbContext.Tasks.Add(task);

        await _dbContext.SaveChangesAsync(cancellationToken);

        await _goalProgressService.RecalculateAffectedAsync(
            userId, cancellationToken, task.GoalId);

        await _dbContext.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = task.Id },
            ToResponse(task));
    }


    [HttpGet]
    public async Task<ActionResult<TaskPageResponse>> GetAll(
        CancellationToken cancellationToken,
        [FromQuery, RegularExpression(
             "^(Created|Active|Scheduled|Completed)$")]
        string? status = null,
        [FromQuery, Range(1, int.MaxValue)]
        int? categoryId = null,
        [FromQuery, Range(1, 1_000_000)]
        int page = 1,
        [FromQuery, Range(1, 100)]
        int pageSize = 20,
        [FromQuery]
        Guid? goalId = null)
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

        if (goalId.HasValue)
        {
            query = query.Where(
                task => task.GoalId == goalId.Value);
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

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                cancellationToken);

        await UserMutationLock.AcquireAsync(
            _dbContext, userId, cancellationToken);

        var task = await _dbContext.Tasks
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (task is null)
        {
            return NotFound();
        }

        await ValidateFields(
            request,
            userId,
            task.DeadlineUtc,
            cancellationToken);

        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var previousGoalId = task.GoalId;

        task.Title = request.Title;
        task.Description = request.Description;
        task.CategoryId = request.CategoryId;
        task.GoalId = request.GoalId;
        task.DeadlineUtc = request.DeadlineUtc?.UtcDateTime;
        task.UpdatedAtUtc = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);

            await PointAccrualHelper.SyncTaskRewardAsync(
                _dbContext,
                task,
                cancellationToken);

            await _goalProgressService.RecalculateAffectedAsync(
                userId,
                cancellationToken,
                previousGoalId,
                task.GoalId);

            await _dbContext.SaveChangesAsync(cancellationToken);

            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict();
        }

        return Ok(ToResponse(task));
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

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                cancellationToken);

        await UserMutationLock.AcquireAsync(
            _dbContext, userId, cancellationToken);

        var task = await _dbContext.Tasks
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (task is null)
        {
            return NotFound();
        }

        var status = ParseStatus(request.Status);

        if (task.Status == status)
        {
            return NoContent();
        }

        var now = DateTime.UtcNow;
        var wasCompleted = task.Status == TaskItemStatus.Completed;

        task.Status = status;
        task.UpdatedAtUtc = now;

        if (status == TaskItemStatus.Completed)
        {
            task.Progress = 100;
            task.CompletedAtUtc ??= now;
        }
        else
        {
            task.CompletedAtUtc = null;

            if (wasCompleted || status == TaskItemStatus.Created)
            {
                task.Progress = 0;
            }
        }

        await _dbContext.SaveChangesAsync(cancellationToken);

        await PointAccrualHelper.SyncTaskRewardAsync(
            _dbContext,
            task,
            cancellationToken);

        await _goalProgressService.RecalculateAffectedAsync(
            userId, cancellationToken, task.GoalId);

        await _dbContext.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return NoContent();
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

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                cancellationToken);

        await UserMutationLock.AcquireAsync(
            _dbContext, userId, cancellationToken);

        var task = await _dbContext.Tasks
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (task is null)
        {
            return NotFound();
        }

        var goalId = task.GoalId;

        _dbContext.Tasks.Remove(task);

        await _dbContext.SaveChangesAsync(cancellationToken);

        await PointAccrualHelper.RevokeTaskRewardAsync(
            _dbContext,
            userId,
            task.Id,
            cancellationToken);

        await _goalProgressService.RecalculateAffectedAsync(
            userId, cancellationToken, goalId);

        await _dbContext.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return NoContent();
    }


    private async Task ValidateFields(
        SaveTaskRequest request,
        Guid userId,
        DateTime? existingDeadlineUtc,
        CancellationToken cancellationToken)
    {
        var categoryExists = await _dbContext.Categories
            .AnyAsync(
                category => category.Id == request.CategoryId,
                cancellationToken);

        if (!categoryExists)
        {
            ModelState.AddModelError(
                nameof(request.CategoryId),
                "Category does not exist.");
        }

        if (request.GoalId is Guid goalId)
        {
            var goalExists = await _dbContext.Goals
                .AnyAsync(
                    goal => goal.Id == goalId &&
                            goal.UserId == userId,
                    cancellationToken);

            if (!goalExists)
            {
                ModelState.AddModelError(
                    nameof(request.GoalId),
                    "Goal does not exist.");
            }
        }

        var deadline = request.DeadlineUtc?.UtcDateTime;

        if (deadline.HasValue &&
            deadline <= DateTime.UtcNow &&
            deadline != existingDeadlineUtc)
        {
            ModelState.AddModelError(
                nameof(request.DeadlineUtc),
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
