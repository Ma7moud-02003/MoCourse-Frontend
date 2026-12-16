import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, expand, reduce } from 'rxjs';
import { CourseService, SellMode } from '../../core/course.service';
import { ConfirmService } from '../../core/confirm.service';
import { priceText } from '../../core/course-display';
import { CurriculumService, Section } from '../../core/curriculum.service';
import { errorMessage } from '../../core/error-message';
import { CodeList, SubscriptionCode, SubscriptionCodeService } from '../../core/subscription-code.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';

// أكواد الاشتراك: the teacher makes a code for one student, and the student types it instead of paying.
// He picks what the code opens: the whole course, or one section of it. The code writes no money:
// the price of what it opens is recorded as an earning of the month, and the platform's percentage
// is counted on it in the monthly amount he owes.
@Component({
  selector: 'app-course-codes',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt],
  templateUrl: './course-codes.html',
})
export class CourseCodes implements OnInit {
  private route = inject(ActivatedRoute);
  private courses = inject(CourseService);
  private curriculum = inject(CurriculumService);
  private service = inject(SubscriptionCodeService);
  private confirms = inject(ConfirmService);

  courseId = 0;
  courseTitle = signal('');
  data = signal<CodeList | null>(null);
  loading = signal(true);
  failed = signal(false);

  // what a new code opens: empty = the whole course, a number = that one section
  sellMode = signal<SellMode | null>(null);
  sections = signal<Section[]>([]);
  scopeId = signal<number | null>(null);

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

  // only a section with its own price can be sold by a code
  sellable = computed(() => this.sections().filter((s) => typeof s.price === 'number' && s.price > 0));

  // a course sold by the section has no whole-course price, so a code can only open one section
  wholeCourse = computed(() => this.sellMode() !== 'SECTION');

  canCreate = computed(() => this.wholeCourse() || this.scopeId() != null);

  scopeHint = computed(() => {
    if (this.scopeId() == null) {
      return 'الكود بيفتح الكورس كله، وسعر الكورس هو اللي بيتحسب ضمن أرباح الشهر.';
    }
    const section = this.sellable().find((s) => s.id === this.scopeId());
    if (!section) return '';
    return `الكود بيفتح الوحدة دي بس، وسعرها ${priceText(this.sectionPrice(section))} هو اللي بيتحسب ضمن أرباح الشهر.`;
  });

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.details(this.courseId).subscribe({
      next: (course) => {
        this.courseTitle.set(course.title);
        this.sellMode.set(course.sellMode ?? null);
        this.pickDefaultScope();
      },
      error: () => this.courseTitle.set(''),
    });
    this.loadSections();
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

  // The sections come ten at a time; a course can have more, so keep asking until it runs out
  // (or until five pages, which is plenty for a picker).
  loadSections() {
    this.curriculum
      .sections(this.courseId, 1)
      .pipe(
        expand((page) =>
          page.data.length >= page.sectionsPerPage && page.pageNum < 5
            ? this.curriculum.sections(this.courseId, page.pageNum + 1)
            : EMPTY,
        ),
        reduce((all, page) => all.concat(page.data), [] as Section[]),
      )
      .subscribe({
        next: (all) => {
          this.sections.set(all);
          this.pickDefaultScope();
        },
        error: () => this.sections.set([]),
      });
  }

  // A course sold by the section starts on its first priced section; anything else starts on the
  // whole course.
  private pickDefaultScope() {
    if (this.wholeCourse()) {
      if (this.scopeId() != null && !this.sellable().some((s) => s.id === this.scopeId())) {
        this.scopeId.set(null);
      }
      return;
    }
    if (this.scopeId() != null && this.sellable().some((s) => s.id === this.scopeId())) return;
    this.scopeId.set(this.sellable()[0]?.id ?? null);
  }

  sectionPrice(section: Section): number {
    const price = section.price ?? 0;
    const discount = section.discountPrice;
    return typeof discount === 'number' && discount > 0 && discount < price ? discount : price;
  }

  sectionPriceText(section: Section): string {
    return priceText(this.sectionPrice(section));
  }

  create() {
    const count = Number(this.count());
    if (!Number.isFinite(count) || count < 1 || count > 50) {
      this.problem.set('عدد الأكواد من ١ لـ ٥٠.');
      return;
    }
    if (!this.canCreate()) {
      this.problem.set('اختار الوحدة اللي الكود هيفتحها الأول.');
      return;
    }
    const email = this.email().trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.problem.set('اكتب إيميل صح، مثلاً name@gmail.com');
      return;
    }
    const body: {
      courseId: number;
      count: number;
      sectionId?: number;
      expiresOn?: string;
      email?: string;
    } = {
      courseId: this.courseId,
      count,
    };
    if (this.scopeId() != null) body.sectionId = this.scopeId()!;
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
            ? 'الكود جاهز. ابعتّه للطالب وهو بيفتح بيه اللي إنت اخترته بدل الدفع.'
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

  async revoke(code: SubscriptionCode) {
    const sure = await this.confirms.ask({
      message: `تلغي الكود ${code.code}؟ مش هينفع حد يستخدمه بعد كده.`,
      danger: true,
    });
    if (!sure) return;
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
    return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { dateStyle: 'medium' });
  }

  scopeLabel(code: SubscriptionCode): string {
    return code.section ? `وحدة: ${code.section.title}` : 'الكورس كله';
  }

  pillClass(active: boolean): string {
    const base =
      'cursor-pointer rounded-full border px-3.5 py-2 text-[12px] font-semibold transition-colors';
    return active
      ? `${base} border-plum bg-plum text-white`
      : `${base} border-line bg-white text-ink hover:border-plum/40 hover:text-plum`;
  }

  stateClass(state: SubscriptionCode['state']): string {
    if (state === 'available') return 'bg-mint-light text-mint-ink';
    if (state === 'used') return 'bg-art text-plum';
    return 'bg-[#fdebe4] text-[#a3402a]';
  }
}
