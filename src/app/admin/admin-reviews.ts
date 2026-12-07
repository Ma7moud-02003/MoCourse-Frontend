import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminReview, AdminService } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText } from './admin-text';

// Every review on the platform, so an abusive one can be deleted.
@Component({
  selector: 'app-admin-reviews',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager, AdminConfirm],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">التقييمات</h1>

        <form class="mt-4 grid gap-2 sm:grid-cols-4" (submit)="$event.preventDefault(); search()">
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="كلمة في التعليق أو اسم الطالب"
            class="rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum sm:col-span-2"
          />
          <select
            [value]="rating()"
            (change)="rating.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">كل النجوم</option>
            @for (n of [1, 2, 3, 4, 5]; track n) {
              <option [value]="n">{{ n }} نجمة</option>
            }
          </select>
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">بحث</button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب التقييمات...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">{{ total() }} تقييم</p>
          <ul class="mt-3 space-y-3">
            @for (r of items(); track r.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-[14px] font-semibold">{{ r.studentName || 'طالب محذوف' }}</p>
                  <span dir="ltr" class="text-[13px] font-semibold text-plum">{{ r.rating }} / 5 ★</span>
                </div>
                <p class="mt-1 text-[12.5px] text-muted">{{ r.courseTitle || 'كورس محذوف' }} — {{ date(r.createdAt) }}</p>
                <p class="mt-2 text-[14px] leading-7">{{ r.comment }}</p>
                <div class="mt-2 flex">
                  <app-admin-confirm label="مسح التقييم" question="تمسحه؟" [danger]="true" [busy]="busyId() === r.id" (confirmed)="remove(r)" />
                </div>
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش تقييمات.</p>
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
export class AdminReviews implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly date = dateText;

  q = signal('');
  rating = signal('');
  items = signal<AdminReview[]>([]);
  page = signal(1);
  pages = signal(1);
  total = signal(0);
  loading = signal(true);
  busyId = signal<number | null>(null);
  note = signal('');

  ngOnInit() {
    this.load();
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
    this.admin.reviews({ page: this.page(), search: this.q().trim(), rating: this.rating() }).subscribe({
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

  remove(r: AdminReview) {
    this.busyId.set(r.id);
    this.admin.deleteReview(r.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success('اتمسح التقييم');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }
}
