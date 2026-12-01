// Small helpers for the public teacher page. No Angular here, so they are easy to test.

// The full address of a teacher's page, for copying and sharing.
export function pageUrl(origin: string, slug: string): string {
  return `${origin}/t/${slug}`;
}

export function whatsappShareUrl(url: string, teacherName: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`صفحة ${teacherName} على MoCourse: ${url}`)}`;
}

export function facebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

// "أ. أحمد سمير" -> the last word gets the green marker in the big title.
export function splitName(fullName: string): { first: string; last: string } {
  const words = fullName.trim().split(/\s+/);
  if (words.length < 2) return { first: '', last: words[0] ?? '' };
  return { first: words.slice(0, -1).join(' '), last: words[words.length - 1] };
}

// The link name rules, same as the backend: 3 to 40 letters (a-z), digits or single dashes.
export function slugProblem(slug: string): string {
  const s = slug.trim().toLowerCase();
  if (s.length < 3 || s.length > 40) return 'اسم الرابط من 3 لـ 40 حرف.';
  if (!/^[a-z0-9-]+$/.test(s)) return 'حروف إنجليزي وأرقام وشرطة (-) بس.';
  if (s.startsWith('-') || s.endsWith('-') || s.includes('--')) return 'الشرطة مينفعش تكون في الأول أو الآخر أو مكررة.';
  return '';
}
