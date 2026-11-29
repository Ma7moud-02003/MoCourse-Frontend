import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';

// Step 2 of sign-up: the student types the 6-digit code that was emailed to him.
@Component({
  selector: 'app-verify-email',
  imports: [ReactiveFormsModule, RouterLink, AuthShell],
  templateUrl: './verify-email.html',
})
export class VerifyEmail {
  private auth = inject(AuthService);
  private router = inject(Router);

  // the email comes from the register / login page in the address (?email=...)
  email = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';

  form = inject(FormBuilder).nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  loading = signal(false);
  serverError = signal('');
  info = signal('');

  submit() {
    if (this.form.invalid || !this.email) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.serverError.set('');
    this.info.set('');
    // on success the backend logs him in, so go to his home page
    this.auth.verifyEmail(this.email, this.form.controls.code.value).subscribe({
      next: () => this.router.navigateByUrl(this.auth.home()),
      error: (err: HttpErrorResponse) => {
        this.serverError.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  resend() {
    this.serverError.set('');
    this.info.set('');
    this.auth.resendCode(this.email).subscribe({
      next: () => this.info.set('بعتنالك كود جديد على الإيميل.'),
      error: (err: HttpErrorResponse) => this.serverError.set(errorMessage(err)),
    });
  }

  showCodeError() {
    const c = this.form.controls.code;
    return c.invalid && c.touched;
  }
}
