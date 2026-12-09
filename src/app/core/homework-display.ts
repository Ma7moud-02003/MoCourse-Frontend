import { HomeworkSubmission } from './homework.service';

// The three states a homework can be in for a student.
export type HomeworkState = 'new' | 'pending' | 'reviewed';

export function submissionState(submission: HomeworkSubmission | null): HomeworkState {
  if (!submission) return 'new';
  return submission.reviewedAt ? 'reviewed' : 'pending';
}

// What the student reads at the top of the homework.
export function stateLabel(submission: HomeworkSubmission | null): string {
  const state = submissionState(submission);
  if (state === 'reviewed') return 'المدرّس صحّحه';
  if (state === 'pending') return 'مستني تصحيح المدرّس';
  return 'لسه ما سلّمتش';
}

// The colour of the state chip, so the three states never look alike.
export function stateTone(submission: HomeworkSubmission | null): string {
  const state = submissionState(submission);
  if (state === 'reviewed') return 'bg-mint-light text-mint';
  if (state === 'pending') return 'bg-art text-plum';
  return 'bg-bg text-muted';
}

const dateFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
});

const dayFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });

// آخر ميعاد للتسليم in words. A homework without a deadline says so plainly.
export function dueText(dueAt: string | null): string {
  if (!dueAt) return 'مفيش ميعاد محدد';
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return 'مفيش ميعاد محدد';
  return dateFormat.format(date);
}

// A date without the clock, for the "handed in at" line.
export function dayText(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return dayFormat.format(date);
}

// "2 من 2 سلّموا" — how many of the class handed in.
export function handedInText(submitted: number, students: number): string {
  if (students === 0) return 'لسه مفيش طلبة في الكورس';
  return `${submitted} من ${students} سلّموا`;
}

// "8 من 10" when the homework has a total, "8" when it does not. Written with a word, not a slash:
// in a right-to-left line "8 / 10" is drawn as "10 / 8", and the mark reads backwards.
export function markText(mark: number | null, maxMark: number | null): string {
  if (mark === null) return '';
  return maxMark === null ? `${mark}` : `${mark} من ${maxMark}`;
}

// A homework the teacher made today reads "النهارده"; anything older says when.
export function addedText(createdAt: string, now: number = Date.now()): string {
  const added = new Date(createdAt).getTime();
  if (Number.isNaN(added)) return '';
  const days = Math.floor((now - added) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'النهارده';
  if (days === 1) return 'امبارح';
  return `من ${days} يوم`;
}
