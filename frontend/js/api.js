import { API } from './config.js';
import { getSession, clearSession } from './session.js';

// One function for every backend call.
//   api('catalog', '/books?page=1')
//   api('order', '/orders', { method: 'POST', body: { items }, auth: true })
// Every ShelfWise service returns errors as { "error": "message" }, so we can
// show the same kind of message whichever service failed.
export async function api(service, path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const session = getSession();
    if (session) headers.Authorization = `Bearer ${session.token}`;
  }

  let res;
  try {
    res = await fetch(`${API[service]}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(`Can't reach the ${service} service. Is it running?`, 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) clearSession(); // token expired or invalid
    throw new ApiError((data && data.error) || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
