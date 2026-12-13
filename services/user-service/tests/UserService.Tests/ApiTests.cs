using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace UserService.Tests;

/// <summary>
/// Starts the real API in memory (no network port, no database) and calls it.
/// Only endpoints that answer before touching MySQL are tested here.
/// </summary>
public class ApiTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public ApiTests(WebApplicationFactory<Program> factory)
    {
        Environment.SetEnvironmentVariable("JWT_SECRET", "api-test-secret-that-is-long-enough-123");
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Health_is_ok_without_a_database()
    {
        var res = await _client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    [Fact]
    public async Task Me_requires_a_token()
    {
        var res = await _client.GetAsync("/api/users/me");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
    }

    [Fact]
    public async Task Register_rejects_invalid_input()
    {
        var res = await _client.PostAsJsonAsync("/api/auth/register",
            new { email = "nope", password = "x", fullName = "" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }
}
