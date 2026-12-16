import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, ParamMap, RouterLink } from '@angular/router';
import { CurriculumService, Lesson, Section } from '../../core/curriculum.service';
import { VideoPlayer } from '../../shared/video-player/video-player';
import { UserService } from '../../core/user.service';
import { lessonTime } from '../../core/course-display';
import { errorMessage } from '../../core/error-message';
import { LessonDetails, LessonService } from '../../core/lesson.service';
import { Quiz, QuizService } from '../../core/quiz.service';
import { CourseProgress, ProgressService } from '../../core/progress.service';
import { CourseService } from '../../core/course.service';
import { CertificateService } from '../../core/certificate.service';
import { HomeworkForStudent, HomeworkService } from '../../core/homework.service';
import { dueText, stateLabel, stateTone } from '../../core/homework-display';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';

// One section of the course with the lessons inside it, for the outline beside the lesson.
interface OutlineGroup {
  section: Section;
  lessons: Lesson[];
}

// One lesson, opened from the course page: the video, the file, or the written text.
import { RichText } from '../../shared/rich-text/rich-text';
import { LessonNotes } from '../../shared/lesson-notes/lesson-notes';
import { LessonCommunity } from '../../shared/lesson-community/lesson-community';

@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, AppHeader, AppFooter, VideoPlayer, PageHero, MiniArt, RichText, LessonNotes, LessonCommunity],
  templateUrl: './lesson-page.html',
})
export class LessonPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private lessons = inject(LessonService);
  private curriculum = inject(CurriculumService);
  private progress = inject(ProgressService);
  private quizService = inject(QuizService);
  private users = inject(UserService);
  private courses = inject(CourseService);
  private certificates = inject(CertificateService);
  private homeworks = inject(HomeworkService);

  // Text drifting over the video: his name and email. Empty until the account is read.
  watermark = signal('');
  // The video could not be played (a Bunny video that is still processing, most often).
  videoFailed = signal(false);

  lesson = signal<LessonDetails | null>(null);
  loading = signal(true);
  errorText = signal('');

  // The course we came from, so the "back to the course" link works.
  courseId = 0;
  lessonId = 0;

  // The course outline beside the lesson, and the lesson before and after this one.
  outline = signal<OutlineGroup[]>([]);
  previousLesson = computed(() => this.neighbour(-1));
  nextLesson = computed(() => this.neighbour(1));
  private allLessons = computed(() => this.outline().flatMap((group) => group.lessons));

  // The ids of the lessons he finished (for the check marks in the outline),
  // and the exams of the course (they need him to be enrolled, so they may stay empty).
  doneIds = signal<number[]>([]);
  quizzes = signal<Quiz[]>([]);

  // الواجب: the homework the teacher hung on this lesson, with his own state in each
  homework = signal<HomeworkForStudent[]>([]);
  readonly dueText = dueText;
  readonly stateLabel = stateLabel;
  readonly stateTone = stateTone;

  // Progress. It stays empty for a lesson he cannot track (a preview before he joins).
  done = signal(false);
  courseProgress = signal<CourseProgress | null>(null);
  // The teacher ended the course. Until he does, a student who finished every lesson only waits:
  // the certificate is issued at that moment, not when the last lesson is watched.
  courseFinished = signal(false);
  // A student who was already completed under the old rule keeps his certificate, so he is never
  // told that he is waiting for the teacher.
  hasCertificate = signal(false);
  savingDone = signal(false);
  private startAt = 0; // the second to open the video at
  private lastSent = -1; // the second we last sent, so the same second is never sent twice
  private startSaved = false; // we already told the server he opened this lesson
  private liveSecond = 0; // the last second the player reported, kept so leaving can still send it
  private liveDuration = 0; // the video's own length, as the player reported it
  private videoEl: HTMLVideoElement | null = null; // the player, so we can still read it as the page closes

  // helpers the template uses
  readonly lessonTime = lessonTime;

  // The page stays alive when only the lesson number in the address changes
  // (next / previous), so we listen to the address instead of reading it once.
  ngOnInit() {
    this.users.me().subscribe({
      next: (r) => this.watermark.set([r.personalInfo.fullName, r.personalInfo.email].filter(Boolean).join(' · ')),
      error: () => undefined,
    });
    this.route.paramMap.subscribe((params) => this.open(params));
  }

  private open(params: ParamMap) {
    // He moved to another lesson: keep where he reached in the one he is leaving.
    this.flushVideo();
    this.courseId = Number(params.get('courseId'));
    const id = Number(params.get('lessonId'));
    this.lessonId = id;
    this.lesson.set(null);
    this.videoFailed.set(false);
    this.errorText.set('');
    this.loading.set(true);
    this.done.set(false);
    this.startAt = 0;
    this.lastSent = -1;
    this.startSaved = false;
    this.liveSecond = 0;
    this.liveDuration = 0;
    this.videoEl = null;
    this.doneIds.set([]);
    this.homework.set([]);
    this.courseProgress.set(null);
    this.courseFinished.set(false);

    if (!id) {
      this.loading.set(false);
      this.errorText.set('الدرس مش موجود.');
      return;
    }

    if (this.courseId) {
      this.courses.details(this.courseId).subscribe({
        next: (course) => {
          this.courseFinished.set(!!course.isFinished);
          if (!course.isFinished) this.loadCertificateState(course.title);
        },
        error: () => undefined,
      });
    }

    this.lessons.get(id).subscribe({
      next: (lesson) => {
        this.lesson.set(lesson);
        this.loading.set(false);
        this.loadOutline(this.courseId);
        this.loadProgress();
        this.loadQuizzes();
        this.loadHomework(id);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        // 401 means the lesson is real but needs a subscription (the backend says so).
        if (err.status === 401) {
          this.errorText.set(
            'الدرس ده جزء من كورس مدفوع. اشترك في الكورس الأول وبعدها تقدر تفتحه.',
          );
        } else if (err.status === 404) {
          this.errorText.set('الدرس مش موجود أو مش متاح لك.');
        } else {
          this.errorText.set(errorMessage(err));
        }
      },
    });
  }

  // Does he already hold a certificate for this course? (a completion from before the change)
  private loadCertificateState(courseTitle: string) {
    this.certificates.mine().subscribe({
      next: (list) => this.hasCertificate.set(list.some((c) => c.courseTitle === courseTitle)),
      error: () => undefined,
    });
  }

  // What he finished so far: this lesson, and the whole course.
  private loadProgress() {
    this.progress.lesson(this.lessonId).subscribe({
      next: (p) => {
        this.done.set(p.completed);
        // A finished video starts from the beginning. An unfinished one continues where he stopped.
        this.startAt = p.completed ? 0 : p.lastPosition;
        // A pdf or a written lesson has no player to report from, so opening it is the only start signal.
        if (!p.completed && this.lesson()?.type !== 'video') this.saveStart(0);
      },
      // 401 here just means he is not enrolled, so there is nothing to track
      error: () => undefined,
    });
    this.refreshCourseProgress();
  }

  // The homework of this lesson. A student who is not enrolled gets nothing here.
  private loadHomework(lessonId: number) {
    this.homeworks.forLesson(lessonId).subscribe({
      next: (list) => this.homework.set(list.homework),
      error: () => this.homework.set([]),
    });
  }

  private loadQuizzes() {
    this.quizService.courseQuizzes(this.courseId).subscribe({
      next: (list) => this.quizzes.set(list),
      error: () => this.quizzes.set([]),
    });
  }

  // How many lessons of one section he finished, like "2/6".
  sectionDone(group: OutlineGroup): number {
    return group.lessons.filter((lesson) => this.doneIds().includes(lesson.id)).length;
  }

  private refreshCourseProgress() {
    this.progress.course(this.courseId).subscribe({
      next: (p) => this.courseProgress.set(p),
      error: () => this.courseProgress.set(null),
    });
  }

  // The video is ready: jump to the second he stopped at, and tell the server he opened the lesson.
  onVideoReady(video: HTMLVideoElement) {
    this.videoEl = video;
    if (this.startAt > 5 && this.startAt < video.duration - 5) video.currentTime = this.startAt;
    this.trackPosition(video);
    this.saveStart(video.currentTime, video.duration);
  }

  // Where the player is, remembered without sending anything. The player is torn down when he leaves
  // the lesson and its video resets to zero, so the last position has to be kept here or leaving
  // would lose it. This is the whole of the old "every minute" job, minus the request.
  trackPosition(video: HTMLVideoElement) {
    if (video.currentTime >= 0) this.liveSecond = video.currentTime;
    if (Number.isFinite(video.duration) && video.duration > 0) this.liveDuration = video.duration;
  }

  // "He started this lesson": one save when he opens it, so his teacher's report and the resume point
  // know he is on it even if he leaves before touching the video. Nothing is sent for a lesson he
  // already finished: there is no position left to track there.
  private saveStart(position: number, duration?: number) {
    if (this.startSaved || this.done()) return;
    this.startSaved = true;
    this.lastSent = Math.floor(position);
    this.progress.save(this.lessonId, position, false, duration).subscribe({
      next: (p) => this.markDone(p.completed),
      error: () => undefined,
    });
  }

  // Send the video position now. This runs when he pauses and when he leaves the lesson (flushVideo).
  // There is no timer any more: the old build wrote every minute, which was a request per minute for
  // every student watching. A second he already sent is not sent again.
  saveVideo(video: HTMLVideoElement) {
    this.trackPosition(video);
    if (video.currentTime < 1) return;
    const second = Math.floor(video.currentTime);
    if (second === this.lastSent) return; // he has not moved: nothing new to say
    this.lastSent = second;
    this.progress.save(this.lessonId, video.currentTime, false, video.duration).subscribe({
      next: (p) => this.markDone(p.completed),
      error: () => undefined,
    });
  }

  // He is leaving the lesson (closing the tab, switching to another app, going back, moving to the
  // next lesson): send the last position now, in a request that survives the page going away.
  // Without a timer this is the save that keeps his place, so it must not be lost.
  private flushVideo() {
    const second = Math.floor(this.liveSecond);
    if (second < 1) return;
    if (second === this.lastSent) return;
    this.lastSent = second;
    this.progress.saveOnExit(this.lessonId, this.liveSecond, this.liveDuration || undefined);
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange() {
    if (document.visibilityState === 'hidden') this.flushVideo();
  }

  @HostListener('window:pagehide')
  onPageHide() {
    this.flushVideo();
  }

  ngOnDestroy() {
    this.flushVideo();
  }

  // The notes panel asks where the video is, and sends him back to a second he noted.
  currentSecond = () => (this.liveSecond ? Math.floor(this.liveSecond) : null);

  seekTo(second: number) {
    if (this.videoEl) {
      this.videoEl.currentTime = second;
      this.videoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // A PDF or a written lesson: the student tells us he finished it.
  finishLesson() {
    this.savingDone.set(true);
    this.progress.save(this.lessonId, 0, true).subscribe({
      next: (p) => {
        this.savingDone.set(false);
        this.markDone(p.completed);
      },
      error: () => this.savingDone.set(false),
    });
  }

  // Only refresh the course bar when this lesson just turned done.
  private markDone(completed: boolean) {
    if (completed && !this.done()) {
      this.done.set(true);
      this.doneIds.update((ids) => [...ids, this.lessonId]);
      this.refreshCourseProgress();
    }
  }

  // The outline beside the lesson: the sections of the course and the lessons inside each one.
  // It also tells us which lesson comes next, so the page can offer it at the bottom.
  private loadOutline(courseId: number) {
    this.curriculum.sections(courseId).subscribe({
      next: (page) => {
        // we start with every section and fill in its lessons as they arrive,
        // so the outline stays in the same order as the course
        this.outline.set(page.data.map((section) => ({ section, lessons: [] })));
        for (const section of page.data) this.loadLessons(section);
      },
      error: () => this.outline.set([]),
    });
  }

  private loadLessons(section: Section) {
    this.curriculum.lessons(section.id).subscribe({
      next: (lessons) => {
        // ask which of these lessons he finished (it fails when he is not enrolled, then nothing is ticked)
        for (const lesson of lessons) {
          this.progress.lesson(lesson.id).subscribe({
            next: (p) => {
              if (p.completed)
                this.doneIds.update((ids) => (ids.includes(lesson.id) ? ids : [...ids, lesson.id]));
            },
            error: () => undefined,
          });
        }
        this.outline.update((groups) =>
          groups.map((group) =>
            group.section.id === section.id ? { section: group.section, lessons } : group,
          ),
        );
      },
      // a section we cannot read just stays out of the outline; the lesson itself still shows
      error: () => undefined,
    });
  }

  // The lesson one step before or after this one, in course order. Null at either end.
  private neighbour(step: number): Lesson | null {
    const list = this.allLessons();
    const index = list.findIndex((lesson) => lesson.id === this.lessonId);
    if (index < 0) return null;
    return list[index + step] ?? null;
  }

  // The written lesson comes as one long text. We show every empty line as a new paragraph.
  // The course outline can be folded away on every screen: folded, the video gets the full width.
  outlineOpen = signal(true);
  // Wide screens: the course-content panel folds to the side so the player can grow
  panelOpen = signal(true);

  // The small line above the lesson title: the section of the course and what kind of lesson it is.
  heroEyebrow(item: LessonDetails): string {
    const section = this.outline().find((group) =>
      group.lessons.some((lesson) => lesson.id === this.lessonId),
    );
    // only the section: the lesson's kind already has its own chip inside the hero,
    // so writing it here too put «قراءة» on the page twice
    return section?.section.title ?? '';
  }

  // The description as one short line for the hero; the whole text stays out of the way.
  shortDescription(text: string | null): string {
    const line = (text ?? '').trim().replace(/\s+/g, ' ');
    return line.length > 120 ? line.slice(0, 118).trimEnd() + '…' : line;
  }

  // The hero picture follows the lesson: a play button only when there is something to play.
  heroArt(item: LessonDetails): 'play' | 'books' {
    return item.type === 'video' && item.videoUrl ? 'play' : 'books';
  }

  // A short label above the title, so the student knows what he is about to see.
  typeLabel(type: string): string {
    if (type === 'video') return 'فيديو';
    if (type === 'pdf') return 'ملف PDF';
    return 'قراءة';
  }
}
