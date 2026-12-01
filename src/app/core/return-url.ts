// The page a visitor wanted before the login page stopped him (set by the auth guard).
// Only a page inside this app is accepted, so a crafted link can never send someone to another site.
export function safeReturnUrl(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
}
