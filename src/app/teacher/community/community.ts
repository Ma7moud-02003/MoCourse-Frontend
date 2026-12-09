import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/error-message';
import { LessonCommunityService, TeacherQuestion, messageTime } from '../../core/lesson-community.service';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// أسئلة الطلبة: every question a student asked on one of his lessons, newest first, with the course
// and the lesson it belongs to, so he answers from one page instead of opening each lesson.
@Component({
  selector: 'app-teacher-community',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './community.html',
})
export class TeacherCommunity implements OnInit {
  private service = inject(LessonCommunityService);
  private toasts = inject(ToastService);

  readonly messageTime = messageTime;

  questions = signal<TeacherQuestion[]>([]);
  loading = signal(true);
  failed = signal(false);
  // only the questions nobody answered yet
  waitingOnly = signal(false);
  shown = computed(() =>
    this.waitingOnly() ? this.questions().filter((q) => q.answers === 0) : this.questions(),
  );
  waiting = computed(() => this.questions().filter((q) => q.answers === 0).length);

  // the question he is answering right now, and what he typed
  answerTo = signal(0);
  answerText = signal('');
  saving = signal(false);

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.failed.set(false);
    this.service.teacherQuestions().subscribe({
      next: (list) => {
        this.questions.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.failed.set(true);
        this.loading.set(false);
        this.toasts.error(errorMessage(err));
      },
    });
  }

  reply(question: TeacherQuestion) {
    if (this.answerTo() === question.id) {
      this.answerTo.set(0);
      this.answerText.set('');
      return;
    }
    this.answerTo.set(question.id);
    this.answerText.set('');
  }

  send(question: TeacherQuestion) {
    const body = this.answerText().trim();
    if (!body || this.saving()) return;
    this.saving.set(true);
    this.service.answer(question.id, body).subscribe({
      next: () => {
        this.saving.set(false);
        this.answerTo.set(0);
        this.answerText.set('');
        this.toasts.success('الرد اتبعت');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.toasts.error(errorMessage(err));
      },
    });
  }
}
