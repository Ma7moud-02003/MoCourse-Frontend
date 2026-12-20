import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AdminService } from '../../core/admin.service';
import { FeedbackService } from '../../core/feedback.service';
import { AssistantService } from '../../core/assistant.service';
import { AuthService } from '../../core/auth.service';
import { MessageService } from '../../core/message.service';
import { NotificationService } from '../../core/notification.service';
import { TeacherService } from '../../core/teacher.service';
import { CommissionService } from '../../core/commission.service';
import { Profile, UserService } from '../../core/user.service';
import { realAvatar } from '../../core/avatar';

// One link of the side menu (desktop) and of the bottom tabs (phone).
interface NavItem {
  also?: string[]; // other pages that belong to this item (the menu item stays lit on them)
  hash?: string; // a section of the same page (the bottom tab jumps to it)
  label: string;
  path: string;
  icon: string; // the "d" of a simple line icon
  exact?: boolean;
  badge?: boolean | 'feedback' | 'messages'; // shows how many requests (or new messages) are waiting
  group?: string; // the small heading this link sits under in the side menu
}

const ICONS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  browse: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  courses: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4',
  certificate: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14L7 22l5-3 5 3-1.5-8',
  badge: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  note: 'M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16zM13.5 6.5l4 4',
  requests: 'M4 6h16v12H4zM4 9h16M8 14h4',
  transfer: 'M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 10v4M18 10v4',
  students: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M18 15c2 .5 3 2 3 5',
  exams: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  books: 'M4 4h5v16H4zM10.5 4h3.5v16h-3.5zM16 5.4l4 1.1-3.7 14.3-4-1.1z',
  wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M16 13h3',
  stats: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  reports: 'M6 3h9l4 4v14H6zM14 3v5h5M9 17v-2.5M12 17v-4M15 17v-1.5',
  questions: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.4 2.4 0 1 1 3.5 2.1c-.7.4-1.1 1-1.1 1.8M12 16.6h.01',
  community: 'M4 5h16v10H9l-5 4zM9.6 8.4a2.4 2.4 0 1 1 3.5 2.1c-.7.4-1.1 1-1.1 1.8M12 14.6h.01',
  assistants: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  profile: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6',
  chat: 'M4 5h16v11H9l-5 4z',
  announce: 'M4 10v4l12 5V5L4 10zM18 9a3 3 0 0 1 0 6',
};

const STUDENT_LINKS: NavItem[] = [
  { label: 'الرئيسية', path: '/dashboard', icon: ICONS.home },
  { label: 'تصفّح الكورسات', path: '/courses', icon: ICONS.browse },
  { label: 'كورساتي', path: '/my-courses', icon: ICONS.courses },
  { label: 'واجباتي', path: '/my-homework', icon: ICONS.books },
  { label: 'شهاداتي', path: '/certificates', icon: ICONS.certificate },
  { label: 'شاراتي', path: '/badges', icon: ICONS.badge },
  { label: 'ملاحظاتي', path: '/my-notes', icon: ICONS.note },
  { label: 'المكتبة', path: '/books', icon: ICONS.books },
  { label: 'الرسائل', path: '/messages', icon: ICONS.chat, badge: 'messages' },
  { label: 'حسابي', path: '/profile', icon: ICONS.profile },
];

// The bottom tabs of a student stay at six on a phone: badges, notes, certificates and the library live in the
// side menu (and on the home page / the box on كورساتي / the courses page), so the bar does not squeeze ten labels.
// The bottom bar carries four destinations and «المزيد». Everything else lives in the sheet,
// so no label is ever squeezed or cut.
const STUDENT_TABS: NavItem[] = [
  { label: 'الرئيسية', path: '/dashboard', icon: ICONS.home },
  { label: 'كورساتي', path: '/my-courses', icon: ICONS.courses },
  { label: 'واجباتي', path: '/my-homework', icon: ICONS.books },
  { label: 'الرسائل', path: '/messages', icon: ICONS.chat, badge: 'messages' },
];

const STUDENT_MORE: NavItem[] = [
  { label: 'تصفّح الكورسات', path: '/courses', icon: ICONS.browse },
  { label: 'شهاداتي', path: '/certificates', icon: ICONS.certificate },
  { label: 'شاراتي', path: '/badges', icon: ICONS.badge },
  { label: 'ملاحظاتي', path: '/my-notes', icon: ICONS.note },
  { label: 'المكتبة', path: '/books', icon: ICONS.books },
  { label: 'حسابي', path: '/profile', icon: ICONS.profile },
];

// The teacher's menu, in five short sections: the headings are the menu's outline, so thirteen
// links read at a glance instead of as one long list. The items themselves are unchanged.
const TEACHER_LINKS: NavItem[] = [
  { label: 'الرئيسية', path: '/teacher', icon: ICONS.home, exact: true, group: 'نظرة عامة' },
  { label: 'الإحصائيات', path: '/teacher/dashboard', icon: ICONS.stats, group: 'نظرة عامة' },
  { label: 'التقارير', path: '/teacher/reports', icon: ICONS.reports, group: 'نظرة عامة' },
  { label: 'الطلبات', path: '/teacher/requests', icon: ICONS.requests, badge: true, group: 'الطلبات والفلوس' },
  { label: 'تحويلات النهارده', path: '/teacher/transfers', icon: ICONS.transfer, group: 'الطلبات والفلوس' },
  // shown only while the server has the platform commission switched on
  { label: 'مستحقات المنصة', path: '/teacher/commission', icon: ICONS.wallet, group: 'الطلبات والفلوس' },
  { label: 'طلابي', path: '/teacher/students', icon: ICONS.students, group: 'الطلاب والتواصل' },
  { label: 'أسئلة الطلبة', path: '/teacher/community', icon: ICONS.community, group: 'الطلاب والتواصل' },
  { label: 'الرسائل', path: '/messages', icon: ICONS.chat, badge: 'messages', group: 'الطلاب والتواصل' },
  { label: 'الامتحانات', path: '/teacher/exams', icon: ICONS.exams, group: 'المحتوى' },
  { label: 'بنك الأسئلة', path: '/teacher/questions', icon: ICONS.questions, group: 'المحتوى' },
  { label: 'كتبي', path: '/teacher/books', icon: ICONS.books, group: 'المحتوى' },
  // account, payment numbers and assistants live together in the settings section
  {
    label: 'الإعدادات',
    path: '/profile',
    icon: ICONS.settings,
    group: 'الحساب',
    also: ['/profile', '/teacher/public-page', '/teacher/payment-info', '/teacher/assistants', '/teacher/feedback'],
  },
];

// Four destinations and «المزيد». «كورساتي» is the course list on the teacher's own home page.
const TEACHER_TABS: NavItem[] = [
  { label: 'الرئيسية', path: '/teacher', icon: ICONS.home, exact: true },
  { label: 'كورساتي', path: '/teacher', icon: ICONS.courses, hash: 'courses' },
  { label: 'الطلبات', path: '/teacher/requests', icon: ICONS.requests, badge: true },
  { label: 'الرسائل', path: '/messages', icon: ICONS.chat, badge: 'messages' },
];

const TEACHER_MORE: NavItem[] = [
  { label: 'الإحصائيات', path: '/teacher/dashboard', icon: ICONS.stats, group: 'نظرة عامة' },
  { label: 'التقارير', path: '/teacher/reports', icon: ICONS.reports, group: 'نظرة عامة' },
  { label: 'تحويلات النهارده', path: '/teacher/transfers', icon: ICONS.transfer, group: 'الطلبات والفلوس' },
  { label: 'مستحقات المنصة', path: '/teacher/commission', icon: ICONS.wallet, group: 'الطلبات والفلوس' },
  { label: 'طلابي', path: '/teacher/students', icon: ICONS.students, group: 'الطلاب والتواصل' },
  { label: 'أسئلة الطلبة', path: '/teacher/community', icon: ICONS.community, group: 'الطلاب والتواصل' },
  { label: 'الامتحانات', path: '/teacher/exams', icon: ICONS.exams, group: 'المحتوى' },
  { label: 'بنك الأسئلة', path: '/teacher/questions', icon: ICONS.questions, group: 'المحتوى' },
  { label: 'كتبي', path: '/teacher/books', icon: ICONS.books, group: 'المحتوى' },
  {
    label: 'الإعدادات',
    path: '/profile',
    icon: ICONS.settings,
    group: 'الحساب',
    also: ['/profile', '/teacher/public-page', '/teacher/payment-info', '/teacher/assistants', '/teacher/feedback'],
  },
];

// The admin's menu: the sections of the admin area.
const ADMIN_LINKS: NavItem[] = [
  { label: 'الرئيسية', path: '/admin', icon: ICONS.home, exact: true },
  { label: 'التحويلات', path: '/admin/transfers', icon: ICONS.transfer, badge: true },
  { label: 'المستخدمين', path: '/admin/users', icon: ICONS.students },
  { label: 'المدرّسين', path: '/admin/teachers', icon: ICONS.wallet },
  { label: 'الكورسات', path: '/admin/courses', icon: ICONS.courses },
  { label: 'التصنيفات', path: '/admin/categories', icon: ICONS.browse },
  { label: 'التقييمات', path: '/admin/reviews', icon: ICONS.certificate },
  { label: 'المساعدين', path: '/admin/assistants', icon: ICONS.assistants },
  { label: 'الشكاوى', path: '/admin/feedback', icon: ICONS.requests, badge: 'feedback' },
  { label: 'الإعلانات', path: '/admin/announcements', icon: ICONS.announce },
  // shown only while the server has the platform commission switched on
  { label: 'المستحقات', path: '/admin/commission', icon: ICONS.wallet },
  { label: 'السجل', path: '/admin/logs', icon: ICONS.exams },
];

// On a phone the admin gets the four main sections; the strip on top of each admin page reaches the rest.
const ADMIN_TABS: NavItem[] = ADMIN_LINKS.filter((item) =>
  ['/admin', '/admin/transfers', '/admin/users', '/admin/courses'].includes(item.path),
);

const ADMIN_MORE: NavItem[] = ADMIN_LINKS.filter(
  (item) => !['/admin', '/admin/transfers', '/admin/users', '/admin/courses'].includes(item.path),
);

// The assistant sees only the two things he is allowed to do.
const ASSISTANT_LINKS: NavItem[] = [
  { label: 'التحويلات', path: '/assistant', icon: ICONS.transfer, exact: true, badge: true },
  { label: 'الطلاب', path: '/assistant/students', icon: ICONS.students },
  { label: 'حسابي', path: '/profile', icon: ICONS.profile },
];

// A student who is also an assistant keeps every student link and gets these on top.
const ASSISTANT_EXTRA: NavItem[] = [
  { label: 'تحويلات المساعد', path: '/assistant', icon: ICONS.transfer, exact: true, badge: true },
  { label: 'طلاب المدرّس', path: '/assistant/students', icon: ICONS.students },
];

// Puts the assistant links before "حسابي" (the last student link).
function withAssistant(base: NavItem[], extra: NavItem[]): NavItem[] {
  return [...base.slice(0, -1), ...extra, base[base.length - 1]];
}

// The frame around every page a logged-in user sees:
// a top bar (logo, bell, his name), a side menu on desktop and tabs at the bottom on a phone.
// The page itself stays a normal column. The CSS in styles.css ("has-shell") makes room for the menu.
// Every page reuses it with one line: <app-header />
@Component({
  selector: 'app-header',
  imports: [NgClass, RouterLink, RouterLinkActive],
  template: `
    <!-- Top bar -->
    <header class="fixed inset-x-0 top-0 z-30 h-16 border-b border-line bg-white/90 backdrop-blur">
      <div class="mx-auto flex h-full w-full items-center gap-2.5 px-4 sm:px-6">
        <a routerLink="/" class="flex min-w-0 items-center gap-2 text-[20px] font-bold">
          <img src="logo.svg" alt="" width="34" height="34" class="shrink-0" />
          <strong class="truncate">MoCourse</strong>
        </a>

        <!-- The bell: a number shows how many notifications are unread -->
        <a
          routerLink="/notifications"
          routerLinkActive="text-plum"
          class="relative ms-auto flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-plum/40 hover:text-plum md:size-10"
          [attr.aria-label]="
            notifications.unread() > 0
              ? 'الإشعارات، ' + notifications.unread() + ' جديد'
              : 'الإشعارات'
          "
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" />
            <path d="M10 20a2 2 0 0 0 4 0" />
          </svg>
          @if (notifications.unread() > 0) {
            <span class="absolute -top-1 -end-1 flex min-w-[18px] items-center justify-center rounded-full bg-coral px-1 text-[12px] font-bold leading-[18px] text-white">
              {{ notifications.unread() > 9 ? '9+' : notifications.unread() }}
            </span>
          }
        </a>

        <!-- His name and role; opens his account -->
        <a routerLink="/profile" class="flex min-h-11 min-w-11 items-center justify-center gap-2.5 md:min-h-0 md:min-w-0" aria-label="حسابي">
          @if (me(); as p) {
            <span class="hidden text-start leading-tight sm:block">
              <span class="block text-[14px] font-semibold">{{ p.fullName || 'حسابي' }}</span>
              <span class="block text-[12px] text-muted">{{ roleLabel() }}</span>
            </span>
            @if (realAvatar(p.avatar); as pic) {
              <img [src]="pic" alt="" class="size-10 rounded-full object-cover" />
            } @else {
              <span class="flex size-10 items-center justify-center rounded-full bg-plum text-[14px] font-bold text-white">
                {{ (p.fullName || '؟').charAt(0) }}
              </span>
            }
          } @else {
            <span class="size-10 rounded-full bg-art"></span>
          }
        </a>

        <button
          type="button"
          (click)="auth.logout()"
          aria-label="تسجيل خروج"
          class="hidden cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-2.5 py-2 text-[14px] font-medium text-ink transition-colors hover:border-plum/40 hover:text-plum sm:flex sm:px-3"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
            <path d="M10 17l-5-5 5-5" />
            <path d="M5 12h9" />
          </svg>
          <span>تسجيل خروج</span>
        </button>
      </div>
    </header>

    <!-- Side menu: desktop only, fixed on the right.
         It scrolls on its own when the list is taller than the screen (a short laptop window),
         and overscroll-contain stops that scroll from pulling the page behind it. -->
    <nav
      class="no-scrollbar fixed bottom-0 right-0 top-16 z-20 hidden overflow-y-auto overscroll-contain border-s border-line bg-white p-2 pb-6 lg:block"
      [ngClass]="collapsed() ? 'w-[76px]' : 'w-[220px]'"
      aria-label="التنقل الرئيسي"
    >
      <!-- the head of the menu: what it is, and the button that folds it to icons -->
      <div class="mb-1 flex items-center gap-1.5 px-2 pt-1.5" [ngClass]="collapsed() ? 'justify-center' : ''">
        @if (!collapsed()) {
          <p class="flex-1 ps-1 text-[11px] font-semibold text-muted">القائمة</p>
        }
        <button
          type="button"
          (click)="toggleCollapsed()"
          [attr.title]="collapsed() ? 'وسّع القائمة' : 'صغّر القائمة'"
          [attr.aria-label]="collapsed() ? 'وسّع القائمة' : 'صغّر القائمة'"
          class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted transition-colors hover:bg-art hover:text-plum"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 6h16M4 12h10M4 18h16" />
          </svg>
        </button>
      </div>

      @for (section of sections(); track section.label) {
        @if (section.label && !collapsed()) {
          <p class="mb-1 mt-2.5 px-3 text-[11px] font-semibold text-muted">{{ section.label }}</p>
        } @else if (section.label) {
          <div class="mx-2 mb-1 mt-2.5 border-t border-line"></div>
        }

        @for (item of section.items; track item.path) {
          <a
            [routerLink]="item.path"
            [ngClass]="[isOn(item) ? 'bg-plum/10 text-plum font-semibold' : '', collapsed() ? 'justify-center px-0' : '']"
            [attr.title]="collapsed() ? item.label : null"
            [attr.aria-current]="isOn(item) ? 'page' : null"
            class="relative mb-0.5 flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium text-muted transition-colors hover:bg-art hover:text-plum"
          >
            @if (isOn(item)) {
              <span aria-hidden="true" class="absolute inset-y-2 end-0 w-[3px] rounded-full bg-plum"></span>
            }
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="shrink-0">
              <path [attr.d]="item.icon" />
            </svg>
            @if (!collapsed()) {
              <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
            }
            @if (count(item) > 0 && !collapsed()) {
              <span class="shrink-0 rounded-full bg-coral px-1.5 text-[11px] font-bold leading-[18px] text-white">{{ count(item) }}</span>
            }
          </a>
        }
      }

      <!-- A soft edge at the bottom: the list keeps scrolling under it, so a short laptop
           window shows that there is more below instead of hiding two links silently. -->
      <div
        aria-hidden="true"
        class="pointer-events-none sticky bottom-0 -mt-8 h-8"
        style="background: linear-gradient(to top, #fff 30%, rgba(255, 255, 255, 0))"
      ></div>
    </nav>

    <!-- Tabs at the bottom: phone and tablet only. Four destinations and «المزيد», 56px tall,
         a fixed 10px label, and every cell is at least 44px so a thumb hits it. -->
    <nav
      class="fixed inset-x-0 bottom-0 z-30 h-14 border-t border-line bg-white lg:hidden"
      aria-label="التنقل السفلي"
    >
      <ul class="flex h-14 items-stretch">
        @for (item of tabs(); track item.label) {
          <li class="min-w-0 flex-1">
            <a
              [routerLink]="item.path"
              [fragment]="item.hash"
              [ngClass]="isOn(item) ? 'text-plum' : ''"
              [attr.aria-current]="isOn(item) ? 'page' : null"
              class="relative flex h-14 min-h-11 w-full flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-medium leading-none text-muted"
            >
              @if (count(item) > 0) {
                <span
                  class="absolute end-[22%] top-1.5 rounded-full bg-coral px-1 text-[10px] font-bold leading-[16px] text-white"
                  >{{ count(item) }}</span
                >
              }
              <!-- The stroke is a plain hex value, not currentColor: the icon has to draw even
                   when the stylesheet's colour variables do not resolve on an older phone. -->
              <span
                class="flex items-center justify-center rounded-full px-2.5 py-0.5 transition-colors"
                [ngClass]="isOn(item) ? 'bg-plum/10' : ''"
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  [attr.stroke]="isOn(item) ? '#6b2d86' : '#6b5c78'"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path [attr.d]="item.icon" />
                </svg>
              </span>
              <span class="whitespace-nowrap">{{ item.label }}</span>
            </a>
          </li>
        }
        @if (moreItems().length > 0) {
          <li class="min-w-0 flex-1">
            <button
              type="button"
              (click)="moreOpen.set(true)"
              [attr.aria-expanded]="moreOpen()"
              aria-haspopup="dialog"
              class="relative flex h-14 min-h-11 w-full cursor-pointer flex-col items-center justify-center gap-1 px-0.5 text-[10px] font-medium leading-none text-muted"
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="#6b5c78"
              >
                <circle cx="5" cy="12" r="1.9" />
                <circle cx="12" cy="12" r="1.9" />
                <circle cx="19" cy="12" r="1.9" />
              </svg>
              <span class="whitespace-nowrap">المزيد</span>
            </button>
          </li>
        }
      </ul>
    </nav>

    <!-- The «المزيد» sheet: every destination the bar has no room for, in one list. -->
    @if (moreOpen()) {
      <div class="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="المزيد">
        <button
          type="button"
          (click)="moreOpen.set(false)"
          aria-label="إغلاق"
          class="absolute inset-0 cursor-default bg-ink/40"
        ></button>
        <div
          class="absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-[20px] bg-white px-4 pb-6 pt-3"
        >
          <div class="mb-2 flex items-center justify-between">
            <p class="text-[16px] font-bold">المزيد</p>
            <button
              type="button"
              (click)="moreOpen.set(false)"
              class="cursor-pointer rounded-full border border-line px-3 py-1.5 text-[12px] font-medium text-muted"
            >
              إغلاق
            </button>
          </div>
          <ul class="grid gap-0.5">
            @for (section of moreSections(); track section.label) {
              @if (section.label) {
                <li class="px-3 pb-1 pt-2 text-[11px] font-semibold text-muted">{{ section.label }}</li>
              }
              @for (item of section.items; track item.path) {
              <li>
                <a
                  [routerLink]="item.path"
                  [ngClass]="isOn(item) ? 'bg-[#efe6f5] text-plum font-semibold' : 'text-ink'"
                  (click)="moreOpen.set(false)"
                  class="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium"
                >
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    [attr.stroke]="isOn(item) ? '#6b2d86' : '#2a1636'"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    class="shrink-0"
                  >
                    <path [attr.d]="item.icon" />
                  </svg>
                  <span class="min-w-0 flex-1">{{ item.label }}</span>
                  @if (count(item) > 0) {
                    <span
                      class="rounded-full bg-coral px-1.5 text-[12px] font-bold leading-[18px] text-white"
                      >{{ count(item) }}</span
                    >
                  }
                </a>
              </li>
              }
            }
            <li>
              <button
                type="button"
                (click)="moreOpen.set(false); auth.logout()"
                class="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#a12b2b]"
              >
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="shrink-0"
                >
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                  <path d="M10 17l-5-5 5-5" />
                  <path d="M5 12h9" />
                </svg>
                <span class="min-w-0 flex-1">تسجيل الخروج</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    }
  `,
})
export class AppHeader implements OnInit, OnDestroy {
  auth = inject(AuthService);
  notifications = inject(NotificationService);
  messages = inject(MessageService);
  private user = inject(UserService);
  private teacher = inject(TeacherService);
  private router = inject(Router);
  // the current address as a signal, so a menu item for several pages lights up when the page changes
  private url = signal(this.router.currentNavigation()?.finalUrl?.toString() ?? this.router.url);
  // starts listening while the page opens, so the end of this very navigation is not missed
  private watchUrl = this.router.events
    .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
    .subscribe((e) => this.url.set(e.urlAfterRedirects));
  private assistant = inject(AssistantService);
  private adminApi = inject(AdminService);
  private feedbackApi = inject(FeedbackService);
  private commissionApi = inject(CommissionService);

  me = signal<Profile | null>(null);
  // hides the generated placeholder pictures, shows the name's first letter instead
  readonly realAvatar = realAvatar;
  // how many join requests wait for the teacher (the badge on the menu)
  waiting = signal(0);
  // how many complaints or suggestions are new (the admin's badge on "الشكاوى")
  feedbackNew = signal(0);
  // true when this student is also the assistant of a teacher (he stays a student)
  isAssistant = signal(false);
  // the platform commission item is in the menu only while the server has the feature on
  commissionOn = signal(false);
  private withCommission(list: NavItem[]): NavItem[] {
    if (this.commissionOn()) return list;
    return list.filter((item) => item.path !== '/teacher/commission' && item.path !== '/admin/commission');
  }
  links = computed(() => {
    const role = this.auth.role();
    if (role === 'admin') return this.withCommission(ADMIN_LINKS);
    if (role === 'student' && this.isAssistant()) return withAssistant(STUDENT_LINKS, ASSISTANT_EXTRA);
    return role === 'student' ? STUDENT_LINKS : role === 'assistant' ? ASSISTANT_LINKS : this.withCommission(TEACHER_LINKS);
  });
  tabs = computed(() => {
    const role = this.auth.role();
    if (role === 'admin') return this.withCommission(ADMIN_TABS);
    return role === 'student' ? STUDENT_TABS : role === 'assistant' ? ASSISTANT_LINKS : this.withCommission(TEACHER_TABS);
  });
  // the «المزيد» sheet: every destination the bottom bar has no room for
  moreItems = computed(() => {
    const role = this.auth.role();
    if (role === 'admin') return this.withCommission(ADMIN_MORE);
    if (role === 'student') return this.isAssistant() ? [...STUDENT_MORE, ...ASSISTANT_EXTRA] : STUDENT_MORE;
    if (role === 'assistant') return [];
    return this.withCommission(TEACHER_MORE);
  });
  moreOpen = signal(false);
  // The same sections for the phone's «المزيد» sheet: ten links read as five short groups.
  private static sectionsOf(items: NavItem[]): { label: string; items: NavItem[] }[] {
    const sections: { label: string; items: NavItem[] }[] = [];
    for (const item of items) {
      const label = item.group ?? '';
      const last = sections[sections.length - 1];
      if (last && last.label === label) last.items.push(item);
      else sections.push({ label, items: [item] });
    }
    return sections;
  }
  sections = computed(() => AppHeader.sectionsOf(this.links()));
  moreSections = computed(() => AppHeader.sectionsOf(this.moreItems()));
  roleLabel = computed(() => {
    const role = this.auth.role();
    if (role === 'admin') return 'أدمن';
    if (role === 'student' && this.isAssistant()) return 'طالب ومساعد';
    return role === 'student' ? 'طالب' : role === 'assistant' ? 'مساعد' : 'مدرّس';
  });

  // the number on a menu item's badge (0 hides it)
  count(item: NavItem): number {
    if (item.badge === 'feedback') return this.feedbackNew();
    if (item.badge === 'messages') return this.messages.unread();
    return item.badge ? this.waiting() : 0;
  }

  // a menu item is lit on its own page, or on every page it covers (an item with "also")
  // The side menu folds to icons (kept between pages, so it stays the way he left it).
  collapsed = signal(false);

  toggleCollapsed() {
    this.collapsed.update((open) => !open);
    localStorage.setItem('shell-narrow', this.collapsed() ? '1' : '0');
    document.body.classList.toggle('shell-narrow', this.collapsed());
  }

  isOn(item: NavItem): boolean {
    const full = this.url();
    const now = full.split('?')[0].split('#')[0];
    const hash = full.includes('#') ? full.split('#')[1] : '';
    if (item.hash) return now === item.path && hash === item.hash;
    if (item.exact) return now === item.path;
    return (item.also ?? [item.path]).some((p) => now === p || now.startsWith(p + '/'));
  }

  ngOnInit() {
    // styles.css uses this class to make room for the side menu and the bottom tabs
    document.body.classList.add('has-shell');
    this.collapsed.set(localStorage.getItem('shell-narrow') === '1');
    document.body.classList.toggle('shell-narrow', this.collapsed());
    // Ask once how many notifications are unread each time a page with this header opens.
    this.notifications.refreshUnread();
    // the number beside "الرسائل" (students and teachers)
    if (this.auth.role() !== 'admin') this.messages.refreshUnread();
    if (this.auth.role() !== 'student') {
      // one cheap question: is the platform commission switched on? it decides whether the item shows
      this.commissionApi.status().subscribe({
        next: (r) => this.commissionOn.set(r.enabled),
        error: () => undefined,
      });
    }
    if (this.auth.role() === 'admin') {
      // the badge on "التحويلات" counts the transfers waiting for a decision, from every teacher
      this.adminApi.stats().subscribe({ next: (s) => this.waiting.set(s.pendingTransfers), error: () => undefined });
      this.feedbackApi.newCount().subscribe({ next: (r) => this.feedbackNew.set(r.newCount), error: () => undefined });
    } else if (this.auth.role() !== 'student') {
      this.loadWaiting();
    } else {
      // a student is an assistant only when the backend has a link for him (403 means he is not)
      this.assistant.myTeacher().subscribe({
        next: () => {
          this.isAssistant.set(true);
          this.loadWaiting();
        },
        error: () => undefined,
      });
    }
    this.user.me().subscribe({ next: (r) => this.me.set(r.personalInfo), error: () => undefined });
  }

  private loadWaiting() {
    this.teacher.joinRequests('WAITING_APPROVAL').subscribe({
      next: (list) => this.waiting.set(list.length),
      error: () => undefined,
    });
  }

  ngOnDestroy() {
    this.watchUrl.unsubscribe();
    document.body.classList.remove('has-shell', 'shell-narrow');
  }
}
