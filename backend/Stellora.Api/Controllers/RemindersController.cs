using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Stellora.Api.Helpers;
using Stellora.Api.Models;
namespace Stellora.Api.Controllers;
[ApiController, Authorize, Route("api/reminders")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class RemindersController(AppDbContext db) : ControllerBase
{
    public sealed record SaveRequest(Guid? TaskId, Guid? GoalId, Guid? HabitId, DateTimeOffset DueAt);
    private static object ToResponse(Reminder x) => new { x.Id,x.TaskId,x.GoalId,x.HabitId,x.DueAtUtc,x.GeneratedAtUtc };
    private async Task<bool> Owns(Guid uid,SaveRequest r,CancellationToken ct) => r.TaskId is Guid t ? await db.Tasks.AnyAsync(x=>x.Id==t&&x.UserId==uid,ct) : r.GoalId is Guid g ? await db.Goals.AnyAsync(x=>x.Id==g&&x.UserId==uid,ct) : await db.Habits.AnyAsync(x=>x.Id==r.HabitId&&x.UserId==uid,ct);
    [HttpPost]
    public Task<IActionResult> Create(SaveRequest r,CancellationToken ct) => Save(null,r,ct);
    [HttpPut("{id:guid}")]
    public Task<IActionResult> Update(Guid id,SaveRequest r,CancellationToken ct) => Save(id,r,ct);
    private async Task<IActionResult> Save(Guid? id,SaveRequest r,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        if (new[]{r.TaskId,r.GoalId,r.HabitId}.Count(x=>x.HasValue)!=1 || r.DueAt.UtcDateTime<=DateTime.UtcNow) return BadRequest("Select exactly one activity and a future time.");
        await using var tx=await db.Database.BeginTransactionAsync(ct);
        await UserMutationLock.AcquireAsync(db,uid,ct);
        if (!await Owns(uid,r,ct)) return NotFound();
        var x=id.HasValue ? await db.Reminders.SingleOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct) : new Reminder {UserId=uid};
        if (x is null) return NotFound();
        if (x.GeneratedAtUtc!=null) return Conflict("Reminder has already fired; create a new reminder.");
        x.TaskId=r.TaskId; x.GoalId=r.GoalId; x.HabitId=r.HabitId; x.DueAtUtc=r.DueAt.UtcDateTime;
        if (!id.HasValue) db.Reminders.Add(x);
        await db.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        return id.HasValue ? Ok(ToResponse(x)) : CreatedAtAction(nameof(Get),new {id=x.Id},ToResponse(x));
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        var x=await db.Reminders.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct);
        return x is null ? NotFound() : Ok(ToResponse(x));
    }
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct,[FromQuery] int page=1,[FromQuery] int pageSize=20)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        if (page is <1 or >1000000 || pageSize is <1 or >100) return BadRequest();
        var q=db.Reminders.AsNoTracking().Where(x=>x.UserId==uid);
        var items=await q.OrderBy(x=>x.DueAtUtc).ThenBy(x=>x.Id).Skip((page-1)*pageSize).Take(pageSize).ToListAsync(ct);
        return Ok(new {items=items.Select(ToResponse),page,pageSize,totalCount=await q.CountAsync(ct)});
    }
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        await using var tx=await db.Database.BeginTransactionAsync(ct);
        await UserMutationLock.AcquireAsync(db,uid,ct);
        var n=await db.Reminders.Where(x=>x.Id==id&&x.UserId==uid).ExecuteDeleteAsync(ct);
        await tx.CommitAsync(ct);
        return n==0 ? NotFound() : NoContent();
    }
}
