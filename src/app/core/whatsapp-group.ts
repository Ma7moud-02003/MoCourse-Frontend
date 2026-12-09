// The teacher's WhatsApp group for a course. The same rule the backend applies (and the backend is the one
// that really refuses a wrong link): only a real WhatsApp address is a group link, anything else is nothing.

export const WHATSAPP_GROUP_HINT =
  'الرابط لازم يبدأ بـ chat.whatsapp.com أو whatsapp.com (انسخه من دعوة الجروب في واتساب).';

const CODE = /^[A-Za-z0-9_-]{10,64}$/;

/**
 * The clean https link for a group invite, or null when the text is empty or not a real WhatsApp link.
 * Accepts https://chat.whatsapp.com/<code> (with or without "https://"), and whatsapp.com or
 * www.whatsapp.com with /channel/<code> or /invite/<code>. The query string and #fragment are dropped.
 */
export function whatsappGroupLink(raw: string | null | undefined): string | null {
  const text = String(raw ?? '').trim();
  if (!text || text.length > 200) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  const host = url.hostname.toLowerCase();
  if (host === 'chat.whatsapp.com' && parts.length === 1 && CODE.test(parts[0])) {
    return `https://chat.whatsapp.com/${parts[0]}`;
  }
  if (
    (host === 'whatsapp.com' || host === 'www.whatsapp.com') &&
    parts.length === 2 &&
    (parts[0] === 'channel' || parts[0] === 'invite') &&
    CODE.test(parts[1])
  ) {
    return `https://${host}/${parts[0]}/${parts[1]}`;
  }
  return null;
}
