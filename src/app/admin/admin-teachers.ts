import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService, AdminTeacher } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError } from './admin-text';

// Every teacher with his numbers: courses, students, accepted money, transfers waiting.
// Suspending a teacher hides his courses; bringing him back shows them again.
@Component({
  selector: 'app-admin-teachers',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager, AdminConfirm, RouterLink],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">المدرّسين</h1>

        <form class="mt-4 flex gap-2" (submit)="$event.preventDefault(); search()">
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="اسم أو إيميل"
            class="w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">بحث</button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب المدرّسين...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">{{ total() }} مدرّس</p>
          <ul class="mt-3 space-y-3">
            @for (t of items(); track t.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="text-[15px] font-semibold">
                      {{ t.fullName }}
                      @if (t.suspended) {
                        <span class="ms-2 rounded-full bg-alert-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-alert-ink">موقوف</span>
                      }
                      @if (t.verified) {
                        <span class="ms-2 rounded-full bg-mint-light px-2.5 py-0.5 text-[11.5px] font-semibold text-mint">موثّق ✓</span>
                      }
                    </p>
                    <p class="mt-0.5 text-[12.5px] text-muted" dir="ltr">{{ t.email }}</p>
                  </div>
                  <span class="rounded-full bg-mint-light px-3 py-1 text-[13px] font-semibold text-mint">{{ t.earnings }} ج.م مقبول</span>
                </div>

                <div class="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                  <a routerLink="/admin/courses" [queryParams]="{ teacherId: t.id }" class="rounded-xl bg-bg px-2 py-2">
                    <p class="text-[17px] font-bold text-plum">{{ t.publishedCourses }} / {{ t.courses }}</p>
                    <p class="text-[12px] text-muted">كورسات منشورة / الكل</p>
                  </a>
                  <div class="rounded-xl bg-bg px-2 py-2">
                    <p class="text-[17px] font-bold text-plum">{{ t.students }}</p>
                    <p class="text-[12px] text-muted">طالب</p>
                  </div>
                  <a routerLink="/admin/transfers" [queryParams]="{ teacherId: t.id, status: 'WAITING_APPROVAL' }" class="rounded-xl bg-bg px-2 py-2">
                    <p class="text-[17px] font-bold text-plum">{{ t.pendingTransfers }}</p>
                    <p class="text-[12px] text-muted">تحويل مستني</p>
                  </a>
                  <div class="rounded-xl bg-bg px-2 py-2">
                    <p class="text-[17px] font-bold text-plum">{{ t.assistants }}</p>
                    <p class="text-[12px] text-muted">مساعد</p>
                  </div>
                </div>

                <div class="mt-3 flex flex-wrap gap-2">
                  @if (t.verified) {
                    <app-admin-confirm label="شيل التوثيق" question="تشيل علامة التوثيق من صفحته؟" [busy]="busyId() === t.id" (confirmed)="verify(t, false)" />
                  } @else {
                    <app-admin-confirm label="وثّق المدرّس" question="تضيف علامة موثّق على صفحته؟" [busy]="busyId() === t.id" (confirmed)="verify(t, true)" />
                  }
                  @if (t.suspended) {
                    <app-admin-confirm label="رجّع المدرّس" question="ترجّعه؟ كورساته اللي اتخبت هتظهر تاني." [busy]="busyId() === t.id" (confirmed)="suspend(t, false)" />
                  } @else {
                    <app-admin-confirm label="وقف المدرّس" question="توقفه؟ كورساته هتتخبى ومش هيقدر يسجّل دخول." [danger]="true" [busy]="busyId() === t.id" (confirmed)="suspend(t, true)" />
                  }
                </div>
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش مدرّسين.</p>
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
export class AdminTeachers implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  q = signal('');
  items = signal<AdminTeacher[]>([]);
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
    this.admin.teachers({ page: this.page(), search: this.q().trim() }).subscribe({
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

  verify(t: AdminTeacher, verified: boolean) {
    this.busyId.set(t.id);
    this.admin.verifyTeacher(t.id, verified).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(verified ? 'اتضافت علامة موثّق' : 'اتشالت علامة التوثيق');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }

  suspend(t: AdminTeacher, suspended: boolean) {
    this.busyId.set(t.id);
    this.admin.suspend(t.id, suspended).subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.toast.success(
          suspended ? `اتوقف المدرّس واتخبى ${res.coursesChanged} كورس` : `اترجّع المدرّس وظهر ${res.coursesChanged} كورس`,
        );
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }
}
