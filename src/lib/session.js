import { api } from './api';

// Non-secret sign-up details kept between pages (never the password).
const KEY = 'vaspro:pending';
const ss = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage);
export const pending = {
  get() { try { return JSON.parse(ss()?.getItem(KEY) || '{}'); } catch { return {}; } },
  set(v) { ss()?.setItem(KEY, JSON.stringify({ ...this.get(), ...v })); },
  clear() { ss()?.removeItem(KEY); },
};

// Remembers (this tab only) that the user signs in with an authenticator app, so step-up asks for that code first.
export const totpFlag = { set() { ss()?.setItem('vaspro:totp', '1'); }, get() { return ss()?.getItem('vaspro:totp') === '1'; } };

// true  = after signing in, every account sees the Customization screens ONCE per browser (as in the Figma prototype:
//         login -> Customization -> homepage). false = only people without an account see them.
export const SHOW_CUSTOMIZATION_ONCE = true;
const doneKey = (tenantId) => `vaspro:customized:${tenantId}`;
export const isCustomized = (tenantId) => localStorage.getItem(doneKey(tenantId)) === '1';
export const markCustomized = (tenantId) => localStorage.setItem(doneKey(tenantId), '1');

// Runs after every successful sign-in (password, two-factor, Google).
// The session already exists here, so the Customization screens always come AFTER login.
export async function afterSignIn() {
  const { memberships } = await api('/v1/accounts/me/memberships', { authRequired: true });
  const active = (memberships ?? []).filter((m) => m.status === 'active');
  if (!active.length) { location.href = '/onboarding'; return; }
  await api('/v1/auth/sessions/current/tenant', { method: 'PUT', body: { tenant_id: active[0].tenant_id }, authRequired: true });
  location.href = SHOW_CUSTOMIZATION_ONCE && !isCustomized(active[0].tenant_id) ? '/onboarding' : '/app';
}

export async function signOut() {
  try { await api('/v1/auth/sessions', { method: 'DELETE' }); } catch {}
  ss()?.clear();
  location.href = '/login';
}
