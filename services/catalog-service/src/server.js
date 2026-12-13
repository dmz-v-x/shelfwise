const app = require('./app');
const config = require('./config');
const pool = require('./db');

const server = app.listen(config.port, () => {
  console.log(`catalog-service listening on port ${config.port}`);
});

// Graceful shutdown: when Docker/Kubernetes stops the app it sends SIGTERM.
// We stop accepting new requests, let in-flight ones finish, close the
// database pool, then exit. Without this, users can get cut-off requests.
function shutdown(signal) {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref(); // force-quit if stuck
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
