const express = require('express');
const cors = require('cors');
const config = require('./config');
const pool = require('./db');
const booksRouter = require('./routes/books');
const internalRouter = require('./routes/internal');

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Log one line per request: method, path, status, time taken.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// --- Health checks (Kubernetes will call these in Project 12) ---
// /health = "is the process alive?" It doesn't touch the database.
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// /ready = "can I serve traffic?" It checks the database too.
app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'not ready', reason: 'database unreachable' });
  }
});

app.use('/api/internal', internalRouter);
app.use('/api', booksRouter);

// Unknown route
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Any error thrown in a route ends up here. Log the details for us,
// but don't send internal details (SQL, stack traces) to the browser.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
