import { Component, input } from '@angular/core';

/**
 * The hero band at the top of a page, in the style of the teacher public page:
 * plum background, faint star pattern, kufi heading and one small drawing.
 * The drawings are inline SVG, so there is nothing extra to download.
 * Whatever is placed inside the tag shows under the text (buttons, links).
 */
@Component({
  selector: 'app-page-hero',
  styleUrl: './page-hero.css',
  template: `
    <section class="relative mt-4 overflow-hidden rounded-[20px] bg-plum text-white">
      <div class="pattern absolute inset-0" aria-hidden="true"></div>
      <div class="relative flex items-center justify-between gap-4 px-5 py-5 md:px-8 md:py-6">
        <div class="min-w-0">
          @if (eyebrow()) {
            <p class="text-[14px] font-semibold text-white/80">{{ eyebrow() }}</p>
          }
          <h1 class="mt-0.5 font-kufi text-[26px] leading-[1.4] font-bold md:text-[34px]">
            {{ title() }}
          </h1>
          @if (sub()) {
            <p class="mt-1 text-[14px] leading-7 text-[#efe3f6]">{{ sub() }}</p>
          }
          <div class="mt-3 empty:hidden"><ng-content /></div>
        </div>
        <svg
          viewBox="0 0 96 96"
          class="size-[76px] shrink-0 md:size-[104px]"
          aria-hidden="true"
          focusable="false"
        >
          @switch (art()) {
            @case ('books') {
              <rect x="14" y="58" width="68" height="16" rx="3" fill="#ffd86b" />
              <rect x="20" y="40" width="58" height="16" rx="3" fill="#2fb58c" />
              <rect x="12" y="22" width="62" height="16" rx="3" fill="#ffffff" />
              <rect x="18" y="27" width="22" height="3" rx="1.5" fill="#6b2d86" />
              <rect x="26" y="45" width="22" height="3" rx="1.5" fill="#ffffff" />
              <rect x="22" y="63" width="22" height="3" rx="1.5" fill="#4a1a60" />
            }
            @case ('cert') {
              <rect x="10" y="16" width="76" height="52" rx="6" fill="#ffffff" />
              <rect x="18" y="26" width="38" height="4" rx="2" fill="#6b2d86" />
              <rect x="18" y="36" width="28" height="3" rx="1.5" fill="#cdbbd8" />
              <rect x="18" y="44" width="32" height="3" rx="1.5" fill="#cdbbd8" />
              <path d="M62 62l-5 24 12-7 12 7-5-24z" fill="#e5484d" />
              <circle cx="69" cy="54" r="13" fill="#ffd86b" />
              <path d="M63 54l4 4 8-9" stroke="#4a1a60" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
            }
            @case ('ticket') {
              <path d="M12 34h72v10a8 8 0 0 0 0 16v10H12V60a8 8 0 0 0 0-16z" fill="#ffffff" />
              <path d="M40 34v42" stroke="#cdbbd8" stroke-width="3" stroke-dasharray="5 5" />
              <circle cx="62" cy="52" r="11" fill="#ffd86b" />
              <path d="M57 52l3.5 3.5 7-7.5" stroke="#4a1a60" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
            }
            @case ('star') {
              <path d="M48 10l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#ffd86b" />
              <circle cx="20" cy="80" r="5" fill="#2fb58c" />
              <circle cx="80" cy="14" r="4" fill="#ffffff" />
            }
            @case ('bell') {
              <path d="M48 12c-14 0-24 10-24 24v16l-8 12h64l-8-12V36c0-14-10-24-24-24z" fill="#ffd86b" />
              <circle cx="48" cy="78" r="8" fill="#2fb58c" />
              <circle cx="72" cy="22" r="8" fill="#e5484d" />
            }
            @case ('people') {
              <circle cx="34" cy="30" r="13" fill="#ffd86b" />
              <path d="M10 78c0-16 10-26 24-26s24 10 24 26z" fill="#ffd86b" />
              <circle cx="66" cy="38" r="11" fill="#ffffff" />
              <path d="M46 82c0-14 8-22 20-22s20 8 20 22z" fill="#ffffff" />
              <circle cx="76" cy="16" r="5" fill="#2fb58c" />
            }
            @case ('wallet') {
              <rect x="10" y="26" width="72" height="52" rx="9" fill="#ffffff" />
              <rect x="10" y="26" width="72" height="14" rx="7" fill="#2fb58c" />
              <rect x="56" y="48" width="30" height="18" rx="9" fill="#ffd86b" />
              <circle cx="67" cy="57" r="4" fill="#4a1a60" />
              <circle cx="22" cy="14" r="5" fill="#ffd86b" />
            }
            @case ('exam') {
              <rect x="20" y="10" width="54" height="72" rx="7" fill="#ffffff" />
              <rect x="30" y="24" width="30" height="4" rx="2" fill="#6b2d86" />
              <rect x="30" y="36" width="34" height="3" rx="1.5" fill="#cdbbd8" />
              <rect x="30" y="46" width="26" height="3" rx="1.5" fill="#cdbbd8" />
              <circle cx="68" cy="68" r="15" fill="#2fb58c" />
              <path d="M61 68l5 5 9-10" stroke="#ffffff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
            }
            @case ('play') {
              <rect x="8" y="20" width="80" height="56" rx="10" fill="#ffffff" />
              <rect x="8" y="20" width="80" height="12" rx="6" fill="#2fb58c" />
              <circle cx="48" cy="53" r="15" fill="#6b2d86" />
              <path d="M44 46l12 7-12 7z" fill="#ffffff" />
              <circle cx="76" cy="15" r="6" fill="#ffd86b" />
            }
            @case ('chart') {
              <rect x="12" y="58" width="14" height="24" rx="4" fill="#ffffff" />
              <rect x="33" y="44" width="14" height="38" rx="4" fill="#ffd86b" />
              <rect x="54" y="30" width="14" height="52" rx="4" fill="#2fb58c" />
              <rect x="75" y="48" width="14" height="34" rx="4" fill="#ffffff" opacity="0.7" />
              <circle cx="19" cy="20" r="6" fill="#e5484d" />
            }
            @default {
              <circle cx="42" cy="42" r="24" fill="#ffffff" />
              <circle cx="42" cy="42" r="15" fill="#6b2d86" opacity="0.15" />
              <rect x="58" y="62" width="10" height="28" rx="5" transform="rotate(-45 58 62)" fill="#ffd86b" />
              <path d="M30 42h24M42 30v24" stroke="#2fb58c" stroke-width="5" stroke-linecap="round" />
            }
          }
        </svg>
      </div>
    </section>
  `,
})
export class PageHero {
  readonly eyebrow = input('');
  readonly title = input.required<string>();
  readonly sub = input('');
  readonly art = input<
    | 'books'
    | 'cert'
    | 'star'
    | 'bell'
    | 'search'
    | 'people'
    | 'wallet'
    | 'exam'
    | 'play'
    | 'chart'
    | 'ticket'
  >('search');
}
