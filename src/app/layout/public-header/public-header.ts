import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// The top bar a visitor sees on the public pages (the courses page and a course page):
// the logo, and the two ways in. No side menu and no bottom tabs, because there is no account yet.
@Component({
  selector: 'app-public-header',
  imports: [RouterLink],
  template: `
    <header class="sticky top-0 z-30 h-16 border-b border-line bg-white/90 backdrop-blur">
      <div class="mx-auto flex h-full w-full max-w-[1120px] items-center gap-2.5 px-4 sm:px-6">
        <a routerLink="/" class="flex min-w-0 items-center gap-2 text-[19px] font-bold">
          <img src="logo.svg" alt="" width="34" height="34" class="shrink-0" />
          <strong class="truncate">MoCourse</strong>
        </a>
        <nav class="ms-auto flex items-center gap-2 sm:gap-3" aria-label="الدخول">
          <a
            routerLink="/login"
            class="rounded-full px-3 py-2 text-[14px] font-semibold text-plum transition-colors hover:bg-art"
          >
            دخول
          </a>
          <a
            routerLink="/register"
            class="rounded-full bg-plum px-4 py-2 text-[14px] font-bold text-white transition-colors hover:bg-plum-dark"
          >
            أنشئ حسابك
          </a>
        </nav>
      </div>
    </header>
  `,
})
export class PublicHeader {}
