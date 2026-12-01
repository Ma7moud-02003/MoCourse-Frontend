import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';

// The three parts of a teacher's settings. Each part is its own page; this strip sits on top of
// each one so they feel like one "الإعدادات" section. A student never sees it.
@Component({
  selector: 'app-settings-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (isTeacher()) {
      <h1 class="mt-6 text-[24px] font-bold">الإعدادات</h1>
      <nav
        class="mt-3 flex gap-1.5 overflow-x-auto rounded-full border border-line bg-white p-1.5"
        aria-label="أقسام الإعدادات"
      >
        @for (tab of tabs; track tab.path) {
          <a
            [routerLink]="tab.path"
            routerLinkActive="bg-plum text-white"
            class="flex-1 whitespace-nowrap rounded-full px-4 py-2 text-center text-[13.5px] font-semibold text-muted transition-colors hover:text-plum"
          >
            {{ tab.label }}
          </a>
        }
      </nav>
    }
  `,
})
export class SettingsTabs {
  private auth = inject(AuthService);
  isTeacher = computed(() => (this.auth.role() ?? '').toLowerCase() === 'instructor');
  readonly tabs = [
    { label: 'حسابي', path: '/profile' },
    { label: 'صفحتي العامة', path: '/teacher/public-page' },
    { label: 'أرقام الدفع', path: '/teacher/payment-info' },
    { label: 'المساعدين', path: '/teacher/assistants' },
    { label: 'للإدارة', path: '/teacher/feedback' },
  ];
}
