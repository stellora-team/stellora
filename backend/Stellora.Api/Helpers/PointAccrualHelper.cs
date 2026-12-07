using Microsoft.EntityFrameworkCore;
using Npgsql;
using Stellora.Api.Data;
using Stellora.Api.Models;

namespace Stellora.Api.Helpers;

public static class PointAccrualHelper
{
    public static async Task<bool> TryAwardAsync(
        AppDbContext dbContext,
        Guid userId,
        PointEventType eventType,
        Guid referenceId,
        int points,
        int? categoryId = null,
        string? description = null,
        CancellationToken cancellationToken = default)
    {
        if (points <= 0)
        {
            return false;
        }

        var alreadyAwarded = await dbContext.PointAccruals
            .AsNoTracking()
            .AnyAsync(
                accrual =>
                    accrual.UserId == userId &&
                    accrual.EventType == eventType &&
                    accrual.ReferenceId == referenceId,
                cancellationToken);

        if (alreadyAwarded)
        {
            return false;
        }

        var accrual = new PointAccrual
        {
            UserId = userId,
            CategoryId = categoryId,
            EventType = eventType,
            ReferenceId = referenceId,
            Points = points,
            Description = description
        };

        var currentTransaction = dbContext.Database.CurrentTransaction;
        const string savepointName = "sp_point_accrual";

        if (currentTransaction is not null)
        {
            await currentTransaction.CreateSavepointAsync(savepointName, cancellationToken);
        }

        dbContext.PointAccruals.Add(accrual);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);

            if (currentTransaction is not null)
            {
                await currentTransaction.ReleaseSavepointAsync(savepointName, cancellationToken);
            }

            return true;
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "ux_point_accruals_user_event_ref"
            })
        {
            if (currentTransaction is not null)
            {
                await currentTransaction.RollbackToSavepointAsync(savepointName, cancellationToken);
            }

            dbContext.Entry(accrual).State = EntityState.Detached;
            return false;
        }
    }
}