using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;

namespace Stellora.Api.Helpers;

public static class UserMutationLock
{
    public static async Task AcquireAsync(
        AppDbContext dbContext,
        Guid userId,
        CancellationToken cancellationToken)
    {
        if (dbContext.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException(
                "User mutation lock requires an active transaction.");
        }

        await dbContext.Database.ExecuteSqlInterpolatedAsync(
            $"""
             SELECT 1
             FROM users
             WHERE "Id" = {userId}
             FOR UPDATE
             """,
            cancellationToken);
    }
}