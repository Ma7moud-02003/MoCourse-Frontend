import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

// The strip of admin sections at the top of every admin page. On a phone it scrolls sideways,
// because the bottom tabs only have room for the main ones.
@Component({
  selector: 'app-admin-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav
      class="mt-6 flex gap-1.5 overflow-x-auto rounded-full border border-line bg-white p-1.5"
      aria-label="أقسام الإدارة"
    >
      @for (tab of tabs; track tab.path) {
        <a
          [routerLink]="tab.path"
          routerLinkActive="bg-plum text-white"
          [routerLinkActiveOptions]="{ exact: tab.path === '/admin' }"
          class="whitespace-nowrap rounded-full px-4 py-2 text-center text-[13.5px] font-semibold text-muted transition-colors hover:text-plum"
        >
          {{ tab.label }}
        </a>
      }
    </nav>
  `,
})
export class AdminTabs {
  readonly tabs = [
    { label: 'الرئيسية', path: '/admin' },
    { label: 'التحويلات', path: '/admin/transfers' },
    { label: 'المستخدمين', path: '/admin/users' },
    { label: 'المدرّسين', path: '/admin/teachers' },
    { label: 'الكورسات', path: '/admin/courses' },
    { label: 'التصنيفات', path: '/admin/categories' },
    { label: 'التقييمات', path: '/admin/reviews' },
    { label: 'المساعدين', path: '/admin/assistants' },
    { label: 'الشكاوى', path: '/admin/feedback' },
    { label: 'الإعلانات', path: '/admin/announcements' },
    { label: 'المستحقات', path: '/admin/commission' },
    { label: 'السجل', path: '/admin/logs' },
  ];
}
