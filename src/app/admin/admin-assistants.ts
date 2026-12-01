import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminAssistantLink, AdminService } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminTabs } from './admin-tabs';
import { adminError, dateText } from './admin-text';

// Who is the assistant of which teacher. Removing a link keeps the assistant's own student account.
@Component({
  selector: 'app-admin-assistants',
  imports: [AppHeader, AppFooter, AdminTabs, AdminConfirm],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">المساعدين</h1>
        <p class="mt-1 text-[14px] text-muted">كل مساعد مرتبط بمدرّس واحد. شيل الرابط لو في مشكلة، وحسابه كطالب بيفضل زي ما هو.</p>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب المساعدين...</p>
        } @else {
          <ul class="mt-4 space-y-3">
            @for (a of items(); track a.id) {
              <li class="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-white p-4">
                <div>
                  <p class="text-[14.5px] font-semibold">{{ a.assistantName }}</p>
                  <p class="text-[12.5px] text-muted" dir="ltr">{{ a.assistantEmail }}</p>
                  <p class="mt-1 text-[13px]">
                    مساعد عند <span class="font-semibold">{{ a.teacherName }}</span>
                    <span class="text-[12.5px] text-muted">— من {{ date(a.createdAt) }}</span>
                  </p>
                </div>
                <app-admin-confirm label="شيل المساعد" question="تشيله؟" [danger]="true" [busy]="busyId() === a.id" (confirmed)="remove(a)" />
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش مساعدين لسه.</p>
          }
        }

        @if (note()) {
          <p class="mt-3 rounded-xl bg-alert-bg px-4 py-3 text-[13px] leading-7 text-alert-ink">{{ note() }}</p>
        }
      </main>
      <app-footer />
    </div>
  `,
})
export class AdminAssistants implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  readonly date = dateText;

  items = signal<AdminAssistantLink[]>([]);
  loading = signal(true);
  busyId = signal<number | null>(null);
  note = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.admin.assistants().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.note.set(adminError(err));
      },
    });
  }

  remove(a: AdminAssistantLink) {
    this.busyId.set(a.id);
    this.admin.removeAssistant(a.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success('اتشال المساعد');
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(adminError(err));
      },
    });
  }
}
