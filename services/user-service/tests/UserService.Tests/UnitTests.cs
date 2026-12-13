using System.IdentityModel.Tokens.Jwt;
using Microsoft.IdentityModel.Tokens;
using UserService;

namespace UserService.Tests;

public class TokenServiceTests
{
    private const string Secret = "unit-test-secret-that-is-long-enough-123";

    [Fact]
    public void Token_contains_user_claims_and_validates_with_same_secret()
    {
        var service = new TokenService(Secret);
        var token = service.CreateToken(new UserDto(42, "ada@example.com", "Ada Lovelace", "customer"));

        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        var principal = handler.ValidateToken(token, service.ValidationParameters, out _);

        Assert.Equal("42", principal.FindFirst("sub")?.Value);
        Assert.Equal("ada@example.com", principal.FindFirst("email")?.Value);
        Assert.Equal("Ada Lovelace", principal.FindFirst("name")?.Value);
        Assert.Equal("customer", principal.FindFirst("role")?.Value);
    }

    [Fact]
    public void Token_signed_with_another_secret_is_rejected()
    {
        var token = new TokenService("a-completely-different-secret-0000000000")
            .CreateToken(new UserDto(1, "a@b.co", "A", "customer"));

        var handler = new JwtSecurityTokenHandler();
        Assert.ThrowsAny<SecurityTokenException>(() =>
            handler.ValidateToken(token, new TokenService(Secret).ValidationParameters, out _));
    }

    [Fact]
    public void Short_secret_is_refused()
    {
        Assert.Throws<ArgumentException>(() => new TokenService("too-short"));
    }
}

public class ValidationTests
{
    [Theory]
    [InlineData("not-an-email", "password123", "Ada")]
    [InlineData("ada@example.com", "short", "Ada")]
    [InlineData("ada@example.com", "password123", "   ")]
    [InlineData(null, "password123", "Ada")]
    public void Invalid_registrations_are_rejected(string? email, string? password, string? name)
    {
        Assert.NotNull(Validation.Register(new RegisterRequest(email, password, name)));
    }

    [Fact]
    public void Valid_registration_passes()
    {
        Assert.Null(Validation.Register(new RegisterRequest("ada@example.com", "password123", "Ada Lovelace")));
    }
}
