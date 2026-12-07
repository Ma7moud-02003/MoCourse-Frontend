import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminService, AdminTeacher } from '../core/admin.service';
import { Announcement, AnnouncementService } from '../core/announcement.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText } from './admin-text';

// "الإعلانات": the admin writes a message to one teacher or to all of them. It reaches each of
// them as a notification; this page also shows what was already sent.
@Component({
  selector: 'app-admin-announcements',
  imports: [AppHeader, AppFooter, AdminTabs],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">إعلانات المدرّسين</h1>
        <p class="mt-1 text-[14px] text-muted">رسالة توصل للمدرّس في إشعاراته. لمدرّس واحد أو لكل المدرّسين.</p>

        <form
          class="mt-4 rounded-[22px] border border-line bg-white p-5"
          (submit)="$event.preventDefault(); send()"
        >
          <label class="block text-[13px] font-semibold text-muted" for="audience">لمين؟</label>
          <div class="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label="لمين الإعلان">
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="audience() === 'all'"
              (click)="audience.set('all')"
              [class]="
                'cursor-pointer rounded-full border-[1.5px] px-5 py-2 text-[13.5px] font-semibold ' +
                (audience() === 'all' ? 'border-plum bg-plum text-white' : 'border-line bg-white text-muted')
              "
            >
              كل المدرّسين
            </button>
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="audience() === 'one'"
              (click)="audience.set('one')"
              [class]="
                'cursor-pointer rounded-full border-[1.5px] px-5 py-2 text-[13.5px] font-semibold ' +
                (audience() === 'one' ? 'border-plum bg-plum text-white' : 'border-line bg-white text-muted')
              "
            >
              مدرّس واحد
            </button>
          </div>

          @if (audience() === 'one') {
            <select
              [value]="teacherId() ?? ''"
              (change)="pickTeacher($any($event.target).value)"
              class="mt-3 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
            >
              <option value="">اختار المدرّس</option>
              @for (t of teachers(); track t.id) {
                <option [value]="t.id">{{ t.fullName }} — {{ t.email }}</option>
              }
            </select>
          }

          <input
            type="text"
            maxlength="150"
            [value]="title()"
            (input)="title.set($any($event.target).value)"
            placeholder="عنوان الإعلان"
            class="mt-3 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <textarea
            rows="5"
            maxlength="1000"
            [value]="body()"
            (input)="body.set($any($event.target).value)"
            placeholder="نص الرسالة..."
            class="mt-2 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] leading-7 outline-none focus:border-plum"
          ></textarea>
          <div class="mt-2 flex items-center justify-between gap-3">
            <span dir="ltr" class="text-[12px] text-muted">{{ body().length }} / 1000</span>
            <button
              type="submit"
              [disabled]="!canSend()"
              class="cursor-pointer rounded-xl bg-plum px-6 py-2.5 text-[14px] font-semibold text-white disabled:cursor-default disabled:opacity-50"
            >
              {{ sending() ? 'بنبعت...' : 'ابعت الإعلان' }}
            </button>
          </div>
          @if (note()) {
            <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
          }
        </form>

        <h2 class="mt-8 text-[18px] font-bold">اللي اتبعت قبل كده</h2>
        @if (loading()) {
          <p class="mt-3 text-[14px] text-muted">بنجيب الإعلانات...</p>
        } @else if (items().length === 0) {
          <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] leading-7 text-muted">لسه مفيش إعلانات.</p>
        } @else {
          <ul class="mt-3 space-y-3">
            @for (a of items(); track a.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-[14.5px] font-semibold">{{ a.title }}</p>
                  <div class="flex items-center gap-2">
                    <span class="rounded-full bg-art px-3 py-1 text-[12.5px] font-semibold text-plum">
                      {{ a.audience === 'one' ? teacherName(a) : 'كل المدرّسين' }}
                    </span>
                    <span class="text-[12.5px] text-muted">{{ date(a.createdAt) }}</span>
                  </div>
                </div>
                <p class="mt-1 whitespace-pre-line text-[13.5px] leading-7" dir="auto">{{ a.body }}</p>
                <p class="mt-2 text-[12px] text-muted">وصلت لـ {{ a.recipients }} مدرّس</p>
              </li>
            }
          </ul>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class AdminAnnouncementsPage implements OnInit {
  private service = inject(AnnouncementService);
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly date = dateText;

  audience = signal<'all' | 'one'>('all');
  teacherId = signal<number | null>(null);
  title = signal('');
  body = signal('');
  sending = signal(false);
  note = signal('');

  teachers = signal<AdminTeacher[]>([]);
  items = signal<Announcement[]>([]);
  loading = signal(true);

  ngOnInit() {
    this.admin.teachers({ page: 1, limit: 50 }).subscribe({
      next: (res) => this.teachers.set(res.items),
      error: () => undefined,
    });
    this.load();
  }

  // the select gives text; empty means "no teacher chosen yet"
  pickTeacher(value: string) {
    const id = Number(value);
    this.teacherId.set(Number.isFinite(id) && id > 0 ? id : null);
  }

  canSend() {
    const target = this.audience() === 'all' || !!this.teacherId();
    return !this.sending() && target && this.title().trim().length >= 3 && this.body().trim().length >= 3;
  }

  teacherName(a: Announcement) {
    const found = this.teachers().find((t) => t.id === a.teacherId);
    return found?.fullName ?? 'مدرّس واحد';
  }

  private load() {
    this.loading.set(true);
    this.service.list().subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }

  send() {
    if (!this.canSend()) return;
    this.sending.set(true);
    this.note.set('');
    const payload: { title: string; body: string; teacherId?: number } = {
      title: this.title().trim(),
      body: this.body().trim(),
    };
    if (this.audience() === 'one' && this.teacherId()) payload.teacherId = this.teacherId()!;
    this.service.send(payload).subscribe({
      next: (sent) => {
        this.sending.set(false);
        this.title.set('');
        this.body.set('');
        this.items.update((list) => [sent, ...list]);
        this.toast.success(`اتبعت لـ ${sent.delivered ?? sent.recipients} مدرّس`);
      },
      error: (err) => {
        this.sending.set(false);
        this.note.set(adminError(err));
      },
    });
  }
}
