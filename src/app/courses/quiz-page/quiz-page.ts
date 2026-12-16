import { QuestionPicture } from '../../shared/question-picture/question-picture';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/error-message';
import {
  AttemptReview,
  isFinishedResult,
  MyAttempt,
  Quiz,
  QuizQuestion,
  QuizResult,
  QuizService,
} from '../../core/quiz.service';
import { ExamArt } from '../../shared/art/student-art';
import { RichText } from '../../shared/rich-text/rich-text';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { examCloseText, examLimitText } from '../../core/exam-display';
import { safePercent } from '../../core/progress.service';

// Taking one exam: one question at a time, an answer saved as soon as it is picked,
// then the score at the end.
@Component({
  selector: 'app-quiz-page',
  imports: [RouterLink, AppHeader, AppFooter, ExamArt, QuestionPicture, RichText],
  templateUrl: './quiz-page.html',
})
export class QuizPage implements OnInit, OnDestroy {
  readonly limitText = examLimitText;
  private route = inject(ActivatedRoute);
  private confirm = inject(ConfirmService);
  private quizzes = inject(QuizService);

  // where we came from, for the "back to the course" link
  courseId = 0;

  loading = signal(true);
  // The first screen: what the exam is, before he starts it (starting opens his one attempt).
  intro = signal(true);
  errorText = signal('');

  // The exam itself (title, marks, time limit). It comes from the course's exam list,
  // so the page can show what he is answering. Missing only if that list cannot be read.
  quiz = signal<Quiz | null>(null);

  attemptId = signal<number | null>(null);
  questions = signal<QuizQuestion[]>([]);
  // the choice the student picked for each question: questionId -> choiceId
  picked = signal<Record<number, number>>({});
  current = signal(0); // which question is on screen
  saving = signal(false);
  submitting = signal(false);
  result = signal<QuizResult | null>(null);
  // His own attempt on this exam, if he has one: the first screen says "you finished this"
  // instead of letting him press start and collect a 409.
  mine = signal<MyAttempt | null>(null);
  // The answers review, which the server only releases after the exam window closes.
  review = signal<AttemptReview | null>(null);

  // The countdown. The deadline comes from the server, and we compare it with the
  // server's own clock, so a wrong clock on the student's phone changes nothing.
  secondsLeft = signal<number | null>(null);
  private deadline = 0; // the deadline, in our own clock's milliseconds
  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('courseId'));
    const quizId = Number(this.route.snapshot.paramMap.get('quizId'));

    if (!quizId) {
      this.loading.set(false);
      this.errorText.set('الامتحان مش موجود.');
      return;
    }

    // The exam details for the first screen (the start call does not send them).
    // Only a student who joined the course can read the list; others get a clear message.
    this.quizzes.courseQuizzes(this.courseId).subscribe({
      next: (list) => {
        this.quiz.set(list.find((item) => item.id === quizId) ?? null);
        this.loading.set(false);
        if (!this.quiz()) this.errorText.set('الامتحان مش موجود أو مش متاح لك.');
        else this.loadMine(quizId);
      },
      error: (err: HttpErrorResponse) => this.showStartError(err),
    });
  }

  // The exam has an opening time that has not come yet.
  notOpenYet(quiz: Quiz): boolean {
    return !!quiz.opensAt && new Date(quiz.opensAt).getTime() > Date.now();
  }

  // Does he already have a finished attempt on this exam? Read on load, so the first
  // screen can show his score and a "see your result" button.
  private loadMine(quizId: number) {
    this.quizzes.mine(quizId).subscribe({
      next: (answer) => this.mine.set(answer.attempt),
      error: () => undefined,
    });
  }

  // "شوف نتيجتك": show the result he already has, without opening a new attempt.
  showResult() {
    const mine = this.mine();
    if (!mine?.result) {
      this.begin();
      return;
    }
    this.intro.set(false);
    this.loading.set(false);
    this.setResult(mine.result);
  }

  // Every place a result arrives goes through here, so the review is loaded the same way.
  private setResult(result: QuizResult) {
    this.result.set(result);
    this.loadReview(result.attemptId);
  }

  // The answers review. The server refuses it until the exam window closes, so a 403 here
  // is expected while the exam is still open: the page shows when the review opens instead.
  private loadReview(attemptId: number) {
    if (!this.result()?.reviewAvailable || this.review()) return;
    this.quizzes.review(attemptId).subscribe({
      next: (review) => this.review.set(review),
      error: () => undefined,
    });
  }

  // The choice he picked for a review question, as text (or a dash when he skipped it).
  pickedText(choices: { id: number; text: string }[], chosenChoiceId: number | null): string {
    return choices.find((choice) => choice.id === chosenChoiceId)?.text ?? 'ماجاوبتش';
  }

  // The right answer for a review question.
  correctText(choices: { id: number; text: string; isCorrect: boolean }[]): string {
    return choices.find((choice) => choice.isCorrect)?.text ?? '';
  }

  // An exam time in Arabic, in the user's local time.
  whenText(iso: string): string {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  }

  // "يوم ١٢ ديسمبر الساعة ١٠ مساءً": when the exam closes, for the lines that say when the result
  // and the answers review open.
  cairoWhen(iso: string | null): string {
    return examCloseText(iso);
  }

  // "ابدأ الامتحان": starting also tells us whether he already has an attempt:
  // open (continue it) or finished (show the score straight away).
  begin() {
    const quizId = Number(this.route.snapshot.paramMap.get('quizId'));
    this.intro.set(false);
    this.loading.set(true);
    this.quizzes.start(quizId).subscribe({
      next: (answer) => {
        // He already finished this exam: the backend sends the score itself.
        if (isFinishedResult(answer)) {
          this.setResult(answer);
          this.loading.set(false);
          return;
        }
        this.attemptId.set(answer.attemptId);
        this.startCountdown(answer.expiresAt, answer.serverNow);
        this.loadAnswers(answer.answers ?? []);
        this.loadQuestions(answer.attemptId);
      },
      error: (err: HttpErrorResponse) => this.showStartError(err),
    });
  }

  // How far the server's clock is from ours, applied to the deadline.
  private startCountdown(expiresAt: string, serverNow: string) {
    const clockGap = new Date(serverNow).getTime() - Date.now();
    this.deadline = new Date(expiresAt).getTime() - clockGap;
    this.tick();
    this.timerId = setInterval(() => this.tick(), 1000);
  }

  private tick() {
    const left = Math.max(0, Math.round((this.deadline - Date.now()) / 1000));
    this.secondsLeft.set(left);
    // time is up: hand the exam in with the answers he already saved
    if (left === 0) {
      this.stopCountdown();
      this.send();
    }
  }

  private stopCountdown() {
    if (this.timerId !== null) clearInterval(this.timerId);
    this.timerId = null;
  }

  ngOnDestroy() {
    this.stopCountdown();
  }

  // 3725 seconds becomes "1:02:05", 125 becomes "2:05"
  clock(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = String(seconds % 60).padStart(2, '0');
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${rest}`;
    return `${minutes}:${rest}`;
  }

  private loadQuestions(attemptId: number) {
    this.quizzes.questions(attemptId).subscribe({
      next: (data) => {
        this.questions.set(data.questions);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorText.set(errorMessage(err));
      },
    });
  }

  // Answers he saved before (when an attempt was resumed) are already chosen.
  private loadAnswers(answers: { questionId: number; choiceId: number }[]) {
    const map: Record<number, number> = {};
    for (const answer of answers) map[answer.questionId] = answer.choiceId;
    this.picked.set(map);
  }

  private showStartError(err: HttpErrorResponse) {
    this.loading.set(false);

    // An exam he already finished answers 409, but the answer still carries the score.
    const body = err.error as { result?: QuizResult } | null;
    if (err.status === 409 && body?.result) {
      this.setResult(body.result);
      return;
    }

    // 403 also means "the exam has not opened yet": the backend sends the opening time with it.
    const opens = (err.error as { opensAt?: string } | null)?.opensAt;
    if (err.status === 403 && opens) {
      this.errorText.set(`الامتحان لسه مبدأش. بيبدأ ${this.whenText(opens)}.`);
    } else if (err.status === 403) {
      this.errorText.set('الامتحان ده للطلبة المشتركين في الكورس. اشترك الأول وبعدها تقدر تدخله.');
    } else if (err.status === 409) {
      this.errorText.set('الامتحان مش مفتوح دلوقتي. اسأل المدرّس عن ميعاده.');
    } else {
      this.errorText.set(errorMessage(err));
    }
  }

  // Picking a choice saves it right away, so a refresh does not lose the answer.
  choose(question: QuizQuestion, choiceId: number) {
    const attemptId = this.attemptId();
    if (!attemptId) return;

    this.picked.update((all) => ({ ...all, [question.id]: choiceId }));
    this.saving.set(true);
    this.quizzes.saveAnswer(attemptId, question.id, choiceId).subscribe({
      next: () => this.saving.set(false),
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        // The exam window closed while he was answering: the backend closes the attempt
        // and grades what he saved, so we show that score instead of losing it.
        const body = err.error as { result?: QuizResult } | null;
        if (err.status === 409 && body?.result) {
          this.setResult(body.result);
          return;
        }
        this.errorText.set(errorMessage(err));
      },
    });
  }

  pickedChoice(questionId: number): number | null {
    return this.picked()[questionId] ?? null;
  }

  answeredCount(): number {
    return Object.keys(this.picked()).length;
  }

  next() {
    if (this.current() < this.questions().length - 1) this.current.update((i) => i + 1);
  }

  previous() {
    if (this.current() > 0) this.current.update((i) => i - 1);
  }

  // The one way to hand the exam in: one button at the end, and it asks before it sends.
  async submit() {
    const total = this.questions().length;
    const missing = total - this.answeredCount();
    const ok = await this.confirm.ask({
      message:
        missing > 0
          ? `لسه ${missing} سؤال من ${total} من غير إجابة. تسلّم الامتحان كده؟`
          : 'تسلّم الامتحان؟ مش هتقدر تعدّل إجاباتك بعد كده.',
      confirmText: 'سلّم الامتحان',
      cancelText: 'لسه بفكر',
    });
    if (ok) this.send();
  }

  // Hand the exam in. The backend grades it and sends the score back.
  private send() {
    const attemptId = this.attemptId();
    if (!attemptId) return;

    this.stopCountdown();
    this.submitting.set(true);
    this.quizzes.submit(attemptId).subscribe({
      next: (result) => {
        this.setResult(result);
        this.submitting.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        // already graded (for example the time ended first): show that score
        const body = err.error as { result?: QuizResult } | null;
        if (err.status === 409 && body?.result) {
          this.setResult(body.result);
          return;
        }
        this.errorText.set(errorMessage(err));
      },
    });
  }

  // The percentage as a whole number, never NaN, for the ring and the big number.
  percent(result: QuizResult): number {
    return safePercent(result.percentage);
  }

  // The colored part of the ring: that share of the circle's length (2 × π × 52).
  ringDash(result: QuizResult): string {
    const circle = 326.7;
    return `${(circle * this.percent(result)) / 100} ${circle}`;
  }

  // A friendly line for the score card: "نجحت" or "لسه محتاج درجة أعلى".
  passedText(result: QuizResult): string {
    return result.passed
      ? 'عدّيت درجة النجاح. شوف الدرس اللي بعده وكمّل في الكورس.'
      : 'راجع الدرس ده تاني، وكلّم المدرّس لو محتاج توضيح في حاجة.';
  }
}
