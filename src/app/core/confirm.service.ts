import { Injectable, signal } from '@angular/core';

// One question the app asks before it does something it cannot take back.
export interface ConfirmOptions {
  message: string;
  // the two buttons; "تأكيد" and "إلغاء" unless the caller says otherwise
  confirmText?: string;
  cancelText?: string;
  // a delete or a stop: the confirm button turns coral
  danger?: boolean;
}

// What the dialog is showing right now.
export type ConfirmRequest = Required<ConfirmOptions> & { id: number };

// The confirm center of the app: a page calls `await confirm.ask({ message })` and the
// question appears over the page, in the platform's own style. The promise answers true
// when he presses "تأكيد" and false when he presses "إلغاء" or Escape — so the code after
// the await runs only when he really meant it.
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  request = signal<ConfirmRequest | null>(null);
  private nextId = 1;
  // how the open question answers itself; one at a time
  private answerNow: ((value: boolean) => void) | null = null;

  ask(options: ConfirmOptions): Promise<boolean> {
    // a new question replaces the open one: the one underneath counts as "no"
    this.answerNow?.(false);
    return new Promise<boolean>((resolve) => {
      this.answerNow = resolve;
      this.request.set({
        id: this.nextId++,
        message: options.message,
        confirmText: options.confirmText ?? 'تأكيد',
        cancelText: options.cancelText ?? 'إلغاء',
        danger: options.danger ?? false,
      });
    });
  }

  // Called by the dialog when he answers (or closes it).
  answer(value: boolean) {
    const resolve = this.answerNow;
    this.answerNow = null;
    this.request.set(null);
    resolve?.(value);
  }
}
