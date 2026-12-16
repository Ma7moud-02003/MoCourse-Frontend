import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MyPaymentInfo, TeacherService } from '../../core/teacher.service';
import { CourseService } from '../../core/course.service';
import { CurriculumService, DeletedSection, Lesson, Section } from '../../core/curriculum.service';
import { UploadService } from '../../core/upload.service';
import { errorMessage } from '../../core/error-message';
import { ToastService } from '../../core/toast.service';
import { PageHero } from '../../shared/page-hero/page-hero';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { LessonRow } from './lesson-row/lesson-row';
import { lessonsCountText, unitsCountText } from '../../core/course-display';

type LessonKind = 'video' | 'pdf' | 'text';

// The teacher builds his course here: he adds sections, and lessons inside each section.
@Component({
  selector: 'app-course-content',
  imports: [PageHero, RouterLink, AppHeader, AppFooter, LessonRow],
  templateUrl: './course-content.html',
})
export class CourseContent implements OnInit {
  private route = inject(ActivatedRoute);
  private curriculum = inject(CurriculumService);
  private courses = inject(CourseService);
  private uploads = inject(UploadService);
  private toasts = inject(ToastService);
  private teacher = inject(TeacherService);

  courseId = 0;
  courseTitle = signal('');
  courseThumbnail = signal('');
  coursePublished = signal(true);
  // The teacher ended the course: the students who finished every lesson got their certificates.
  courseFinished = signal(false);
  finishBusy = signal(false);
  // the two buttons ask once before they act, because both of them touch the students' certificates
  confirmFinish = signal(false);
  confirmReopen = signal(false);
  finishNote = signal('');
  sections = signal<Section[]>([]);
  // the lessons of each section, by section id
  lessons = signal<Record<number, Lesson[]>>({});
  loading = signal(true);
  loadFailed = signal(false);

  // the numbers of the summary card
  summary = computed(() => {
    const all = Object.values(this.lessons()).flat();
    const needFile = all.filter(
      (l) => (l.type === 'video' && !l.videoUrl) || (l.type === 'pdf' && !l.pdfUrl),
    ).length;
    return {
      sections: this.sections().length,
      lessons: all.length,
      free: all.filter((l) => l.isPreview).length,
      needFile,
    };
  });

  // A lesson with something to open. The publish button stays off until there is one, because the
  // backend refuses to publish a course with no real content.
  readonly readyLessons = computed(
    () =>
      Object.values(this.lessons())
        .flat()
        .filter(
          (l) =>
            (l.type === 'video' && !!l.videoUrl) ||
            (l.type === 'pdf' && !!l.pdfUrl) ||
            (l.type === 'text' && !!(l.content ?? '').trim()),
        ).length,
  );

  // publishing from here: the course is a draft until it has a lesson with content
  publishBusy = signal(false);
  publishNote = signal('');
  publish() {
    this.publishBusy.set(true);
    this.publishNote.set('');
    // The backend refuses to publish a course whose teacher has no payment numbers, and its answer
    // comes back as a generic error. Ask first, so he is told what is actually missing.
    this.teacher.myPaymentInfo().subscribe({
      next: (info: MyPaymentInfo) => {
        const numbers = [info.instapay, info.vodafonCach, info.orangeCash, info.bankAccount];
        if (!numbers.some((value) => (value ?? '').trim().length > 0)) {
          this.publishBusy.set(false);
          this.publishNote.set(
            'قبل النشر لازم تحط أرقام الدفع بتاعتك (إنستاباي أو محفظة أو حساب بنكي) عشان الطلاب يعرفوا يدفعوا. حطها من «الإعدادات ‹ أرقام الدفع» وبعدين انشر.',
          );
          return;
        }
        this.sendPublish();
      },
      // the numbers could not be read: let the backend answer, as before
      error: () => this.sendPublish(),
    });
  }

  private sendPublish() {
    this.courses.setPublished(this.courseId, true).subscribe({
      next: () => {
        this.coursePublished.set(true);
        this.publishBusy.set(false);
        this.toasts.success('الكورس اتنشر. الطلاب هيشوفوه ويقدروا يشتروه');
      },
      error: (err: HttpErrorResponse) => {
        this.publishBusy.set(false);
        this.publishNote.set(errorMessage(err));
      },
    });
  }

  // The units he deleted. Nothing was removed: the unit and its lessons are here until he restores it.
  deleted = signal<DeletedSection[]>([]);
  restoringId = signal<number | null>(null);
  deletedNote = signal('');
  loadDeleted() {
    this.curriculum.deletedSections(this.courseId).subscribe({
      next: (list) => this.deleted.set(list),
      error: () => this.deleted.set([]),
    });
  }
  restore(section: DeletedSection) {
    this.restoringId.set(section.id);
    this.deletedNote.set('');
    this.curriculum.restoreSection(section.id).subscribe({
      next: () => {
        this.deleted.update((list) => list.filter((s) => s.id !== section.id));
        this.restoringId.set(null);
        this.loadSections();
        this.toasts.success('رجّعنا الوحدة ودروسها');
      },
      error: (err: HttpErrorResponse) => {
        this.restoringId.set(null);
        this.deletedNote.set(this.saveError(err));
      },
    });
  }

  // the sections he folded, so only their title shows
  folded = signal<Set<number>>(new Set());

  toggleFold(id: number) {
    this.folded.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  // renaming and deleting a section
  renamingId = signal<number | null>(null);
  renameText = signal('');
  deletingId = signal<number | null>(null);
  sectionBusy = signal(false);
  sectionNote = signal('');
  showSectionForm = signal(false);

  // the price of one section alone
  pricingId = signal<number | null>(null);
  // which unit's «⋯» menu is open
  sectionMenu = signal<number | null>(null);
  priceText = signal('');
  toggleSectionMenu(id: number) {
    this.sectionMenu.set(this.sectionMenu() === id ? null : id);
  }

  startPrice(section: Section) {
    this.pricingId.set(section.id);
    this.priceText.set(section.price ? String(section.price) : '');
    this.sectionNote.set('');
  }
  savePrice(section: Section) {
    const raw = this.priceText().trim();
    const price = raw ? Number(raw) : null;
    if (price !== null && (!Number.isFinite(price) || price < 10 || price > 10000)) {
      this.sectionNote.set('سعر الوحدة لازم يكون بين 10 و10000 جنيه، أو سيبه فاضي لو مش للبيع لوحده.');
      return;
    }
    this.sectionBusy.set(true);
    this.curriculum.setSectionPrice(section.id, price, null).subscribe({
      next: () => {
        this.sections.update((list) =>
          list.map((s) => (s.id === section.id ? { ...s, price, discountPrice: null } : s)),
        );
        this.sectionBusy.set(false);
        this.pricingId.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.sectionBusy.set(false);
        this.sectionNote.set(this.saveError(err));
      },
    });
  }

  startRename(section: Section) {
    this.renamingId.set(section.id);
    this.renameText.set(section.title);
    this.sectionNote.set('');
  }

  saveRename(section: Section) {
    const title = this.renameText().trim();
    if (title.length < 5 || title.length > 150) {
      this.sectionNote.set('اسم الوحدة لازم يكون بين 5 و150 حرف.');
      return;
    }
    this.sectionBusy.set(true);
    this.curriculum.renameSection(section.id, title).subscribe({
      next: () => {
        this.sections.update((list) =>
          list.map((s) => (s.id === section.id ? { ...s, title } : s)),
        );
        this.sectionBusy.set(false);
        this.renamingId.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.sectionBusy.set(false);
        this.sectionNote.set(this.saveError(err));
      },
    });
  }

  // The unit is hidden, not removed: its lessons stay and he can restore it from the deleted list.
  removeSection(section: Section) {
    this.sectionBusy.set(true);
    this.sectionNote.set('');
    this.curriculum.deleteSection(section.id).subscribe({
      next: () => {
        this.sections.update((list) => list.filter((s) => s.id !== section.id));
        this.sectionBusy.set(false);
        this.deletingId.set(null);
        this.loadDeleted();
      },
      error: (err: HttpErrorResponse) => {
        this.sectionBusy.set(false);
        this.deletingId.set(null);
        this.sectionNote.set(this.saveError(err));
      },
    });
  }

  // new section
  sectionTitle = signal('');
  sectionError = signal('');
  addingSection = signal(false);

  // new lesson: only one section has its lesson form open at a time
  openSectionId = signal<number | null>(null);
  lessonTitle = signal('');
  lessonDescription = signal('');
  lessonKind = signal<LessonKind>('video');
  lessonText = signal('');
  lessonPreview = signal(false);
  lessonFile = signal<File | null>(null);
  // 0-100 while a video/PDF goes straight to Cloudinary; null when no upload is running
  uploadProgress = signal<number | null>(null);
  lessonError = signal('');
  // A section whose lessons could not be loaded. It must never look like "no lessons": that is how a
  // failed request used to read, and the teacher thinks his lesson was not saved.
  lessonListError = signal<Record<number, boolean>>({});
  // The lesson row exists but its file is not attached yet. Pressing save again must only retry the
  // file, never create a second lesson.
  private pendingUpload = signal<{ lessonId: number; sectionId: number; kind: LessonKind } | null>(null);
  addingLesson = signal(false);

  readonly unitsCountText = unitsCountText;
  readonly lessonsCountText = lessonsCountText;
  readonly kinds: { value: LessonKind; label: string }[] = [
    { value: 'video', label: 'فيديو' },
    { value: 'pdf', label: 'ملف PDF' },
    { value: 'text', label: 'نص مكتوب' },
  ];

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.details(this.courseId).subscribe({
      next: (course) => {
        this.courseTitle.set(course.title);
        this.courseThumbnail.set(course.thumbnail);
        this.coursePublished.set(course.isPublished);
        this.courseFinished.set(!!course.isFinished);
      },
      error: () => this.courseTitle.set(''),
    });
    this.loadSections();
    this.loadDeleted();
  }

  private loadSections() {
    this.curriculum.sections(this.courseId).subscribe({
      next: (page) => {
        this.sections.set(page.data);
        this.loading.set(false);
        page.data.forEach((section) => this.loadLessons(section.id));
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      },
    });
  }

  loadLessons(sectionId: number) {
    this.curriculum.lessons(sectionId).subscribe({
      next: (list) => {
        this.lessons.update((all) => ({ ...all, [sectionId]: list }));
        this.lessonListError.update((all) => ({ ...all, [sectionId]: false }));
      },
      // a failed refresh keeps what was on screen and says so, instead of showing an empty unit
      error: () => this.lessonListError.update((all) => ({ ...all, [sectionId]: true })),
    });
  }

  retryLessons(sectionId: number) {
    this.lessonListError.update((all) => ({ ...all, [sectionId]: false }));
    this.loadLessons(sectionId);
  }

  lessonsOf(section: Section): Lesson[] {
    return this.lessons()[section.id] ?? [];
  }

  // ----- sections -----

  addSection() {
    const title = this.sectionTitle().trim();
    if (title.length < 5 || title.length > 150) {
      this.sectionError.set('اسم الوحدة لازم يكون بين 5 و150 حرف.');
      return;
    }
    this.sectionError.set('');
    this.addingSection.set(true);
    // the new section goes last
    const order = this.sections().length + 1;
    this.curriculum.addSection(this.courseId, title, order).subscribe({
      next: (section) => {
        this.sections.update((list) => [...list, section]);
        this.lessons.update((all) => ({ ...all, [section.id]: [] }));
        this.sectionTitle.set('');
        this.addingSection.set(false);
        this.showSectionForm.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.addingSection.set(false);
        this.sectionError.set(this.saveError(err));
      },
    });
  }

  // ----- lessons -----

  openLessonForm(section: Section) {
    this.openSectionId.set(section.id);
    this.lessonTitle.set('');
    this.lessonDescription.set('');
    this.lessonKind.set('video');
    this.lessonText.set('');
    this.lessonPreview.set(false);
    this.lessonFile.set(null);
    this.lessonError.set('');
  }

  closeLessonForm() {
    this.openSectionId.set(null);
  }

  // Changing the type clears the chosen file, because a video does not fit a PDF lesson.
  chooseKind(kind: LessonKind) {
    this.lessonKind.set(kind);
    this.lessonFile.set(null);
    this.lessonError.set('');
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.lessonError.set('');
    this.lessonFile.set(null);
    if (!file) return;

    const wanted = this.lessonKind() === 'video' ? 'video/' : 'application/pdf';
    if (!file.type.startsWith(wanted)) {
      input.value = '';
      this.lessonError.set(this.lessonKind() === 'video' ? 'اختار ملف فيديو.' : 'اختار ملف PDF.');
      return;
    }
    this.lessonFile.set(file);
  }

  addLesson(section: Section) {
    // one press at a time: a second press while the first is still saving must not make a second lesson
    if (this.addingLesson()) return;
    const problem = this.lessonProblem();
    if (problem) {
      this.lessonError.set(problem);
      return;
    }
    this.lessonError.set('');

    // the lesson was saved before and only its file failed: send the file again, do not save it twice
    const pending = this.pendingUpload();
    const file = this.lessonFile();
    if (pending && pending.sectionId === section.id && file) {
      this.addingLesson.set(true);
      this.uploadLessonFile(pending.lessonId, pending.kind, file, section);
      return;
    }

    this.addingLesson.set(true);

    const kind = this.lessonKind();
    const order = this.lessonsOf(section).length + 1;
    this.curriculum
      .addLesson({
        title: this.lessonTitle().trim(),
        description: this.lessonDescription().trim(),
        type: kind,
        order,
        sectionId: section.id,
        isPreview: this.lessonPreview(),
        content: kind === 'text' ? this.lessonText().trim() : undefined,
      })
      .subscribe({
        next: (lesson) => {
          // text lessons are complete now; video and PDF lessons still need their file
          const file = this.lessonFile();
          if (kind === 'text' || !file) return this.lessonDone(section);
          this.uploadLessonFile(lesson.id, kind, file, section);
        },
        error: (err: HttpErrorResponse) => {
          this.addingLesson.set(false);
          this.lessonError.set(this.saveError(err));
        },
      });
  }

  // the file goes straight to Cloudinary (the API only signs and later verifies),
  // so even a big video is not stopped by the API's request-size limit
  private uploadLessonFile(lessonId: number, kind: LessonKind, file: File, section: Section) {
    this.uploadProgress.set(0);
    this.uploads.signAndUpload(kind === 'pdf' ? 'pdf' : 'video', file).subscribe({
      next: (r) => {
        if (!r.done) {
          this.uploadProgress.set(r.progress);
          return;
        }
        this.curriculum.attachFile(lessonId, r.publicId).subscribe({
          next: () => {
            this.uploadProgress.set(null);
            this.lessonDone(section);
          },
          error: (err: HttpErrorResponse) => this.lessonFileFailed(section, err, lessonId, kind),
        });
      },
      error: (err: unknown) =>
        this.lessonFileFailed(
          section,
          err instanceof Error && err.message === 'too-big'
            ? ({ status: 413 } as HttpErrorResponse)
            : (err as HttpErrorResponse),
          lessonId,
          kind,
        ),
    });
  }

  private lessonFileFailed(section: Section, err: HttpErrorResponse, lessonId?: number, kind?: LessonKind) {
    // the lesson exists already, so we say that, keep the form open, and let him send the file again
    this.uploadProgress.set(null);
    this.addingLesson.set(false);
    if (lessonId && kind) this.pendingUpload.set({ lessonId, sectionId: section.id, kind });
    this.loadLessons(section.id);
    this.lessonError.set(
      'الدرس اتحفظ، بس الملف ما اترفعش. جرّب ترفعه تاني من نفس الفورم. ' + this.saveError(err),
    );
  }

  private lessonDone(section: Section) {
    this.toasts.success('تم رفع الدرس');
    this.addingLesson.set(false);
    this.pendingUpload.set(null);
    this.lessonError.set('');
    this.openSectionId.set(null);
    this.loadLessons(section.id);
  }

  private lessonProblem(): string {
    if (this.lessonTitle().trim().length === 0) return 'اكتب اسم الدرس.';
    if (this.lessonTitle().trim().length > 100) return 'اسم الدرس لازم يكون أقل من 100 حرف.';
    if (this.lessonKind() === 'text' && this.lessonText().trim().length === 0) {
      return 'اكتب نص الدرس.';
    }
    if (this.lessonKind() !== 'text' && !this.lessonFile()) {
      return this.lessonKind() === 'video' ? 'اختار فيديو للدرس.' : 'اختار ملف PDF للدرس.';
    }
    return '';
  }

  // ----- ending the course and opening it again -----

  // Ending the course gives a certificate to every student who finished every lesson.
  closeCourse() {
    this.finishBusy.set(true);
    this.finishNote.set('');
    this.courses.finish(this.courseId).subscribe({
      next: (r) => {
        this.finishBusy.set(false);
        this.confirmFinish.set(false);
        this.courseFinished.set(true);
        this.toasts.success(
          r.completedStudents > 0
            ? `تم إنهاء الكورس، و${r.completedStudents} طالب أخدوا شهاداتهم.`
            : 'تم إنهاء الكورس. مفيش طالب خلّص كل الدروس لحد دلوقتي.',
        );
      },
      error: (err: HttpErrorResponse) => {
        this.finishBusy.set(false);
        this.finishNote.set(this.saveError(err));
      },
    });
  }

  // Opening it again takes the certificates back, until the students finish the new lessons
  // and he ends the course once more.
  openCourseAgain() {
    this.finishBusy.set(true);
    this.finishNote.set('');
    this.courses.reopen(this.courseId).subscribe({
      next: (r) => {
        this.finishBusy.set(false);
        this.confirmReopen.set(false);
        this.courseFinished.set(false);
        this.toasts.success(
          r.revokedCertificates > 0
            ? `الكورس اتفتح تاني، و${r.revokedCertificates} شهادة اتشالت لحد ما الطلبة يخلّصوا الدروس الجديدة.`
            : 'الكورس اتفتح تاني. تقدر تضيف دروس جديدة.',
        );
      },
      error: (err: HttpErrorResponse) => {
        this.finishBusy.set(false);
        this.finishNote.set(this.saveError(err));
      },
    });
  }

  private saveError(err: HttpErrorResponse): string {
    if (err.status === 403 || err.status === 401) return 'الكورس ده مش بتاعك، مينفعش تعدّل فيه.';
    if (err.status === 413) return 'الملف كبير أوي.';
    return errorMessage(err);
  }
}
