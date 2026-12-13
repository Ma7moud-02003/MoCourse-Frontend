// The rules the sign-up form and the backend agree on.
// The form has two pages: the four names, then the two numbers and the password.

// A phone number as people type it: 01012345678, 201012345678 or +20 101 234 5678.
export const PHONE_RE = /^[+\d][\d\s-]{7,19}$/;

export function isPhone(text: string): boolean {
  return PHONE_RE.test(String(text ?? '').trim());
}

// Page one opens page two only when all four names are there.
export function namesComplete(parts: string[]): boolean {
  return parts.length === 4 && parts.every((part) => String(part ?? '').trim().length > 0);
}
