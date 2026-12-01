import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT } from '../core/contact';
import { AppFooter } from '../layout/app-footer/app-footer';

interface ContactLine {
  label: string;
  text: string;
  href: string;
  ltr: boolean;
}

// Public page (no login needed): the ways to reach the platform. Only the links that are
// filled in core/contact.ts are shown.
@Component({
  selector: 'app-contact',
  imports: [RouterLink, AppFooter],
  template: `
    <div class="flex min-h-dvh flex-col">
      <main class="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 leading-[1.9]">
        <a routerLink="/" class="text-[14px] font-bold text-plum">MoCourse</a>
        <h1 class="mt-4 mb-6 text-[28px] font-bold">تواصل معنا</h1>

        <p>لو عندك سؤال أو مشكلة، كلّمنا من أي طريقة من دول:</p>

        @if (lines.length > 0) {
          <ul class="mt-4 space-y-3">
            @for (l of lines; track l.label) {
              <li class="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-line bg-white px-4 py-3">
                <span class="text-[14px] font-semibold">{{ l.label }}</span>
                <a
                  [href]="l.href"
                  target="_blank"
                  rel="noopener"
                  [attr.dir]="l.ltr ? 'ltr' : null"
                  class="text-[14px] font-medium text-plum underline"
                  >{{ l.text }}</a
                >
              </li>
            }
          </ul>
        } @else {
          <p class="mt-4 rounded-xl bg-bg px-4 py-3 text-[13.5px] text-muted">
            وسائل التواصل هتتضاف هنا قريب.
          </p>
        }

        <p class="mt-6">
          المدرّسين تقدر تبعت شكوى أو اقتراح للإدارة من صفحة
          <a routerLink="/help" class="font-bold text-plum">المساعدة</a>.
        </p>
      </main>
      <app-footer />
    </div>
  `,
})
export class Contact {
  readonly lines: ContactLine[] = [
    CONTACT.email && { label: 'الإيميل', text: CONTACT.email, href: `mailto:${CONTACT.email}`, ltr: true },
    CONTACT.whatsapp && { label: 'واتساب', text: '+' + CONTACT.whatsapp, href: `https://wa.me/${CONTACT.whatsapp}`, ltr: true },
    CONTACT.facebook && { label: 'فيسبوك', text: 'صفحتنا على فيسبوك', href: CONTACT.facebook, ltr: false },
    CONTACT.telegram && { label: 'تيليجرام', text: 'تيليجرام', href: CONTACT.telegram, ltr: false },
    CONTACT.instagram && { label: 'إنستجرام', text: 'إنستجرام', href: CONTACT.instagram, ltr: false },
  ].filter((x): x is ContactLine => !!x);
}
