import { Component, OnInit, inject, signal } from '@angular/core';
import { AdminCategory, AdminService } from '../core/admin.service';
import { ToastService } from '../core/toast.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { AdminConfirm } from './admin-confirm';
import { AdminTabs } from './admin-tabs';
import { adminError } from './admin-text';

// The sections courses are filed under: add, rename, delete (only a section no course uses).
@Component({
  selector: 'app-admin-categories',
  imports: [AppHeader, AppFooter, AdminTabs, AdminConfirm],
  template: `
    <div class="flex min-h-dvh flex-col">
      <app-header />
      <main class="mx-auto w-full max-w-[860px] flex-1 px-5 pb-16">
        <app-admin-tabs />
        <h1 class="mt-6 text-[24px] font-bold">التصنيفات</h1>

        <form class="mt-4 flex gap-2" (submit)="$event.preventDefault(); add()">
          <input
            type="text"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
            maxlength="100"
            placeholder="اسم تصنيف جديد"
            class="w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14px] outline-none focus:border-plum"
          />
          <button
            type="submit"
            [disabled]="busy() || name().trim().length < 2"
            class="shrink-0 cursor-pointer rounded-xl bg-plum px-5 py-2.5 text-[14px] font-semibold text-white disabled:cursor-default disabled:opacity-50"
          >
            ضيف
          </button>
        </form>

        @if (loading()) {
          <p class="mt-4 text-[14px] text-muted">بنجيب التصنيفات...</p>
        } @else {
          <ul class="mt-4 space-y-3">
            @for (c of items(); track c.id) {
              <li class="rounded-[18px] border border-line bg-white p-4">
                @if (editingId() === c.id) {
                  <form class="flex gap-2" (submit)="$event.preventDefault(); rename(c)">
                    <input
                      type="text"
                      [value]="editName()"
                      (input)="editName.set($any($event.target).value)"
                      maxlength="100"
                      class="w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2 text-[14px] outline-none focus:border-plum"
                    />
                    <button type="submit" [disabled]="busy() || editName().trim().length < 2" class="cursor-pointer rounded-xl bg-plum px-4 py-2 text-[13.5px] font-semibold text-white disabled:opacity-50">حفظ</button>
                    <button type="button" (click)="editingId.set(null)" class="cursor-pointer text-[13px]">إلغاء</button>
                  </form>
                } @else {
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-[14.5px] font-semibold">
                      {{ c.name }}
                      <span class="ms-2 text-[12.5px] font-normal text-muted">{{ c.courses }} كورس</span>
                    </p>
                    <span class="flex gap-2">
                      <button
                        type="button"
                        (click)="editingId.set(c.id); editName.set(c.name)"
                        class="cursor-pointer rounded-full border border-line px-3 py-1 text-[12.5px] font-semibold hover:text-plum"
                      >
                        تعديل الاسم
                      </button>
                      @if (c.courses === 0) {
                        <app-admin-confirm label="مسح" question="تمسح التصنيف؟" [danger]="true" [busy]="busy()" (confirmed)="remove(c)" />
                      }
                    </span>
                  </div>
                }
              </li>
            }
          </ul>
          @if (items().length === 0) {
            <p class="mt-3 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">مفيش تصنيفات لسه.</p>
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
export class AdminCategories implements OnInit {
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  items = signal<AdminCategory[]>([]);
  loading = signal(true);
  busy = signal(false);
  note = signal('');
  name = signal('');
  editingId = signal<number | null>(null);
  editName = signal('');

  ngOnInit() {
    this.load();
  }

  load() {
    this.admin.categories().subscribe({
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

  private done(text: string) {
    this.busy.set(false);
    this.toast.success(text);
    this.load();
  }

  private failed(err: Parameters<typeof adminError>[0]) {
    this.busy.set(false);
    this.toast.error(adminError(err));
  }

  add() {
    this.busy.set(true);
    this.admin.addCategory(this.name().trim()).subscribe({
      next: () => {
        this.name.set('');
        this.done('اتضاف التصنيف');
      },
      error: (err) => this.failed(err),
    });
  }

  rename(c: AdminCategory) {
    this.busy.set(true);
    this.admin.renameCategory(c.id, this.editName().trim()).subscribe({
      next: () => {
        this.editingId.set(null);
        this.done('اتغيّر الاسم');
      },
      error: (err) => this.failed(err),
    });
  }

  remove(c: AdminCategory) {
    this.busy.set(true);
    this.admin.deleteCategory(c.id).subscribe({
      next: () => this.done('اتمسح التصنيف'),
      error: (err) => this.failed(err),
    });
  }
}
