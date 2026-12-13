const mysql = require('mysql2/promise');
const config = require('./config');

// A pool keeps a few connections open and reuses them, instead of
// opening a new connection for every request (which is slow).
const pool = mysql.createPool({
  ...config.db,
  connectionLimit: 10,
  waitForConnections: true,
  decimalNumbers: true, // return DECIMAL columns (price) as numbers, not strings
  // MySQL 8 logs users in with "caching_sha2_password", which needs an
  // encrypted (TLS) connection the first time a user connects. MySQL 8 turns
  // TLS on by default with a self-signed certificate, so we encrypt but don't
  // verify the certificate (what the Java/.NET/Python drivers do by default).
  // With AWS RDS in Project 07 you can verify against RDS's CA certificate.
  // Set DB_SSL=false only for a MySQL server that has TLS switched off.
  ssl: config.db.ssl ? { rejectUnauthorized: false } : undefined,
});

module.exports = pool;
