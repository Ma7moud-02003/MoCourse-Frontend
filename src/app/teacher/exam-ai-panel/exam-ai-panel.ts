import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  DraftQuestion,
  DraftQuestionKind,
  ExamAiService,
  ExamDifficulty,
  ExamQuestionType,
  PdfOutline,
} from '../../core/exam-ai.service';
import { ExamService, NewQuestion } from '../../core/exam.service';
import { errorMessage } from '../../core/error-message';

// The AI button on the exam page: the teacher gives the lesson (a PDF he already uploaded to the
// course, or text he pastes) and the AI writes questions from it. He reviews and edits every
// question here before it is saved, and saving goes through the same question endpoint the manual
// form uses, so publishing works exactly as before.
@Component({
  selector: 'app-exam-ai-panel',
  templateUrl: './exam-ai-panel.html',
})
export class ExamAiPanel {
  examId = input.required<number>();
  // Fires after the questions were saved, so the page can show them in its own list.
  saved = output<void>();

  private ai = inject(ExamAiService);
  private exams = inject(ExamService);

  open = signal(false);

  // Where the lesson comes from: an uploaded PDF wins over pasted text.
  file = signal<File | null>(null);
  sourceText = signal('');
  // Used only when there is no file and no pasted text.
  topic = signal('');
  grade = signal('');

  count = signal('10');
  type = signal<ExamQuestionType>('mcq');
  difficulty = signal<ExamDifficulty>('medium');
  note = signal('');

  generating = signal(false);
  error = signal('');
  truncated = signal(false);
  // The lessons inside the PDF and the pages he picked (empty = the whole file).
  outline = signal<PdfOutline | null>(null);
  outlining = signal(false);
  pages = signal('');
  pagesUsed = signal('');
  remaining = signal<{ leftToday: number; leftForEveryoneToday: number } | null>(null);

  // The review block below the form. It only exists once there are questions, so the first
  // success asks the effect to scroll to it as soon as it is on the page.
  private reviewBlock = viewChild<ElementRef<HTMLElement>>('review');
  private pendingScroll = false;

  draft = signal<DraftQuestion[]>([]);
  saving = signal(false);
  saveError = signal('');

  constructor() {
    effect(() => {
      const block = this.reviewBlock();
      if (!block || !this.pendingScroll) return;
      this.pendingScroll = false;
      block.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Bring the review block into view: the questions are written below the button, and a teacher
  // who does not scroll sees an unchanged page and thinks nothing came back.
  private revealReview() {
    const block = this.reviewBlock();
    if (block) {
      block.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    this.pendingScroll = true;
  }

  readonly levels: { key: ExamDifficulty; label: string }[] = [
    { key: 'easy', label: 'سهل' },
    { key: 'medium', label: 'متوسط' },
    { key: 'hard', label: 'صعب' },
  ];

  readonly kinds: { key: ExamQuestionType; label: string }[] = [
    { key: 'mcq', label: 'اختيار من متعدد' },
    { key: 'true_false', label: 'صح أو خطأ' },
    { key: 'mixed', label: 'متنوع' },
  ];

  // The PDF the backend accepts in one request.
  readonly maxPdfBytes = 10 * 1024 * 1024;

  // The server writes its own Arabic sentences for the AI limits and failures, so those are shown
  // as they are. Anything else falls back to the shared message helper.
  private message(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const raw = err.error?.message;
      const text = Array.isArray(raw) ? raw.join(' ') : raw;
      if (typeof text === 'string' && text.trim()) return text;
      return errorMessage(err);
    }
    return 'حصلت مشكلة، جرب تاني بعد شوية.';
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const picked = input.files?.[0] ?? null;
    if (!picked) return;
    if (picked.type && picked.type !== 'application/pdf') {
      this.error.set('الملف لازم يكون PDF.');
      input.value = '';
      return;
    }
    if (picked.size > this.maxPdfBytes) {
      this.error.set('الملف أكبر من ١٠ ميجا. ارفع نسخة أصغر منه.');
      input.value = '';
      return;
    }
    this.error.set('');
    this.file.set(picked);
    this.pages.set('');
    this.outline.set(null);
    // Find the lessons inside, so he can pick one instead of guessing page numbers. If this
    // fails the file still works: the whole thing is used.
    this.outlining.set(true);
    this.ai.outline(picked).subscribe({
      next: (res) => {
        this.outlining.set(false);
        if (this.file() === picked) this.outline.set(res);
      },
      error: () => this.outlining.set(false),
    });
  }

  // One lesson from the list: its pages, or the whole file when it is already the one picked.
  pickSection(from: number, to: number) {
    const range = from === to ? String(from) : `${from}-${to}`;
    this.pages.set(this.pages() === range ? '' : range);
  }

  isPicked(from: number, to: number) {
    return this.pages() === (from === to ? String(from) : `${from}-${to}`);
  }

  sizeText(bytes: number): string {
    return bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  // "2,3,4,5,6,7" shown as "2-7", "1,3,4" as "1, 3-4".
  pagesLabel(): string {
    const nums = this.pagesUsed().split(',').map(Number).filter((n) => n > 0);
    const parts: string[] = [];
    for (let i = 0; i < nums.length; i++) {
      let j = i;
      while (nums[j + 1] === nums[j] + 1) j++;
      parts.push(j > i ? `${nums[i]}-${nums[j]}` : `${nums[i]}`);
      i = j;
    }
    return parts.join(', ');
  }

  clearFile(input?: HTMLInputElement) {
    if (input) input.value = '';
    this.file.set(null);
    this.outline.set(null);
    this.pages.set('');
  }

  private blankQuestion(kind: DraftQuestionKind): DraftQuestion {
    return {
      type: kind,
      question: '',
      mark: 1,
      choices:
        kind === 'true_false'
          ? [
              { text: 'صح', isCorrect: true },
              { text: 'خطأ', isCorrect: false },
            ]
          : [
              { text: '', isCorrect: true },
              { text: '', isCorrect: false },
              { text: '', isCorrect: false },
              { text: '', isCorrect: false },
            ],
    };
  }

  generate() {
    const file = this.file();
    const sourceText = this.sourceText().trim();
    const topic = this.topic().trim();
    const count = Number(this.count());

    if (!file && sourceText.length < 40 && topic.length < 3) {
      this.error.set('ارفع ملف الدرس، أو الصق نص الدرس، أو اكتب الموضوع اللي الامتحان عنه (٣ حروف على الأقل).');
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 30) {
      this.error.set('عدد الأسئلة لازم يكون من 1 لـ 30.');
      return;
    }

    this.error.set('');
    this.truncated.set(false);
    this.generating.set(true);
    this.ai
      .generate({
        file,
        sourceText: file ? undefined : sourceText,
        topic: file || sourceText ? undefined : topic,
        grade: this.grade(),
        pages: file ? this.pages() : undefined,
        note: this.note(),
        count,
        type: this.type(),
        difficulty: this.difficulty(),
      })
      .subscribe({
        next: (res) => {
          this.generating.set(false);
          this.remaining.set(res.remaining ?? null);
          this.truncated.set(!!res.truncated);
          this.pagesUsed.set(res.pagesUsed ?? '');
          // A copy he can edit: the server's questions are only a starting point.
          this.draft.set(
            (res.questions ?? []).map((q) => ({
              type: q.type === 'true_false' ? 'true_false' : 'mcq',
              question: q.question,
              mark: q.mark > 0 ? q.mark : 1,
              choices: q.choices.map((c) => ({ text: c.text, isCorrect: c.isCorrect })),
            })),
          );
          this.saveError.set('');
          if (this.draft().length) this.revealReview();
        },
        error: (err: unknown) => {
          this.generating.set(false);
          this.error.set(this.message(err));
        },
      });
  }

  setQuestion(index: number, text: string) {
    this.draft.update((list) => list.map((q, i) => (i === index ? { ...q, question: text } : q)));
  }

  setChoice(index: number, choiceIndex: number, text: string) {
    this.draft.update((list) =>
      list.map((q, i) =>
        i === index
          ? { ...q, choices: q.choices.map((c, ci) => (ci === choiceIndex ? { ...c, text } : c)) }
          : q,
      ),
    );
  }

  setCorrect(index: number, choiceIndex: number) {
    this.draft.update((list) =>
      list.map((q, i) =>
        i === index
          ? { ...q, choices: q.choices.map((c, ci) => ({ ...c, isCorrect: ci === choiceIndex })) }
          : q,
      ),
    );
  }

  removeQuestion(index: number) {
    this.draft.update((list) => list.filter((_, i) => i !== index));
  }

  addQuestion(kind: DraftQuestionKind) {
    this.draft.update((list) => [...list, this.blankQuestion(kind)]);
  }

  // Every question is checked here too, so a broken one is caught before it reaches the server.
  private problem(): string {
    const list = this.draft();
    if (!list.length) return 'مفيش أسئلة تحفظها.';
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (q.question.trim().length < 5) return `السؤال رقم ${i + 1} فاضي أو قصير.`;
      if (q.type === 'true_false' && q.choices.length !== 2) {
        return `سؤال صح أو خطأ رقم ${i + 1} لازم يكون له اختيارين بس.`;
      }
      if (q.choices.length < 2) return `السؤال رقم ${i + 1} لازم يكون له اختيارين على الأقل.`;
      const texts = q.choices.map((c) => c.text.trim());
      if (texts.some((t) => !t)) return `في اختيار فاضي في السؤال رقم ${i + 1}.`;
      if (new Set(texts.map((t) => t.toLowerCase())).size !== texts.length) {
        return `في اختيار مكرر في السؤال رقم ${i + 1}.`;
      }
      if (q.choices.filter((c) => c.isCorrect).length !== 1) {
        return `السؤال رقم ${i + 1} لازم يكون له إجابة صحيحة واحدة.`;
      }
    }
    return '';
  }

  async save() {
    const problem = this.problem();
    if (problem) {
      this.saveError.set(problem);
      return;
    }
    this.saveError.set('');
    this.saving.set(true);
    try {
      const list = this.draft();
      for (let i = 0; i < list.length; i++) {
        const q = list[i];
        const body: NewQuestion = {
          question: q.question.trim(),
          type: q.type,
          mark: q.mark > 0 ? q.mark : 1,
          order: i + 1,
          choices: q.choices.map((c, ci) => ({
            text: c.text.trim(),
            isCorrect: c.isCorrect,
            order: ci + 1,
          })),
        };
        await firstValueFrom(this.exams.addQuestion(this.examId(), body));
      }
      this.saving.set(false);
      this.draft.set([]);
      this.truncated.set(false);
      this.open.set(false);
      this.file.set(null);
      this.sourceText.set('');
      this.note.set('');
      this.saved.emit();
    } catch (err) {
      this.saving.set(false);
      this.saveError.set(this.message(err));
    }
  }
}
