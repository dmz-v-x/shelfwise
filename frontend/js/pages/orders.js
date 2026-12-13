import { api } from '../api.js';
import { getSession, redirectToLogin } from '../session.js';
import { el, money, queryParam, renderHeader } from '../ui.js';

renderHeader();

const box = document.getElementById('orders');
const statusEl = document.getElementById('status');

async function main() {
  if (!getSession()) return redirectToLogin();

  const placed = Number(queryParam('placed'));
  if (placed) {
    statusEl.textContent = `Thank you! Order #${placed} is confirmed.`;
    statusEl.classList.add('success');
  }

  let orders;
  try {
    orders = await api('order', '/orders', { auth: true });
  } catch (err) {
    if (err.status === 401) return redirectToLogin();
    statusEl.textContent = err.message;
    statusEl.classList.add('error');
    return;
  }

  if (orders.length === 0) {
    box.replaceChildren(el('p', {}, "You haven't ordered anything yet. ", el('a', { href: 'index.html' }, 'Start shopping')));
    return;
  }

  box.replaceChildren(...orders.map((o) =>
    el('article', { class: `order${o.id === placed ? ' highlight' : ''}` },
      el('div', { class: 'order-head' },
        el('strong', {}, `Order #${o.id}`),
        el('span', { class: 'muted' }, new Date(o.createdAt).toLocaleString()),
        el('span', { class: 'badge' }, o.status),
        el('strong', { class: 'price' }, money(o.total))),
      el('ul', {}, o.items.map((i) =>
        el('li', {}, `${i.quantity} × `, el('a', { href: `book.html?id=${i.bookId}` }, i.title), ` @ ${money(i.unitPrice)}`))))));
}

main();
