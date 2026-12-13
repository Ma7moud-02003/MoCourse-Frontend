import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { AdminService, AdminUser } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText, roleText } from './admin-text';

// All accounts: search, change the role, suspend (the account cannot log in, and a teacher's
// courses are hidden), or delete (only when the account has no data tied to it).
@Component({
  selector: 'app-admin-users',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager, AdminConfirm],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">المستخدمين</h1>

        <form class="mt-4 grid gap-2 sm:grid-cols-4" (submit)="$event.preventDefault(); search()">
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="اسم أو إيميل"
            class="rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum sm:col-span-2"
          />
          <select
            [value]="role()"
            (change)="role.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">كل الأدوار</option>
            <option value="student">طالب</option>
            <option value="Instructor">مدرّس</option>
            <option value="admin">أدمن</option>
          </select>
          <label class="flex items-center gap-2 text-[13.5px]">
            <input type="checkbox" [checked]="suspended()" (change)="suspended.set($any($event.target).checked); search()" />
            الموقوفين بس
          </label>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب المستخدمين...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">{{ total() }} حساب</p>
          <ul class="mt-3 space-y-3">
            @for (u of items(); track u.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="text-[14.5px] font-semibold">
                      {{ u.fullName }}
                      @if (u.suspended) {
                        <span class="ms-2 rounded-full bg-alert-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-alert-ink">موقوف</span>
                      }
                    </p>
                    <p class="mt-0.5 text-[12.5px] text-muted" dir="ltr">{{ u.email }}</p>
                  </div>
                  <div class="flex items-center gap-2 text-[12.5px]">
                    <span class="rounded-full bg-art px-3 py-1 font-semibold text-plum">{{ roleLabel(u.role) }}</span>
                    <span class="text-muted">{{ date(u.createdAt) }}</span>
                  </div>
                </div>
                <p class="mt-2 text-[12.5px] text-muted">
                  {{ u.enrollments }} اشتراك — {{ u.courses }} كورس
                  @if (!u.isVerified) {
                    — الإيميل مش مأكّد
                  }
                </p>

                @if (u.role !== 'admin') {
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    @if (u.role === 'student') {
                      <app-admin-confirm label="خليه مدرّس" question="تحوّل الحساب لمدرّس؟" [busy]="busyId() === u.id" (confirmed)="setRole(u, 'Instructor')" />
                    }
                    @if (u.role === 'Instructor' && u.courses === 0) {
                      <app-admin-confirm label="خليه طالب" question="تحوّل الحساب لطالب؟" [busy]="busyId() === u.id" (confirmed)="setRole(u, 'student')" />
                    }
                    <app-admin-confirm label="خليه أدمن" question="تدّيه صلاحيات الأدمن كاملة؟" [danger]="true" [busy]="busyId() === u.id" (confirmed)="setRole(u, 'admin')" />
                    @if (u.suspended) {
                      <app-admin-confirm label="رجّع الحساب" question="ترجّع الحساب؟" [busy]="busyId() === u.id" (confirmed)="suspend(u, false)" />
                    } @else {
                      <app-admin-confirm
                        [label]="u.role === 'Instructor' ? 'وقف المدرّس' : 'وقف الحساب'"
                        [question]="u.role === 'Instructor' ? 'توقفه؟ كورساته هتتخبى.' : 'توقف الحساب؟ مش هيقدر يسجّل دخول.'"
                        [danger]="true"
                        [busy]="busyId() === u.id"
                        (confirmed)="suspend(u, true)"
                      />
                    }
                    <!-- كلمة سر جديدة: للطالب اللي مسجلش إيميل ومش قادر يسترجعها بنفسه -->
                    @if (u.role === 'student') {
                      <app-admin-confirm
                        label="كلمة سر جديدة"
                        question="تعمل للطالب كلمة سر جديدة؟ هتظهر لك مرة واحدة، ابعتها له."
                        [busy]="busyId() === u.id"
                        (confirmed)="resetPassword(u)"
                      />
                    }
                    <span class="ms-auto">
                      <app-admin-confirm label="مسح الحساب" question="تمسح الحساب نهائي؟" [danger]="true" [busy]="busyId() === u.id" (confirmed)="remove(u)" />
                    </span>
                  </div>
                }
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش نتايج.</p>
          }
          <app-admin-pager [page]="page()" [pages]="pages()" (change)="goTo($event)" />
        }

        @if (newPassword(); as np) {
          <div class="mt-3 rounded-xl bg-mint-light px-4 py-3">
            <p class="text-[13.5px] font-semibold">كلمة السر الجديدة لـ {{ np.name }}</p>
            <p class="mt-1 text-[12.5px] text-muted">بتظهر مرة واحدة بس، ابعتها للطالب دلوقتي.</p>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <code dir="ltr" class="rounded-lg border border-line bg-white px-3 py-2 text-[15px] font-bold tracking-wide">{{ np.password }}</code>
              <button type="button" (click)="copyPassword()" class="cursor-pointer rounded-xl bg-plum px-4 py-2 text-[13px] font-semibold text-white">
                انسخها
              </button>
              <button type="button" (click)="newPassword.set(null)" class="cursor-pointer rounded-xl border-[1.5px] border-line bg-white px-4 py-2 text-[13px] font-semibold text-ink">
                خلاص
              </button>
            </div>
          </div>
        }

        @if (note()) {
          <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class AdminUsers implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly date = dateText;
  readonly roleLabel = roleText;

  q = signal('');
  role = signal('');
  suspended = signal(false);
  items = signal<AdminUser[]>([]);
  page = signal(1);
  pages = signal(1);
  total = signal(0);
  loading = signal(true);
  busyId = signal<number | null>(null);
  // the password the admin just made, shown once so he can hand it over
  newPassword = signal<{ name: string; password: string } | null>(null);
  note = signal('');

  ngOnInit() {
    const params = this.route.snapshot.queryParamMap;
    this.role.set(params.get('role') ?? '');
    this.suspended.set(params.get('suspended') === 'true');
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
    this.admin.users({ page: this.page(), search: this.q().trim(), role: this.role(), suspended: this.suspended() }).subscribe({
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

  // one place that runs an action, shows the result, and reloads the list
  private run(u: AdminUser, call: Observable<unknown>, success: string) {
    this.busyId.set(u.id);
    call.subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(success);
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }

  setRole(u: AdminUser, role: string) {
    this.run(u, this.admin.setRole(u.id, role), 'اتغيّر الدور (بيشتغل عنده من تسجيل الدخول الجاي)');
  }

  suspend(u: AdminUser, suspended: boolean) {
    this.run(u, this.admin.suspend(u.id, suspended), suspended ? 'اتوقف الحساب' : 'اترجّع الحساب');
  }

  resetPassword(u: AdminUser) {
    this.busyId.set(u.id);
    this.admin.resetUserPassword(u.id).subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.newPassword.set({ name: u.fullName, password: res.password });
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }

  copyPassword() {
    const np = this.newPassword();
    if (!np) return;
    navigator.clipboard?.writeText(np.password).then(
      () => this.toast.success('اتنسخت كلمة السر'),
      () => this.toast.error('مش عارفين ننسخ، حددها وانسخها بإيدك'),
    );
  }

  remove(u: AdminUser) {
    this.run(u, this.admin.deleteUser(u.id), 'اتمسح الحساب');
  }
}
