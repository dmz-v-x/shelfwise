using System.Diagnostics;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using UserService;

// Load .env (local development only; real env vars take priority).
DotEnv.LoadNearest();

var builder = WebApplication.CreateBuilder(args);
var config = AppConfig.From(builder.Configuration);
var tokens = new TokenService(config.JwtSecret);

builder.WebHost.UseUrls($"http://0.0.0.0:{config.Port}");

// One short line per log entry, and hide ASP.NET's chatty internal logs.
builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole(o => { o.SingleLine = true; o.TimestampFormat = "HH:mm:ss "; });
builder.Logging.AddFilter("Microsoft.AspNetCore", LogLevel.Warning);

builder.Services.AddSingleton(tokens);
builder.Services.AddSingleton(new UserRepository(config.ConnectionString));
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(config.CorsOrigin).AllowAnyHeader().AllowAnyMethod()));
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // keep claim names as-is ("sub", "email", ...)
        o.TokenValidationParameters = tokens.ValidationParameters;
        // Same error shape as every ShelfWise service: { "error": "..." }
        o.Events = new JwtBearerEvents
        {
            OnChallenge = async ctx =>
            {
                ctx.HandleResponse();
                ctx.Response.StatusCode = 401;
                await ctx.Response.WriteAsJsonAsync(new { error = "Please sign in first" });
            },
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();
var log = app.Logger;

// Log one line per request: method, path, status, time taken.
app.Use(async (ctx, next) =>
{
    var sw = Stopwatch.StartNew();
    await next();
    log.LogInformation("{Method} {Path} {Status} {Ms}ms",
        ctx.Request.Method, ctx.Request.Path, ctx.Response.StatusCode, sw.ElapsedMilliseconds);
});

// Any unhandled error becomes a plain 500 (details stay in our logs).
app.UseExceptionHandler(e => e.Run(async ctx =>
{
    ctx.Response.StatusCode = 500;
    await ctx.Response.WriteAsJsonAsync(new { error = "Internal server error" });
}));

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

// --- Health checks (same contract as every ShelfWise service) ---
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/ready", async (UserRepository repo) =>
    await repo.PingAsync()
        ? Results.Ok(new { status = "ready" })
        : Results.Json(new { status = "not ready", reason = "database unreachable" }, statusCode: 503));

// A precomputed hash used when the email doesn't exist, so a failed login
// takes the same time either way (attackers can't probe which emails exist).
var dummyHash = BCrypt.Net.BCrypt.HashPassword("timing-equalizer", workFactor: 11);

var auth = app.MapGroup("/api/auth");

// POST /api/auth/register  { email, password, fullName }
auth.MapPost("/register", async (RegisterRequest req, UserRepository repo) =>
{
    if (Validation.Register(req) is { } error) return Results.BadRequest(new { error });

    var email = req.Email!.Trim().ToLowerInvariant();
    // bcrypt: slow on purpose, salted, so stolen hashes are hard to crack.
    var hash = BCrypt.Net.BCrypt.HashPassword(req.Password, workFactor: 11);
    var user = await repo.CreateAsync(email, hash, req.FullName!.Trim());
    if (user is null) return Results.Conflict(new { error = "An account with this email already exists" });

    return Results.Created("/api/users/me", new AuthResponse(tokens.CreateToken(user), user));
});

// POST /api/auth/login  { email, password }
auth.MapPost("/login", async (LoginRequest req, UserRepository repo) =>
{
    if (Validation.Login(req) is { } error) return Results.BadRequest(new { error });

    var found = await repo.FindByEmailAsync(req.Email!.Trim().ToLowerInvariant());
    var ok = BCrypt.Net.BCrypt.Verify(req.Password, found?.PasswordHash ?? dummyHash) && found is not null;
    if (!ok) return Results.Json(new { error = "Invalid email or password" }, statusCode: 401);

    return Results.Ok(new AuthResponse(tokens.CreateToken(found!.Value.User), found.Value.User));
});

// GET /api/users/me   (needs "Authorization: Bearer <token>")
app.MapGet("/api/users/me", async (ClaimsPrincipal principal, UserRepository repo) =>
{
    if (!int.TryParse(principal.FindFirstValue("sub"), out var id)) return Results.Unauthorized();
    var user = await repo.FindByIdAsync(id);
    return user is null ? Results.NotFound(new { error = "User not found" }) : Results.Ok(user);
}).RequireAuthorization();

app.MapFallback(() => Results.NotFound(new { error = "Not found" }));

log.LogInformation("user-service listening on port {Port}", config.Port);
app.Run();

// Lets the test project start this app in memory.
public partial class Program { }
