// The cart lives in the browser (localStorage) until checkout. It stores only
// book ids and quantities; prices are always fetched fresh from the catalog,
// and the order-service uses the catalog's prices, not ours.
const KEY = 'shelfwise.cart';
export const MAX_QUANTITY = 10; // same limit the order-service enforces

export function getCart() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function save(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('cart:changed')); // lets the header update its count
}

export function addToCart(bookId, quantity = 1) {
  const items = getCart();
  const line = items.find((i) => i.bookId === bookId);
  if (line) line.quantity = Math.min(MAX_QUANTITY, line.quantity + quantity);
  else items.push({ bookId, quantity: Math.min(MAX_QUANTITY, quantity) });
  save(items);
}

export function setQuantity(bookId, quantity) {
  const items = getCart()
    .map((i) => (i.bookId === bookId ? { ...i, quantity: Math.min(MAX_QUANTITY, quantity) } : i))
    .filter((i) => i.quantity > 0);
  save(items);
}

export function removeFromCart(bookId) {
  save(getCart().filter((i) => i.bookId !== bookId));
}

export function clearCart() {
  save([]);
}

export function cartCount() {
  return getCart().reduce((sum, i) => sum + i.quantity, 0);
}
