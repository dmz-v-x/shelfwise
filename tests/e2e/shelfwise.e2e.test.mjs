// =====================================================================
// ShelfWise end-to-end test: checks the WHOLE running system from the
// outside, the way a browser (or a CI pipeline after a deploy) would.
//
// Needs: all four services + the frontend running, database seeded.
// Run (from 01-shelfwise-app):   node --test tests/e2e/
//
// Point it at another environment with env vars, e.g. after a deploy:
//   $env:FRONTEND_URL="https://staging.example.com"; node --test tests/e2e/
//
// Safe to re-run: every run signs up brand-new users, and stock checks
// compare "before" and "after" instead of assuming fixed numbers.
// =====================================================================
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';

const URLS = {
  frontend: process.env.FRONTEND_URL || 'http://localhost:8080',
  catalog: process.env.CATALOG_URL || 'http://localhost:8081',
  user: process.env.USER_URL || 'http://localhost:8082',
  order: process.env.ORDER_URL || 'http://localhost:8083',
  review: process.env.REVIEW_URL || 'http://localhost:8084',
};
const ORIGIN = process.env.FRONTEND_ORIGIN || URLS.frontend;
const RUN = Date.now().toString(36); // makes emails unique per run

// Small HTTP helper: returns { status, body, headers }.
async function call(service, path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(URLS[service] + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body: json ?? text, headers: res.headers };
}

const getBook = async (id) => (await call('catalog', `/api/books/${id}`)).body;

async function signUp(name) {
  const email = `${name.toLowerCase()}.${RUN}@e2e.test`;
  const res = await call('user', '/api/auth/register', {
    method: 'POST',
    body: { email, password: 'e2e-password-123', fullName: `${name} Tester` },
  });
  assert.equal(res.status, 201, `sign-up failed: ${JSON.stringify(res.body)}`);
  return { email, token: res.body.token, user: res.body.user };
}

// ---------------------------------------------------------------------
describe('1. Every service is up', () => {
  for (const service of ['catalog', 'user', 'order', 'review']) {
    test(`${service}: /health and /ready`, async () => {
      assert.deepEqual((await call(service, '/health')).body, { status: 'ok' });
      const ready = await call(service, '/ready');
      assert.equal(ready.status, 200, `${service} is not ready: ${JSON.stringify(ready.body)}`);
    });
  }

  test('frontend: every page and script is served', async () => {
    for (const path of ['/index.html', '/book.html', '/cart.html', '/orders.html', '/login.html',
      '/css/styles.css', '/js/config.js', '/js/ui.js', '/js/api.js', '/js/pages/store.js']) {
      assert.equal((await call('frontend', path)).status, 200, `${path} missing`);
    }
  });
});

// ---------------------------------------------------------------------
describe('2. Catalog (Node.js)', () => {
  test('lists, searches, filters and pages books', async () => {
    const all = await call('catalog', '/api/books?limit=50');
    assert.equal(all.status, 200);
    assert.ok(all.body.total >= 13, 'seed data missing: run database/03-seed-catalog.sql');

    const search = await call('catalog', '/api/books?search=holmes');
    assert.ok(search.body.data.length >= 2, 'searching descriptions should find the Sherlock books');

    const fantasy = await call('catalog', '/api/books?genre=Fantasy');
    assert.ok(fantasy.body.data.every((b) => b.genre === 'Fantasy'));

    const page2 = await call('catalog', '/api/books?limit=5&page=2');
    assert.equal(page2.body.data.length, 5);
    assert.equal(page2.body.page, 2);

    const byIds = await call('catalog', '/api/books?ids=1,3');
    assert.deepEqual(byIds.body.data.map((b) => b.id).sort(), [1, 3]);
  });

  test('every book has a cover image that the frontend actually serves', async () => {
    const { body } = await call('catalog', '/api/books?limit=50');
    for (const book of body.data) {
      assert.ok(book.coverImage, `"${book.title}" has no coverImage`);
      const img = await call('frontend', `/images/covers/${encodeURIComponent(book.coverImage)}`);
      assert.equal(img.status, 200, `cover file missing for "${book.title}": ${book.coverImage}`);
      assert.match(img.headers.get('content-type') || '', /^image\//);
      // the generated art is the fallback, so it must exist too
      const svg = book.coverImage.replace(/\.[a-z]+$/i, '.svg');
      assert.equal((await call('frontend', `/images/covers/${encodeURIComponent(svg)}`)).status, 200,
        `fallback art missing for "${book.title}": ${svg}`);
    }
  });

  test('rejects bad input with clear errors', async () => {
    assert.equal((await call('catalog', '/api/books/abc')).status, 400);
    assert.equal((await call('catalog', '/api/books/999999')).status, 404);
    assert.equal((await call('catalog', '/api/books?ids=x')).status, 400);
  });

  test('internal stock API refuses callers without the service token', async () => {
    const res = await call('catalog', '/api/internal/stock/reserve', {
      method: 'POST', body: { items: [{ bookId: 1, quantity: 1 }] },
    });
    assert.equal(res.status, 401);
  });

  test('SQL injection attempts are treated as plain text', async () => {
    const res = await call('catalog', `/api/books?search=${encodeURIComponent("' OR 1=1 --")}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 0);
  });
});

// ---------------------------------------------------------------------
describe('3. Users (.NET)', () => {
  let ada;
  before(async () => { ada = await signUp('Ada'); });

  test('sign-up returns a token and the user, never the password', async () => {
    assert.match(ada.token, /^[\w-]+\.[\w-]+\.[\w-]+$/, 'token should be a JWT (three dot-separated parts)');
    assert.equal(ada.user.email, ada.email);
    assert.equal(ada.user.role, 'customer');
    assert.equal(JSON.stringify(ada.user).includes('password'), false);
  });

  test('the same email cannot sign up twice (any capitalisation)', async () => {
    const res = await call('user', '/api/auth/register', {
      method: 'POST', body: { email: ada.email.toUpperCase(), password: 'another-pass-1', fullName: 'Copy' },
    });
    assert.equal(res.status, 409);
  });

  test('invalid sign-ups are rejected', async () => {
    const res = await call('user', '/api/auth/register', {
      method: 'POST', body: { email: 'not-an-email', password: 'x', fullName: '' },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.error);
  });

  test('login: right password works, wrong password and unknown email give the same 401', async () => {
    const ok = await call('user', '/api/auth/login', { method: 'POST', body: { email: ada.email, password: 'e2e-password-123' } });
    assert.equal(ok.status, 200);
    const wrong = await call('user', '/api/auth/login', { method: 'POST', body: { email: ada.email, password: 'wrong-pass-1' } });
    const unknown = await call('user', '/api/auth/login', { method: 'POST', body: { email: `nobody.${RUN}@e2e.test`, password: 'wrong-pass-1' } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error, "messages must not reveal which emails exist");
  });

  test('/me needs a valid token', async () => {
    assert.equal((await call('user', '/api/users/me', { token: ada.token })).body.email, ada.email);
    assert.equal((await call('user', '/api/users/me')).status, 401);
    assert.equal((await call('user', '/api/users/me', { token: ada.token + 'x' })).status, 401);
  });
});

// ---------------------------------------------------------------------
describe('4. Orders (Java) working with the catalog', () => {
  let buyer;
  let other;
  let inStock;
  let soldOut;
  before(async () => {
    buyer = await signUp('Buyer');
    other = await signUp('Other');
    const { body } = await call('catalog', '/api/books?limit=50');
    inStock = body.data.filter((b) => b.stock >= 3).slice(0, 2);
    soldOut = body.data.find((b) => b.stock === 0);
    assert.equal(inStock.length, 2, 'need two books with stock >= 3 (re-run 03-seed-catalog.sql to restock)');
  });

  test('checkout: stock goes down, total uses catalog prices, order is saved', async () => {
    const [a, b] = inStock;
    const res = await call('order', '/api/orders', {
      method: 'POST',
      token: buyer.token,
      // the same book twice: the catalog must merge the lines
      body: { items: [{ bookId: a.id, quantity: 1 }, { bookId: b.id, quantity: 2 }, { bookId: a.id, quantity: 1 }] },
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.status, 'PAID');
    const expected = Math.round((a.price * 2 + b.price * 2) * 100) / 100;
    assert.equal(res.body.total, expected);
    assert.equal((await getBook(a.id)).stock, a.stock - 2);
    assert.equal((await getBook(b.id)).stock, b.stock - 2);

    const ageSeconds = (Date.now() - Date.parse(res.body.createdAt)) / 1000;
    assert.ok(Math.abs(ageSeconds) < 120, `order time is off by ${ageSeconds}s (time zone bug?)`);

    const list = await call('order', '/api/orders', { token: buyer.token });
    assert.equal(list.body[0].id, res.body.id, 'newest order should be listed first');
  });

  test('an order with one sold-out book fails completely (all or nothing)', async (t) => {
    // Decide inside the test: `soldOut` is only known after before() has run.
    if (!soldOut) return t.skip('no sold-out book in the catalog');
    const [a] = inStock;
    const before = (await getBook(a.id)).stock;
    const res = await call('order', '/api/orders', {
      method: 'POST', token: buyer.token,
      body: { items: [{ bookId: a.id, quantity: 1 }, { bookId: soldOut.id, quantity: 1 }] },
    });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /Not enough stock/);
    assert.equal((await getBook(a.id)).stock, before, 'stock of the other book must be untouched');
  });

  test('bad orders are rejected', async () => {
    const post = (body, token = buyer.token) => call('order', '/api/orders', { method: 'POST', token, body });
    assert.equal((await post({ items: [] })).status, 400);
    assert.equal((await post({ items: [{ bookId: 1, quantity: 11 }] })).status, 400);
    assert.equal((await post({ items: [{ bookId: 999999, quantity: 1 }] })).status, 404);
    assert.equal((await post('{not json')).status, 400);
    assert.equal((await post({ items: [{ bookId: 1, quantity: 1 }] }, null)).status, 401);
  });

  test("users can't see each other's orders", async () => {
    const mine = await call('order', '/api/orders', { token: buyer.token });
    const theirs = await call('order', `/api/orders/${mine.body[0].id}`, { token: other.token });
    assert.equal(theirs.status, 404);
    assert.deepEqual((await call('order', '/api/orders', { token: other.token })).body, []);
  });
});

// ---------------------------------------------------------------------
describe('5. Reviews and recommendations (Python)', () => {
  let r1;
  let r2;
  let bookA;
  let bookB;
  before(async () => {
    r1 = await signUp('ReviewerOne');
    r2 = await signUp('ReviewerTwo');
    const { body } = await call('catalog', '/api/books?limit=50');
    [bookA, bookB] = [body.data[0], body.data[1]];
  });

  test('a signed-in reader can review a book once', async () => {
    const post = (token, bookId, body) => call('review', `/api/books/${bookId}/reviews`, { method: 'POST', token, body });
    const res = await post(r1.token, bookA.id, { rating: 5, comment: '<b>Loved it</b>' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.userName, 'ReviewerOne Tester');
    assert.equal(res.body.comment, '<b>Loved it</b>', 'stored as plain text; the frontend renders it as text');
    assert.equal((await post(r1.token, bookA.id, { rating: 1 })).status, 409);
    assert.equal((await post(r1.token, bookA.id, { rating: 6 })).status, 400);
    assert.equal((await post(r1.token, 999999, { rating: 3 })).status, 404);
    assert.equal((await post(null, bookA.id, { rating: 3 })).status, 401);
  });

  test('ratings and review lists include the new reviews', async () => {
    await call('review', `/api/books/${bookB.id}/reviews`, { method: 'POST', token: r1.token, body: { rating: 5 } });
    await call('review', `/api/books/${bookA.id}/reviews`, { method: 'POST', token: r2.token, body: { rating: 4 } });

    const list = await call('review', `/api/books/${bookA.id}/reviews`);
    assert.ok(list.body.reviewCount >= 2);
    assert.ok(list.body.reviews.some((r) => r.userName === 'ReviewerTwo Tester'));

    const ratings = await call('review', `/api/ratings?bookIds=${bookA.id},${bookB.id}`);
    assert.ok(ratings.body[bookA.id].averageRating >= 1);
    assert.ok(ratings.body[bookB.id].reviewCount >= 1);
  });

  test('"readers who liked A also liked B"', async () => {
    const recs = await call('review', `/api/recommendations?bookId=${bookA.id}&limit=12`);
    assert.equal(recs.status, 200);
    const ids = recs.body.map((r) => r.bookId);
    assert.ok(ids.includes(bookB.id), 'ReviewerOne loved both A and B, so B should be recommended for A');
    assert.ok(!ids.includes(bookA.id), 'a book should never recommend itself');
  });
});

// ---------------------------------------------------------------------
describe('6. Security plumbing between browser and services', () => {
  for (const service of ['catalog', 'user', 'order', 'review']) {
    test(`${service}: allows the frontend origin (CORS)`, async () => {
      const res = await call(service, '/api/books', {
        method: 'OPTIONS',
        headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
      });
      assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
    });
  }

  test('a token from user-service is accepted by order- and review-service (shared JWT_SECRET)', async () => {
    const u = await signUp('Shared');
    assert.equal((await call('order', '/api/orders', { token: u.token })).status, 200);
    const review = await call('review', '/api/books/1/reviews', { method: 'POST', token: u.token, body: { rating: 3 } });
    assert.notEqual(review.status, 401);
  });
});
