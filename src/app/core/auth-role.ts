// The token the backend sends is a JWT: three parts separated by dots, and the
// middle part is the "payload" - a small JSON object. For MoCourse it looks like
// { id: 3, role: "student", iat: ..., exp: ... }.
// These two small functions read that role and say where each role should land.

// Read the payload (the middle part) of a token. Returns null when there is
// no token or it is broken.
function tokenPayload(token: string | null): Record<string, unknown> | null {
  if (!token) return null;

  const payload = token.split('.')[1];
  if (!payload) return null;

  try {
    // The token is base64url (it uses - and _ instead of + and /), and the
    // browser's atob wants the normal characters plus the right padding.
    const normal = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normal + '='.repeat((4 - (normal.length % 4)) % 4);
    const data = JSON.parse(atob(padded));
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

// Read the role from a token. Returns null when there is no token or it is broken.
export function roleFromToken(token: string | null): string | null {
  const data = tokenPayload(token);
  return typeof data?.['role'] === 'string' ? (data['role'] as string) : null;
}

// The backend token lives for a short time (2 hours). This says whether that
// time already passed, so we treat the person as logged out instead of showing
// pages full of failing requests.
export function tokenIsExpired(token: string | null): boolean {
  if (!token) return true;
  const data = tokenPayload(token);
  if (!data) return true; // a token we cannot read is garbage: start over
  const exp = data['exp'];
  if (typeof exp !== 'number') return false; // no expiry inside: let the backend judge
  return exp * 1000 <= Date.now();
}

// Where each role goes right after login.
//   student    -> the courses page
//   Instructor -> the teacher area (the backend writes it with a capital I)
//   admin      -> the admin area
//   assistant  -> the assistant's transfers page
// Anything else goes to the courses page, so a missing role never leaves
// someone stuck on a blank screen.
export function homeForRole(role: string | null): string {
  switch ((role ?? '').toLowerCase()) {
    case 'instructor':
      return '/teacher';
    case 'admin':
      return '/admin';
    case 'assistant':
      return '/assistant';
    default:
      return '/courses';
  }
}
