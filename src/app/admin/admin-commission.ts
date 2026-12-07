import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AdminCommission,
  AdminCommissionInvoice,
  CommissionService,
  commissionError,
} from '../core/commission.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminTabs } from './admin-tabs';
import { adminError } from './admin-text';

// The platform's cut from each teacher's monthly earnings. The month-end button works out
// every month that has ended (safe to press any time); the list shows what each teacher owes,
// and "تم الدفع" confirms a transfer that arrived on the platform's own numbers.
@Component({
  selector: 'app-admin-commission',
  imports: [AppHeader, AppFooter, AdminTabs],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">مستحقات المدرّسين</h1>
        <p class="mt-1 text-[14px] text-muted">١٠٪ من أرباح كل مدرّس في الشهر، وأول شهر ليه مجاني.</p>

        <form
          class="mt-4 flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-white p-3"
          (submit)="$event.preventDefault(); load()"
        >
          <label class="flex flex-col gap-1 text-[12.5px] text-muted">
            الشهر (سيبه فاضي لكل الشهور)
            <input
              type="month"
              [value]="period()"
              (input)="period.set($any($event.target).value)"
              class="rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[14px] text-ink outline-none focus:border-plum"
            />
          </label>
          <button type="submit" class="cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white">
            اعرض
          </button>
          <button
            type="button"
            (click)="runMonth()"
            [disabled]="busy()"
            class="cursor-pointer rounded-xl border border-plum px-5 py-2.5 text-[14px] font-semibold text-plum disabled:opacity-60"
          >
            {{ busy() ? 'بنحسب...' : 'احسب الشهر ده' }}
          </button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب المستحقات...</p>
        } @else if (data(); as d) {
          <section class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-[18px] border border-line bg-white p-4 text-center">
              <p class="text-[20px] font-bold text-plum">{{ d.totals.pendingAmount }}</p>
              <p class="mt-1 text-[12px] text-muted">مستحق ({{ d.totals.pending }})</p>
            </div>
            <div class="rounded-[18px] border border-line bg-white p-4 text-center">
              <p class="text-[20px] font-bold text-plum">{{ d.totals.submittedAmount }}</p>
              <p class="mt-1 text-[12px] text-muted">مستني تأكيد ({{ d.totals.submitted }})</p>
            </div>
            <div class="rounded-[18px] border border-line bg-white p-4 text-center">
              <p class="text-[20px] font-bold text-[#2fb58c]">{{ d.totals.paidAmount }}</p>
              <p class="mt-1 text-[12px] text-muted">اتحصل ({{ d.totals.paid }})</p>
            </div>
            <div class="rounded-[18px] border border-line bg-white p-4 text-center">
              <p class="text-[20px] font-bold text-muted">{{ d.totals.free }}</p>
              <p class="mt-1 text-[12px] text-muted">شهور مجانية</p>
            </div>
          </section>

          @if (d.invoices.length === 0) {
            <p class="mt-4 rounded-xl bg-bg px-4 py-3 text-[13.5px] leading-7 text-muted">مفيش مستحقات على الشهر ده.</p>
          } @else {
            <ul class="mt-4 space-y-3">
              @for (invoice of d.invoices; track invoice.id) {
                <li class="rounded-[18px] border border-line bg-white p-4">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p class="text-[14.5px] font-semibold">{{ invoice.teacherName || 'مدرّس محذوف' }}</p>
                      <p class="mt-0.5 text-[12.5px] text-muted" dir="ltr">{{ invoice.teacherEmail }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-[15px] font-bold text-plum">{{ invoice.amount }} ج.م</span>
                      <span
                        [class]="
                          'rounded-full px-3 py-1 text-[12.5px] font-semibold ' +
                          (invoice.status === 'paid'
                            ? 'bg-mint-light text-mint'
                            : invoice.status === 'submitted'
                              ? 'bg-art text-plum'
                              : invoice.status === 'pending'
                                ? 'bg-alert-bg text-alert-ink'
                                : 'bg-bg text-muted')
                        "
                      >
                        {{ invoice.statusLabel }}
                      </span>
                    </div>
                  </div>

                  <p class="mt-1.5 text-[12.5px] text-muted">
                    {{ invoice.periodLabel }} — أرباحه {{ invoice.earnings }} ج.م — النسبة {{ invoice.ratePercent }}٪
                    @if (invoice.dueLabel) {
                      — آخر موعد {{ invoice.dueLabel }}
                    }
                  </p>
                  @if (invoice.teacherNote) {
                    <p class="mt-1 text-[12.5px] text-muted">المدرّس كتب: {{ invoice.teacherNote }}</p>
                  }
                  @if (invoice.drift; as drift) {
                    <p class="mt-2 rounded-lg bg-alert-bg px-3 py-2 text-[12.5px] leading-6 text-alert-ink">
                      ⚠️ الحساب دلوقتي بيقول {{ drift.recalculated }} ج.م بدل {{ drift.recorded }} ج.م اللي اتسجلت.
                      الشهر ده متسجل كمدفوع، راجعه.
                    </p>
                  }

                  <div class="mt-3 flex flex-wrap gap-2">
                    @if (invoice.status === 'pending' || invoice.status === 'submitted') {
                      <button
                        type="button"
                        (click)="decide(invoice, 'paid')"
                        [disabled]="busy()"
                        class="cursor-pointer rounded-xl bg-plum px-4 py-2 text-[13.5px] font-semibold text-white disabled:opacity-60"
                      >
                        تم الدفع
                      </button>
                    }
                    @if (invoice.status === 'paid') {
                      <button
                        type="button"
                        (click)="decide(invoice, 'pending')"
                        [disabled]="busy()"
                        class="cursor-pointer rounded-xl border border-line px-4 py-2 text-[13.5px] font-semibold text-muted disabled:opacity-60"
                      >
                        تراجع
                      </button>
                    }
                  </div>
                </li>
              }
            </ul>
          }
        }

        @if (done()) {
          <p class="mt-3 rounded-xl bg-mint-light px-4 py-3 text-[13px] leading-7 text-mint">{{ done() }}</p>
        }
        @if (note()) {
          <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class AdminCommissionPage implements OnInit {
  private api = inject(CommissionService);

  data = signal<AdminCommission | null>(null);
  loading = signal(true);
  busy = signal(false);
  note = signal('');
  done = signal('');
  period = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.list(this.period() || undefined).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }

  // the month-end run: works out every month that has ended and tells the teachers who owe something
  runMonth() {
    this.busy.set(true);
    this.done.set('');
    this.api.run(this.period() || undefined).subscribe({
      next: (data) => {
        this.data.set(data);
        this.busy.set(false);
        this.done.set('تم حساب المستحقات.');
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.note.set(adminError(err));
      },
    });
  }

  decide(invoice: AdminCommissionInvoice, status: 'paid' | 'pending') {
    this.busy.set(true);
    this.done.set('');
    this.api.decide(invoice.id, status).subscribe({
      next: (answer) => {
        this.busy.set(false);
        this.done.set(answer.message);
        this.load();
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        this.note.set(commissionError(err));
      },
    });
  }
}
