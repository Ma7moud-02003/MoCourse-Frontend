import { HttpErrorResponse } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';
import { safeReturnUrl } from '../../core/return-url';
import { DEMO_EMAIL, DEMO_PASSWORD, isDemoEntry } from '../../core/demo';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, NgClass, AuthShell],
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // The form: each field has its rules. These rules mirror the backend (password 6+ characters).
  // The identifier is the phone number; a teacher or an admin may type the email or the number.
  form = inject(FormBuilder).nonNullable.group({
    identifier: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(150)]],
  });

  loading = signal(false); // true while we wait for the server
  serverError = signal(''); // the server's answer when it fails

  // The eye on the password field: show the characters while he checks what he typed.
  // It only changes what the screen shows, the value that is sent is the same.
  showPassword = signal(false);

  // The demo entry (/demo or /login?demo=1): the demo teacher account is already typed in,
  // so a teacher only has to tap one button. A normal login never sets this.
  demo = signal(false);

  // The demo account as it is written on the page, so «ملء تلقائي» types the same two values.
  readonly DEMO_EMAIL = DEMO_EMAIL;
  readonly DEMO_PASSWORD = DEMO_PASSWORD;

  // true once the button has typed the account in, so its label says it happened
  filled = signal(false);

  constructor() {
    if (!isDemoEntry(this.route.snapshot.queryParamMap.get('demo'), this.route.snapshot.data)) {
      return;
    }
    this.demo.set(true);
    this.form.setValue({ identifier: DEMO_EMAIL, password: DEMO_PASSWORD });
  }

  // the page he wanted before the login (from a teacher's public page), or his own home
  private afterLogin() {
    return safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'), this.auth.home());
  }

  submit() {
    // Wrong input: show the errors under the fields and stop.
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.serverError.set('');

    // Send the number (or email) + password. On success we go to the page for this role.
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl(this.afterLogin()),
      error: (err: HttpErrorResponse) => {
        // The demo account would not open: say it in Arabic and leave the email
        // where he can read it and type it himself, instead of a dead end.
        if (this.demo()) {
          this.serverError.set(
            `الحساب التجريبي مش فاتح دلوقتي. تقدر تدخل بنفسك بالإيميل ${DEMO_EMAIL}، أو كلّمنا ونفتحهولك.`,
          );
          this.loading.set(false);
          return;
        }
        // right password but the email was never confirmed: go enter the code
        // an account made before the phone sign-up may still be waiting for its email code
        if (err.status === 403 && err.error?.code === 'EMAIL_NOT_VERIFIED') {
          this.router.navigate(['/verify-email'], {
            queryParams: { email: this.form.controls.identifier.value },
          });
          return;
        }
        this.serverError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  // Helper for the template: should we show the red error on this field?
  showError(name: 'identifier' | 'password') {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  // «ملء تلقائي»: type the demo account into the two fields when he taps it. The page already
  // fills them on load, but a phone browser sometimes holds that back, so the button is the way
  // he can always do it himself.
  fillDemo() {
    this.form.setValue({ identifier: DEMO_EMAIL, password: DEMO_PASSWORD });
    this.form.markAsUntouched();
    this.filled.set(true);
  }

  // the eye next to the password: plain text on, dots off
  togglePassword() {
    this.showPassword.set(!this.showPassword());
  }
}
