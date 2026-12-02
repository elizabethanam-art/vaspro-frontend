// Every API error is application/problem+json. Branch on `code`, never on title/detail.
export class ApiError extends Error {
  constructor(p) { super(p.detail || p.title || p.code); Object.assign(this, p); }
}

const MSG = {
  NETWORK: 'Network problem. Check your connection and try again.',
  'AUTH-4010': 'Incorrect email or password.',
  'AUTH-4011': 'That code is incorrect or has expired.',
  'VAL-4002': 'That code is invalid or has expired. Request a new one.',
  'AUTH-4018': 'Google sign-in failed. Please try again.',
  'AUTH-4019': "Your organisation uses single sign-on. Please sign in through it.",
  'AUTH-4020': 'An account with this email already exists. Sign in with your password, then link Google in security settings.',
  'AUTH-4012': "Please confirm it's you to continue.",
  'AUTH-4021': 'That Google account is already linked to another VasPro account.',
  'AUTH-4022': "Google is your only way to sign in, so it can't be unlinked. Set a password first.",
  'RATE-4290': 'Too many attempts. Please wait a moment and try again.',
  'SYS-9000': 'Something went wrong on our side. Please try again.',
  'SYS-5030': 'The server took too long to respond. Please try again.',
  'KYC-4020': 'Your account needs more verification before you can do this.',
  'AUTH-4024': "Your role doesn't allow this.",
};

export function messageFor(e, fallback = 'Something went wrong. Please try again.') {
  if (!(e instanceof ApiError)) return fallback;
  if (e.code === 'RATE-4290' && e.retryAfter) return `Too many attempts. Try again in ${e.retryAfter}s.`;
  if (e.code === 'VAL-4000' && e.detail) return e.detail; // names the field that failed
  return MSG[e.code] ?? fallback;
}
