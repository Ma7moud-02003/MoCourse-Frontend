import { describe, expect, it } from 'vitest';
import { HomeworkSubmission } from './homework.service';
import {
  addedText,
  dayText,
  dueText,
  handedInText,
  markText,
  rowStateLabel,
  rowStateTone,
  stateLabel,
  stateTone,
  submissionState,
} from './homework-display';

function submission(overrides: Partial<HomeworkSubmission> = {}): HomeworkSubmission {
  return {
    id: 1,
    homeworkId: 10,
    studentId: 21,
    images: [],
    note: null,
    submittedAt: '2026-12-09T17:00:00.000Z',
    reviewedAt: null,
    mark: null,
    feedback: null,
    ...overrides,
  };
}

describe('submissionState', () => {
  it('is new before the student hands anything in', () => {
    expect(submissionState(null)).toBe('new');
    expect(stateLabel(null)).toBe('لسه ما سلّمتش');
  });

  it('waits for the teacher after handing in', () => {
    expect(submissionState(submission())).toBe('pending');
    expect(stateLabel(submission())).toBe('مستني تصحيح المدرّس');
  });

  it('is reviewed once the teacher corrected it', () => {
    const reviewed = submission({ reviewedAt: '2026-12-09T19:00:00.000Z', feedback: 'تمام' });
    expect(submissionState(reviewed)).toBe('reviewed');
    expect(stateLabel(reviewed)).toBe('المدرّس صحّحه');
  });

  it('gives each state its own colour', () => {
    const tones = new Set([
      stateTone(null),
      stateTone(submission()),
      stateTone(submission({ reviewedAt: '2026-12-09T19:00:00.000Z' })),
    ]);
    expect(tones.size).toBe(3);
  });
});

describe('dueText', () => {
  it('says there is no deadline when the teacher set none', () => {
    expect(dueText(null)).toBe('مفيش ميعاد محدد');
    expect(dueText('not a date')).toBe('مفيش ميعاد محدد');
  });

  it('writes the deadline with its day and hour', () => {
    expect(dueText('2026-12-20T19:00:00.000Z')).toContain('ديسمبر');
  });
});

describe('handedInText', () => {
  it('counts the class', () => {
    expect(handedInText(2, 5)).toBe('2 من 5 سلّموا');
    expect(handedInText(0, 5)).toBe('0 من 5 سلّموا');
  });

  it('says plainly that nobody is in the course yet', () => {
    expect(handedInText(0, 0)).toBe('لسه مفيش طلبة في الكورس');
  });
});

describe('markText', () => {
  it('shows the mark out of the total with a slash', () => {
    expect(markText(8, 10)).toBe('\u20668/10\u2069');
  });

  it('keeps the slash run left to right, so an Arabic line cannot flip it', () => {
    const shown = markText(9, 10);
    // U+2066 (left-to-right isolate) … U+2069 (pop directional isolate)
    expect(shown.startsWith('\u2066')).toBe(true);
    expect(shown.endsWith('\u2069')).toBe(true);
    expect(shown.replace(/[\u2066\u2069]/g, '')).toBe('9/10');
  });

  it('shows the mark alone when the homework has no total', () => {
    expect(markText(8, null)).toBe('8');
    expect(markText(null, 10)).toBe('');
  });
});

describe('rowStateLabel', () => {
  it('says when he still has to hand it in', () => {
    expect(rowStateLabel('new', null, 10)).toBe('مستني تسليم');
  });

  it('says when it is waiting for the teacher', () => {
    expect(rowStateLabel('pending', null, 10)).toBe('مسلّم ومستني التصحيح');
  });

  it('shows the mark once it is corrected', () => {
    expect(rowStateLabel('reviewed', 9, 10)).toBe('اتصحح · \u20669/10\u2069');
    expect(rowStateLabel('reviewed', null, 10)).toBe('اتصحح');
  });

  it('gives the three states three different colours', () => {
    const tones = new Set([rowStateTone('new'), rowStateTone('pending'), rowStateTone('reviewed')]);
    expect(tones.size).toBe(3);
  });
});

describe('dayText', () => {
  it('leaves an empty date empty', () => {
    expect(dayText(null)).toBe('');
    expect(dayText('nope')).toBe('');
  });

  it('writes the day without the clock', () => {
    expect(dayText('2026-12-09T17:00:00.000Z')).toContain('ديسمبر');
  });
});

describe('addedText', () => {
  it('reads today and yesterday as words', () => {
    const now = new Date('2026-12-09T20:00:00.000Z').getTime();
    expect(addedText('2026-12-09T09:00:00.000Z', now)).toBe('النهارده');
    expect(addedText('2026-12-08T09:00:00.000Z', now)).toBe('امبارح');
    expect(addedText('2026-12-04T09:00:00.000Z', now)).toBe('من 5 يوم');
  });
});
