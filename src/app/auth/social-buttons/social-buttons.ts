import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, RegisterBody } from '../../core/auth.service';
import { FACEBOOK_APP_ID, GOOGLE_CLIENT_ID } from '../../core/config';
import { errorMessage } from '../../core/error-message';

// The little part of Google's script we use.
interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
// The little part of Facebook's script we use.
interface FacebookSdk {
  init(config: { appId: string; cookie: boolean; xfbml: boolean; version: string }): void;
  login(
    cb: (r: { authResponse?: { accessToken: string } | null }) => void,
    options: { scope: string },
  ): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
    FB?: FacebookSdk;
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
const FB_SRC = 'https://connect.facebook.net/en_US/sdk.js';
const FB_VERSION = 'v26.0';

// Google / Facebook sign-in buttons.
// Google: real once GOOGLE_CLIENT_ID (core/config.ts) is filled in. Google draws its own button and
// gives us a signed token; the backend checks it and logs the person in (or creates the account).
// Facebook: real once FACEBOOK_APP_ID is filled in. Facebook's own login window gives a token, the backend checks it
// with Facebook. If Facebook shares no email, nothing is created: we tell the page (needEmail) so the person
// finishes with the normal form (email + password).
@Component({
  selector: 'app-social-buttons',
  templateUrl: './social-buttons.html',
})
export class SocialButtons implements AfterViewInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  // On the register page: the role the person picked (used only if the Google account is new).
  role = input<RegisterBody['role']>();

  // Facebook shared no email: the register page asks for email + password and keeps the name
  needEmail = output<string>();

  googleEnabled = GOOGLE_CLIENT_ID !== '';
  facebookEnabled = FACEBOOK_APP_ID !== '';
  private facebookReady: Promise<void> | null = null;
  private facebookLoaded = false;
  error = signal('');
  private googleHost = viewChild<ElementRef<HTMLElement>>('googleHost');

  ngAfterViewInit() {
    if (this.facebookEnabled) this.loadFacebook().catch(() => undefined);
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

  facebook() {
    if (!this.facebookEnabled) return;
    this.error.set('');
    // The SDK is loaded when the page opens, so login() runs straight from the click
    // (browsers block the login window if it opens late).
    if (!this.facebookLoaded || !window.FB) {
      this.error.set('ثانية واحدة، فيسبوك لسه بيتحمّل. جرّب تاني.');
      this.loadFacebook().catch(() => this.error.set('مقدرناش نحمّل تسجيل الدخول بفيسبوك، جرّب تاني.'));
      return;
    }
    window.FB.login(
      (r) => {
        const token = r.authResponse?.accessToken;
        if (token) this.onFacebook(token);
      },
      { scope: 'public_profile,email' },
    );
  }

  private loadFacebook() {
    this.facebookReady ??= new Promise<void>((resolve, reject) => {
      const init = () => {
        window.FB!.init({ appId: FACEBOOK_APP_ID, cookie: false, xfbml: false, version: FB_VERSION });
        this.facebookLoaded = true;
        resolve();
      };
      if (window.FB) return init();
      const script = document.createElement('script');
      script.src = FB_SRC;
      script.async = true;
      script.addEventListener('load', init);
      script.addEventListener('error', () => {
        this.facebookReady = null;
        reject();
      });
      document.head.appendChild(script);
    });
    return this.facebookReady;
  }

  private onFacebook(accessToken: string) {
    this.auth.facebookLogin(accessToken, this.role()).subscribe({
      next: () => this.router.navigateByUrl(this.auth.home()),
      error: (err: HttpErrorResponse) => {
        if (err.status === 422 && err.error?.code === 'FACEBOOK_EMAIL_REQUIRED') {
          this.needEmail.emit(String(err.error?.name ?? ''));
          return;
        }
        this.error.set(errorMessage(err));
      },
    });
  }

  private onGoogle(credential: string) {
    this.error.set('');
    this.auth.googleLogin(credential, this.role()).subscribe({
      next: () => this.router.navigateByUrl(this.auth.home()),
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)),
    });
  }
}
