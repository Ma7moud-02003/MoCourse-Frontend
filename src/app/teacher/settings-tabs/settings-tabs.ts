import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';

// The three parts of a teacher's settings. Each part is its own page; this strip sits on top of
// each one so they feel like one "الإعدادات" section. A student never sees it.
@Component({
  selector: 'app-settings-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <h1 class="mt-6 text-[26px] font-bold">{{ isTeacher() ? 'الإعدادات' : 'حسابي' }}</h1>
    @if (isTeacher()) {
      <nav class="mt-2 flex gap-1 overflow-x-auto border-b border-line" aria-label="أقسام الإعدادات">
        @for (tab of tabs; track tab.path) {
          <a
            [routerLink]="tab.path"
            routerLinkActive="border-plum text-plum"
            class="whitespace-nowrap border-b-2 border-transparent px-3 py-2.5 text-[14px] font-semibold text-muted transition-colors hover:text-plum"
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
