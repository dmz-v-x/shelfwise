// Tests that run WITHOUT a database, so CI can run them anywhere.
// Run with: npm test   (uses Node's built-in test runner, no extra packages)
process.env.INTERNAL_API_TOKEN = 'test-token';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server;
let base;

before(async () => {
  server = app.listen(0); // port 0 = pick any free port
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await require('../src/db').end();
});

test('GET /health returns ok without touching the database', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { status: 'ok' });
});

test('GET /api/books/:id rejects ids that are not numbers', async () => {
  for (const bad of ['abc', '5abc', '0', '-3']) {
    const res = await fetch(`${base}/api/books/${bad}`);
    assert.strictEqual(res.status, 400, `expected 400 for id "${bad}"`);
  }
});

test('GET /api/books?ids= rejects an empty id list', async () => {
  const res = await fetch(`${base}/api/books?ids=x,y`);
  assert.strictEqual(res.status, 400);
});

test('internal endpoints need the service token', async () => {
  const body = JSON.stringify({ items: [{ bookId: 1, quantity: 1 }] });
  const headers = { 'Content-Type': 'application/json' };

  const noToken = await fetch(`${base}/api/internal/stock/reserve`, { method: 'POST', headers, body });
  assert.strictEqual(noToken.status, 401);

  const wrong = await fetch(`${base}/api/internal/stock/reserve`, {
    method: 'POST',
    headers: { ...headers, 'X-Internal-Token': 'wrong-token' },
    body,
  });
  assert.strictEqual(wrong.status, 401);
});

test('reserve validates the request body before using the database', async () => {
  const res = await fetch(`${base}/api/internal/stock/reserve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Internal-Token': 'test-token' },
    body: JSON.stringify({ items: [{ bookId: 1, quantity: 0 }] }),
  });
  assert.strictEqual(res.status, 400);
});

test('unknown routes return 404 JSON', async () => {
  const res = await fetch(`${base}/nope`);
  assert.strictEqual(res.status, 404);
  assert.ok((await res.json()).error);
});
