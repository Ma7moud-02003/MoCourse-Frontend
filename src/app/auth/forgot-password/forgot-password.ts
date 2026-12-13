import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';

// He forgot his password: he types his phone number (or his email) and gets a link on the email he gave.
// A student who gave no email cannot be reached that way, so the page tells him to ask the admin.
// The answer is the same for every number and address, so the page never says whether an account exists.
@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, AuthShell],
  templateUrl: './forgot-password.html',
})
export class ForgotPassword {
  private auth = inject(AuthService);

  form = inject(FormBuilder).nonNullable.group({
    identifier: ['', [Validators.required, Validators.maxLength(100)]],
  });

  loading = signal(false);
  serverError = signal('');
  sent = signal(false);

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    this.auth.forgotPassword(this.form.controls.identifier.value.trim()).subscribe({
      next: () => {
        this.sent.set(true);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.serverError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  showError() {
    const c = this.form.controls.identifier;
    return c.invalid && c.touched;
  }
}
