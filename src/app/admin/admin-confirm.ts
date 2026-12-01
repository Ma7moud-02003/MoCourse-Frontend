import { Component, input, output, signal } from '@angular/core';

// A button that asks "sure?" before it does the thing. Used for everything that cannot be undone
// (or is hard to). One click shows the question, the second click on "أيوه" sends the event.
@Component({
  selector: 'app-admin-confirm',
  template: `
    @if (asking()) {
      <span class="inline-flex items-center gap-2 rounded-lg bg-alert-bg px-2.5 py-1 text-[12.5px] text-alert-ink">
        {{ question() }}
        <button type="button" (click)="yes()" [disabled]="busy()" class="cursor-pointer font-bold underline disabled:opacity-50">
          أيوه
        </button>
        <button type="button" (click)="asking.set(false)" class="cursor-pointer">لأ</button>
      </span>
    } @else {
      <button
        type="button"
        (click)="asking.set(true)"
        [disabled]="busy()"
        [class]="
          'cursor-pointer rounded-full border px-3 py-1 text-[12.5px] font-semibold disabled:cursor-default disabled:opacity-50 ' +
          (danger() ? 'border-coral/40 text-coral' : 'border-line text-ink hover:text-plum')
        "
      >
        {{ label() }}
      </button>
    }
  `,
})
export class AdminConfirm {
  label = input.required<string>();
  question = input('متأكد؟');
  danger = input(false);
  busy = input(false);
  confirmed = output<void>();
  asking = signal(false);

  yes() {
    this.asking.set(false);
    this.confirmed.emit();
  }
}
