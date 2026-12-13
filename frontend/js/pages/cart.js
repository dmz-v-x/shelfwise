import { api } from '../api.js';
import { getSession, redirectToLogin } from '../session.js';
import { getCart, setQuantity, removeFromCart, clearCart, MAX_QUANTITY } from '../cart.js';
import { el, money, cover, renderHeader } from '../ui.js';

renderHeader();

const box = document.getElementById('cart');
const statusEl = document.getElementById('status');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

async function render() {
  const items = getCart();
  if (items.length === 0) {
    box.replaceChildren(el('p', {}, 'Your cart is empty. ', el('a', { href: 'index.html' }, 'Browse books')));
    return;
  }

  // Fresh prices and stock from the catalog (never trust old numbers).
  let books;
  try {
    const res = await api('catalog', `/books?ids=${items.map((i) => i.bookId).join(',')}&limit=50`);
    books = new Map(res.data.map((b) => [b.id, b]));
  } catch (err) {
    setStatus(err.message, true);
    return;
  }

  let total = 0;
  const rows = items.map((item) => {
    const book = books.get(item.bookId);
    if (!book) return el('tr', {}, el('td', { colspan: '4' }, 'A book in your cart is no longer available. ',
      el('button', { class: 'btn btn-link', onclick: () => { removeFromCart(item.bookId); render(); } }, 'Remove')));

    const lineTotal = book.price * item.quantity;
    total += lineTotal;
    const qty = el('select', {
      'aria-label': `Quantity of ${book.title}`,
      onchange: (e) => { setQuantity(item.bookId, Number(e.target.value)); render(); },
    }, ...Array.from({ length: MAX_QUANTITY }, (_, i) => new Option(String(i + 1), String(i + 1))));
    qty.value = String(item.quantity);

    return el('tr', {},
      el('td', {}, el('div', { class: 'cart-book' },
        el('a', { href: `book.html?id=${book.id}`, 'aria-hidden': 'true', tabindex: '-1' }, cover(book, 'thumb')),
        el('div', {},
          el('a', { href: `book.html?id=${book.id}` }, book.title),
          el('div', { class: 'muted small' }, book.authorName),
          book.stock < item.quantity ? el('div', { class: 'error small' }, `Only ${book.stock} left in stock`) : null))),
      el('td', {}, money(book.price)),
      el('td', {}, qty, ' ',
        el('button', { class: 'btn btn-link', onclick: () => { removeFromCart(item.bookId); render(); } }, 'Remove')),
      el('td', { class: 'num' }, money(lineTotal)));
  });

  const checkout = el('button', { class: 'btn', onclick: () => placeOrder(checkout) },
    getSession() ? 'Place order' : 'Sign in to check out');

  box.replaceChildren(
    el('table', { class: 'cart-table' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Book'), el('th', {}, 'Price'), el('th', {}, 'Quantity'), el('th', { class: 'num' }, 'Total'))),
      el('tbody', {}, rows),
      el('tfoot', {}, el('tr', {}, el('td', { colspan: '3' }, 'Order total'), el('td', { class: 'num' }, el('strong', {}, money(total)))))),
    el('p', { class: 'muted small' }, 'Payment is simulated: no card needed.'),
    checkout);
}

async function placeOrder(button) {
  if (!getSession()) return redirectToLogin();
  button.disabled = true;
  setStatus('Placing your order…');
  try {
    const order = await api('order', '/orders', {
      method: 'POST',
      auth: true,
      body: { items: getCart().map(({ bookId, quantity }) => ({ bookId, quantity })) },
    });
    clearCart();
    location.href = `orders.html?placed=${order.id}`;
  } catch (err) {
    if (err.status === 401) return redirectToLogin();
    setStatus(err.message, true);
    button.disabled = false;
    render(); // refresh stock numbers
  }
}

render();
