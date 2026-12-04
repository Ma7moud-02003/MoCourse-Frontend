import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, RegisterBody } from '../../core/auth.service';
import { GOOGLE_CLIENT_ID } from '../../core/config';
import { errorMessage } from '../../core/error-message';

// The little part of Google's script we use.
interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';

// Google sign-in button.
// Real once GOOGLE_CLIENT_ID (core/config.ts) is filled in. Google draws its own button and
// gives us a signed token; the backend checks it and logs the person in (or creates the account).
@Component({
  selector: 'app-social-buttons',
  templateUrl: './social-buttons.html',
})
export class SocialButtons implements AfterViewInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  // On the register page: the role the person picked (used only if the Google account is new).
  role = input<RegisterBody['role']>();
  // On the login page: only sign in. If there is no account, we send him to sign-up instead of
  // quietly creating one behind his back.
  signInOnly = input(false);

  googleEnabled = GOOGLE_CLIENT_ID !== '';
  error = signal('');
  private googleHost = viewChild<ElementRef<HTMLElement>>('googleHost');

  ngAfterViewInit() {
    if (!this.googleEnabled) return;
    this.loadGoogleScript().then(() => this.renderGoogle()).catch(() => {
      this.error.set('مقدرناش نحمّل تسجيل الدخول بجوجل، جرّب تاني.');
    });
  }

  private loadGoogleScript() {
    return new Promise<void>((resolve, reject) => {
      if (window.google) return resolve();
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

  private renderGoogle() {
    const host = this.googleHost()?.nativeElement;
    const gid = window.google?.accounts.id;
    if (!host || !gid) return;
    gid.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (r) => this.onGoogle(r.credential),
    });
    gid.renderButton(host, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      locale: 'ar',
      width: Math.min(Math.max(host.clientWidth, 200), 400),
    });
  }

  private onGoogle(credential: string) {
    this.error.set('');
    this.auth.googleLogin(credential, this.role(), this.signInOnly()).subscribe({
      next: () => this.router.navigateByUrl(this.auth.home()),
      error: (err: HttpErrorResponse) => {
        // The login page: this Google address has no account yet, so take him to sign-up with
        // the email already filled in (he picks طالب or مدرّس there).
        if (this.signInOnly() && err.status === 404 && err.error?.code === 'GOOGLE_NO_ACCOUNT') {
          this.router.navigate(['/register'], {
            queryParams: { email: err.error?.email ?? '', google: '1' },
          });
          return;
        }
        this.error.set(errorMessage(err));
      },
    });
  }
}
