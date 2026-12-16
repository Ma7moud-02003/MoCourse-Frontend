import { Component, computed, input } from '@angular/core';
import { BadgeTier } from '../../core/badges.service';

// One simple line drawing per badge, so each badge looks like what it is for.
const ICON: Record<string, string> = {
  first_lesson: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.5l5 3.5-5 3.5z',
  first_exam: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  steady: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  exam_90: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  improver: 'M4 18l6-6 4 4 6-8M15 8h5v5',
  course_done: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14L7 22l5-3 5 3-1.5-8',
  exam_full: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4',
  streak3: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  top_of_course: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z',
};

// The round badge: its color is the tier, grey when it is still locked.
@Component({
  selector: 'app-badge-medal',
  template: `
    <span
      aria-hidden="true"
      class="grid shrink-0 place-items-center rounded-full border-[3px]"
      [class]="frame()"
      [style.width.px]="size()"
      [style.height.px]="size()"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        [style.width.px]="size() * 0.5"
        [style.height.px]="size() * 0.5"
      >
        <path [attr.d]="path()" />
      </svg>
    </span>
  `,
})
export class BadgeMedal {
  code = input.required<string>();
  tier = input<BadgeTier>('common');
  locked = input(false);
  size = input(56);

  path = computed(() => ICON[this.code()] ?? ICON['exam_90']);

  frame = computed(() => {
    if (this.locked()) return 'border-line bg-bg text-muted';
    switch (this.tier()) {
      case 'legend':
        return 'border-[#e0b43a] bg-sun text-plum-deep';
      case 'strong':
        return 'border-plum-deep bg-plum text-white';
      case 'special':
        return 'border-mint bg-mint-light text-mint-ink';
      default:
        return 'border-line bg-art text-plum';
    }
  });
}
