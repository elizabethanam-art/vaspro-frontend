import type { APIRoute } from 'astro';

// Backend-for-frontend: the browser calls /v1/... on this site, we forward to the real API.
//  - the API's session_token never reaches browser JavaScript: it is stored in an HttpOnly cookie
//    here and added back as "Authorization: Bearer ..." on the way out
//  - no CORS setup needed
export const prerender = false;

// .env in dev (import.meta.env), a real environment variable in production (process.env)
const API = ((import.meta.env.API_URL ?? process.env.API_URL ?? '') as string).replace(/\/$/, '');
const COOKIE = 'vaspro_session';
const PASS_REQ = ['content-type', 'accept', 'idempotency-key', 'x-request-id', 'accept-language'];
const PASS_RES = ['content-type', 'content-disposition', 'retry-after', 'x-request-id'];

const problem = (status: number, code: string, title: string) =>
  new Response(JSON.stringify({ status, code, title, retryable: status >= 500 }), {
    status, headers: { 'content-type': 'application/problem+json' },
  });

const handler: APIRoute = async ({ request, params, cookies, url, clientAddress }) => {
  if (!API || API.includes('<')) return problem(500, 'SYS-9000', 'API_URL is missing: create a .env file with API_URL=https://your-api-domain and restart the dev server');

  const unsafe = !['GET', 'HEAD'].includes(request.method);
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (unsafe && origin && new URL(origin).host !== host) return new Response(null, { status: 403 }); // cross-site write

  const headers = new Headers();
  for (const h of PASS_REQ) { const v = request.headers.get(h); if (v) headers.set(h, v); }
  const token = cookies.get(COOKIE)?.value;
  if (token) headers.set('authorization', `Bearer ${token}`);
  if (clientAddress) headers.set('x-forwarded-for', clientAddress); // the gateway rate-limits per IP

  let upstream: Response;
  try {
    upstream = await fetch(`${API}/v1/${params.path}${url.search}`, {
      method: request.method, headers, body: unsafe ? request.body : undefined, redirect: 'manual', duplex: 'half',
    } as RequestInit);
  } catch {
    return problem(503, 'SYS-5030', 'Could not reach the API');
  }

  const out = new Headers({ 'cache-control': 'no-store' });
  for (const h of PASS_RES) { const v = upstream.headers.get(h); if (v) out.set(h, v); }

  // Signing out everywhere ends our session too.
  if (request.method === 'DELETE' && params.path === 'auth/sessions' && upstream.status === 204) {
    cookies.delete(COOKIE, { path: '/' });
  }
  if (upstream.status === 204 || upstream.status === 304) return new Response(null, { status: upstream.status, headers: out });

  if ((upstream.headers.get('content-type') ?? '').includes('json')) {
    const text = await upstream.text();
    let body = text;
    try {
      const data = JSON.parse(text);
      if (upstream.ok && data?.session_token) {
        const secs = Math.floor((Date.parse(data.expires_at) - Date.now()) / 1000);
        cookies.set(COOKIE, data.session_token, {
          httpOnly: true, secure: import.meta.env.PROD, sameSite: 'lax', path: '/',
          maxAge: secs > 0 ? secs : 86400,
        });
        delete data.session_token; // never sent to the browser
        body = JSON.stringify(data);
      }
      if (upstream.status === 401 && data?.code === 'AUTH-4010') cookies.delete(COOKIE, { path: '/' });
    } catch {}
    return new Response(body, { status: upstream.status, headers: out });
  }
  return new Response(upstream.body, { status: upstream.status, headers: out }); // files, etc.
};

export const ALL = handler;
