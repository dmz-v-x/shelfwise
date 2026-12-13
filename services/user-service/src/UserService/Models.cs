using System.Text.RegularExpressions;

namespace UserService;

// What the browser sends. Properties are nullable because the browser
// might leave them out; Validation checks them.
public sealed record RegisterRequest(string? Email, string? Password, string? FullName);
public sealed record LoginRequest(string? Email, string? Password);

// What we send back. Note: no password hash, ever.
public sealed record UserDto(int Id, string Email, string FullName, string Role);
public sealed record AuthResponse(string Token, UserDto User);

public static partial class Validation
{
    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailRegex();

    /// <returns>An error message, or null if the request is valid.</returns>
    public static string? Register(RegisterRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.Email) || !EmailRegex().IsMatch(r.Email.Trim()) || r.Email.Length > 255)
            return "A valid email is required";
        if (string.IsNullOrEmpty(r.Password) || r.Password.Length < 8)
            return "Password must be at least 8 characters";
        if (r.Password.Length > 72)
            return "Password must be at most 72 characters"; // bcrypt only uses the first 72 bytes
        if (string.IsNullOrWhiteSpace(r.FullName) || r.FullName.Trim().Length > 150)
            return "Full name is required (max 150 characters)";
        return null;
    }

    public static string? Login(LoginRequest r) =>
        string.IsNullOrWhiteSpace(r.Email) || string.IsNullOrEmpty(r.Password)
            ? "Email and password are required"
            : null;
}
