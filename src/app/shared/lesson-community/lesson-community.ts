import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/error-message';
import { CommunityQuestion, LessonCommunityService, messageTime } from '../../core/lesson-community.service';
import { ToastService } from '../../core/toast.service';

// "أسئلة الطلبة": the community under one lesson. A student asks, a classmate or the teacher
// answers. Only the people of the course can read it: the enrolled students, the teacher and his assistants.
@Component({
  selector: 'app-lesson-community',
  imports: [RouterLink],
  templateUrl: './lesson-community.html',
})
export class LessonCommunity {
  private service = inject(LessonCommunityService);
  private toasts = inject(ToastService);

  lessonId = input.required<number>();

  readonly messageTime = messageTime;

  open = signal(false);
  questions = signal<CommunityQuestion[]>([]);
  canModerate = signal(false);
  loaded = signal(false);
  locked = signal(false); // not in the course: no community
  error = signal('');
  text = signal('');
  saving = signal(false);
  answerTo = signal(0);
  answerText = signal('');
  answerSaving = signal(false);

  constructor() {
    // a new lesson: forget the old thread and read this lesson's
    effect(() => {
      const id = this.lessonId();
      untracked(() => this.load(id));
    });
  }

  private load(id: number) {
    this.questions.set([]);
    this.loaded.set(false);
    this.locked.set(false);
    this.error.set('');
    this.text.set('');
    this.answerTo.set(0);
    this.answerText.set('');
    this.service.thread(id).subscribe({
      next: (thread) => {
        if (id !== this.lessonId()) return;
        this.questions.set(thread.questions);
        this.canModerate.set(thread.canModerate);
        this.loaded.set(true);
      },
      error: (err: HttpErrorResponse) => {
        if (id !== this.lessonId()) return;
        this.loaded.set(true);
        if (err.status === 403 || err.status === 401) this.locked.set(true);
        else this.error.set(errorMessage(err));
      },
    });
  }

  ask() {
    const body = this.text().trim();
    if (!body || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.service.ask(this.lessonId(), body).subscribe({
      next: () => {
        this.saving.set(false);
        this.text.set('');
        this.toasts.success('سؤالك اتنشر، وأي حد في الكورس يرد عليه');
        this.load(this.lessonId());
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }

  startAnswer(question: CommunityQuestion) {
    this.answerTo.set(this.answerTo() === question.id ? 0 : question.id);
    this.answerText.set('');
  }

  sendAnswer(question: CommunityQuestion) {
    const body = this.answerText().trim();
    if (!body || this.answerSaving()) return;
    this.answerSaving.set(true);
    this.error.set('');
    this.service.answer(question.id, body).subscribe({
      next: () => {
        this.answerSaving.set(false);
        this.answerTo.set(0);
        this.answerText.set('');
        this.load(this.lessonId());
      },
      error: (err: HttpErrorResponse) => {
        this.answerSaving.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }

  remove(id: number) {
    this.service.remove(id).subscribe({
      next: () => this.load(this.lessonId()),
      error: (err: HttpErrorResponse) => this.toasts.error(errorMessage(err)),
    });
  }

  roleLabel(role: CommunityQuestion['authorRole']): string {
    if (role === 'teacher') return 'المدرّس';
    if (role === 'assistant') return 'مساعد المدرّس';
    return '';
  }
}
