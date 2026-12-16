import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { COURSE_LEVELS, CourseLevel, levelLabel } from '../../core/course.service';
import { CurriculumService } from '../../core/curriculum.service';
import { errorMessage } from '../../core/error-message';
import {
  BankQuestion,
  DIFFICULTIES,
  QuestionBankService,
  QuestionDifficulty,
} from '../../core/question-bank.service';
import { ToastService } from '../../core/toast.service';
import { RichText } from '../../shared/rich-text/rich-text';

// "من بنك الأسئلة" inside an exam: filter his own questions, tick the ones he wants, or let the
// bank pick a set by difficulty. Inserting copies them into this exam, so the exam never changes
// when the bank does.
@Component({
  selector: 'app-exam-bank-panel',
  imports: [RouterLink, RichText],
  templateUrl: './exam-bank-panel.html',
})
export class ExamBankPanel implements OnInit {
  examId = input.required<number>();
  // the grade of the course this exam belongs to: the panel opens on it, so a question from
  // another grade cannot slip into this exam by accident
  grade = input<CourseLevel | null>(null);
  // the course this exam lives in, so the picker can offer its lessons
  courseId = input<number | null>(null);
  // the lesson of the exam itself, when it belongs to one: the picker starts there
  lessonId = input<number | null>(null);
  saved = output<void>();

  private service = inject(QuestionBankService);
  private curriculum = inject(CurriculumService);
  private toast = inject(ToastService);

  readonly levels = COURSE_LEVELS;
  readonly difficulties = DIFFICULTIES;
  readonly levelLabel = levelLabel;

  open = signal(false);
  loading = signal(false);
  items = signal<BankQuestion[]>([]);
  counts = signal({ easy: 0, medium: 0, hard: 0 });
  gradeFilter = signal<CourseLevel | ''>('');
  difficulty = signal<QuestionDifficulty | ''>('');
  lessonFilter = signal<number | null>(null);
  typeFilter = signal<'mcq' | 'true_false' | ''>('');
  lessons = signal<{ id: number; label: string }[]>([]);
  lessonsLoading = signal(false);
  search = signal('');
  picked = signal<number[]>([]);
  inserting = signal(false);
  note = signal('');

  pickEasy = signal('5');
  pickMedium = signal('10');
  pickHard = signal('5');

  // he can widen the filters himself; until he does, the panel follows the exam's own grade and lesson
  private touchedGrade = false;
  private touchedLesson = false;

  constructor() {
    effect(() => {
      const grade = this.grade();
      if (!this.touchedGrade && grade) this.gradeFilter.set(grade);
      const lesson = this.lessonId();
      if (!this.touchedLesson && lesson) this.lessonFilter.set(lesson);
    });
  }

  ngOnInit() {
    // the lesson list is small and only his own course, so it loads with the page
    this.loadLessons(this.courseId());
  }

  // The lessons of the exam's course, grouped by their unit.
  loadLessons(courseId: number | null) {
    if (!courseId) return;
    this.lessonsLoading.set(true);
    this.curriculum.sections(courseId).subscribe({
      next: (page) => {
        const sections = page.data ?? [];
        const rows: { id: number; label: string }[] = [];
        let pending = sections.length;
        if (!pending) {
          this.lessons.set([]);
          this.lessonsLoading.set(false);
          return;
        }
        for (const section of sections) {
          this.curriculum.lessons(section.id).subscribe({
            next: (list) => {
              for (const lesson of list) {
                rows.push({ id: lesson.id, label: `${section.title} › ${lesson.title}` });
              }
              if (--pending === 0) {
                this.lessons.set(rows);
                this.lessonsLoading.set(false);
              }
            },
            error: () => {
              if (--pending === 0) {
                this.lessons.set(rows);
                this.lessonsLoading.set(false);
              }
            },
          });
        }
      },
      error: () => {
        this.lessons.set([]);
        this.lessonsLoading.set(false);
      },
    });
  }

  setLesson(value: string) {
    this.touchedLesson = true;
    this.lessonFilter.set(Number(value) || null);
    this.load();
  }

  setType(value: 'mcq' | 'true_false' | '') {
    this.typeFilter.set(value);
    this.load();
  }

  toggle() {
    this.open.set(!this.open());
    if (this.open() && !this.items().length) this.load();
  }

  load() {
    this.loading.set(true);
    this.note.set('');
    this.service
      .list({
        grade: this.gradeFilter(),
        difficulty: this.difficulty(),
        type: this.typeFilter(),
        lessonId: this.lessonFilter(),
        search: this.search(),
        limit: 50,
      })
      .subscribe({
        next: (page) => {
          this.items.set(page.items);
          this.counts.set(page.counts);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.note.set(errorMessage(err));
        },
      });
  }

  setGrade(value: CourseLevel | '') {
    this.touchedGrade = true;
    this.gradeFilter.set(value);
    this.load();
  }

  setDifficulty(value: QuestionDifficulty | '') {
    this.difficulty.set(value);
    this.load();
  }

  isPicked(id: number) {
    return this.picked().includes(id);
  }

  togglePick(id: number) {
    this.picked.update((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  // 5 easy / 10 medium / 5 hard: the bank picks, he sees what came back, and it goes in as is
  autoPick() {
    this.loading.set(true);
    this.note.set('');
    this.service
      .autoPick({
        grade: this.gradeFilter(),
        lessonId: this.lessonFilter(),
        type: this.typeFilter(),
        easy: Number(this.pickEasy()) || 0,
        medium: Number(this.pickMedium()) || 0,
        hard: Number(this.pickHard()) || 0,
      })
      .subscribe({
        next: (result) => {
          this.items.set(result.items);
          this.counts.set(result.counts);
          this.picked.set(result.items.map((item) => item.id));
          this.loading.set(false);
          const short = result.report.shortfall;
          const missing = [
            short.easy ? `${short.easy} سهل` : '',
            short.medium ? `${short.medium} متوسط` : '',
            short.hard ? `${short.hard} صعب` : '',
          ]
            .filter(Boolean)
            .join(' و');
          this.note.set(
            result.report.complete
              ? `البنك اختار ${result.report.totalFound} سؤال. راجعهم وبعدين ضيفهم.`
              : `البنك لقى ${result.report.totalFound} من ${result.report.totalAsked}. ناقص: ${missing}.`,
          );
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.note.set(errorMessage(err));
        },
      });
  }

  insert() {
    if (!this.picked().length) return;
    this.inserting.set(true);
    this.note.set('');
    this.service.intoExam(this.examId(), this.picked()).subscribe({
      next: (result) => {
        this.inserting.set(false);
        this.picked.set([]);
        this.toast.success(`اتضاف ${result.added} سؤال للامتحان`);
        this.saved.emit();
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.inserting.set(false);
        this.note.set(errorMessage(err));
      },
    });
  }

  difficultyClass(value: QuestionDifficulty): string {
    if (value === 'easy') return 'bg-mint-light text-mint-ink';
    if (value === 'hard') return 'bg-[#fdebe4] text-[#a3402a]';
    return 'bg-art text-plum';
  }
}
