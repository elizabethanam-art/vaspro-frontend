// Step-up (re-confirm identity before credential changes).
// Wrap any protected call:  await withStepUp((key) => api('/v1/...', { method: 'POST', key, ... }))
// If the API answers AUTH-4012 we open the step-up dialog (StepUpModal.vue, mounted once in AppShell), then retry the call once
// with the SAME Idempotency-Key (the API docs ask for that). AUTH-4010 is different: that one means sign in again.
import { reactive } from 'vue';
import { ApiError } from './errors';

export const stepUp = reactive({ open: false });
let waiter = null;

export function requestStepUp() {
  if (waiter) return waiter.promise;
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  waiter = { promise, resolve };
  stepUp.open = true;
  return promise;
}
export function settleStepUp(ok) {
  stepUp.open = false;
  const w = waiter; waiter = null;
  w?.resolve(ok);
}

export async function withStepUp(fn) {
  const key = crypto.randomUUID();
  try { return await fn(key); }
  catch (e) {
    if (e instanceof ApiError && e.code === 'AUTH-4012' && (await requestStepUp())) return fn(key);
    throw e;
  }
}
