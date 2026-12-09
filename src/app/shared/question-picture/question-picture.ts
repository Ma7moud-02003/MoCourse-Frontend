import { Component, input } from '@angular/core';

// The picture of an exam question. It sits above the question text, never wider than its box, and
// never taller than 40% of the screen, so on a phone the answers stay in view. Nothing shows when
// the question has no picture.
@Component({
  selector: 'app-question-picture',
  template: `
    @if (url()) {
      <img
        [src]="url()"
        alt="صورة السؤال"
        loading="lazy"
        class="question-picture mx-auto block h-auto max-h-[40dvh] w-auto max-w-full rounded-xl border border-line bg-white object-contain"
      />
    }
  `,
  host: { class: 'block' },
})
export class QuestionPicture {
  url = input<string | null | undefined>(null);
}
