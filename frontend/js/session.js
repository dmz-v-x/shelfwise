// Who is signed in. The login token (JWT) and the user's details are kept in
// localStorage so they survive a page reload.
// Trade-off to know: any script running on this page can read localStorage,
// which is why the rest of the frontend never injects HTML from data (XSS).
const KEY = 'shelfwise.session';

// A JWT's middle part is base64url-encoded JSON. We only READ it here (to see
// when it expires); the services do the real signature check.
function tokenExpiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000;
  } catch {
    return 0;
  }
}

export function getSession() {
  try {
    const session = JSON.parse(localStorage.getItem(KEY));
    if (!session || !session.token) return null;
    if (tokenExpiry(session.token) < Date.now()) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveSession({ token, user }) {
  localStorage.setItem(KEY, JSON.stringify({ token, user }));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

// Send the user to the sign-in page, then back here afterwards.
export function redirectToLogin() {
  const here = location.pathname.split('/').pop() + location.search;
  location.href = `login.html?next=${encodeURIComponent(here)}`;
}
