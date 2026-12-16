import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// The white band at the bottom of every page: the logo, a few links, a line about the platform
// and the year.
@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="mt-14 border-t border-line bg-white">
      <div class="mx-auto w-full max-w-[1120px] px-5 py-8">
        <div class="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
          <div class="flex items-center gap-2.5">
            <img src="logo.svg" alt="" width="38" height="38" />
            <span class="text-[26px] font-bold">MoCourse</span>
          </div>
          <nav class="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px] font-medium text-ink" aria-label="روابط المنصة">
            <a routerLink="/about" class="hover:text-plum">عن المنصة</a>
            <a routerLink="/help" class="hover:text-plum">المساعدة</a>
            <a routerLink="/contact" class="hover:text-plum">تواصل معنا</a>
            <a routerLink="/terms" class="hover:text-plum">الشروط</a>
            <a routerLink="/privacy" class="hover:text-plum">الخصوصية</a>
          </nav>
        </div>
        <p class="mt-5 text-center text-[14px] font-medium text-mint-ink sm:text-start">
          «كل درس بتخلّصه بيقرّبك لهدفك.»
        </p>
        <p class="mt-4 border-t border-line pt-4 text-center text-[12px] text-muted sm:text-start">
          © {{ year }} MoCourse. كل الحقوق محفوظة.
        </p>
      </div>
    </footer>
  `,
})
export class AppFooter {
  readonly year = new Date().getFullYear();
}
