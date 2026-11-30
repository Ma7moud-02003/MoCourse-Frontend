import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/toast.service';

// The little confirmations at the top of the page, like "تم رفع الدرس".
// It sits once in the root component (app.ts), so it floats over every page,
// even the login page. Each message disappears by itself after a few seconds.
@Component({
  selector: 'app-toast-stack',
  template: `
    <div class="pointer-events-none fixed inset-x-0 top-20 z-100 flex flex-col items-center gap-2 px-4">
      @for (toast of toasts.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white shadow-lg"
          [class.bg-mint]="toast.kind === 'success'"
          [class.bg-coral]="toast.kind === 'error'"
        >
          <span aria-hidden="true">{{ toast.kind === 'success' ? '✓' : '!' }}</span>
          <span class="wrap-break-word">{{ toast.text }}</span>
        </div>
      }
    </div>
  `,
})
export class ToastStack {
  toasts = inject(ToastService);
}
