import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { COURSE_LEVELS, CourseLevel, levelLabel } from '../../core/course.service';
import { CurriculumService } from '../../core/curriculum.service';
import { ConfirmService } from '../../core/confirm.service';
import { errorMessage } from '../../core/error-message';
import { TeacherCourse, TeacherService } from '../../core/teacher.service';
import {
  BankPage,
  BankQuestion,
  DIFFICULTIES,
  QuestionBankService,
  QuestionDifficulty,
} from '../../core/question-bank.service';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';
import { RichText } from '../../shared/rich-text/rich-text';

// بنك الأسئلة: every question the teacher wrote, with its difficulty, ready to be used in any exam.
// A question used in an exam is copied, so editing or deleting it here never changes an exam a
// student already sat.
@Component({
  selector: 'app-question-bank',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt, RichText],
  templateUrl: './question-bank.html',
})
export class QuestionBank implements OnInit {
  private service = inject(QuestionBankService);
  private teacher = inject(TeacherService);
  private curriculum = inject(CurriculumService);
  private toast = inject(ToastService);
  private confirms = inject(ConfirmService);

  readonly levels = COURSE_LEVELS;
  readonly difficulties = DIFFICULTIES;
  readonly levelLabel = levelLabel;

  data = signal<BankPage | null>(null);
  loading = signal(true);
  failed = signal(false);

  // the filters
  grade = signal<CourseLevel | ''>('');
  difficulty = signal<QuestionDifficulty | ''>('');
  search = signal('');
  courseFilter = signal<number | null>(null);
  lessonFilter = signal<number | null>(null);
  page = signal(1);

  // his courses, and the lessons inside them: a question can be tied to the lesson it came from,
  // which is what makes "grade plus lesson" filtering work
  courses = signal<TeacherCourse[]>([]);
  lessonOptions = signal<{ id: number; label: string }[]>([]);
  formLessons = signal<{ id: number; label: string }[]>([]);
  lessonsLoading = signal(false);

  // writing a new question
  formOpen = signal(false);
  text = signal('');
  kind = signal<'mcq' | 'true_false'>('mcq');
  hardness = signal<QuestionDifficulty>('medium');
  mark = signal('1');
  formGrade = signal<CourseLevel | ''>('');
  formCourse = signal<number | null>(null);
  formLesson = signal<number | null>(null);
  // the question being edited: empty means the form writes a new one
  editingId = signal<number | null>(null);
  choiceTexts = signal<string[]>(['', '', '', '']);
  correct = signal(0);
  busy = signal(false);
  problem = signal('');

  // the one-click pick
  pickEasy = signal('5');
  pickMedium = signal('10');
  pickHard = signal('5');
  picked = signal<BankQuestion[] | null>(null);
  pickNote = signal('');

  total = computed(() => this.data()?.totalInBank ?? 0);
  pageCount = computed(() => this.data()?.totalPages ?? 1);

  ngOnInit() {
    this.load();
    this.teacher.myCourses().subscribe({
      next: (list) => this.courses.set(list),
      error: () => this.courses.set([]),
    });
  }

  // The lessons of one course, grouped by their unit, as one list to pick from.
  loadLessons(courseId: number | null, into: 'filter' | 'form') {
    const target = into === 'filter' ? this.lessonOptions : this.formLessons;
    if (!courseId) {
      target.set([]);
      return;
    }
    this.lessonsLoading.set(true);
    this.curriculum.sections(courseId).subscribe({
      next: (page) => {
        const sections = page.data ?? [];
        const rows: { id: number; label: string }[] = [];
        let pending = sections.length;
        if (!pending) {
          target.set([]);
          this.lessonsLoading.set(false);
          return;
        }
        for (const section of sections) {
          this.curriculum.lessons(section.id).subscribe({
            next: (lessons) => {
              for (const lesson of lessons) {
                rows.push({ id: lesson.id, label: `${section.title} › ${lesson.title}` });
              }
              if (--pending === 0) {
                target.set(rows);
                this.lessonsLoading.set(false);
              }
            },
            error: () => {
              if (--pending === 0) {
                target.set(rows);
                this.lessonsLoading.set(false);
              }
            },
          });
        }
      },
      error: () => {
        target.set([]);
        this.lessonsLoading.set(false);
      },
    });
  }

  setCourseFilter(id: string) {
    const courseId = Number(id) || null;
    this.courseFilter.set(courseId);
    this.lessonFilter.set(null);
    this.loadLessons(courseId, 'filter');
    this.page.set(1);
    this.load();
  }

  setLessonFilter(id: string) {
    this.lessonFilter.set(Number(id) || null);
    this.page.set(1);
    this.load();
  }

  setPage(next: number) {
    if (next < 1 || next > this.pageCount()) return;
    this.page.set(next);
    this.load();
  }

  load() {
    this.loading.set(true);
    this.service
      .list({
        grade: this.grade(),
        difficulty: this.difficulty(),
        search: this.search(),
        lessonId: this.lessonFilter(),
        page: this.page(),
        limit: 20,
      })
      .subscribe({
        next: (page) => {
          this.data.set(page);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.failed.set(true);
        },
      });
  }

  setGrade(value: CourseLevel | '') {
    this.grade.set(value);
    this.page.set(1);
    this.load();
  }

  setDifficulty(value: QuestionDifficulty | '') {
    this.difficulty.set(value);
    this.page.set(1);
    this.load();
  }

  openForm() {
    this.formOpen.set(true);
    this.problem.set('');
    this.editingId.set(null);
    this.text.set('');
    this.kind.set('mcq');
    this.hardness.set('medium');
    this.mark.set('1');
    this.formGrade.set(this.grade() || '');
    this.formCourse.set(this.courseFilter());
    this.formLesson.set(null);
    this.formLessons.set([]);
    if (this.courseFilter()) this.loadLessons(this.courseFilter(), 'form');
    this.choiceTexts.set(['', '', '', '']);
    this.correct.set(0);
  }

  // Fixing a question he already wrote: the form fills with it and saving updates it in place.
  edit(question: BankQuestion) {
    this.formOpen.set(true);
    this.problem.set('');
    this.editingId.set(question.id);
    this.text.set(question.question);
    this.kind.set(question.type);
    this.hardness.set(question.difficulty);
    this.mark.set(String(question.mark));
    this.formGrade.set(question.grade ?? '');
    this.formCourse.set(question.courseId ?? null);
    this.formLesson.set(question.lessonId ?? null);
    this.formLessons.set([]);
    if (question.courseId) this.loadLessons(question.courseId, 'form');
    const choices = [...question.choices].sort((a, b) => a.order - b.order).map((c) => c.text);
    this.choiceTexts.set(question.type === 'true_false' ? ['صح', 'غلط'] : choices);
    this.correct.set(Math.max(0, question.choices.findIndex((c) => c.isCorrect)));
  }

  setFormLesson(id: string) {
    this.formLesson.set(Number(id) || null);
  }

  setFormCourse(id: string) {
    const courseId = Number(id) || null;
    this.formCourse.set(courseId);
    this.formLesson.set(null);
    this.formLessons.set([]);
    this.loadLessons(courseId, 'form');
  }

  setChoice(index: number, value: string) {
    this.choiceTexts.update((list) => list.map((text, i) => (i === index ? value : text)));
  }

  // صح وغلط is just two fixed choices with one right answer
  setKind(kind: 'mcq' | 'true_false') {
    this.kind.set(kind);
    this.correct.set(0);
    if (kind === 'true_false') this.choiceTexts.set(['صح', 'غلط', '', '']);
  }

  save() {
    const text = this.text().trim();
    if (text.length < 3) {
      this.problem.set('اكتب السؤال.');
      return;
    }
    // a lesson carries its grade with it, so the grade is only asked for when there is no lesson
    if (!this.formGrade() && !this.formLesson()) {
      this.problem.set('اختار الصف اللي السؤال بيخصه، أو الدرس اللي السؤال منه.');
      return;
    }
    const mark = Number(this.mark());
    if (!Number.isInteger(mark) || mark < 1) {
      this.problem.set('درجة السؤال لازم تكون رقم صحيح من ١ وطالع.');
      return;
    }
    const texts = this.kind() === 'true_false' ? ['صح', 'غلط'] : this.choiceTexts().map((t) => t.trim());
    const filled = texts.filter((t) => t.length > 0);
    if (filled.length < 2) {
      this.problem.set('اكتب اختيارين على الأقل.');
      return;
    }
    if (!texts[this.correct()]) {
      this.problem.set('علّم على الإجابة الصح.');
      return;
    }

    const body = {
      question: text,
      type: this.kind(),
      difficulty: this.hardness(),
      mark,
      ...(this.formLesson()
        ? { lessonId: this.formLesson() as number }
        : { grade: this.formGrade() as CourseLevel }),
      choices: texts
        .map((choice, i) => ({ text: choice, isCorrect: i === this.correct(), order: i + 1 }))
        .filter((choice) => choice.text.length > 0),
    };
    const editing = this.editingId();
    this.busy.set(true);
    this.problem.set('');
    const request = editing
      ? this.service.update(editing, body as never)
      : this.service.create(body as never);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.toast.success(editing ? 'السؤال اتعدّل' : 'السؤال اتحفظ في بنك الأسئلة');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.problem.set(errorMessage(err));
      },
    });
  }

  async remove(question: BankQuestion) {
    const sure = await this.confirms.ask({
      message: 'تحذف السؤال من البنك؟ الامتحانات اللي فيه نسخة منه مش هتتأثر.',
      danger: true,
    });
    if (!sure) return;
    this.service.remove(question.id).subscribe({
      next: () => {
        this.toast.success('السؤال اتشال من البنك');
        this.load();
      },
      error: (err: HttpErrorResponse) => this.toast.error(errorMessage(err)),
    });
  }

  // 5 easy / 10 medium / 5 hard, taken at random from what matches the filters
  pick() {
    this.busy.set(true);
    this.pickNote.set('');
    this.picked.set(null);
    this.service
      .autoPick({
        grade: this.grade(),
        easy: Number(this.pickEasy()) || 0,
        medium: Number(this.pickMedium()) || 0,
        hard: Number(this.pickHard()) || 0,
      })
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          this.picked.set(result.items);
          const short = result.report.shortfall;
          const missing = [
            short.easy ? `${short.easy} سهل` : '',
            short.medium ? `${short.medium} متوسط` : '',
            short.hard ? `${short.hard} صعب` : '',
          ]
            .filter(Boolean)
            .join(' و');
          this.pickNote.set(
            result.report.complete
              ? `لقينا ${result.report.totalFound} سؤال زي ما طلبت.`
              : `لقينا ${result.report.totalFound} من ${result.report.totalAsked}. ناقص في البنك: ${missing}.`,
          );
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.pickNote.set(errorMessage(err));
        },
      });
  }

  difficultyClass(value: QuestionDifficulty): string {
    if (value === 'easy') return 'bg-mint-light text-mint-ink';
    if (value === 'hard') return 'bg-[#fdebe4] text-[#a3402a]';
    return 'bg-art text-plum';
  }
}
