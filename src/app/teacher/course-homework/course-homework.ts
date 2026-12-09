import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { CurriculumService } from '../../core/curriculum.service';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { CourseHomework, Homework, HomeworkService } from '../../core/homework.service';
import { addedText, dueText, handedInText } from '../../core/homework-display';

// One lesson of the course, as it appears in the picker.
interface LessonOption {
  id: number;
  title: string;
  sectionTitle: string;
}

// واجب الكورس: the teacher writes a homework on a lesson, sees how many handed in, and opens the
// page where he corrects them.
@Component({
  selector: 'app-course-homework',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt],
  templateUrl: './course-homework.html',
})
export class CourseHomeworkPage implements OnInit {
  private route = inject(ActivatedRoute);
  private homeworks = inject(HomeworkService);
  private curriculum = inject(CurriculumService);
  private toasts = inject(ToastService);

  courseId = 0;
  data = signal<CourseHomework | null>(null);
  loading = signal(true);
  failed = signal('');

  // the picker: every lesson of the course, with the unit it sits in
  lessons = signal<LessonOption[]>([]);

  // the form
  showForm = signal(false);
  lessonId = signal<number | null>(null);
  title = signal('');
  instructions = signal('');
  dueAt = signal('');
  maxMark = signal('');
  saving = signal(false);
  formError = signal('');

  // deleting asks once, then deletes
  confirming = signal<number | null>(null);
  deleting = signal<number | null>(null);
  listError = signal('');

  // helpers the template uses
  readonly dueText = dueText;
  readonly addedText = addedText;
  readonly handedInText = handedInText;

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
    this.loadLessons();
  }

  private load() {
    this.loading.set(true);
    this.failed.set('');
    this.homeworks.forCourse(this.courseId).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.failed.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  // The lessons of the course, so the homework is always written on a real lesson.
  private loadLessons() {
    this.curriculum.sections(this.courseId).subscribe({
      next: (page) => {
        const sections = page.data ?? [];
        if (sections.length === 0) {
          this.lessons.set([]);
          return;
        }
        forkJoin(sections.map((section) => this.curriculum.lessons(section.id))).subscribe({
          next: (lists) => {
            const options: LessonOption[] = [];
            sections.forEach((section, index) => {
              for (const lesson of lists[index] ?? []) {
                options.push({ id: lesson.id, title: lesson.title, sectionTitle: section.title });
              }
            });
            this.lessons.set(options);
            if (options.length > 0 && this.lessonId() === null) this.lessonId.set(options[0].id);
          },
          error: () => this.lessons.set([]),
        });
      },
      error: () => this.lessons.set([]),
    });
  }

  create() {
    const lessonId = this.lessonId();
    if (!lessonId) {
      this.formError.set('اختار الدرس اللي الواجب هينزل عليه.');
      return;
    }
    if (!this.title().trim()) {
      this.formError.set('اكتب عنوان الواجب.');
      return;
    }
    if (!this.instructions().trim()) {
      this.formError.set('اكتب المطلوب من الطالب.');
      return;
    }
    const mark = this.maxMark().trim() ? Number(this.maxMark()) : null;

    this.saving.set(true);
    this.formError.set('');
    this.homeworks
      .create({
        lessonId,
        title: this.title().trim(),
        instructions: this.instructions().trim(),
        dueAt: this.dueAt() ? new Date(this.dueAt()).toISOString() : null,
        maxMark: mark && mark > 0 ? Math.round(mark) : null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showForm.set(false);
          this.title.set('');
          this.instructions.set('');
          this.dueAt.set('');
          this.maxMark.set('');
          this.load();
          this.toasts.success('الواجب اتنزل، ووصل لكل طلبة الكورس');
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.formError.set(errorMessage(err));
        },
      });
  }

  // Two taps: the first asks, the second deletes.
  remove(row: Homework) {
    if (this.confirming() !== row.id) {
      this.confirming.set(row.id);
      return;
    }
    this.deleting.set(row.id);
    this.listError.set('');
    this.homeworks.remove(row.id).subscribe({
      next: () => {
        this.deleting.set(null);
        this.confirming.set(null);
        this.data.update((data) =>
          data ? { ...data, homework: data.homework.filter((item) => item.id !== row.id) } : data,
        );
        this.toasts.success('الواجب اتحذف');
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(null);
        this.listError.set(errorMessage(err));
      },
    });
  }
}
