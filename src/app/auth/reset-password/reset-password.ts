import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';

// The page the email link opens: ?token=... He picks a new password. The link works once.
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, AuthShell],
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  private auth = inject(AuthService);

  token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  // a link without a proper token cannot work: say so at once instead of after he types
  tokenLooksValid = /^[a-f0-9]{64}$/.test(this.token);

  form = inject(FormBuilder).nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(150)]],
    confirm: ['', [Validators.required]],
  });

  loading = signal(false);
  serverError = signal('');
  done = signal(false);

  mismatch() {
    const { password, confirm } = this.form.getRawValue();
    return this.form.controls.confirm.touched && confirm !== password;
  }

  showPasswordError() {
    const c = this.form.controls.password;
    return c.invalid && c.touched;
  }

  submit() {
    const { password, confirm } = this.form.getRawValue();
    if (this.form.invalid || password !== confirm) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    this.auth.resetPassword(this.token, password).subscribe({
      next: () => {
        this.done.set(true);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.serverError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
