"""All settings come from environment variables (same names as the other services).

For local development, values are also read from a .env file. Real environment
variables (Docker, Kubernetes) win over the file.
"""
import os

from dotenv import load_dotenv

load_dotenv()  # does NOT override variables that are already set

PORT = int(os.getenv("PORT", "8084"))
CORS_ORIGIN = os.getenv("CORS_ORIGIN", "http://localhost:8080")
CATALOG_URL = os.getenv("CATALOG_URL", "http://localhost:8081").rstrip("/")
JWT_SECRET = os.getenv("JWT_SECRET", "")

DB = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "3306")),
    "user": os.getenv("DB_USER", "review_svc"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "review_db"),
}

# Must match what user-service puts in its tokens.
JWT_ISSUER = "shelfwise-user-service"
JWT_AUDIENCE = "shelfwise"
