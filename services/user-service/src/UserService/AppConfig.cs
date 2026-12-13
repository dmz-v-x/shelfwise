using MySqlConnector;

namespace UserService;

/// <summary>
/// All settings come from environment variables (same names as the other
/// ShelfWise services), so the same build runs locally, in Docker and in
/// Kubernetes.
/// </summary>
public sealed record AppConfig(int Port, string ConnectionString, string JwtSecret, string CorsOrigin)
{
    public static AppConfig From(IConfiguration c)
    {
        var db = new MySqlConnectionStringBuilder
        {
            Server = c["DB_HOST"] ?? "localhost",
            Port = uint.Parse(c["DB_PORT"] ?? "3306"),
            UserID = c["DB_USER"] ?? "user_svc",
            Password = c["DB_PASSWORD"] ?? "",
            Database = c["DB_NAME"] ?? "user_db",
            Pooling = true,
            MaximumPoolSize = 10,
        };

        var secret = c["JWT_SECRET"];
        if (string.IsNullOrWhiteSpace(secret))
            throw new InvalidOperationException("JWT_SECRET is not set. Copy .env.example to .env.");

        return new AppConfig(
            Port: int.Parse(c["PORT"] ?? "8082"),
            ConnectionString: db.ConnectionString,
            JwtSecret: secret,
            CorsOrigin: c["CORS_ORIGIN"] ?? "http://localhost:8080");
    }
}

/// <summary>
/// Loads KEY=VALUE lines from a .env file into environment variables, the way
/// Node's --env-file does. Variables that are already set win, so real
/// environment variables (Docker, Kubernetes) override the file.
/// </summary>
public static class DotEnv
{
    /// <summary>
    /// Finds the nearest .env, looking in the current folder and then each
    /// parent folder. Needed because `dotnet run --project src\UserService`
    /// runs the app from src\UserService, while .env lives in the service
    /// folder two levels up.
    /// </summary>
    public static void LoadNearest(int maxLevels = 4)
    {
        var dir = new DirectoryInfo(Directory.GetCurrentDirectory());
        for (var level = 0; dir is not null && level <= maxLevels; level++, dir = dir.Parent)
        {
            var path = Path.Combine(dir.FullName, ".env");
            if (File.Exists(path))
            {
                Load(path);
                return;
            }
        }
    }

    public static void Load(string path)
    {
        if (!File.Exists(path)) return;
        foreach (var raw in File.ReadAllLines(path))
        {
            var line = raw.Trim();
            if (line.Length == 0 || line.StartsWith('#')) continue;
            var eq = line.IndexOf('=');
            if (eq <= 0) continue;
            var key = line[..eq].Trim();
            var value = line[(eq + 1)..].Trim();
            if (Environment.GetEnvironmentVariable(key) is null)
                Environment.SetEnvironmentVariable(key, value);
        }
    }
}
