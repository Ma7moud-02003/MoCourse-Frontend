// Small helpers for showing a book. Pure functions, so they are easy to test.

/** "2.4 م.ب" / "350 ك.ب": the file size in words a student reads on a phone. */
export function sizeText(bytes: number | null | undefined): string {
  const n = Number(bytes ?? 0);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} م.ب`;
  return `${Math.max(1, Math.round(n / 1024))} ك.ب`;
}

/** A PDF address is safe to open only when it is https (the backend only saves Cloudinary https addresses). */
export function safePdfUrl(url: string | null | undefined): string | null {
  try {
    const u = new URL(String(url ?? ''));
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}
