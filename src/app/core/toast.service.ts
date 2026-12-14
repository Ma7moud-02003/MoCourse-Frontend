import { Injectable, signal } from '@angular/core';

// One small message: its kind picks the color, its text is what he reads.
export interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
  // when it appeared, so a click on the page that caused it does not wipe it at once
  at: number;
}

// The toast center of the app. Any page calls toastService.success('...') and the
// message appears at the top of the screen for a few seconds, then goes away.
// success = mint (it worked), error = coral (it did not), info = plum (neither).
@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);
  private nextId = 1;
  // how long a message stays on screen, in milliseconds
  private readonly lifetimeMs = 4000;

  success(text: string) {
    this.show('success', text);
  }

  error(text: string) {
    this.show('error', text);
  }

  info(text: string) {
    this.show('info', text);
  }

  private show(kind: Toast['kind'], text: string) {
    const id = this.nextId++;
    this.toasts.update((all) => [...all, { id, kind, text, at: Date.now() }]);
    setTimeout(() => this.dismiss(id), this.lifetimeMs);
  }

  dismiss(id: number) {
    this.toasts.update((all) => all.filter((toast) => toast.id !== id));
  }

  dismissAll() {
    this.toasts.set([]);
  }
}
