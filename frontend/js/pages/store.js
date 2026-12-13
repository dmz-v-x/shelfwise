import { api } from '../api.js';
import { el, bookCard, renderHeader } from '../ui.js';

renderHeader();

const grid = document.getElementById('book-grid');
const statusEl = document.getElementById('status');
const form = document.getElementById('filters');
const searchInput = document.getElementById('search');
const genreSelect = document.getElementById('genre');
const pagination = document.getElementById('pagination');

// 10 per page = two full rows of 5 cards (see .book-grid in styles.css)
const PAGE_SIZE = 10;
const state = { page: 1, search: '', genre: '' };

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

function renderPagination(page, totalPages) {
  pagination.replaceChildren();
  if (totalPages <= 1) return;
  pagination.append(
    el('button', { class: 'btn', disabled: page <= 1, onclick: () => { state.page--; loadBooks(true); } }, '← Prev'),
    el('span', { class: 'muted page-label' }, `Page ${page} of ${totalPages}`),
    el('button', { class: 'btn', disabled: page >= totalPages, onclick: () => { state.page++; loadBooks(true); } }, 'Next →'));
}

async function loadGenres() {
  try {
    const genres = await api('catalog', '/genres');
    for (const g of genres) genreSelect.append(new Option(g, g));
  } catch {
    // Not fatal: the book list shows the error.
  }
}

// Ratings come from a DIFFERENT service. If review-service is down, the
// store still works, just without stars. (Graceful degradation.)
async function loadRatings(books) {
  if (books.length === 0) return {};
  try {
    return await api('review', `/ratings?bookIds=${books.map((b) => b.id).join(',')}`);
  } catch {
    return {};
  }
}

async function loadBooks(scrollUp = false) {
  setStatus('Loading books…');
  const params = new URLSearchParams({ page: state.page, limit: PAGE_SIZE });
  if (state.search) params.set('search', state.search);
  if (state.genre) params.set('genre', state.genre);

  try {
    const result = await api('catalog', `/books?${params}`);
    const ratings = await loadRatings(result.data);
    grid.replaceChildren(...result.data.map((b) => bookCard(b, ratings[b.id])));
    setStatus(result.total === 0 ? 'No books match your search.' : `${result.total} book(s) found`);
    renderPagination(result.page, result.totalPages);
    if (scrollUp) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    grid.replaceChildren();
    pagination.replaceChildren();
    setStatus(err.message, true);
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  state.search = searchInput.value.trim();
  state.genre = genreSelect.value;
  state.page = 1;
  loadBooks();
});
genreSelect.addEventListener('change', () => form.requestSubmit());

loadGenres();
loadBooks();
