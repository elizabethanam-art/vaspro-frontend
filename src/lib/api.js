// All backend calls go through here. Paths are the real API paths (/v1/...), sent to THIS site;
// src/pages/v1/[...path].ts forwards them and keeps the session token in an HttpOnly cookie.
import { ApiError } from './errors';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function api(path, { method = 'GET', body, authRequired = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  // Every write needs an Idempotency-Key (new per action, reused when we retry the same request).
  // The TOTP challenge verification is the documented exception.
  if (method !== 'GET' && !path.includes('/totp-challenges/')) headers['Idempotency-Key'] = crypto.randomUUID();
  const init = { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) };

  let res;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(path, init);
      if (res.status === 503 && attempt < 2) { await sleep(400 * (attempt + 1)); continue; } // SYS-5030: retry, same key
      break;
    } catch {
      if (attempt >= 2) throw new ApiError({ status: 0, code: 'NETWORK' });
      await sleep(400 * (attempt + 1));
    }
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new ApiError({
      status: res.status, code: data.code ?? `HTTP-${res.status}`, detail: data.detail, title: data.title,
      retryable: data.retryable, requestId: data.request_id ?? res.headers.get('x-request-id'),
      retryAfter: Number(res.headers.get('retry-after')) || 0,
    });
    if (res.status === 401 && err.code === 'AUTH-4010' && authRequired) location.href = '/login'; // session ended
    throw err;
  }
  return data;
}
