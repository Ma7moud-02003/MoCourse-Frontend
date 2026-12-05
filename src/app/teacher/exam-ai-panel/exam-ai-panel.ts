import { Component, input, output, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { DraftQuestion, ExamAiService, ExamDifficulty } from '../../core/exam-ai.service';
import { ExamService, NewQuestion } from '../../core/exam.service';
import { errorMessage } from '../../core/error-message';

// The AI button on the exam page: the teacher describes the exam he wants, the AI writes it,
// and he edits every question here before it is saved into the exam. Nothing is saved until
// he presses save, and then it goes through the same question endpoint the manual form uses.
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
  instructions = signal('');
  count = signal('10');
  difficulty = signal<ExamDifficulty>('medium');

  generating = signal(false);
  error = signal('');
  remaining = signal<{ leftThisMinute: number; leftToday: number } | null>(null);

  draft = signal<DraftQuestion[]>([]);
  saving = signal(false);
  saveError = signal('');

  readonly levels: { key: ExamDifficulty; label: string }[] = [
    { key: 'easy', label: 'سهل' },
    { key: 'medium', label: 'متوسط' },
    { key: 'hard', label: 'صعب' },
  ];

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

  generate() {
    const instructions = this.instructions().trim();
    const count = Number(this.count());
    if (instructions.length < 5) {
      this.error.set('اكتب وصف الامتحان اللي عايزه (٥ حروف على الأقل).');
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 30) {
      this.error.set('عدد الأسئلة لازم يكون من 1 لـ 30.');
      return;
    }
    this.error.set('');
    this.generating.set(true);
    this.ai.generate({ instructions, count, difficulty: this.difficulty() }).subscribe({
      next: (res) => {
        this.generating.set(false);
        this.remaining.set(res.remaining ?? null);
        // A copy he can edit: the server's questions are only a starting point.
        this.draft.set(
          (res.questions ?? []).map((q) => ({
            question: q.question,
            choices: q.choices.map((c) => ({ text: c.text, isCorrect: c.isCorrect })),
          })),
        );
        this.saveError.set('');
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

  addQuestion() {
    this.draft.update((list) => [
      ...list,
      {
        question: '',
        choices: [
          { text: '', isCorrect: true },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
        ],
      },
    ]);
  }

  // Every question is checked here too, so a broken one is caught before it reaches the server.
  private problem(): string {
    const list = this.draft();
    if (!list.length) return 'مفيش أسئلة تحفظها.';
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (q.question.trim().length < 5) return `السؤال رقم ${i + 1} فاضي أو قصير.`;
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
          type: 'mcq',
          mark: 1,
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
      this.open.set(false);
      this.instructions.set('');
      this.saved.emit();
    } catch (err) {
      this.saving.set(false);
      this.saveError.set(this.message(err));
    }
  }
}
