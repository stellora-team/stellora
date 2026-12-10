using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Goals;
using Stellora.Api.Data;
using Stellora.Api.Helpers;
using Stellora.Api.Models;

namespace Stellora.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/goals")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class GoalsController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public GoalsController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost]
    public async Task<ActionResult<GoalResponse>> Create(
        [FromBody] CreateGoalRequest request,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var normalizedTitle = request.Title.Trim();
        if (string.IsNullOrEmpty(normalizedTitle))
        {
            ModelState.AddModelError(
                nameof(request.Title),
                "Title cannot be empty.");

            return ValidationProblem(ModelState);
        }

        var deadlineUtc = NormalizeUtc(request.DeadlineUtc);
        if (request.DeadlineUtc == default || deadlineUtc <= DateTime.UtcNow)
        {
            ModelState.AddModelError(
                nameof(request.DeadlineUtc),
                "Deadline must be a valid future date and time.");

            return ValidationProblem(ModelState);
        }

        var categoryExists = await _dbContext.Categories
            .AnyAsync(
                category => category.Id == request.CategoryId,
                cancellationToken);

        if (!categoryExists)
        {
            ModelState.AddModelError(
                nameof(request.CategoryId),
                "Category does not exist.");

            return ValidationProblem(ModelState);
        }

        var goal = new Goal
        {
            UserId = userId,
            CategoryId = request.CategoryId,
            Title = normalizedTitle,
            Description = string.IsNullOrWhiteSpace(request.Description)
                ? null
                : request.Description.Trim(),
            DeadlineUtc = deadlineUtc,
            Status = GoalStatus.Active
        };

        _dbContext.Goals.Add(goal);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = goal.Id },
            ToResponse(goal));
    }

    [HttpGet]
    public async Task<ActionResult<GoalPageResponse>> GetAll(
        CancellationToken cancellationToken,
        [FromQuery, Range(1, 1_000_000)] int page = 1,
        [FromQuery, Range(1, 100)] int pageSize = 20,
        [FromQuery] GoalStatus? status = null,
        [FromQuery] int? categoryId = null)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var query = _dbContext.Goals
            .AsNoTracking()
            .Where(goal => goal.UserId == userId);

        if (status.HasValue)
        {
            query = query.Where(goal => goal.Status == status.Value);
        }

        if (categoryId.HasValue)
        {
            query = query.Where(goal => goal.CategoryId == categoryId.Value);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderBy(goal => goal.DeadlineUtc)
            .ThenByDescending(goal => goal.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(goal => new GoalResponse(
                goal.Id,
                goal.CategoryId,
                goal.Title,
                goal.Description,
                goal.DeadlineUtc,
                goal.Status.ToString(),
                goal.Progress,
                goal.CompletedAtUtc,
                goal.CreatedAtUtc,
                goal.UpdatedAtUtc))
            .ToListAsync(cancellationToken);

        return Ok(new GoalPageResponse(
            items,
            page,
            pageSize,
            totalCount));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<GoalResponse>> GetById(
        Guid id,
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var response = await _dbContext.Goals
            .AsNoTracking()
            .Where(goal => goal.Id == id && goal.UserId == userId)
            .Select(goal => new GoalResponse(
                goal.Id,
                goal.CategoryId,
                goal.Title,
                goal.Description,
                goal.DeadlineUtc,
                goal.Status.ToString(),
                goal.Progress,
                goal.CompletedAtUtc,
                goal.CreatedAtUtc,
                goal.UpdatedAtUtc))
            .SingleOrDefaultAsync(cancellationToken);

        if (response is null)
        {
            return NotFound();
        }

        return Ok(response);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<GoalResponse>> Update(
        Guid id,
        [FromBody] UpdateGoalRequest request,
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
            _dbContext,
            userId,
            cancellationToken);

        var goal = await _dbContext.Goals
            .SingleOrDefaultAsync(
                candidate => candidate.Id == id &&
                             candidate.UserId == userId,
                cancellationToken);

        if (goal is null)
        {
            return NotFound();
        }

        var hasLinkedTasks = await _dbContext.Tasks
            .AnyAsync(
                task => task.GoalId == goal.Id &&
                        task.UserId == userId,
                cancellationToken);

        if (hasLinkedTasks &&
            ((request.Progress.HasValue &&
              request.Progress.Value != goal.Progress) ||
             (request.Status.HasValue &&
              request.Status.Value != goal.Status)))
        {
            return Conflict(new
            {
                message =
                    "Goal progress and status are managed by its linked tasks."
            });
        }

        var normalizedTitle = request.Title.Trim();
        if (string.IsNullOrEmpty(normalizedTitle))
        {
            ModelState.AddModelError(
                nameof(request.Title),
                "Title cannot be empty.");

            return ValidationProblem(ModelState);
        }

        var deadlineUtc = NormalizeUtc(request.DeadlineUtc);
        if (request.DeadlineUtc == default ||
            (deadlineUtc != goal.DeadlineUtc && deadlineUtc <= DateTime.UtcNow))
        {
            ModelState.AddModelError(
                nameof(request.DeadlineUtc),
                "Deadline must be a valid future date and time.");

            return ValidationProblem(ModelState);
        }

        var categoryExists = await _dbContext.Categories
            .AnyAsync(
                category => category.Id == request.CategoryId,
                cancellationToken);

        if (!categoryExists)
        {
            ModelState.AddModelError(
                nameof(request.CategoryId),
                "Category does not exist.");

            return ValidationProblem(ModelState);
        }

        if (request.Status.HasValue && !goal.TryTransitionTo(request.Status.Value))
        {
            ModelState.AddModelError(
                nameof(request.Status),
                "Invalid goal status transition.");

            return ValidationProblem(ModelState);
        }

        if (request.Progress.HasValue)
        {
            if (goal.Status == GoalStatus.Completed && request.Progress.Value != 100)
            {
                ModelState.AddModelError(
                    nameof(request.Progress),
                    "Completed goal must have 100% progress.");

                return ValidationProblem(ModelState);
            }

            goal.Progress = request.Progress.Value;

            if (goal.Progress == 100 && goal.Status != GoalStatus.Completed)
            {
                goal.TryTransitionTo(GoalStatus.Completed);
            }
            else if (goal.Progress > 0 && goal.Status == GoalStatus.Active)
            {
                goal.TryTransitionTo(GoalStatus.ProgressUpdated);
            }
        }

        if (!hasLinkedTasks)
        {
            var expectedStatus = goal.Progress switch
            {
                0 => GoalStatus.Active,
                100 => GoalStatus.Completed,
                _ => GoalStatus.ProgressUpdated
            };

            if (goal.Status != expectedStatus)
            {
                ModelState.AddModelError(
                    nameof(request.Status),
                    "Goal status must match its progress.");

                return ValidationProblem(ModelState);
            }
        }

        goal.Title = normalizedTitle;
        goal.Description = string.IsNullOrWhiteSpace(request.Description)
            ? null
            : request.Description.Trim();
        goal.CategoryId = request.CategoryId;
        goal.DeadlineUtc = deadlineUtc;
        goal.UpdatedAtUtc = DateTime.UtcNow;

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);

            await PointAccrualHelper.SyncGoalRewardAsync(
                _dbContext,
                goal,
                cancellationToken);

            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict();
        }

        return Ok(ToResponse(goal));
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
            _dbContext,
            userId,
            cancellationToken);

        var deletedCount = await _dbContext.Goals
            .Where(goal =>
                goal.Id == id &&
                goal.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        if (deletedCount == 0)
        {
            return NotFound();
        }

        await PointAccrualHelper.RevokeGoalRewardAsync(
            _dbContext,
            userId,
            id,
            cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return NoContent();
    }


    private static DateTime NormalizeUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
    }

    private static GoalResponse ToResponse(Goal goal)
    {
        return new GoalResponse(
            goal.Id,
            goal.CategoryId,
            goal.Title,
            goal.Description,
            goal.DeadlineUtc,
            goal.Status.ToString(),
            goal.Progress,
            goal.CompletedAtUtc,
            goal.CreatedAtUtc,
            goal.UpdatedAtUtc);
    }
}