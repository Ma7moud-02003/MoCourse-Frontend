import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminCourse, AdminService } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError, levelText } from './admin-text';

// All courses of all teachers. Hide a course (students already in it keep their access, and the
// teacher cannot publish it again) or delete it (a course with students is hidden instead).
@Component({
  selector: 'app-admin-courses',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager, AdminConfirm, RouterLink],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">الكورسات</h1>

        <form class="mt-4 grid gap-2 sm:grid-cols-4" (submit)="$event.preventDefault(); search()">
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="اسم الكورس أو المدرّس"
            class="rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum sm:col-span-2"
          />
          <select
            [value]="status()"
            (change)="status.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">كل الحالات</option>
            <option value="published">منشور</option>
            <option value="draft">مسودة</option>
            <option value="hidden">مخفي بقرار إداري</option>
          </select>
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">بحث</button>
        </form>
        @if (teacherId()) {
          <p class="mt-2 text-[13px] text-muted">
            كورسات مدرّس واحد بس.
            <a routerLink="/admin/courses" (click)="clearTeacher()" class="font-semibold text-plum underline">اعرض الكل</a>
          </p>
        }

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب الكورسات...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">{{ total() }} كورس</p>
          <ul class="mt-3 space-y-3">
            @for (c of items(); track c.id) {
              <li class="flex gap-3 rounded-[18px] border border-line bg-white p-4">
                @if (c.thumbnail) {
                  <img [src]="c.thumbnail" alt="" class="hidden size-16 shrink-0 rounded-xl object-cover sm:block" />
                }
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <p class="text-[14.5px] font-semibold">{{ c.title }}</p>
                    @if (c.adminHiddenReason === 'admin') {
                      <span class="rounded-full bg-alert-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-alert-ink">مخفي بقرار إداري</span>
                    } @else if (c.adminHiddenReason === 'teacher_suspended') {
                      <span class="rounded-full bg-alert-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-alert-ink">مخفي (المدرّس موقوف)</span>
                    } @else if (c.isPublished) {
                      <span class="rounded-full bg-mint-light px-2.5 py-0.5 text-[11.5px] font-semibold text-mint">منشور</span>
                    } @else {
                      <span class="rounded-full bg-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-muted">مسودة</span>
                    }
                  </div>
                  <p class="mt-1 text-[12.5px] text-muted">
                    {{ c.teacherName }} — {{ c.categoryName || 'بدون تصنيف' }} — {{ level(c.level) }}
                  </p>
                  <p class="mt-1 text-[12.5px] text-muted">
                    {{ c.discountPrice ?? c.price }} ج.م — {{ c.students }} طالب
                  </p>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <a [routerLink]="['/courses', c.id]" class="text-[12.5px] font-medium text-plum underline">افتح الكورس</a>
                    <span class="ms-auto flex flex-wrap gap-2">
                      @if (c.adminHiddenReason) {
                        <app-admin-confirm label="أظهر الكورس" question="تظهره؟" [busy]="busyId() === c.id" (confirmed)="hide(c, false)" />
                      } @else if (c.isPublished) {
                        <app-admin-confirm label="اخفي الكورس" question="تخفيه؟ المدرّس مش هيقدر ينشره تاني." [danger]="true" [busy]="busyId() === c.id" (confirmed)="hide(c, true)" />
                      }
                      <app-admin-confirm
                        label="مسح"
                        [question]="c.students > 0 ? 'الكورس عليه طلاب، هيتخبى بدل ما يتمسح. كمّل؟' : 'تمسح الكورس نهائي؟'"
                        [danger]="true"
                        [busy]="busyId() === c.id"
                        (confirmed)="remove(c)"
                      />
                    </span>
                  </div>
                </div>
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش كورسات.</p>
          }
          <app-admin-pager [page]="page()" [pages]="pages()" (change)="goTo($event)" />
        }

        @if (note()) {
          <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class AdminCourses implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly level = levelText;

  q = signal('');
  status = signal('');
  teacherId = signal('');
  items = signal<AdminCourse[]>([]);
  page = signal(1);
  pages = signal(1);
  total = signal(0);
  loading = signal(true);
  busyId = signal<number | null>(null);
  note = signal('');

  ngOnInit() {
    const params = this.route.snapshot.queryParamMap;
    this.status.set(params.get('status') ?? '');
    this.teacherId.set(params.get('teacherId') ?? '');
    this.load();
  }

  clearTeacher() {
    this.teacherId.set('');
    this.search();
  }

  search() {
    this.page.set(1);
    this.load();
  }

  goTo(page: number) {
    this.page.set(page);
    this.load();
    window.scrollTo({ top: 0 });
  }

  load() {
    this.loading.set(true);
    this.note.set('');
    this.admin.courses({ page: this.page(), search: this.q().trim(), status: this.status(), teacherId: this.teacherId() }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.pages.set(res.totalPages);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }

  hide(c: AdminCourse, hidden: boolean) {
    this.busyId.set(c.id);
    this.admin.setCourseHidden(c.id, hidden).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(hidden ? 'اتخفى الكورس' : 'ظهر الكورس');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }

  remove(c: AdminCourse) {
    this.busyId.set(c.id);
    this.admin.deleteCourse(c.id).subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.toast.success(res.deleted ? 'اتمسح الكورس' : 'الكورس عليه طلاب فاتخفى بدل ما يتمسح');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }
}
