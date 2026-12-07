using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Stellora.Api.Data;
using Stellora.Api.Models;

namespace Stellora.Api.Helpers;

public static class TransactionHelper
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static async Task ExecuteInTransactionAsync(
        AppDbContext dbContext,
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default)
    {
        if (dbContext.Database.CurrentTransaction is not null)
        {
            await operation(cancellationToken);
            return;
        }

        await using var transaction =
            await dbContext.Database.BeginTransactionAsync(cancellationToken);

        await operation(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }

    public static async Task<IActionResult> ExecuteIdempotentWriteAsync<TRequest, TResponse>(
        ControllerBase controller,
        AppDbContext dbContext,
        Guid userId,
        TRequest requestPayload,
        Func<CancellationToken, Task<(int StatusCode, TResponse Body)>> writeOperation,
        CancellationToken cancellationToken = default)
    {
        var rawKey = controller.Request.Headers["Idempotency-Key"].FirstOrDefault();

        if (string.IsNullOrWhiteSpace(rawKey))
        {
            var (statusCode, body) = await ExecuteWithResultAsync(
                dbContext,
                writeOperation,
                cancellationToken);

            return controller.StatusCode(statusCode, body);
        }

        var normalizedKey = rawKey.Trim();
        if (normalizedKey.Length > 128)
        {
            return controller.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Idempotency-Key",
                detail: "Idempotency-Key header must not exceed 128 characters.");
        }

        var requestHash = ComputeSha256(JsonSerializer.Serialize(requestPayload, JsonOptions));
        var now = DateTime.UtcNow;

        var existing = await dbContext.IdempotencyRecords
            .SingleOrDefaultAsync(
                record => record.UserId == userId && record.Key == normalizedKey,
                cancellationToken);

        if (existing is not null)
        {
            if (existing.ExpiresAtUtc > now)
            {
                if (!string.Equals(existing.RequestHash, requestHash, StringComparison.Ordinal))
                {
                    return controller.Problem(
                        statusCode: StatusCodes.Status409Conflict,
                        title: "Idempotency key conflict",
                        detail: "This Idempotency-Key was already used with a different request payload.");
                }

                return new ContentResult
                {
                    StatusCode = existing.ResponseStatusCode,
                    Content = existing.ResponseBody,
                    ContentType = "application/json; charset=utf-8"
                };
            }

            dbContext.IdempotencyRecords.Remove(existing);
        }

        await using var transaction =
            await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var (createdStatusCode, responseBody) = await writeOperation(cancellationToken);
        var serializedResponse = JsonSerializer.Serialize(responseBody, JsonOptions);

        var idempotencyRecord = new IdempotencyRecord
        {
            UserId = userId,
            Key = normalizedKey,
            RequestMethod = controller.Request.Method,
            RequestPath = controller.Request.Path.Value ?? string.Empty,
            RequestHash = requestHash,
            ResponseStatusCode = createdStatusCode,
            ResponseBody = serializedResponse,
            CreatedAtUtc = now,
            ExpiresAtUtc = now.AddHours(24)
        };

        dbContext.IdempotencyRecords.Add(idempotencyRecord);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "ux_idempotency_records_user_key"
            })
        {
            await transaction.RollbackAsync(cancellationToken);
            dbContext.ChangeTracker.Clear();

            var winner = await dbContext.IdempotencyRecords
                .AsNoTracking()
                .SingleAsync(
                    record => record.UserId == userId && record.Key == normalizedKey,
                    cancellationToken);

            return new ContentResult
            {
                StatusCode = winner.ResponseStatusCode,
                Content = winner.ResponseBody,
                ContentType = "application/json; charset=utf-8"
            };
        }

        return new ContentResult
        {
            StatusCode = createdStatusCode,
            Content = serializedResponse,
            ContentType = "application/json; charset=utf-8"
        };
    }

    private static async Task<T> ExecuteWithResultAsync<T>(
        AppDbContext dbContext,
        Func<CancellationToken, Task<T>> operation,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await dbContext.Database.BeginTransactionAsync(cancellationToken);

        var result = await operation(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    private static string ComputeSha256(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes);
    }
}