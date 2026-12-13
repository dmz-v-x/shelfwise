import { getSession, clearSession } from './session.js';
import { cartCount, addToCart } from './cart.js';
import { IMAGES_BASE } from './config.js';

// el('a', { href: 'x.html', class: 'link' }, 'Text', childNode)
// Builds DOM nodes. Strings become TEXT, never HTML, so data from the API
// can't inject markup or scripts (XSS-safe by construction).
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const money = (n) => `$${Number(n).toFixed(2)}`;

export function stars(average) {
  const full = Math.round(average || 0);
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}

// Each book gets a stable colour from its title (we have no cover images).
export function coverColor(title) {
  let hash = 0;
  for (const ch of title) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(160deg, hsl(${hash} 45% 42%), hsl(${(hash + 40) % 360} 50% 28%))`;
}

// The book's cover image, with two fallbacks so a missing file never breaks
// the page:
//   1. the real cover photo     e.g. dracula.jpg
//   2. our generated cover art  e.g. dracula.svg  (same name, .svg)
//   3. a coloured tile with the title
export function cover(book, size = '') {
  const tile = () =>
    el('div', { class: `cover ${size}`, style: { background: coverColor(book.title) } }, book.title);
  if (!book.coverImage) return tile();

  const sources = [book.coverImage];
  const svg = book.coverImage.replace(/\.[a-z]+$/i, '.svg');
  if (svg !== book.coverImage) sources.push(svg);

  const img = el('img', {
    class: `cover-img ${size}`,
    src: IMAGES_BASE + encodeURIComponent(sources.shift()),
    alt: `Cover of ${book.title}`,
    loading: 'lazy', // only download images as they scroll into view
    width: '400',
    height: '600',
  });
  img.addEventListener('error', () => {
    const next = sources.shift();
    if (next) img.src = IMAGES_BASE + encodeURIComponent(next);
    else img.replaceWith(tile());
  });
  return img;
}

export function queryParam(name) {
  return new URLSearchParams(location.search).get(name);
}

// A short message at the bottom of the screen.
export function toast(message, isError = false) {
  const node = el('div', { class: `toast${isError ? ' error' : ''}`, role: 'status' }, message);
  document.body.append(node);
  setTimeout(() => node.remove(), 3000);
}

// A book tile used on the store page and in recommendations.
export function bookCard(book, rating) {
  const inStock = book.stock > 0;
  return el('article', { class: 'book-card' },
    el('a', { href: `book.html?id=${book.id}`, class: 'card-link', 'aria-label': book.title }, cover(book)),
    el('div', { class: 'book-info' },
      el('span', { class: 'genre-tag' }, `${book.genre}${book.publishedYear ? ` · ${book.publishedYear}` : ''}`),
      el('h3', { class: 'book-title', title: book.title }, el('a', { href: `book.html?id=${book.id}` }, book.title)),
      el('p', { class: 'book-author', title: book.authorName }, book.authorName),
      rating
        ? el('p', { class: 'rating', title: `${rating.averageRating} out of 5` },
            el('span', { class: 'stars' }, stars(rating.averageRating)),
            rating.reviewCount != null ? ` (${rating.reviewCount})` : ` ${rating.averageRating}`)
        : el('p', { class: 'rating muted' }, 'No reviews yet'),
      el('div', { class: 'book-meta' },
        el('span', { class: 'price' }, money(book.price)),
        el('button', {
          class: 'btn btn-small',
          disabled: !inStock,
          onclick: () => { addToCart(book.id); toast(`Added "${book.title}" to your cart`); },
        }, inStock ? 'Add to cart' : 'Sold out'))));
}

// The header is the same on every page, so JS builds it.
export function renderHeader() {
  const header = document.getElementById('site-header');
  const session = getSession();
  const page = location.pathname.split('/').pop() || 'index.html';
  const link = (href, text) =>
    el('a', { href, class: `nav-item${page === href ? ' active' : ''}` }, text);

  const nav = el('nav', { class: 'nav' },
    link('index.html', 'Store'),
    session ? link('orders.html', 'My orders') : null,
    link('cart.html', `Cart (${cartCount()})`),
    session
      ? [
          el('span', { class: 'nav-item muted' }, `Hi, ${session.user.fullName.split(' ')[0]}`),
          el('button', {
            class: 'btn btn-link',
            onclick: () => { clearSession(); location.href = 'index.html'; },
          }, 'Sign out'),
        ]
      : link('login.html', 'Sign in'));

  header.replaceChildren(el('a', { href: 'index.html', class: 'logo' }, 'Shelf', el('span', {}, 'Wise')), nav);
}

window.addEventListener('cart:changed', renderHeader);
