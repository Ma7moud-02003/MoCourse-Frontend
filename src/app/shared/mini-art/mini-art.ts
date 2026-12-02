import { Component, input } from '@angular/core';

/**
 * A small inline drawing for empty states and little touches.
 * Plain SVG, nothing to download. Kept light so it works on phones.
 */
@Component({
  selector: 'app-mini-art',
  template: `
    <svg
      viewBox="0 0 96 96"
      class="mx-auto size-[72px]"
      [class.size-[56px]]="small()"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="48" cy="50" r="40" fill="#f1e6f6" />
      @switch (kind()) {
        @case ('people') {
          <circle cx="38" cy="38" r="10" fill="#6b2d86" />
          <path d="M20 74c0-14 8-22 18-22s18 8 18 22z" fill="#6b2d86" />
          <circle cx="62" cy="44" r="8" fill="#ffd86b" />
          <path d="M48 76c0-11 6-18 14-18s14 7 14 18z" fill="#ffd86b" />
        }
        @case ('wallet') {
          <rect x="18" y="32" width="60" height="42" rx="8" fill="#6b2d86" />
          <rect x="18" y="32" width="60" height="12" rx="6" fill="#2fb58c" />
          <rect x="54" y="50" width="28" height="16" rx="8" fill="#ffd86b" />
          <circle cx="64" cy="58" r="3.5" fill="#6b2d86" />
        }
        @case ('exam') {
          <rect x="26" y="16" width="44" height="60" rx="6" fill="#ffffff" stroke="#6b2d86" stroke-width="3" />
          <rect x="34" y="28" width="26" height="4" rx="2" fill="#6b2d86" />
          <rect x="34" y="40" width="28" height="3" rx="1.5" fill="#cdbbd8" />
          <circle cx="66" cy="68" r="12" fill="#2fb58c" />
          <path d="M60 68l4 4 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        }
        @case ('chat') {
          <path d="M20 26h44a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H42l-12 10v-10h-10a8 8 0 0 1-8-8V34a8 8 0 0 1 8-8z" transform="translate(4 0)" fill="#6b2d86" />
          <circle cx="34" cy="42" r="3.5" fill="#fff" />
          <circle cx="48" cy="42" r="3.5" fill="#fff" />
          <circle cx="62" cy="42" r="3.5" fill="#ffd86b" />
        }
        @default {
          <rect x="22" y="52" width="52" height="12" rx="3" fill="#ffd86b" />
          <rect x="26" y="38" width="46" height="12" rx="3" fill="#2fb58c" />
          <rect x="20" y="24" width="48" height="12" rx="3" fill="#6b2d86" />
        }
      }
    </svg>
  `,
})
export class MiniArt {
  kind = input<'people' | 'wallet' | 'exam' | 'chat' | 'books'>('books');
  small = input(false);
}
