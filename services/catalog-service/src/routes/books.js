const express = require('express');
const pool = require('../db');

const router = express.Router();

// The columns the API returns. Joining authors gives the author's name.
const BOOK_COLUMNS = `
  b.id, b.title, b.genre, b.description, b.price, b.stock, b.published_year AS publishedYear,
  b.cover_image AS coverImage,
  a.id AS authorId, a.name AS authorName
`;

// GET /api/books?search=holmes&genre=Mystery&page=1&limit=12
// GET /api/books?ids=3,7,9   (fetch specific books, e.g. for recommendations)
router.get('/books', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;

    // Build the WHERE clause from optional filters.
    // The values go in `params` and MySQL fills in each `?`. Never paste
    // user input into SQL text: that is how SQL injection happens.
    const where = [];
    const params = [];
    if (req.query.ids) {
      const ids = String(req.query.ids)
        .split(',')
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, 50);
      if (ids.length === 0) {
        return res.status(400).json({ error: 'ids must be a comma-separated list of numbers' });
      }
      where.push(`b.id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }
    if (req.query.genre) {
      where.push('b.genre = ?');
      params.push(req.query.genre);
    }
    if (req.query.search) {
      where.push('(b.title LIKE ? OR a.name LIKE ? OR b.description LIKE ?)');
      const term = `%${req.query.search}%`;
      params.push(term, term, term);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT ${BOOK_COLUMNS}
         FROM books b JOIN authors a ON a.id = b.author_id
         ${whereSql}
         ORDER BY b.title
         LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM books b JOIN authors a ON a.id = b.author_id ${whereSql}`,
      params
    );

    res.json({ data: rows, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err); // hand the error to the error handler in app.js
  }
});

// GET /api/books/:id
router.get('/books/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id); // Number('5abc') is NaN, so junk ids are rejected
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Book id must be a positive number' });
    }
    const [rows] = await pool.query(
      `SELECT ${BOOK_COLUMNS} FROM books b JOIN authors a ON a.id = b.author_id WHERE b.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/genres -> ["Adventure", "Fantasy", ...]
router.get('/genres', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT DISTINCT genre FROM books ORDER BY genre');
    res.json(rows.map((r) => r.genre));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
