import { HttpErrorResponse } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/error-message';
import { AuthShell } from '../auth-shell/auth-shell';

import { PHONE_RE } from './signup-rules';

// Two pages: the four names, then the two numbers and the password.
// The phone is the login, so nothing is emailed and nobody waits for approval: submitting page two
// creates the account and signs the student in.
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, NgClass, AuthShell],
  templateUrl: './register.html',
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  step = signal<1 | 2>(1);

  form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(40)]],
    secondName: ['', [Validators.required, Validators.maxLength(40)]],
    thirdName: ['', [Validators.required, Validators.maxLength(40)]],
    fourthName: ['', [Validators.required, Validators.maxLength(40)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_RE), Validators.maxLength(20)]],
    guardianPhone: ['', [Validators.required, Validators.pattern(PHONE_RE), Validators.maxLength(20)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(150)]],
    // optional, and used only to reset a forgotten password
    email: ['', [Validators.email, Validators.maxLength(100)]],
  });

  loading = signal(false);
  serverError = signal('');

  constructor() {
    // coming from the login page with a Google address that has no account here: keep the email
    const email = this.route.snapshot.queryParamMap.get('email');
    if (email) this.form.controls.email.setValue(email);
  }

  private readonly names = ['firstName', 'secondName', 'thirdName', 'fourthName'] as const;

  // page one: the four names have to be filled before the second page opens
  next() {
    let ok = true;
    for (const name of this.names) {
      const c = this.form.controls[name];
      if (c.invalid) {
        c.markAsTouched();
        ok = false;
      }
    }
    if (!ok) return;
    this.serverError.set('');
    this.step.set(2);
  }

  back() {
    this.serverError.set('');
    this.step.set(1);
  }

  submit() {
    if (this.step() === 1) {
      this.next();
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const email = v.email.trim();
    this.loading.set(true);
    this.serverError.set('');

    this.auth
      .register({
        firstName: v.firstName.trim(),
        secondName: v.secondName.trim(),
        thirdName: v.thirdName.trim(),
        fourthName: v.fourthName.trim(),
        phone: v.phone.trim(),
        guardianPhone: v.guardianPhone.trim(),
        password: v.password,
        ...(email ? { email } : {}),
      })
      .subscribe({
        // signed in right away: the backend answered with the token
        next: () => this.router.navigateByUrl(this.auth.home()),
        error: (err: HttpErrorResponse) => {
          this.serverError.set(errorMessage(err));
          this.loading.set(false);
        },
      });
  }

  showError(name: string): boolean {
    const c = (this.form.controls as Record<string, any>)[name];
    return !!c && c.invalid && c.touched;
  }

  // the email is optional: an empty field is fine, a wrong one is not
  emailWrong(): boolean {
    const c = this.form.controls.email;
    return c.invalid && c.touched && c.value.trim().length > 0;
  }
}
