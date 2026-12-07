import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { errorMessage } from '../core/error-message';
import {
  FeedbackService,
  FeedbackType,
  MyFeedback,
  feedbackStatusText,
  feedbackTypeText,
} from '../core/feedback.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { SettingsTabs } from '../teacher/settings-tabs/settings-tabs';

// "للإدارة": a teacher or a student sends a complaint or a suggestion to the admin and sees the answers.
@Component({
  selector: 'app-teacher-feedback',
  imports: [AppHeader, AppFooter, SettingsTabs],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-settings-tabs />
        <h2 class="mt-6 text-[20px] font-bold">شكاوى واقتراحات</h2>
        <p class="mt-1 text-[14px] leading-7 text-muted">
          عندك مشكلة أو فكرة تحسّن المنصة؟ اكتبها هنا وهتوصل للإدارة، ولما نرد عليك هيجيلك إشعار.
        </p>

        <form
          class="mt-4 rounded-[22px] border border-line bg-white p-5 md:p-6"
          (submit)="$event.preventDefault(); send()"
        >
          <div class="flex gap-2" role="radiogroup" aria-label="نوع الرسالة">
            @for (t of types; track t.value) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="type() === t.value"
                (click)="type.set(t.value)"
                [class]="
                  'cursor-pointer rounded-full border-[1.5px] px-5 py-2 text-[13.5px] font-semibold ' +
                  (type() === t.value ? 'border-plum bg-plum text-white' : 'border-line bg-white text-muted')
                "
              >
                {{ t.label }}
              </button>
            }
          </div>
          <input
            type="text"
            maxlength="150"
            [value]="subject()"
            (input)="subject.set($any($event.target).value)"
            placeholder="العنوان (كلمتين تلخّص الموضوع)"
            class="mt-3 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <textarea
            rows="5"
            maxlength="2000"
            [value]="body()"
            (input)="body.set($any($event.target).value)"
            placeholder="اكتب التفاصيل هنا..."
            class="mt-2 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] leading-7 outline-none focus:border-plum"
          ></textarea>
          <div class="mt-2 flex items-center justify-between gap-3">
            <span dir="ltr" class="text-[12px] text-muted">{{ body().length }} / 2000</span>
            <button
              type="submit"
              [disabled]="!canSend()"
              class="cursor-pointer rounded-xl bg-plum px-6 py-2.5 text-[14px] font-semibold text-white disabled:cursor-default disabled:opacity-50"
            >
              {{ sending() ? 'بنبعت...' : 'ابعت' }}
            </button>
          </div>
          @if (note()) {
            <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
          }
        </form>

        <h2 class="mt-8 text-[18px] font-bold">رسايلك</h2>
        @if (loading()) {
          <p class="mt-3 text-[14px] text-muted">بنجيب رسايلك...</p>
        } @else if (items().length === 0) {
          <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] leading-7 text-muted">لسه ما بعتّش حاجة.</p>
        } @else {
          <ul class="mt-3 space-y-3">
            @for (m of items(); track m.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="rounded-full bg-art px-3 py-1 text-[12.5px] font-semibold text-plum">{{ typeText(m.type) }}</span>
                    <span
                      [class]="
                        'rounded-full px-3 py-1 text-[12.5px] font-semibold ' +
                        (m.status === 'resolved' ? 'bg-mint-light text-mint' : 'bg-bg text-muted')
                      "
                    >
                      {{ statusText(m.status) }}
                    </span>
                  </div>
                  <span class="text-[12.5px] text-muted">{{ date(m.createdAt) }}</span>
                </div>
                <p class="mt-2 text-[14.5px] font-semibold" dir="auto">{{ m.subject }}</p>
                <p class="mt-1 whitespace-pre-line text-[13.5px] leading-7" dir="auto">{{ m.body }}</p>
                @if (m.adminReply) {
                  <div class="mt-3 rounded-xl bg-mint-light px-4 py-3">
                    <p class="text-[12.5px] font-semibold text-mint">رد الإدارة</p>
                    <p class="mt-1 whitespace-pre-line text-[13.5px] leading-7" dir="auto">{{ m.adminReply }}</p>
                  </div>
                } @else {
                  <p class="mt-3 text-[12.5px] text-muted">لسه مفيش رد.</p>
                }
              </li>
            }
          </ul>
          @if (hasMore()) {
            <button
              type="button"
              (click)="more()"
              class="mx-auto mt-4 block cursor-pointer rounded-full border border-line bg-white px-5 py-2 text-[13px] font-medium"
            >
              {{ loadingMore() ? 'بنجيب...' : 'اعرض أكتر' }}
            </button>
          }
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class FeedbackPage implements OnInit {
  private service = inject(FeedbackService);
  private toast = inject(ToastService);

  readonly types: { value: FeedbackType; label: string }[] = [
    { value: 'complaint', label: 'شكوى' },
    { value: 'suggestion', label: 'اقتراح' },
  ];
  readonly typeText = feedbackTypeText;
  readonly statusText = feedbackStatusText;

  type = signal<FeedbackType>('complaint');
  subject = signal('');
  body = signal('');
  sending = signal(false);
  note = signal('');

  items = signal<MyFeedback[]>([]);
  page = signal(1);
  hasMore = signal(false);
  loading = signal(true);
  loadingMore = signal(false);

  ngOnInit() {
    this.load(1);
  }

  canSend() {
    return !this.sending() && this.subject().trim().length >= 3 && this.body().trim().length >= 10;
  }

  date(iso: string) {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  private load(page: number) {
    this.service.mine(page).subscribe({
      next: (res) => {
        this.items.update((list) => (page === 1 ? res.items : [...list, ...res.items]));
        this.page.set(page);
        this.hasMore.set(page < res.totalPages);
        this.loading.set(false);
        this.loadingMore.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.loadingMore.set(false);
        this.note.set(this.message(err));
      },
    });
  }

  more() {
    this.loadingMore.set(true);
    this.load(this.page() + 1);
  }

  send() {
    if (!this.canSend()) return;
    this.sending.set(true);
    this.note.set('');
    this.service.send({ type: this.type(), subject: this.subject().trim(), body: this.body().trim() }).subscribe({
      next: (created) => {
        this.sending.set(false);
        this.subject.set('');
        this.body.set('');
        this.items.update((list) => [created, ...list]);
        this.toast.success('وصلت للإدارة، هنرد عليك هنا');
      },
      error: (err: HttpErrorResponse) => {
        this.sending.set(false);
        this.note.set(this.message(err));
      },
    });
  }

  private message(err: HttpErrorResponse): string {
    if (err.status === 403) return 'الصفحة دي للمدرّسين والطلاب بس.';
    if (err.status === 429) return 'بعتّ رسايل كتير في ساعة، استنى شوية وجرب تاني.';
    return errorMessage(err);
  }
}
