// Internal endpoints: only other ShelfWise services may call these, never
// the browser. Callers must send the shared secret in the
// `X-Internal-Token` header. (In Project 17 a service mesh with mTLS can
// replace this shared token.)
const express = require('express');
const crypto = require('crypto');
const pool = require('../db');
const config = require('../config');

const router = express.Router();

// Compare secrets in constant time so response timing doesn't leak them.
function tokenMatches(given) {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(config.internalToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

router.use((req, res, next) => {
  if (!config.internalToken || !tokenMatches(req.get('X-Internal-Token'))) {
    return res.status(401).json({ error: 'Internal endpoint: missing or invalid service token' });
  }
  next();
});

// Validate [{ bookId, quantity }] and merge duplicates: [{1,2},{1,1}] -> {1: 3}
function parseItems(body) {
  if (!body || !Array.isArray(body.items) || body.items.length === 0) return null;
  const totals = new Map();
  for (const item of body.items) {
    const bookId = Number(item && item.bookId);
    const quantity = Number(item && item.quantity);
    if (!Number.isInteger(bookId) || bookId < 1 || !Number.isInteger(quantity) || quantity < 1) {
      return null;
    }
    totals.set(bookId, (totals.get(bookId) || 0) + quantity);
  }
  return totals;
}

// POST /api/internal/stock/reserve  { items: [{ bookId, quantity }] }
// Takes stock for ALL items or for none (a transaction). Returns the
// current title and price of each book, so the order-service never has
// to trust a price sent by the browser.
router.post('/stock/reserve', async (req, res, next) => {
  const items = parseItems(req.body);
  if (!items) return res.status(400).json({ error: 'items must be a non-empty list of { bookId, quantity }' });

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const reserved = [];
    for (const [bookId, quantity] of items) {
      // The `stock >= ?` condition makes this safe when two people buy the
      // last copy at the same moment: only one UPDATE can succeed.
      const [result] = await conn.query(
        'UPDATE books SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [quantity, bookId, quantity]
      );
      if (result.affectedRows === 0) {
        await conn.rollback();
        const [[book]] = await conn.query('SELECT title, stock FROM books WHERE id = ?', [bookId]);
        if (!book) return res.status(404).json({ error: `Book ${bookId} not found`, bookId });
        return res.status(409).json({
          error: `Not enough stock for "${book.title}" (only ${book.stock} left)`,
          bookId,
          available: book.stock,
        });
      }
      const [[book]] = await conn.query('SELECT title, price FROM books WHERE id = ?', [bookId]);
      reserved.push({ bookId, title: book.title, price: book.price, quantity });
    }
    await conn.commit();
    res.json({ items: reserved });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    next(err);
  } finally {
    if (conn) conn.release();
  }
});

// POST /api/internal/stock/release  { items: [{ bookId, quantity }] }
// Gives stock back. The order-service calls this if saving the order
// fails after stock was reserved (a "compensating action").
router.post('/stock/release', async (req, res, next) => {
  const items = parseItems(req.body);
  if (!items) return res.status(400).json({ error: 'items must be a non-empty list of { bookId, quantity }' });
  try {
    for (const [bookId, quantity] of items) {
      await pool.query('UPDATE books SET stock = stock + ? WHERE id = ?', [quantity, bookId]);
    }
    res.json({ released: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
