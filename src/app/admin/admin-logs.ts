import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminLog, AdminService } from '../core/admin.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminPager } from './admin-pager';
import { AdminTabs } from './admin-tabs';
import { actionText, adminError, dateText } from './admin-text';

// What every admin did and when, newest first.
@Component({
  selector: 'app-admin-logs',
  imports: [AppHeader, AppFooter, AdminTabs, AdminPager],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">سجل الأدمن</h1>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب السجل...</p>
        } @else {
          <ul class="mt-4 space-y-2">
            @for (l of items(); track l.id) {
              <li class="rounded-[14px] border border-line bg-white px-4 py-3 text-[13.5px]">
                <div>
                  <span class="font-semibold">{{ l.adminName || 'أدمن #' + l.adminId }}</span>
                  {{ action(l.action) }}
                  <span class="text-muted">#{{ l.targetId }}</span>
                </div>
                @if (l.details) {
                  <div dir="auto" class="mt-0.5 text-muted">{{ l.details }}</div>
                }
                <div class="mt-0.5 text-[12px] text-muted">{{ date(l.createdAt) }}</div>
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">لسه مفيش حاجة اتسجّلت.</p>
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
export class AdminLogs implements OnInit {
  private admin = inject(AdminService);

  readonly date = dateText;
  readonly action = actionText;

  items = signal<AdminLog[]>([]);
  page = signal(1);
  pages = signal(1);
  loading = signal(true);
  note = signal('');

  ngOnInit() {
    this.load();
  }

  goTo(page: number) {
    this.page.set(page);
    this.load();
    window.scrollTo({ top: 0 });
  }

  load() {
    this.loading.set(true);
    this.admin.logs({ page: this.page(), limit: 20 }).subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.pages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }
}
