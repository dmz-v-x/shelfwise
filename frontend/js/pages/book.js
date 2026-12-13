import { api } from '../api.js';
import { getSession } from '../session.js';
import { addToCart, MAX_QUANTITY } from '../cart.js';
import { el, cover, money, stars, bookCard, queryParam, toast, renderHeader } from '../ui.js';

renderHeader();

const bookId = Number(queryParam('id'));
const statusEl = document.getElementById('status');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function renderBook(book) {
  document.title = `${book.title} · ShelfWise`;
  const qty = el('select', { 'aria-label': 'Quantity' },
    ...Array.from({ length: MAX_QUANTITY }, (_, i) => new Option(String(i + 1), String(i + 1))));
  const inStock = book.stock > 0;

  document.getElementById('book').replaceChildren(
    cover(book, 'large'),
    el('div', { class: 'book-detail-info' },
      el('span', { class: 'genre-tag' }, book.genre),
      el('h1', {}, book.title),
      el('p', { class: 'book-author' }, `by ${book.authorName}${book.publishedYear ? ` · ${book.publishedYear}` : ''}`),
      el('p', {}, book.description || ''),
      el('p', { class: 'price big' }, money(book.price)),
      el('p', { class: inStock ? 'badge' : 'badge out' }, inStock ? `${book.stock} in stock` : 'Sold out'),
      inStock
        ? el('div', { class: 'buy-row' }, qty,
            el('button', {
              class: 'btn',
              onclick: () => { addToCart(book.id, Number(qty.value)); toast(`Added ${qty.value} × "${book.title}" to your cart`); },
            }, 'Add to cart'))
        : null));
}

async function loadReviews() {
  const list = document.getElementById('reviews');
  const summary = document.getElementById('review-summary');
  try {
    const data = await api('review', `/books/${bookId}/reviews`);
    summary.replaceChildren(data.reviewCount
      ? el('span', {}, el('span', { class: 'stars' }, stars(data.averageRating)),
          ` ${data.averageRating} out of 5 · ${data.reviewCount} review(s)`)
      : 'No reviews yet. Be the first!');
    list.replaceChildren(...data.reviews.map((r) =>
      el('article', { class: 'review' },
        el('div', { class: 'review-head' },
          el('span', { class: 'stars' }, stars(r.rating)),
          el('strong', {}, r.userName),
          el('span', { class: 'muted' }, new Date(r.createdAt).toLocaleDateString())),
        r.comment ? el('p', {}, r.comment) : null)));
    return data;
  } catch (err) {
    summary.replaceChildren(el('span', { class: 'error' }, `Reviews unavailable: ${err.message}`));
    return null;
  }
}

function renderReviewForm() {
  const box = document.getElementById('review-form');
  if (!getSession()) {
    box.replaceChildren(el('p', {}, el('a', { href: `login.html?next=${encodeURIComponent(`book.html?id=${bookId}`)}` }, 'Sign in'), ' to write a review.'));
    return;
  }
  const rating = el('select', { name: 'rating', required: true },
    new Option('Choose a rating', ''),
    ...[5, 4, 3, 2, 1].map((n) => new Option(`${'★'.repeat(n)} (${n})`, String(n))));
  const comment = el('textarea', { name: 'comment', rows: '3', maxlength: '2000', placeholder: 'What did you think? (optional)' });
  const form = el('form', { class: 'form review-form' },
    el('label', {}, 'Your rating ', rating),
    el('label', {}, 'Your review ', comment),
    el('button', { type: 'submit', class: 'btn' }, 'Post review'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('review', `/books/${bookId}/reviews`, {
        method: 'POST',
        auth: true,
        body: { rating: Number(rating.value), comment: comment.value.trim() || null },
      });
      form.reset();
      toast('Thanks for your review!');
      loadReviews();
    } catch (err) {
      toast(err.message, true);
    }
  });
  box.replaceChildren(form);
}

async function loadRecommendations() {
  const box = document.getElementById('recommendations');
  try {
    const recs = await api('review', `/recommendations?bookId=${bookId}&limit=4`);
    if (recs.length === 0) {
      box.replaceChildren(el('p', { class: 'muted' }, 'No recommendations yet: they appear once readers leave reviews.'));
      return;
    }
    // review-service only knows ids; catalog-service knows the book details.
    const books = await api('catalog', `/books?ids=${recs.map((r) => r.bookId).join(',')}&limit=12`);
    const byId = new Map(books.data.map((b) => [b.id, b]));
    box.replaceChildren(...recs
      .filter((r) => byId.has(r.bookId))
      .map((r) => bookCard(byId.get(r.bookId), { averageRating: r.averageRating })));
  } catch {
    box.replaceChildren(el('p', { class: 'muted' }, 'Recommendations are unavailable right now.'));
  }
}

async function main() {
  if (!Number.isInteger(bookId) || bookId < 1) {
    setStatus('No book selected.', true);
    return;
  }
  try {
    renderBook(await api('catalog', `/books/${bookId}`));
    setStatus('');
  } catch (err) {
    setStatus(err.status === 404 ? 'Book not found.' : err.message, true);
    return;
  }
  renderReviewForm();
  loadReviews();
  loadRecommendations();
}

main();
