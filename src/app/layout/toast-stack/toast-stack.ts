import { Component, ElementRef, inject } from '@angular/core';
import { Toast, ToastService } from '../../core/toast.service';

// The little confirmations at the top of the page, like "تم رفع الدرس".
// It sits once in the root component (app.ts), so it floats over every page,
// even the login page. Each message disappears by itself after a few seconds,
// and a click anywhere takes it away sooner.
@Component({
  selector: 'app-toast-stack',
  host: { '(document:click)': 'onDocumentClick($event)' },
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 top-20 z-100 flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      @for (toast of toasts.toasts(); track toast.id) {
        <button
          type="button"
          (click)="toasts.dismiss(toast.id)"
          class="pointer-events-auto flex max-w-full cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[14px] font-bold text-white shadow-lg"
          [class.bg-mint]="toast.kind === 'success'"
          [class.bg-coral]="toast.kind === 'error'"
          [class.bg-plum]="toast.kind === 'info'"
        >
          <span aria-hidden="true">{{ icon(toast.kind) }}</span>
          <span class="wrap-break-word">{{ toast.text }}</span>
        </button>
      }
    </div>
  `,
})
export class ToastStack {
  toasts = inject(ToastService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  // A message is not a window to close: clicking the page (or the message itself) puts it away.
  // Messages younger than a moment are left alone, so the click that caused one does not wipe it.
  onDocumentClick(event: MouseEvent) {
    const target = event.target as Node | null;
    const now = Date.now();
    if (target && this.host.nativeElement.contains(target)) {
      // the message itself: its own click handler already removed it
      return;
    }
    for (const toast of this.toasts.toasts()) {
      if (now - toast.at > 250) this.toasts.dismiss(toast.id);
    }
  }

  icon(kind: Toast['kind']) {
    if (kind === 'success') return '✓';
    if (kind === 'error') return '!';
    return 'i';
  }
}
