import { Component, input, output } from '@angular/core';

// Previous / next buttons under a list that comes in pages.
@Component({
  selector: 'app-admin-pager',
  template: `
    @if (pages() > 1) {
      <div class="mt-4 flex items-center justify-center gap-3 text-[13px]">
        <button
          type="button"
          [disabled]="page() <= 1"
          (click)="change.emit(page() - 1)"
          class="cursor-pointer rounded-full border border-line bg-white px-4 py-1.5 font-medium disabled:cursor-default disabled:opacity-40"
        >
          السابق
        </button>
        <span dir="ltr" class="text-muted">{{ page() }} / {{ pages() }}</span>
        <button
          type="button"
          [disabled]="page() >= pages()"
          (click)="change.emit(page() + 1)"
          class="cursor-pointer rounded-full border border-line bg-white px-4 py-1.5 font-medium disabled:cursor-default disabled:opacity-40"
        >
          التالي
        </button>
      </div>
    }
  `,
})
export class AdminPager {
  page = input.required<number>();
  pages = input.required<number>();
  change = output<number>();
}
