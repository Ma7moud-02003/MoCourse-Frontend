import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { HomeworkForTeacher, StudentSolution, HomeworkService } from '../../core/homework.service';
import { dayText, dueText, handedInText, markText } from '../../core/homework-display';

// What the teacher is typing for one student before he saves it.
interface Correction {
  mark: string;
  feedback: string;
}

// تصحيح الواجب: every student of the course, what each one handed in, and the correction he writes.
@Component({
  selector: 'app-homework-review',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt, NgTemplateOutlet],
  templateUrl: './homework-review.html',
})
export class HomeworkReviewPage implements OnInit {
  private route = inject(ActivatedRoute);
  private homeworks = inject(HomeworkService);
  private toasts = inject(ToastService);

  courseId = 0;
  homeworkId = 0;
  data = signal<HomeworkForTeacher | null>(null);
  loading = signal(true);
  failed = signal('');

  // one correction per student, keyed by the student's id
  drafts = signal<Record<number, Correction>>({});
  saving = signal<number | null>(null);
  rowError = signal<Record<number, string>>({});

  // who handed in and who did not, so the ones waiting for him come first
  waiting = computed(() => (this.data()?.students ?? []).filter((s) => s.submission && !s.submission.reviewedAt));
  corrected = computed(() => (this.data()?.students ?? []).filter((s) => s.submission?.reviewedAt));
  silent = computed(() => (this.data()?.students ?? []).filter((s) => !s.submission));

  // helpers the template uses
  readonly dueText = dueText;
  readonly dayText = dayText;
  readonly markText = markText;
  readonly handedInText = handedInText;

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('courseId'));
    this.homeworkId = Number(this.route.snapshot.paramMap.get('homeworkId'));
    this.load();
  }

  private load() {
    this.loading.set(true);
    this.failed.set('');
    this.homeworks.forTeacher(this.homeworkId).subscribe({
      next: (data) => {
        this.data.set(data);
        const drafts: Record<number, Correction> = {};
        for (const student of data.students) {
          drafts[student.studentId] = {
            mark: student.submission?.mark !== null && student.submission?.mark !== undefined ? String(student.submission.mark) : '',
            feedback: student.submission?.feedback ?? '',
          };
        }
        this.drafts.set(drafts);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.failed.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  markOf(studentId: number): string {
    return this.drafts()[studentId]?.mark ?? '';
  }

  feedbackOf(studentId: number): string {
    return this.drafts()[studentId]?.feedback ?? '';
  }

  setMark(studentId: number, value: string) {
    this.drafts.update((all) => ({ ...all, [studentId]: { ...this.draft(studentId), mark: value } }));
  }

  setFeedback(studentId: number, value: string) {
    this.drafts.update((all) => ({ ...all, [studentId]: { ...this.draft(studentId), feedback: value } }));
  }

  private draft(studentId: number): Correction {
    return this.drafts()[studentId] ?? { mark: '', feedback: '' };
  }

  private setRowError(studentId: number, message: string) {
    this.rowError.update((all) => ({ ...all, [studentId]: message }));
  }

  save(student: StudentSolution) {
    const draft = this.draft(student.studentId);
    const total = this.data()?.maxMark ?? null;
    const mark = draft.mark.trim() ? Number(draft.mark) : null;
    const feedback = draft.feedback.trim();

    if (mark === null && !feedback) {
      this.setRowError(student.studentId, 'اكتب تصحيحك، أو حدد درجة.');
      return;
    }
    if (mark !== null && total === null) {
      this.setRowError(student.studentId, 'الواجب ده من غير درجة، صحّح بالكلام بس.');
      return;
    }
    if (mark !== null && total !== null && (mark < 0 || mark > total)) {
      this.setRowError(student.studentId, `الدرجة من ${total}، اكتب رقم من 0 لـ ${total}.`);
      return;
    }

    this.saving.set(student.studentId);
    this.setRowError(student.studentId, '');
    this.homeworks.review(this.homeworkId, { studentId: student.studentId, mark, feedback: feedback || null }).subscribe({
      next: (submission) => {
        this.saving.set(null);
        this.data.update((data) =>
          data
            ? {
                ...data,
                students: data.students.map((row) =>
                  row.studentId === student.studentId ? { ...row, submission } : row,
                ),
              }
            : data,
        );
        this.toasts.success(`اتحفظ تصحيح ${student.fullName}`);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(null);
        this.setRowError(student.studentId, errorMessage(err));
      },
    });
  }
}
