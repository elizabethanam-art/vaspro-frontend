// Sending-domain authentication (Guide -> Email -> Add domain).
// The domains endpoint is not in the API docs yet, so this is the ONE place to wire it. Replace the body with the real call, e.g.
//   return api(`/v1/.../domains`, { method: 'POST', body: { domain, daily_traffic: dailyTraffic, dkim_bits: dkimBits }, authRequired: true });
export async function addDomain({ domain, dailyTraffic, dkimBits }) { // eslint-disable-line no-unused-vars
  const e = new Error('domains API not available');
  e.userMessage = "Domain setup isn't available yet. We'll enable it as soon as the domains API is ready.";
  throw e;
}
