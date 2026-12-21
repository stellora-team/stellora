using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Microsoft.AspNetCore.Identity;
using Stellora.Api.Models;
using Stellora.Api.Authentication;
using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.OpenApi;
using Stellora.Api.OpenApi;
using Stellora.Api.Services;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration
                           .GetConnectionString("DefaultConnection")
                       ?? throw new InvalidOperationException(
                           "Connection string 'DefaultConnection' is not configured!");


builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.AddScoped<GoalProgressService>();

builder.Services.AddScoped<StatisticsService>();

builder.Services.AddControllers();
builder.Services.AddHostedService<ReminderWorker>();
// Do not log request/SQL values or exception payloads in production.
if (!builder.Environment.IsDevelopment())
{
    builder.Logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.None);
    builder.Logging.AddFilter("Microsoft.AspNetCore", LogLevel.None);
    builder.Logging.AddFilter("Microsoft.Extensions.Hosting.Internal.Host", LogLevel.None);
}

builder.Services.AddScoped<CosmosService>();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Stellora API",
        Version = "v1",
        Description =
            "Backend API for Stellora web and mobile clients."
    });

    options.AddSecurityDefinition("bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Paste accessToken without the Bearer prefix."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("bearer", document)] = []
        });

    options.OperationFilter<PublicEndpointsOperationFilter>();
    
    options.CustomSchemaIds(type => type.FullName!.Replace("+", "."));
});

builder.Services.AddProblemDetails();
builder.Services.AddSingleton<TokenService>();

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
    });
});

builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddStelloraAuthentication(builder.Configuration);
builder.Services.AddSingleton<DummyPasswordVerifier>();
builder.Services.AddSingleton<GoogleIdentityVerifier>();
builder.Services.AddSingleton<PasswordResetService>();
builder.Services.AddHostedService<PasswordResetService>(services => services.GetRequiredService<PasswordResetService>());

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("login", context =>
    {
        var ipAddress = context.Connection.RemoteIpAddress;
        var partitionKey = ipAddress?.MapToIPv6().ToString() ?? "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey,
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });

    options.OnRejected = async (context, cancellationToken) =>
    {
        var response = context.HttpContext.Response;

        response.StatusCode = StatusCodes.Status429TooManyRequests;
        response.Headers["Cache-Control"] = "no-store";

        if (context.Lease.TryGetMetadata(
                MetadataName.RetryAfter,
                out var retryAfter))
        {
            response.Headers["Retry-After"] = Math.Max(
                    1,
                    (int)Math.Ceiling(retryAfter.TotalSeconds))
                .ToString(CultureInfo.InvariantCulture);
        }

        await Results.Problem(
                statusCode: StatusCodes.Status429TooManyRequests,
                title: "Too many login attempts",
                detail: "Please wait before trying again.")
            .ExecuteAsync(context.HttpContext);
    };
});

var app = builder.Build();
_ = app.Services.GetRequiredService<DummyPasswordVerifier>();

app.UseExceptionHandler(errorApp => errorApp.Run(async context =>
{
    var logger = context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("Stellora.SafeErrors");
    logger.LogError("Unhandled API error. TraceId: {TraceId}", context.TraceIdentifier);
    await Results.Problem(statusCode: 500, title: "Internal server error").ExecuteAsync(context);
}));
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "Stellora API v1");
    });
}

app.UseRouting();
app.UseCors("Frontend");

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();