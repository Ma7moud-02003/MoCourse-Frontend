// The backend gives every new account a generated placeholder picture
// (from dicebear) whose initials come out in Latin letters, which looks
// wrong next to an Arabic name. We treat those placeholders as "no picture"
// so the app shows the first letter of the real name instead.
export function realAvatar(url: string | null | undefined): string | null {
  if (!url || url.includes('dicebear')) return null;
  return url;
}
