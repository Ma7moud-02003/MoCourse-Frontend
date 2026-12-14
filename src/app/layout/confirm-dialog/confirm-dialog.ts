import { Component, ElementRef, afterRenderEffect, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../../core/confirm.service';

// The question that comes up before something that cannot be taken back: a delete, a stop,
// a cancelled code. It is the platform's own dialog — same colors, same font, same rounded
// card — instead of the browser's grey box. It sits once in the root component (app.ts),
// so any page gets it by asking ConfirmService.
@Component({
  selector: 'app-confirm-dialog',
  host: { '(document:keydown.escape)': 'cancel()' },
  template: `
    @if (request(); as req) {
      <div
        class="fixed inset-0 z-90 flex items-end justify-center bg-ink/45 p-4 backdrop-blur-[2px] sm:items-center"
        (click)="cancel()"
      >
        <div
          #card
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-message"
          tabindex="-1"
          class="w-full max-w-[400px] rounded-[22px] border border-line bg-white p-5 shadow-2xl outline-none"
          (click)="$event.stopPropagation()"
          (keydown)="onKeydown($event)"
        >
          <div class="flex items-start gap-3">
            <span
              class="grid size-10 shrink-0 place-items-center rounded-full"
              [class]="req.danger ? 'bg-alert-bg text-alert-ink' : 'bg-plum/10 text-plum'"
              aria-hidden="true"
            >
              @if (req.danger) {
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  class="size-5"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7.8v5.4" />
                  <path d="M12 16.4h.01" />
                </svg>
              } @else {
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  class="size-5"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.7v.3" />
                  <path d="M12 17.1h.01" />
                </svg>
              }
            </span>
            <p id="confirm-message" class="mt-1 whitespace-pre-line text-[14px] leading-7 text-ink">
              {{ req.message }}
            </p>
          </div>

          <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
            <button
              #confirmButton
              type="button"
              (click)="answer(true)"
              [class]="
                'flex-1 cursor-pointer rounded-xl px-4 py-2.5 text-[14px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum ' +
                (req.danger ? 'bg-coral hover:bg-coral/90' : 'bg-plum hover:bg-plum-dark')
              "
            >
              {{ req.confirmText }}
            </button>
            <button
              type="button"
              (click)="cancel()"
              class="flex-1 cursor-pointer rounded-xl border-[1.5px] border-line bg-white px-4 py-2.5 text-[14px] font-semibold text-ink hover:border-plum hover:text-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum"
            >
              {{ req.cancelText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialog {
  private confirms = inject(ConfirmService);
  request = this.confirms.request;

  private card = viewChild<ElementRef<HTMLElement>>('card');
  private confirmButton = viewChild<ElementRef<HTMLButtonElement>>('confirmButton');
  // where the cursor was before the question came up, so it goes back there after
  private before: HTMLElement | null = null;

  constructor() {
    // the page behind the question does not scroll while it is open
    effect((onCleanup) => {
      const open = this.request() !== null;
      document.body.style.overflow = open ? 'hidden' : '';
      onCleanup(() => (document.body.style.overflow = ''));
    });

    // the cursor lands on "تأكيد" — a keyboard user can press Enter at once — and goes back
    // to the button he came from when the question closes
    afterRenderEffect(() => {
      if (this.request()) {
        this.before ??= document.activeElement as HTMLElement | null;
        this.confirmButton()?.nativeElement.focus();
      } else if (this.before) {
        this.before.focus();
        this.before = null;
      }
    });
  }

  answer(value: boolean) {
    this.confirms.answer(value);
  }

  // Escape, the "إلغاء" button, or a click outside the card: nothing happens.
  cancel() {
    if (this.request()) this.confirms.answer(false);
  }

  // Tab stays inside the question: it goes round between the two buttons.
  onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Tab') return;
    const card = this.card()?.nativeElement;
    if (!card) return;
    const buttons = [...card.querySelectorAll<HTMLButtonElement>('button')].filter((b) => !b.disabled);
    if (buttons.length === 0) return;
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    const inside = card.contains(document.activeElement);
    if (event.shiftKey && (!inside || document.activeElement === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
      event.preventDefault();
      first.focus();
    }
  }
}
