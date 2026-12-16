import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CourseDetails, CourseService, levelLabel } from '../../core/course.service';
import { CurriculumService, Lesson, Section } from '../../core/curriculum.service';
import {
  finalPrice,
  hasDiscount,
  lessonTime,
  lessonsCountText,
  priceText,
  unitsCountText,
} from '../../core/course-display';
import { errorMessage } from '../../core/error-message';
import { MessageService } from '../../core/message.service';
import { CourseProgress, ProgressService } from '../../core/progress.service';
import { CertificateService } from '../../core/certificate.service';
import { Quiz, QuizService } from '../../core/quiz.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PublicHeader } from '../../layout/public-header/public-header';
import { CourseEnroll } from './course-enroll/course-enroll';
import { CourseCodeRedeem } from './course-code-redeem/course-code-redeem';
import { CourseReviews } from './course-reviews/course-reviews';
import { realAvatar } from '../../core/avatar';
import { whatsappGroupLink } from '../../core/whatsapp-group';
import { examLimitText } from '../../core/exam-display';

// One course page: what the course is about, who teaches it, and its content
// (sections, and the lessons inside each section).
import { RichText } from '../../shared/rich-text/rich-text';

@Component({
  selector: 'app-course-details',
  imports: [RouterLink, AppHeader, PublicHeader, AppFooter, CourseEnroll, CourseCodeRedeem, CourseReviews, RichText],
  styleUrl: './course-details.css',
  templateUrl: './course-details.html',
})
export class CourseDetailsPage implements OnInit {
  readonly limitText = examLimitText;
  readonly realAvatar = realAvatar;
  private route = inject(ActivatedRoute);
  private courseService = inject(CourseService);
  private curriculum = inject(CurriculumService);
  private quizService = inject(QuizService);
  // the template picks the top bar, and asks whether this is a visitor with no account
  readonly auth = inject(AuthService);
  private progress = inject(ProgressService);
  private certificates = inject(CertificateService);
  private router = inject(Router);
  private messages = inject(MessageService);

  // "راسل المدرّس": opens the conversation with this course's teacher (students who joined only)
  messaging = signal(false);
  messageNote = signal('');

  // helpers the template uses to show a price and a lesson length
  readonly priceText = priceText;
  readonly finalPrice = finalPrice;
  readonly hasDiscount = hasDiscount;
  readonly lessonTime = lessonTime;
  readonly unitsCountText = unitsCountText;
  readonly lessonsCountText = lessonsCountText;

  course = signal<CourseDetails | null>(null);
  sections = signal<Section[]>([]);

  // How far this student got in the course (only asked when he is enrolled).
  myProgress = signal<CourseProgress | null>(null);
  // He already holds a certificate for this course (a completion from before the change).
  hasCertificate = signal(false);
  // He finished every lesson, but the teacher has not ended the course: the certificate waits for him.
  waitingForTeacher = computed(() => {
    const course = this.course();
    const progress = this.myProgress();
    return (
      !!course?.isEnrolled &&
      !this.hasCertificate() &&
      !course.isFinished &&
      !!progress &&
      progress.persentage >= 90
    );
  });
  // The teacher ended the course and this student finished it, so the certificate is issued.
  certificateReady = computed(() => {
    const course = this.course();
    if (!course?.isEnrolled) return false;
    if (this.hasCertificate()) return true;
    const progress = this.myProgress();
    return !!course.isFinished && !!progress && progress.persentage >= 90;
  });

  loading = signal(true);
  error = signal('');
  notFound = signal(false);

  // Which section is open right now, and the lessons we already downloaded for each section.
  // We download a section's lessons the first time it is opened, not all of them at once.
  openSection = signal<number | null>(null);
  lessons = signal<Record<number, Lesson[]>>({});
  lessonsLoading = signal<number | null>(null);

  // The exams of this course, shown under its content.
  quizzes = signal<Quiz[]>([]);
  quizzesLoading = signal(true);
  quizzesNote = signal(''); // one clear line when the list cannot be shown

  // How many exams a student can sit right now: the window is open and he has not finished them.
  // The list alone cannot say that, so for each open exam we ask the server for his own attempt.
  availableExams = signal(0);
  availableText = computed(() => {
    const n = this.availableExams();
    if (n === 1) return 'امتحان متاح دلوقتي';
    if (n === 2) return 'امتحانين متاحين دلوقتي';
    if (n <= 10) return `${n} امتحانات متاحة دلوقتي`;
    return `${n} امتحان متاح دلوقتي`;
  });
  // opens (or finds) the conversation with this course's teacher and goes to it
  messageTeacher() {
    const teacherId = this.course()?.Instractor?.id;
    if (!teacherId || this.messaging()) return;
    this.messaging.set(true);
    this.messageNote.set('');
    this.messages.start(teacherId).subscribe({
      next: (conversation) => {
        this.messaging.set(false);
        this.router.navigate(['/messages', conversation.id]);
      },
      error: (err: HttpErrorResponse) => {
        this.messaging.set(false);
        this.messageNote.set(
          err.status === 403
            ? 'تقدر تراسل المدرّس بعد ما اشتراكك يتأكد.'
            : errorMessage(err),
        );
      },
    });
  }

  // true for somebody with no account: the page shows him the course, and asks him to sign up for the rest
  isVisitor = computed(() => !this.auth.isLoggedIn());

  ngOnInit() {
    this.load();
  }

  load() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.notFound.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.courseService.details(id).subscribe({
      next: (course) => {
        this.course.set(course);
        this.loading.set(false);
        this.loadSections(id);
        if (this.auth.isLoggedIn()) this.loadQuizzes(id);
        else this.quizzesNote.set('سجّل دخولك عشان تشوف امتحانات الكورس.');
        if (course.isEnrolled) {
          this.progress.course(id).subscribe({
            next: (p) => this.myProgress.set(p),
            error: () => {},
          });
          this.certificates.mine().subscribe({
            next: (list) => this.hasCertificate.set(list.some((c) => c.courseTitle === course.title)),
            error: () => {},
          });
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        // 404 means the course is a draft, or it does not exist at all
        if (err.status === 404) {
          this.notFound.set(true);
          return;
        }
        this.error.set(errorMessage(err));
      },
    });
  }

  // The sections of the course. If this fails we still show the rest of the page.
  private loadSections(courseId: number) {
    this.curriculum.sections(courseId).subscribe({
      next: (page) => {
        this.sections.set(page.data);
        this.wholeAccess.set(!!page.wholeCourseAccess);
        this.sectionsLoaded.set(true);
        // open the first section, so the page does not look empty
        if (page.data.length > 0) this.toggleSection(page.data[0]);
        // the other sections' lessons come quietly, for the lesson count and the free lesson button
        page.data.slice(1).forEach((section) => this.fetchLessons(section.id));
      },
      error: () => this.sections.set([]),
    });
  }

  private fetchLessons(sectionId: number) {
    this.curriculum.lessons(sectionId).subscribe({
      next: (list) => this.lessons.update((all) => ({ ...all, [sectionId]: list })),
      error: () => {},
    });
  }

  // How many lessons we know about (all sections, once they arrived).
  totalLessons(): number {
    return Object.values(this.lessons()).reduce((sum, list) => sum + list.length, 0);
  }

  // The first lesson the teacher left open for everyone: it feeds the "free lesson" button.
  previewLesson(): Lesson | null {
    for (const section of this.sections()) {
      const found = this.lessonsOf(section).find((lesson) => lesson.isPreview);
      if (found) return found;
    }
    return null;
  }

  // "-22%" for the badge next to the price (null when there is no real discount).
  discountPercent(course: CourseDetails): number | null {
    if (!hasDiscount(course)) return null;
    return Math.round(((course.price - finalPrice(course)) / course.price) * 100);
  }

  levelText(level: string | null): string {
    return levelLabel(level);
  }

  // A student who joined goes back to the lesson he stopped at.
  // The course's WhatsApp group, only when it is a real WhatsApp link (an empty or odd value shows no button).
  groupLink(c: CourseDetails): string | null {
    return whatsappGroupLink(c.whatsappGroupUrl);
  }

  // The phone bar's button: brings the join card into view instead of jumping to the top.
  scrollToEnroll() {
    document.getElementById('enroll')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  continueLearning(courseId: number) {
    this.progress.resume(courseId).subscribe({
      next: (point) =>
        this.router.navigate(
          point ? ['/courses', courseId, 'lessons', point.lessonId] : ['/courses', courseId],
        ),
      error: () => {},
    });
  }

  // Clicking a section title opens or closes it (like a folder).
  toggleSection(section: Section) {
    if (this.openSection() === section.id) {
      this.openSection.set(null);
      return;
    }

    this.openSection.set(section.id);

    // a visitor sees the units and their prices; the lesson list itself needs an account
    if (this.isVisitor()) return;

    // already downloaded before? then just show it
    if (this.lessons()[section.id]) return;

    this.lessonsLoading.set(section.id);
    this.curriculum.lessons(section.id).subscribe({
      next: (list) => {
        this.lessons.update((all) => ({ ...all, [section.id]: list }));
        this.lessonsLoading.set(null);
      },
      error: () => this.lessonsLoading.set(null),
    });
  }

  // The exams of this course. A student who is not enrolled gets a 403 from the
  // backend, and we say that in one plain line instead of an empty box.
  loadQuizzes(courseId: number) {
    this.quizzesLoading.set(true);
    this.quizzesNote.set('');
    this.quizService.courseQuizzes(courseId).subscribe({
      next: (list) => {
        this.quizzes.set(list);
        this.quizzesLoading.set(false);
        this.markAvailable(list);
      },
      error: (err: HttpErrorResponse) => {
        this.quizzesLoading.set(false);
        this.quizzesNote.set(
          err.status === 403
            ? 'الامتحانات بتظهر بعد ما تشترك في الكورس.'
            : 'مش عارفين نجيب امتحانات الكورس دلوقتي.',
        );
      },
    });
  }

  // The exam has an opening time that has not come yet.
  notOpenYet(quiz: Quiz): boolean {
    return !!quiz.opensAt && new Date(quiz.opensAt).getTime() > Date.now();
  }

  // The exam window has passed: the exam can no longer be started, so the page says so
  // instead of offering a button that only fails.
  closed(quiz: Quiz): boolean {
    return !!quiz.closesAt && new Date(quiz.closesAt).getTime() <= Date.now();
  }

  // The teacher never set a window, so nobody can start this exam.
  noWindow(quiz: Quiz): boolean {
    return !quiz.opensAt || !quiz.closesAt;
  }

  // The exam window is open right now, so it can be started. An exam with no window
  // (both times empty) cannot be started at all, so it never counts.
  openNow(quiz: Quiz): boolean {
    if (!quiz.opensAt || !quiz.closesAt) return false;
    const now = Date.now();
    return new Date(quiz.opensAt).getTime() <= now && now < new Date(quiz.closesAt).getTime();
  }

  // For each exam whose window is open, ask whether this student already finished it.
  // A finished attempt does not count as waiting; an attempt still open does (he can carry on).
  private markAvailable(list: Quiz[]) {
    const open = list.filter((quiz) => this.openNow(quiz));
    if (open.length === 0) {
      this.availableExams.set(0);
      return;
    }
    let waiting = open.length;
    const available: number[] = [];
    const done = () => {
      waiting--;
      if (waiting === 0) this.availableExams.set(available.length);
    };
    for (const quiz of open) {
      this.quizService.mine(quiz.id).subscribe({
        next: (answer) => {
          if (!answer.attempt || !answer.attempt.finished) available.push(quiz.id);
          done();
        },
        // when we cannot tell, we do not claim an exam is waiting
        error: () => done(),
      });
    }
  }

  // An exam time in Arabic, in the user's local time.
  whenText(iso: string): string {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  }

  // The shortcut in the side card: scroll down to the exams of the course.
  goToExams() {
    document.getElementById('course-exams')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // The sections' answer: does the student own the whole course? (until it arrives, an enrolled student counts as owner)
  wholeAccess = signal(false);
  sectionsLoaded = signal(false);
  // the section he chose to buy alone (its own join card opens in the side column)
  buying = signal<Section[]>([]);

  wholeOwned(): boolean {
    const course = this.course();
    return !!course?.isEnrolled && (!this.sectionsLoaded() || this.wholeAccess());
  }

  // The whole-course join card: a student who does not own the whole course, when the course is sold whole.
  canJoin(): boolean {
    const course = this.course();
    return (
      this.auth.role() === 'student' && !!course && !course.canAccess && !this.wholeOwned() &&
      course.sellMode !== 'SECTION'
    );
  }

  // A student who is not in the course may have a code from the teacher instead of paying.
  canUseCode(): boolean {
    const course = this.course();
    return this.auth.role() === 'student' && !!course && !course.canAccess && !this.wholeOwned();
  }

  // A section he can buy on its own: the course sells by section, the section has a price, he does not own it yet.
  canBuySection(section: Section): boolean {
    const course = this.course();
    return (
      this.auth.role() === 'student' && !!course && !course.canAccess && course.sellMode !== 'COURSE' &&
      !!section.sellable && !section.hasAccess && !this.wholeOwned()
    );
  }

  sectionPrice(section: Section): number {
    return Number(section.discountPrice ?? section.price ?? 0);
  }

  buySection(section: Section) {
    this.buying.set([section]);
    document.getElementById('section-buy')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  lessonsOf(section: Section): Lesson[] {
    return this.lessons()[section.id] ?? [];
  }

  // A lesson the student can watch before joining, or one he can watch because he joined.
  canPlay(lesson: Lesson, section: Section): boolean {
    const course = this.course();
    if (lesson.isPreview || course?.canAccess) return true;
    // enrolled: the whole course, or this section he paid for
    return !!course?.isEnrolled && (!this.sectionsLoaded() ? true : this.wholeAccess() || !!section.hasAccess);
  }
}
