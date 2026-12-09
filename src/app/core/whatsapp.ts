// A WhatsApp chat the teacher opens himself, with the words already in it.
// Nothing is sent from the platform: no messaging API, no account, no money.

export type GuardianTone = 'general' | 'encourage' | 'finished';

/**
 * A wa.me link for a number as it is stored on the profile (+201012345678), with the message
 * already typed into the chat. The teacher still presses send in WhatsApp.
 */
export function whatsappLink(rawNumber: string | null | undefined, text?: string): string | null {
  const digits = String(rawNumber ?? '').replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  const body = String(text ?? '').trim();
  return body ? `https://wa.me/${digits}?text=${encodeURIComponent(body)}` : `https://wa.me/${digits}`;
}

export interface GuardianMessageInput {
  tone: GuardianTone;
  studentName: string;
  courseTitle: string;
  teacherName?: string | null;
  progressPercent?: number | null; // missing = the page does not know it yet, so the line is left out
  joinedOn?: string | null; // already a readable date
}

/**
 * The ready message to a guardian, in the teacher's voice. Only what the teacher can see is
 * written into it: the student, the course, when he joined and how far he got. Nothing is
 * promised and nothing is invented, and the teacher can edit every word before sending.
 */
export function guardianMessage(input: GuardianMessageInput): string {
  const student = input.studentName.trim() || 'الطالب';
  const course = input.courseTitle.trim() || 'الكورس';
  const teacher = (input.teacherName ?? '').trim();
  const joined = (input.joinedOn ?? '').trim();
  const progress = input.progressPercent;
  const joinedPart = joined ? ` من ${joined}` : '';
  const progressPart =
    typeof progress === 'number' && Number.isFinite(progress)
      ? `، ووصل ${Math.max(0, Math.min(100, Math.round(progress)))}٪ من الدروس`
      : '';

  const lines: string[] = ['السلام عليكم ورحمة الله،'];
  lines.push(
    teacher
      ? `أنا ${teacher}، مدرس ${course} على منصة MoCourse.`
      : `أنا مدرس ${course} على منصة MoCourse.`,
  );

  switch (input.tone) {
    case 'encourage':
      lines.push(`${student} داخل الكورس${joinedPart}${progressPart}.`);
      lines.push(
        'حبيت أطمن حضرتك عليه، ولو فيه أي حاجة مخلية المذاكرة صعبة عليه قول لي وأنا أساعده.',
      );
      break;
    case 'finished':
      lines.push(`${student} خلّص الكورس كله وأخد شهادته من المنصة.`);
      lines.push('مبروك لحضرتك، وتعبكم معاه مش ضايع.');
      break;
    default:
      lines.push(`بتابع مع حضرتك ${student} في الكورس${joinedPart}${progressPart}.`);
      lines.push(
        'حبيت أطمن على مستواه، ولو حضرتك عايز تعرف أي حاجة عن الدروس أو مواعيدها أنا تحت أمرك.',
      );
  }

  lines.push('شكراً لحضرتك.');
  return lines.join('\n');
}
