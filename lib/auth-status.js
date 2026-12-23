// Header auth display: server session is authoritative on first paint.
// A transient client getSession() null must not flip a signed-in header
// back to "Sign in"; only explicit sign-out clears it.
export function resolveAuthEmail(initialEmail, clientEmail, { signedOut = false } = {}) {
  if (signedOut) return null;
  return clientEmail || initialEmail || null;
}
