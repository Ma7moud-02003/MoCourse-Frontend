import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ExamQuestion, ExamService, examStatus, TeacherExam } from '../../core/exam.service';
import { examLimitText, examResultSwitchOn, examSaveError } from '../../core/exam-display';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { QuestionPicture } from '../../shared/question-picture/question-picture';
import { ExamAiPanel } from '../exam-ai-panel/exam-ai-panel';
import { ExamBankPanel } from '../exam-bank-panel/exam-bank-panel';
import { CourseService, CourseLevel } from '../../core/course.service';

// One exam on its own page: its settings, its questions, and publishing.
// Adding or editing a question opens a separate page.
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-exam-detail',
  imports: [
    RouterLink,
    AppHeader,
    AppFooter,
    PageHero,
    ExamAiPanel,
    ExamBankPanel,
    QuestionPicture,
    RichText,
  ],
  templateUrl: './exam-detail.html',
})
export class ExamDetail implements OnInit {
  readonly limitText = examLimitText;
  readonly status = examStatus;
  private route = inject(ActivatedRoute);
  private exams = inject(ExamService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private courses = inject(CourseService);

  courseId = 0;
  examId = 0;
  // the grade of this exam's course: the bank panel starts there
  courseLevel = signal<CourseLevel | null>(null);
  // the lesson this exam belongs to, when it belongs to one
  examLesson = signal<number | null>(null);
  exam = signal<TeacherExam | null>(null);
  questions = signal<ExamQuestion[]>([]);
  loading = signal(true);
  loadFailed = signal(false);

  // the settings form
  editTitle = signal('');
  editDescription = signal('');
  editPassMark = signal('');
  // the result switch, as the exam has it stored
  editShowResult = signal(true);
  newLimit = signal('');
  settingsError = signal('');
  savingExam = signal(false);

  questionError = signal('');
  publishError = signal('');
  publishing = signal(false);

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.examId = Number(this.route.snapshot.paramMap.get('examId'));
    this.loadExam(true);
    this.loadQuestions();
    this.courses.details(this.courseId).subscribe({
      next: (course) => this.courseLevel.set(course.level ?? null),
      error: () => this.courseLevel.set(null),
    });
    this.exams.details(this.examId).subscribe({
      next: (exam) => this.examLesson.set(exam.lessonId ?? null),
      error: () => this.examLesson.set(null),
    });
  }

  private loadExam(fillForm: boolean) {
    this.exams.forCourse(this.courseId).subscribe({
      next: (list) => {
        const exam = list.find((item) => item.id === this.examId) ?? null;
        this.loading.set(false);
        if (!exam) {
          this.loadFailed.set(true);
          return;
        }
        this.exam.set(exam);
        if (fillForm) {
          this.editTitle.set(exam.title);
          this.editDescription.set(exam.description ?? '');
          this.editPassMark.set(String(exam.passMark));
          this.editShowResult.set(examResultSwitchOn(exam));
        }
        this.applyOneMarkPassMark();
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      },
    });
  }

  private loadQuestions() {
    this.exams.questions(this.examId).subscribe({
      next: (list) => this.questions.set([...list].sort((a, b) => a.order - b.order)),
      error: () => this.questions.set([]),
    });
  }

  // Shows an exam time in Arabic, in the user's local time.
  when(iso: string): string {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  }

  // The new-exam form starts the pass mark at 50%. On an exam worth a single mark that is
  // half a mark, and half a mark cannot be scored, so an untouched 50 becomes 100: the only
  // way to pass a one-mark exam is to get the mark. A pass mark the teacher set on purpose is
  // left alone, and so is a published exam (the backend refuses settings once a student starts).
  private oneMarkPassMarkApplied = false;
  private applyOneMarkPassMark() {
    const exam = this.exam();
    if (!exam || this.oneMarkPassMarkApplied) return;
    if (exam.isPublished || exam.totalMarks !== 1 || exam.passMark !== 50) return;
    this.oneMarkPassMarkApplied = true;
    this.exams
      .update(exam.id, {
        title: exam.title,
        description: exam.description ?? '',
        passMark: 100,
        showResultImmediately: examResultSwitchOn(exam),
      })
      .subscribe({
        next: () => {
          this.editPassMark.set('100');
          this.loadExam(false);
        },
        // if the backend says no, the exam keeps the pass mark it already has
        error: () => undefined,
      });
  }

  // ----- the exam settings (the backend refuses once a student started it) -----

  saveExam() {
    const exam = this.exam();
    if (!exam) return;
    const title = this.editTitle().trim();
    const passMark = Number(this.editPassMark());
    if (title.length < 3 || title.length > 150) {
      this.settingsError.set('اسم الامتحان لازم يكون بين 3 و150 حرف.');
      return;
    }
    if (
      this.editPassMark() === '' ||
      !Number.isInteger(passMark) ||
      passMark < 0 ||
      passMark > 100
    ) {
      this.settingsError.set('درجة النجاح لازم تكون رقم صحيح بين 0 و100.');
      return;
    }
    const changes: {
      title: string;
      description: string;
      passMark: number;
      timeLimit?: number;
      showResultImmediately: boolean;
    } = {
      title,
      description: this.editDescription().trim(),
      passMark,
      showResultImmediately: this.editShowResult(),
    };
    if (this.newLimit() !== '') {
      const minutes = Number(this.newLimit());
      if (!Number.isInteger(minutes) || minutes < 1) {
        this.settingsError.set('اكتب عدد دقايق صحيح من 1 فوق، أو سيب المدة فاضية.');
        return;
      }
      changes.timeLimit = minutes;
    }
    this.settingsError.set('');
    this.savingExam.set(true);
    this.exams.update(exam.id, changes).subscribe({
      next: () => {
        this.savingExam.set(false);
        this.newLimit.set('');
        this.toast.success('تم حفظ تعديلات الامتحان');
        this.loadExam(false);
      },
      error: (err: HttpErrorResponse) => {
        this.savingExam.set(false);
        this.settingsError.set(examSaveError(err));
      },
    });
  }

  // The bank copied questions in: the list and the total marks both moved.
  addedFromBank() {
    this.loadQuestions();
    this.loadExam(false);
  }

  // ----- the questions -----

  // Remove one question of a draft exam.
  removeQuestion(question: ExamQuestion) {
    this.questionError.set('');
    this.exams.deleteQuestion(question.id).subscribe({
      next: () => {
        this.toast.success('تم مسح السؤال');
        this.loadQuestions();
        this.loadExam(false); // the total marks changed
      },
      error: (err: HttpErrorResponse) => this.questionError.set(examSaveError(err)),
    });
  }

  // ----- delete the whole exam (the backend says 409 once a student started it) -----

  confirmingDelete = signal(false);
  deleting = signal(false);

  deleteExam() {
    const exam = this.exam();
    if (!exam) return;
    this.deleting.set(true);
    this.exams.delete(exam.id).subscribe({
      next: () => {
        this.toast.success('تم مسح الامتحان');
        this.router.navigate(['/teacher/courses', this.courseId, 'exams']);
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(false);
        this.confirmingDelete.set(false);
        this.toast.error(
          err.status === 409 ? 'في طلاب بدأوا الامتحان ده، فمينفعش يتمسح.' : errorMessage(err),
        );
      },
    });
  }

  // ----- publish -----

  publish() {
    const exam = this.exam();
    if (!exam) return;
    if (this.questions().length === 0) {
      this.publishError.set('ضيف سؤال واحد على الأقل قبل ما تنشر الامتحان.');
      return;
    }
    this.publishError.set('');
    this.publishing.set(true);
    this.exams.publish(exam.id).subscribe({
      next: () => {
        this.publishing.set(false);
        this.toast.success('تم نشر الامتحان للطلاب');
        this.loadExam(false);
      },
      error: (err: HttpErrorResponse) => {
        this.publishing.set(false);
        this.publishError.set(examSaveError(err));
      },
    });
  }
}
