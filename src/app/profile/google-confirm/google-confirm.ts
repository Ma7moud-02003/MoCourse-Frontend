import { AfterViewInit, Component, ElementRef, output, signal, viewChild } from '@angular/core';
import { GOOGLE_CLIENT_ID } from '../../core/config';

interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';

// A Google button used to CONFIRM a sensitive step (delete account, set a password) for an account that
// signed up with Google and so has no password. Google gives a fresh token; the backend checks it is
// for the same email as the account and was made in the last few minutes.
@Component({
  selector: 'app-google-confirm',
  template: `
    @if (enabled) {
      <div #host class="flex min-h-10 justify-center"></div>
    }
    @if (error()) {
      <p class="mt-2 text-[13px] text-coral" role="alert">{{ error() }}</p>
    }
  `,
})
export class GoogleConfirm implements AfterViewInit {
  confirmed = output<string>();
  enabled = GOOGLE_CLIENT_ID !== '';
  error = signal('');
  private host = viewChild<ElementRef<HTMLElement>>('host');

  ngAfterViewInit() {
    if (!this.enabled) return;
    this.loadScript()
      .then(() => this.render())
      .catch(() => this.error.set('مقدرناش نحمّل جوجل، جرّب تاني.'));
  }

  private loadScript() {
    return new Promise<void>((resolve, reject) => {
      if ((window as any).google?.accounts?.id) return resolve();
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
      const script = existing ?? document.createElement('script');
      script.addEventListener('load', () => resolve());
      script.addEventListener('error', () => reject());
      if (!existing) {
        script.src = GSI_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
    });
  }

  private render() {
    const el = this.host()?.nativeElement;
    const gid: GoogleId | undefined = (window as any).google?.accounts?.id;
    if (!el || !gid) return;
    gid.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (r) => this.confirmed.emit(r.credential),
    });
    gid.renderButton(el, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      locale: 'ar',
      width: 280,
    });
  }
}
