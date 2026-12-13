import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AdminService, AdminTransfer } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText, methodText, statusText } from './admin-text';

// Every transfer from every teacher. The admin can filter, look at the receipt and
// accept or reject (the same rule as a teacher: only a transfer waiting for a decision).
@Component({
  selector: 'app-admin-transfers',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager, AdminConfirm],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[1120px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">التحويلات</h1>
        <p class="mt-1 text-[14px] text-muted">
          كل تحويلات المدرّسين، كورسات وكتب. تقدر تقبل أو ترفض بدلهم، والقرار بيتسجّل باسمك.
        </p>

        <form
          class="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-3"
          (submit)="$event.preventDefault(); search()"
        >
          <input
            type="search"
            [value]="q()"
            (input)="q.set($any($event.target).value)"
            placeholder="اسم، إيميل، رقم العملية، كورس أو كتاب"
            class="min-w-[220px] flex-1 rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <select
            [value]="status()"
            (change)="status.set($any($event.target).value); search()"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          >
            <option value="">كل الحالات</option>
            <option value="WAITING_APPROVAL">مستني مراجعة</option>
            <option value="PAID">مقبول</option>
            <option value="FAILED">مرفوض</option>
            <option value="PENDING">لسه ما بعتش إيصال</option>
          </select>
          <input
            type="date"
            [value]="from()"
            (change)="from.set($any($event.target).value); search()"
            aria-label="من تاريخ"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <input
            type="date"
            [value]="to()"
            (change)="to.set($any($event.target).value); search()"
            aria-label="لحد تاريخ"
            class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <label class="flex items-center gap-2 whitespace-nowrap px-1 text-[13.5px]">
            <input type="checkbox" [checked]="suspicious()" (change)="suspicious.set($any($event.target).checked); search()" />
            المشبوهة بس
          </label>
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">
            بحث
          </button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب التحويلات...</p>
        } @else {
          <p class="mt-4 text-[13.5px] text-muted">
            {{ total() }} تحويل، مجموعهم {{ totalAmount() }} ج.م
          </p>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] leading-7 text-muted">مفيش تحويلات بالفلاتر دي.</p>
          }
          <ul class="mt-3 space-y-3">
            @for (t of items(); track t.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="text-[14.5px] font-semibold">{{ t.student.name }}</p>
                    <p class="mt-0.5 text-[12.5px] text-muted" dir="ltr">{{ t.student.email }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-[12.5px] text-muted">{{ date(t.submittedAt) }}</span>
                    <span class="rounded-full bg-art px-3 py-1 text-[12.5px] font-semibold text-plum">{{ t.amount }} ج.م</span>
                    <span
                      [class]="
                        'rounded-full px-3 py-1 text-[12.5px] font-semibold ' +
                        (t.status === 'PAID'
                          ? 'bg-mint-light text-mint'
                          : t.status === 'FAILED'
                            ? 'bg-alert-bg text-alert-ink'
                            : 'bg-bg text-muted')
                      "
                    >
                      {{ statusLabel(t.status) }}
                    </span>
                  </div>
                </div>

                <p class="mt-2 text-[13px]">
                  @if (t.kind === 'book') {
                    الكتاب: <span class="font-semibold">{{ t.book?.title }}</span>
                  } @else {
                    الكورس: <span class="font-semibold">{{ t.course.title }}</span>
                  }
                  — المدرّس: <span class="font-semibold">{{ t.teacher.name }}</span>
                </p>
                <p class="mt-1 text-[12.5px] text-muted">
                  {{ method(t.paymentMethod) }}
                  @if (t.transactionId) {
                    — رقم العملية <span class="font-semibold text-ink">{{ t.transactionId }}</span>
                  }
                  @if (t.reviewedByName) {
                    — القرار: {{ t.reviewedByName }}
                  }
                </p>

                @if (t.suspicious || t.amountMismatch) {
                  <p class="mt-2 rounded-lg bg-alert-bg px-3 py-2 text-[12.5px] leading-6 text-alert-ink">
                    ⚠️
                    @if (t.suspicious && t.suspiciousReason) {
                      {{ t.suspiciousReason }}
                    }
                    @if (t.amountMismatch) {
                      {{ t.kind === 'book' ? 'سعر الكتاب' : 'سعر الكورس' }} دلوقتي {{ t.expectedAmount }} ج.م، والمحوّل {{ t.amount }} ج.م.
                    }
                  </p>
                }

                <div class="mt-3 flex flex-wrap items-center gap-2">
                  @if (t.proofUrl) {
                    <a [href]="t.proofUrl" target="_blank" rel="noopener" class="text-[12.5px] font-medium text-plum underline">
                      شوف صورة التحويل
                    </a>
                  }
                  @if (t.status === 'WAITING_APPROVAL') {
                    <span class="ms-auto flex gap-2">
                      <app-admin-confirm
                        label="قبول"
                        [question]="t.kind === 'book' ? 'تقبل شراء الكتاب ده؟' : 'تقبل التحويل ده؟ الطالب هيتسجّل في الكورس.'"
                        [busy]="busyId() === t.id"
                        (confirmed)="decide(t, 'PAID')"
                      />
                      <app-admin-confirm
                        label="رفض"
                        [question]="t.kind === 'book' ? 'ترفض شراء الكتاب ده؟' : 'ترفض التحويل ده؟'"
                        [danger]="true"
                        [busy]="busyId() === t.id"
                        (confirmed)="decide(t, 'FAILED')"
                      />
                    </span>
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
export class AdminTransfers implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly date = dateText;
  readonly method = methodText;
  readonly statusLabel = statusText;

  q = signal('');
  status = signal('');
  from = signal('');
  to = signal('');
  suspicious = signal(false);
  teacherId = signal('');

  items = signal<AdminTransfer[]>([]);
  page = signal(1);
  pages = signal(1);
  total = signal(0);
  totalAmount = signal(0);
  loading = signal(true);
  busyId = signal<number | string | null>(null);
  note = signal('');

  ngOnInit() {
    // links from the home page and the teachers page arrive with a filter
    const params = this.route.snapshot.queryParamMap;
    this.status.set(params.get('status') ?? '');
    this.teacherId.set(params.get('teacherId') ?? '');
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
    this.admin
      .transfers({
        page: this.page(),
        search: this.q().trim(),
        status: this.status(),
        from: this.from(),
        to: this.to(),
        suspicious: this.suspicious(),
        teacherId: this.teacherId(),
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items);
          this.pages.set(res.totalPages);
          this.total.set(res.total);
          this.totalAmount.set(res.totalAmount);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.note.set(adminError(err));
        },
      });
  }

  decide(t: AdminTransfer, status: 'PAID' | 'FAILED') {
    this.busyId.set(t.id);
    this.admin.decideTransfer(t.id, status).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(
          t.kind === 'book'
            ? (status === 'PAID' ? 'اتقبل شراء الكتاب' : 'اترفض شراء الكتاب')
            : (status === 'PAID' ? 'اتقبل التحويل والطالب اتسجّل في الكورس' : 'اترفض التحويل'),
        );
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
        this.load();
      },
    });
  }
}

