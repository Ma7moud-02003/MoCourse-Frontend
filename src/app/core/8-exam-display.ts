// How long each student gets for an exam, in words a person understands.
// The backend stores minutes, and an exam without its own limit gets the whole
// open window, so the raw number can be something like 11520 - meaningless
// on screen. This turns it into دقايق / ساعات / أيام.
export function examLimitText(minutes: number | null | undefined): string {
  if (!minutes || minutes < 1) return 'بدون وقت محدد';
  if (minutes < 60) return `${minutes} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    if (hours === 1) return 'ساعة';
    if (hours === 2) return 'ساعتين';
    return hours <= 10 ? `${hours} ساعات` : `${hours} ساعة`;
  }
  const days = Math.round(hours / 24);
  if (days === 1) return 'يوم';
  if (days === 2) return 'يومين';
  return days <= 10 ? `${days} أيام` : `${days} يوم`;
}
