import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminFeedback, FeedbackService, feedbackStatusText, feedbackTypeText } from '../core/feedback.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText } from './admin-text';

// The admin's inbox: complaints and suggestions from teachers and students. New ones come first.
// The admin can answer and mark a message resolved, but never delete it.
@Component({
  selector: 'app-admin-feedback',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">الشكاوى والاقتراحات</h1>
        <p class="mt-1 text-[14px] text-muted">رسايل المدرّسين والطلاب. ردّك بيوصلهم في إشعار.</p>

        <form
          class="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-3"
          (submit)="$event.preventDefault(); search()"
        >
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="عنوان، نص، اسم أو إيميل المرسل"
            class="min-w-[220px] flex-1 rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <select
            [value]="type()"
            (change)="type.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">شكاوى واقتراحات</option>
            <option value="complaint">شكاوى</option>
            <option value="suggestion">اقتراحات</option>
          </select>
          <select
            [value]="role()"
            (change)="role.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">مدرّسين وطلاب</option>
            <option value="teacher">مدرّسين</option>
            <option value="student">طلاب</option>
          </select>
          <select
            [value]="status()"
            (change)="status.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">كل الحالات</option>
            <option value="new">جديدة</option>
            <option value="read">اتقرت</option>
            <option value="resolved">اتحلّت</option>
          </select>
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">بحث</button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب الرسايل...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">{{ total() }} رسالة</p>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] leading-7 text-muted">مفيش رسايل بالفلاتر دي.</p>
          }
          <ul class="mt-3 space-y-3">
            @for (m of items(); track m.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <p class="text-[14.5px] font-semibold">{{ m.senderName || 'حساب محذوف' }}</p>
                      <span
                        [class]="
                          'rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ' +
                          (m.senderRole === 'student' ? 'bg-mint-light text-mint' : 'bg-[#efe6f5] text-plum')
                        "
                      >
                        {{ m.senderRole === 'student' ? 'طالب' : 'مدرّس' }}
                      </span>
                    </div>
                    <p class="mt-0.5 text-[12.5px] text-muted" dir="ltr">{{ m.senderEmail }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-[12.5px] text-muted">{{ date(m.createdAt) }}</span>
                    <span class="rounded-full bg-art px-3 py-1 text-[12.5px] font-semibold text-plum">{{ typeText(m.type) }}</span>
                    <span
                      [class]="
                        'rounded-full px-3 py-1 text-[12.5px] font-semibold ' +
                        (m.status === 'new'
                          ? 'bg-coral text-white'
                          : m.status === 'resolved'
                            ? 'bg-mint-light text-mint'
                            : 'bg-bg text-muted')
                      "
                    >
                      {{ statusText(m.status) }}
                    </span>
                  </div>
                </div>

                <p class="mt-3 text-[14.5px] font-semibold" dir="auto">{{ m.subject }}</p>
                <p class="mt-1 whitespace-pre-line text-[13.5px] leading-7" dir="auto">{{ m.body }}</p>

                @if (m.adminReply) {
                  <div class="mt-3 rounded-xl bg-mint-light px-4 py-3">
                    <p class="text-[12.5px] font-semibold text-mint">ردّك ({{ date(m.repliedAt || m.createdAt) }})</p>
                    <p class="mt-1 whitespace-pre-line text-[13.5px] leading-7" dir="auto">{{ m.adminReply }}</p>
                  </div>
                }

                <textarea
                  rows="3"
                  maxlength="2000"
                  [value]="draft(m.id)"
                  (input)="setDraft(m.id, $any($event.target).value)"
                  [placeholder]="m.adminReply ? 'اكتب ردّ جديد يحل محل القديم...' : 'اكتب ردّك هنا...'"
                  class="mt-3 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] leading-7 outline-none focus:border-plum"
                ></textarea>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    [disabled]="busyId() === m.id || !draft(m.id).trim()"
                    (click)="reply(m)"
                    class="cursor-pointer rounded-xl bg-plum px-5 py-2 text-[13.5px] font-semibold text-white disabled:cursor-default disabled:opacity-50"
                  >
                    ابعت الرد
                  </button>
                  @if (m.status === 'new') {
                    <button
                      type="button"
                      [disabled]="busyId() === m.id"
                      (click)="mark(m, 'read')"
                      class="cursor-pointer rounded-xl border border-line bg-white px-4 py-2 text-[13.5px] font-medium disabled:opacity-50"
                    >
                      تمت القراءة
                    </button>
                  }
                  @if (m.status !== 'resolved') {
                    <button
                      type="button"
                      [disabled]="busyId() === m.id"
                      (click)="mark(m, 'resolved')"
                      class="cursor-pointer rounded-xl border border-line bg-white px-4 py-2 text-[13.5px] font-medium text-mint disabled:opacity-50"
                    >
                      تم الحل
                    </button>
                  } @else {
                    <button
                      type="button"
                      [disabled]="busyId() === m.id"
                      (click)="mark(m, 'read')"
                      class="cursor-pointer rounded-xl border border-line bg-white px-4 py-2 text-[13.5px] font-medium disabled:opacity-50"
                    >
                      إعادة فتح
                    </button>
                  }
                </div>
              </li>
            }
          </ul>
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
export class AdminFeedbackPage implements OnInit {
  private service = inject(FeedbackService);
  private toast = inject(ToastService);

  readonly date = dateText;
  readonly typeText = feedbackTypeText;
  readonly statusText = feedbackStatusText;

  q = signal('');
  type = signal('');
  status = signal('');
  role = signal('');
  items = signal<AdminFeedback[]>([]);
  page = signal(1);
  pages = signal(1);
  total = signal(0);
  loading = signal(true);
  busyId = signal<number | null>(null);
  note = signal('');
  private drafts = signal<Record<number, string>>({});

  ngOnInit() {
    this.load();
  }

  draft(id: number) {
    return this.drafts()[id] ?? '';
  }
  setDraft(id: number, text: string) {
    this.drafts.update((d) => ({ ...d, [id]: text }));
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
    this.service.adminList({ page: this.page(), status: this.status(), type: this.type(), role: this.role(), search: this.q().trim() }).subscribe({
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

  reply(m: AdminFeedback) {
    const text = this.draft(m.id).trim();
    if (!text) return;
    this.busyId.set(m.id);
    this.service.reply(m.id, text).subscribe({
      next: () => {
        this.busyId.set(null);
        this.setDraft(m.id, '');
        this.toast.success('اتبعت الرد');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }

  mark(m: AdminFeedback, status: 'read' | 'resolved') {
    this.busyId.set(m.id);
    this.service.setStatus(m.id, status).subscribe({
      next: () => {
        this.busyId.set(null);
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }
}
