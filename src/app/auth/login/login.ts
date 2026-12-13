import { HttpErrorResponse } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';
import { SocialButtons } from '../social-buttons/social-buttons';
import { safeReturnUrl } from '../../core/return-url';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, NgClass, AuthShell, SocialButtons],
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // The form: each field has its rules. These rules mirror the backend (password 6+ characters).
  // The identifier is the phone number; a teacher or an admin types the email they were given.
  form = inject(FormBuilder).nonNullable.group({
    identifier: ['', [Validators.required, Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(150)]],
  });

  loading = signal(false); // true while we wait for the server
  serverError = signal(''); // the server's answer when it fails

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
}
