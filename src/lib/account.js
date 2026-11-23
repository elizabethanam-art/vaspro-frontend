// Shared, reactive account state for the dashboard (one fetch, used by the shell and the views).
import { ref, computed } from 'vue';
import { api } from './api';
import { pending } from './session';

export const tenant = ref(null);
export const services = ref([]);
export const accountError = ref('');
let loading = null;

// The account selected on this session -> GET /v1/accounts/tenants/{id} and its service catalogue.
export function loadAccount(force = false) {
  if (loading && !force) return loading;
  loading = (async () => {
    accountError.value = '';
    const { sessions } = await api('/v1/auth/sessions', { authRequired: true });
    const id = sessions.find((s) => s.current)?.tenant_id;
    if (!id) {
      const { memberships } = await api('/v1/accounts/me/memberships', { authRequired: true });
      const first = (memberships ?? []).find((m) => m.status === 'active');
      if (!first) { location.href = '/onboarding'; return; }
      await api('/v1/auth/sessions/current/tenant', { method: 'PUT', body: { tenant_id: first.tenant_id }, authRequired: true });
      return loadAccount(true);
    }
    tenant.value = await api(`/v1/accounts/tenants/${id}`, { authRequired: true });
    await loadServices();
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

export async function loadServices() {
  if (!tenant.value) return;
  const r = await api(`/v1/accounts/tenants/${tenant.value.id}/services`, { authRequired: true }).catch(() => null);
  services.value = r?.services ?? []; // a role without account:read just sees no channels
}

export async function setService(code, on) {
  const base = `/v1/accounts/tenants/${tenant.value.id}/services/${encodeURIComponent(code)}`;
  await api(base, { method: on ? 'PUT' : 'DELETE', authRequired: true });
  await loadServices();
}

export const selectedServices = computed(() => services.value.filter((s) => s.selected));

// "JD" avatar: the name given at sign-up if we still have it, otherwise the account name.
export const initials = computed(() => {
  const name = pending.get().full_name || tenant.value?.display_name || '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? '')).toUpperCase() || '·';
});

// Select/remove several services in one go (a product can map to more than one catalogue entry).
export async function setServices(codes, on) {
  for (const code of codes) {
    await api(`/v1/accounts/tenants/${tenant.value.id}/services/${encodeURIComponent(code)}`, { method: on ? 'PUT' : 'DELETE', authRequired: true });
  }
  await loadServices();
}
