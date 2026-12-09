import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { realAvatar } from '../../core/avatar';
import { errorMessage } from '../../core/error-message';
import { MyLesson, MyTeacherPage, TeacherPageService } from '../../core/teacher-page.service';
import { pageUrl, slugProblem } from '../../core/teacher-page';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { SettingsTabs } from '../settings-tabs/settings-tabs';

// "صفحتي العامة": what a visitor sees at /t/<link name>. The photo and the name come from "حسابي".
@Component({
  selector: 'app-public-page-settings',
  imports: [RouterLink, AppHeader, AppFooter, SettingsTabs],
  templateUrl: './public-page.html',
})
export class PublicPageSettings implements OnInit {
  private api = inject(TeacherPageService);
  private toasts = inject(ToastService);
  readonly realAvatar = realAvatar;

  page = signal<MyTeacherPage | null>(null);
  loading = signal(true);
  loadError = signal('');
  saving = signal(false);
  note = signal('');

  slug = signal('');
  bio = signal('');
  city = signal('');
  subject = signal('');

  // the extras: a WhatsApp button, an intro video, and the one lesson a visitor can watch free
  whatsapp = signal('');
  introVideoUrl = signal('');
  trialLessonId = signal<number | null>(null);
  lessons = signal<MyLesson[]>([]);

  // the lessons grouped by course, for the picker
  lessonGroups = computed(() => {
    const groups: { courseId: number; courseTitle: string; lessons: MyLesson[] }[] = [];
    for (const lesson of this.lessons()) {
      const group = groups.find((g) => g.courseId === lesson.courseId);
      if (group) group.lessons.push(lesson);
      else groups.push({ courseId: lesson.courseId, courseTitle: lesson.courseTitle, lessons: [lesson] });
    }
    return groups;
  });

  slugError = computed(() => (this.slug().trim() ? slugProblem(this.slug()) : 'اكتب اسم للرابط.'));
  // the address a visitor types; shows the new link name while he is typing
  fullUrl = computed(() => pageUrl(window.location.origin, this.slug().trim().toLowerCase()));
  savedUrl = computed(() => pageUrl(window.location.origin, this.page()?.slug ?? ''));

  ngOnInit() {
    this.api.myLessons().subscribe({
      next: (list) => this.lessons.set(list),
      error: () => this.lessons.set([]),
    });
    this.api.mine().subscribe({
      next: (p) => {
        this.page.set(p);
        this.slug.set(p.slug);
        this.bio.set(p.bio);
        this.city.set(p.city);
        this.subject.set(p.subject);
        this.whatsapp.set(p.whatsapp);
        this.introVideoUrl.set(p.introVideoUrl);
        this.trialLessonId.set(p.trialLessonId);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loadError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  save() {
    if (this.slugError()) {
      this.note.set(this.slugError());
      return;
    }
    this.saving.set(true);
    this.note.set('');
    this.api
      .update({
        slug: this.slug().trim().toLowerCase(),
        bio: this.bio(),
        city: this.city(),
        subject: this.subject(),
        whatsapp: this.whatsapp(),
        introVideoUrl: this.introVideoUrl(),
        trialLessonId: this.trialLessonId(),
      })
      .subscribe({
        next: (p) => {
          this.page.set(p);
          this.slug.set(p.slug);
          this.whatsapp.set(p.whatsapp);
          this.introVideoUrl.set(p.introVideoUrl);
          this.trialLessonId.set(p.trialLessonId);
          this.saving.set(false);
          this.toasts.success('اتحفظت صفحتك');
        },
        error: (err: HttpErrorResponse) => {
          const msg = String(err.error?.message ?? '');
          this.note.set(
            msg.includes('already used') ? 'اسم الرابط ده واخده مدرّس تاني، جرّب اسم تاني.' : errorMessage(err),
          );
          this.saving.set(false);
        },
      });
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.savedUrl());
      this.toasts.success('اتنسخ الرابط');
    } catch {
      this.toasts.error('مقدرناش ننسخ الرابط.');
    }
  }
}
