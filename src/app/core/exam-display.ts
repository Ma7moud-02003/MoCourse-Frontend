import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './error-message';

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

// "يوم ١٢ ديسمبر الساعة ١٠ مساءً": an exam time as Cairo reads it, for the lines that tell the
// student when the result and the answers review open.
export function examCloseText(iso: string | null | undefined): string {
  if (!iso) return '';
  const at = new Date(iso);
  const zone = 'Africa/Cairo';
  const day = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', timeZone: zone }).format(at);
  const month = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', timeZone: zone }).format(at);
  const hour24 = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: zone }).format(at));
  const minute = Number(new Intl.DateTimeFormat('en-GB', { minute: '2-digit', timeZone: zone }).format(at));
  const number = (value: number) => new Intl.NumberFormat('ar-EG-u-nu-latn').format(value);
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const half = hour24 < 12 ? 'صباحاً' : 'مساءً';
  const clock = minute === 0 ? `${number(hour12)} ${half}` : `${number(hour12)}:${number(minute)} ${half}`;
  return `يوم ${day} ${month} الساعة ${clock}`;
}

// The result switch on the exam form. A new exam starts with it on, so a teacher who does not
// touch it gets exactly what he gets today; opening an existing exam shows what is stored.
export function examResultSwitchOn(
  exam: { showResultImmediately?: boolean | null } | null | undefined,
): boolean {
  if (!exam) return true;
  return exam.showResultImmediately !== false;
}

// The words for the errors that saving an exam or a question can bring back.
export function examSaveError(err: HttpErrorResponse): string {
  if (err.status === 403) return 'الكورس ده مش بتاعك، مينفعش تعدّل فيه.';
  if (err.status === 409) return 'في طلاب بدأوا الامتحان، فمينفعش يتعدّل.';
  return errorMessage(err);
}
