// All settings come from environment variables, never hard-coded.
// This is the "12-factor app" rule: the same code runs on your laptop,
// in Docker, and in Kubernetes. Only the environment changes.

const config = {
  port: Number(process.env.PORT) || 8081,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:8080',
  // Shared secret other services send to call /api/internal/* (empty = internal API disabled)
  internalToken: process.env.INTERNAL_API_TOKEN || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'catalog_svc',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'catalog_db',
    ssl: process.env.DB_SSL !== 'false', // see db.js
  },
};

module.exports = config;
