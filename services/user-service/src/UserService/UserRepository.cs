using Dapper;
using MySqlConnector;

namespace UserService;

/// <summary>
/// All SQL for the users table lives here. Dapper runs plain SQL and maps
/// rows to C# objects; the @Name placeholders are parameters (no SQL injection).
/// </summary>
public sealed class UserRepository
{
    private readonly string _connectionString;

    static UserRepository()
    {
        // Map snake_case columns (full_name) to PascalCase properties (FullName).
        DefaultTypeMap.MatchNamesWithUnderscores = true;
    }

    public UserRepository(string connectionString) => _connectionString = connectionString;

    // A row as stored in MySQL. Types match the columns exactly (INT UNSIGNED = uint).
    private sealed class UserRow
    {
        public uint Id { get; set; }
        public string Email { get; set; } = "";
        public string PasswordHash { get; set; } = "";
        public string FullName { get; set; } = "";
        public string Role { get; set; } = "";

        public UserDto ToDto() => new((int)Id, Email, FullName, Role);
    }

    public async Task<bool> PingAsync()
    {
        try
        {
            await using var conn = new MySqlConnection(_connectionString);
            await conn.ExecuteScalarAsync<int>("SELECT 1");
            return true;
        }
        catch (MySqlException)
        {
            return false;
        }
    }

    /// <returns>The user and their password hash, or null if no such email.</returns>
    public async Task<(UserDto User, string PasswordHash)?> FindByEmailAsync(string email)
    {
        await using var conn = new MySqlConnection(_connectionString);
        var row = await conn.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT id, email, password_hash, full_name, role FROM users WHERE email = @email",
            new { email });
        return row is null ? null : (row.ToDto(), row.PasswordHash);
    }

    public async Task<UserDto?> FindByIdAsync(int id)
    {
        await using var conn = new MySqlConnection(_connectionString);
        var row = await conn.QuerySingleOrDefaultAsync<UserRow>(
            "SELECT id, email, password_hash, full_name, role FROM users WHERE id = @id",
            new { id });
        return row?.ToDto();
    }

    /// <returns>The new user, or null if the email is already taken.</returns>
    public async Task<UserDto?> CreateAsync(string email, string passwordHash, string fullName)
    {
        await using var conn = new MySqlConnection(_connectionString);
        try
        {
            var id = await conn.ExecuteScalarAsync<ulong>(
                """
                INSERT INTO users (email, password_hash, full_name) VALUES (@email, @passwordHash, @fullName);
                SELECT LAST_INSERT_ID();
                """,
                new { email, passwordHash, fullName });
            return new UserDto((int)id, email, fullName, "customer");
        }
        catch (MySqlException ex) when (ex.ErrorCode == MySqlErrorCode.DuplicateKeyEntry)
        {
            // Two sign-ups with the same email at the same moment: the UNIQUE
            // index on email stops the second one.
            return null;
        }
    }
}
