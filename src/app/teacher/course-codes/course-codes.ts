import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseService } from '../../core/course.service';
import { errorMessage } from '../../core/error-message';
import { CodeList, SubscriptionCode, SubscriptionCodeService } from '../../core/subscription-code.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';

// أكواد الاشتراك: the teacher makes a code for one student, and the student types it instead of paying.
// The code writes no money: the price of the course is recorded as an earning of the month, and the
// platform's percentage is counted on it in the monthly amount he owes.
@Component({
  selector: 'app-course-codes',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt],
  templateUrl: './course-codes.html',
})
export class CourseCodes implements OnInit {
  private route = inject(ActivatedRoute);
  private courses = inject(CourseService);
  private service = inject(SubscriptionCodeService);

  courseId = 0;
  courseTitle = signal('');
  data = signal<CodeList | null>(null);
  loading = signal(true);
  failed = signal(false);

  // the small form
  count = signal(1);
  expiresOn = signal('');
  email = signal('');
  busy = signal(false);
  problem = signal('');
  made = signal<SubscriptionCode[]>([]);
  note = signal('');
  copied = signal<number | null>(null);

  totalAvailable = computed(() => this.data()?.counts.available ?? 0);

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.details(this.courseId).subscribe({
      next: (course) => this.courseTitle.set(course.title),
      error: () => this.courseTitle.set(''),
    });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.service.list(this.courseId).subscribe({
      next: (list) => {
        this.data.set(list);
        if (!this.courseTitle() && list.courseTitle) this.courseTitle.set(list.courseTitle);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  create() {
    const count = Number(this.count());
    if (!Number.isFinite(count) || count < 1 || count > 50) {
      this.problem.set('عدد الأكواد من ١ لـ ٥٠.');
      return;
    }
    const email = this.email().trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.problem.set('اكتب إيميل صح، مثلاً name@gmail.com');
      return;
    }
    const body: { courseId: number; count: number; expiresOn?: string; email?: string } = {
      courseId: this.courseId,
      count,
    };
    if (this.expiresOn()) body.expiresOn = this.expiresOn();
    if (email) body.email = email;

    this.busy.set(true);
    this.problem.set('');
    this.note.set('');
    this.service.generate(body).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.made.set(result.codes);
        this.note.set(
          result.created === 1
            ? 'الكود جاهز. ابعتّه للطالب وهو بيفتح الكورس بيه بدل الدفع.'
            : `${result.created} أكواد جاهزة. كل كود بيتستخدم مرة واحدة.`,
        );
        this.email.set('');
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.problem.set(errorMessage(err));
      },
    });
  }

  revoke(code: SubscriptionCode) {
    if (!confirm(`تلغي الكود ${code.code}؟ مش هينفع حد يستخدمه بعد كده.`)) return;
    this.problem.set('');
    this.service.revoke(code.id).subscribe({
      next: () => {
        this.load();
        this.made.set([]);
      },
      error: (err: HttpErrorResponse) => this.problem.set(errorMessage(err)),
    });
  }

  async copy(code: SubscriptionCode) {
    try {
      await navigator.clipboard.writeText(code.code);
      this.copied.set(code.id);
      setTimeout(() => this.copied.set(null), 2000);
    } catch {
      this.problem.set('المتصفح مش سامح بالنسخ. اكتب الكود بإيدك.');
    }
  }

  day(iso: string | null): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('ar-EG', { dateStyle: 'medium' });
  }

  stateClass(state: SubscriptionCode['state']): string {
    if (state === 'available') return 'bg-mint-light text-mint';
    if (state === 'used') return 'bg-art text-plum';
    return 'bg-[#fdebe4] text-[#a3402a]';
  }
}
