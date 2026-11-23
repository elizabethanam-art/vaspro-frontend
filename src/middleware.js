import { defineMiddleware } from 'astro:middleware';
import axios from 'axios';

const PROTECTED = ['/app', '/onboarding'];
const API = (import.meta.env.API_URL ?? process.env.API_URL ?? '').replace(/\/$/, '');

// Server-side gate: /app and /onboarding need a session the API still accepts.
export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  if (!PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))) return next();
  if (import.meta.env.DEV_BYPASS_AUTH === 'true') return next();
  if (import.meta.env.DEV && import.meta.env.PUBLIC_MOCK_API === 'true') return next(); // mock mode has no real session

  const token = ctx.cookies.get('vaspro_session')?.value;
  if (token) {
    const r = await axios.get(`${API}/v1/auth/sessions`, { headers: { authorization: `Bearer ${token}` }, validateStatus: () => true, timeout: 10000 }).catch(() => null);
    if (r && r.status >= 200 && r.status < 300) return next();
    if (r?.status === 401) ctx.cookies.delete('vaspro_session', { path: '/' });
  }
  return ctx.redirect('/login');
});
