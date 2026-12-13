import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { homeForRole, roleFromToken, tokenIsExpired } from './auth-role';
import { API_URL } from './config';

// What we send to the backend. The names must match the backend DTOs exactly,
// because the backend rejects any extra field with a 400 error.
// The login is the phone number; an older account (a teacher, an admin) signs in with its email.
export interface LoginBody {
  identifier: string;
  password: string;
}
// Sign-up page 1: the four names. Page 2: the two numbers, the password and an optional email.
export interface RegisterBody {
  firstName: string;
  secondName: string;
  thirdName: string;
  fourthName: string;
  phone: string;
  guardianPhone: string;
  password: string;
  email?: string;
}

// What the backend answers for both login and register.
interface AuthResponse {
  message: string;
  token: string;
}

const TOKEN_KEY = 'mocourse_token';

// Everything about "who is logged in" lives here, one place for the whole app.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  // A signal holds a value the screen can watch. We start from the saved token (if any).
  private tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));

  token = this.tokenSignal.asReadonly();
  // A token whose time passed counts as logged out: without this check the app
  // kept showing the pages with every request failing and no way to recover.
  isLoggedIn = computed(() => {
    const token = this.tokenSignal();
    return token !== null && !tokenIsExpired(token);
  });

  // The role inside the token: 'student', 'Instructor' or 'admin'.
  role = computed(() => roleFromToken(this.tokenSignal()));

  // The page this person should see after login or register.
  // A student goes to the courses page, a teacher to the teacher area, an admin to the admin area.
  home() {
    return homeForRole(this.role());
  }

  login(body: LoginBody) {
    return this.http
      .post<AuthResponse>(`${API_URL}/user/auth/login`, body)
      .pipe(tap((res) => this.saveToken(res.token)));
  }

  // Sign-up never waits for an email: the answer is the token, and the student is signed in right away.
  register(body: RegisterBody) {
    return this.http
      .post<AuthResponse>(`${API_URL}/user/auth/register`, body)
      .pipe(tap((res) => this.saveToken(res.token)));
  }

  // The 6-digit code from the email. On success the backend logs the user in (token).
  verifyEmail(email: string, code: string) {
    return this.http
      .post<AuthResponse>(`${API_URL}/user/auth/verify-email`, { email, code })
      .pipe(tap((res) => this.saveToken(res.token)));
  }

  // Google gave the browser a signed token (credential); the backend checks it and answers with our own token.
  // role only matters when this Google account is new.
  // signInOnly: the login page only signs in, so no account is created there. The backend answers
  // 404 GOOGLE_NO_ACCOUNT with the email, and the login page sends the person to sign-up with it.
  googleLogin(credential: string, signInOnly = false) {
    const body: { credential: string; signInOnly?: boolean } = { credential };
    if (signInOnly) body.signInOnly = true;
    return this.http
      .post<AuthResponse>(`${API_URL}/user/auth/google`, body)
      .pipe(tap((res) => this.saveToken(res.token)));
  }

  resendCode(email: string) {
    return this.http.post<{ message: string }>(`${API_URL}/user/auth/resend-code`, { email });
  }

  // Forgot password: a phone number or an email. The backend always answers the same, so the page
  // cannot be used to find out which numbers or addresses have accounts.
  forgotPassword(identifier: string) {
    return this.http.post<{ message: string }>(`${API_URL}/user/auth/forgot-password`, { identifier });
  }

  // The token comes from the link in the email. It works once and for one hour.
  resetPassword(token: string, password: string) {
    return this.http.post<{ message: string }>(`${API_URL}/user/auth/reset-password`, { token, password });
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    this.tokenSignal.set(null);
    this.router.navigateByUrl('/login');
  }

  // Keep the token in the browser so a refresh does not log the user out.
  private saveToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
    this.tokenSignal.set(token);
  }
}
