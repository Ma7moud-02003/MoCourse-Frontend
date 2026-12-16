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
  if (state === 'reviewed') return 'bg-mint-light text-mint-ink';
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

// "8/10" when the homework has a total, "8" when it does not. The two numbers and the slash are
// wrapped in left-to-right isolates (U+2066 … U+2069): inside an Arabic line a bare "8/10" is drawn
// as "10/8", and the isolate keeps the mark reading the right way round wherever it appears.
export function markText(mark: number | null, maxMark: number | null): string {
  if (mark === null) return '';
  return maxMark === null ? `${mark}` : `\u2066${mark}/${maxMark}\u2069`;
}

// One line of "واجباتي": where the student stands on a homework, in his own words.
export function rowStateLabel(state: HomeworkState, mark: number | null, maxMark: number | null): string {
  if (state === 'reviewed') {
    const mark_ = markText(mark, maxMark);
    return mark_ ? `اتصحح · ${mark_}` : 'اتصحح';
  }
  if (state === 'pending') return 'مسلّم ومستني التصحيح';
  return 'مستني تسليم';
}

// The same three colours as the homework page, so a state looks the same everywhere.
export function rowStateTone(state: HomeworkState): string {
  if (state === 'reviewed') return 'bg-mint-light text-mint-ink';
  if (state === 'pending') return 'bg-art text-plum';
  return 'bg-bg text-muted';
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
