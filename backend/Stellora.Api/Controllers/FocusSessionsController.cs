using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Stellora.Api.Helpers;
using Stellora.Api.Models;

namespace Stellora.Api.Controllers;

[ApiController, Authorize, Route("api/focus-sessions")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class FocusSessionsController(AppDbContext db) : ControllerBase
{
    public sealed record StartRequest(Guid? TaskId, Guid? GoalId);
    private static object ToResponse(FocusSession s, DateTime now) => new {
        s.Id, s.TaskId, s.GoalId, s.CategoryId, s.StartedAtUtc, s.RunningSinceUtc, s.FinishedAtUtc,
        ElapsedSeconds = s.ElapsedSeconds + (s.RunningSinceUtc is DateTime start ? Math.Max(0, (long)(now-start).TotalSeconds) : 0),
        Status = s.FinishedAtUtc != null ? "Completed" : s.RunningSinceUtc != null ? "Running" : "Paused",
        Points = s.FinishedAtUtc != null ? s.ElapsedSeconds / 1500 : 0
    };
    [HttpPost("start")]
    public Task<IActionResult> Start(StartRequest request, CancellationToken ct)
        => StartCore(request, standalone: false, ct: ct);

    [HttpPost("start-standalone")]
    public Task<IActionResult> StartStandalone(CancellationToken ct)
        => StartCore(new StartRequest(null, null), standalone: true, ct: ct);

    private async Task<IActionResult> StartCore(StartRequest request, bool standalone, CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var uid)) return Unauthorized();
        if (!standalone && request.TaskId.HasValue == request.GoalId.HasValue) return BadRequest("Select exactly one task or goal.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await UserMutationLock.AcquireAsync(db, uid, ct);
        if (await db.FocusSessions.AnyAsync(x => x.UserId == uid && x.FinishedAtUtc == null, ct)) return Conflict("An unfinished session already exists.");
        int? category = null;
        if (!standalone)
        {
            category = request.TaskId is Guid taskId
                ? await db.Tasks.Where(x => x.Id == taskId && x.UserId == uid).Select(x => (int?)x.CategoryId).SingleOrDefaultAsync(ct)
                : await db.Goals.Where(x => x.Id == request.GoalId && x.UserId == uid).Select(x => (int?)x.CategoryId).SingleOrDefaultAsync(ct);
            if (category is null) return NotFound();
        }
        var now = DateTime.UtcNow;
        var session = new FocusSession { UserId = uid, TaskId = request.TaskId, GoalId = request.GoalId, CategoryId = category, StartedAtUtc = now, RunningSinceUtc = now };
        db.FocusSessions.Add(session);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = session.Id }, ToResponse(session, now));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var uid)) return Unauthorized();
        var s = await db.FocusSessions.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.UserId == uid, ct);
        return s is null ? NotFound() : Ok(ToResponse(s, DateTime.UtcNow));
    }
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var uid)) return Unauthorized();
        if (page is < 1 or > 1000000 || pageSize is < 1 or > 100) return BadRequest();
        var query = db.FocusSessions.AsNoTracking().Where(x => x.UserId == uid);
        var items = await query.OrderByDescending(x => x.StartedAtUtc).ThenBy(x => x.Id).Skip((page-1)*pageSize).Take(pageSize).ToListAsync(ct);
        var now = DateTime.UtcNow;
        return Ok(new { items = items.Select(x => ToResponse(x, now)), page, pageSize, totalCount = await query.CountAsync(ct) });
    }
    [HttpPost("{id:guid}/pause")]
    public Task<IActionResult> Pause(Guid id, CancellationToken ct) => Transition(id, "pause", ct);
    [HttpPost("{id:guid}/resume")]
    public Task<IActionResult> Resume(Guid id, CancellationToken ct) => Transition(id, "resume", ct);
    [HttpPost("{id:guid}/finish")]
    public Task<IActionResult> Finish(Guid id, CancellationToken ct) => Transition(id, "finish", ct);
    private async Task<IActionResult> Transition(Guid id, string action, CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var uid)) return Unauthorized();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await UserMutationLock.AcquireAsync(db, uid, ct);
        var s = await db.FocusSessions.SingleOrDefaultAsync(x => x.Id == id && x.UserId == uid, ct);
        if (s is null) return NotFound();
        var now = DateTime.UtcNow;
        if (s.FinishedAtUtc != null) return action == "finish" ? Ok(ToResponse(s, now)) : Conflict("Session is completed.");
        if (action == "resume") s.RunningSinceUtc ??= now;
        else {
            if (s.RunningSinceUtc is DateTime start) s.ElapsedSeconds += Math.Max(0, (long)(now-start).TotalSeconds);
            s.RunningSinceUtc = null;
            if (action == "finish") s.FinishedAtUtc = now;
        }
        await db.SaveChangesAsync(ct);
        if (action == "finish") await PointAccrualHelper.TryAwardAsync(db, uid, PointEventType.FocusCompleted, s.Id, checked((int)(s.ElapsedSeconds / 1500)), s.CategoryId, "Focus session completed", ct);
        await tx.CommitAsync(ct);
        return Ok(ToResponse(s, now));
    }
}
