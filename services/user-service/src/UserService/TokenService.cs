using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace UserService;

/// <summary>
/// Creates the login token (a JWT) that the browser sends to every other
/// service. A JWT is three base64 parts: header.payload.signature. Anyone can
/// READ the payload, but only someone with JWT_SECRET can create a valid
/// signature. The order and review services hold the same secret, so they can
/// check a token without calling this service.
/// </summary>
public sealed class TokenService
{
    public const string Issuer = "shelfwise-user-service";
    public const string Audience = "shelfwise";

    private readonly SymmetricSecurityKey _key;
    private readonly TimeSpan _lifetime;

    public TokenService(string secret, TimeSpan? lifetime = null)
    {
        if (Encoding.UTF8.GetByteCount(secret) < 32)
            throw new ArgumentException("JWT_SECRET must be at least 32 characters long");
        _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        _lifetime = lifetime ?? TimeSpan.FromHours(2);
    }

    public string CreateToken(UserDto user)
    {
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()), // "sub" = user id
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim("name", user.FullName),
            new Claim("role", user.Role),
        };
        var token = new JwtSecurityToken(
            issuer: Issuer,
            audience: Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: DateTime.UtcNow.Add(_lifetime),
            signingCredentials: new SigningCredentials(_key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public TokenValidationParameters ValidationParameters => new()
    {
        ValidateIssuer = true,
        ValidIssuer = Issuer,
        ValidateAudience = true,
        ValidAudience = Audience,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = _key,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30),
    };
}
