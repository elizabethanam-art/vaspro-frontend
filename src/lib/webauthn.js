// Passkeys (WebAuthn). The API sends/receives JSON, the browser wants ArrayBuffers: base64url <-> ArrayBuffer lives here.
const toBuf = (s) => { const p = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(p + '='.repeat((4 - (p.length % 4)) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer; };
const toB64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unwrap = (o) => o?.publicKey ?? o; // accept {publicKey: {...}} or the bare options
const withIds = (list) => (list ?? []).map((c) => ({ ...c, id: toBuf(c.id) }));

export const passkeysSupported = () => typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials;

// navigator.credentials.get(options) -> JSON credential for POST .../passkey-challenges/verification
export async function getAssertion(options) {
  const o = unwrap(options);
  const cred = await navigator.credentials.get({ publicKey: { ...o, challenge: toBuf(o.challenge), allowCredentials: withIds(o.allowCredentials) } });
  const r = cred.response;
  return {
    id: cred.id, rawId: toB64u(cred.rawId), type: cred.type,
    response: { authenticatorData: toB64u(r.authenticatorData), clientDataJSON: toB64u(r.clientDataJSON), signature: toB64u(r.signature), userHandle: r.userHandle ? toB64u(r.userHandle) : null },
    clientExtensionResults: cred.getClientExtensionResults?.() ?? {},
  };
}

// navigator.credentials.create(options) -> JSON credential for POST .../enrollments/passkey/confirmation
export async function createAttestation(options) {
  const o = unwrap(options);
  const cred = await navigator.credentials.create({ publicKey: { ...o, challenge: toBuf(o.challenge), user: { ...o.user, id: toBuf(o.user.id) }, excludeCredentials: withIds(o.excludeCredentials) } });
  const r = cred.response;
  return {
    id: cred.id, rawId: toB64u(cred.rawId), type: cred.type,
    response: { attestationObject: toB64u(r.attestationObject), clientDataJSON: toB64u(r.clientDataJSON), transports: r.getTransports?.() ?? [] },
    clientExtensionResults: cred.getClientExtensionResults?.() ?? {},
  };
}

export function passkeyMessage(e) {
  if (e?.name === 'NotAllowedError' || e?.name === 'AbortError') return 'The passkey prompt was cancelled or timed out. Please try again.';
  if (e?.name === 'InvalidStateError') return 'This device already has a passkey for your account.';
  if (e?.name === 'NotSupportedError') return "This device or browser doesn't support passkeys.";
  return null;
}
