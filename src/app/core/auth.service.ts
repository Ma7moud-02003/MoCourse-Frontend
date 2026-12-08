import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { homeForRole, roleFromToken, tokenIsExpired } from './auth-role';
import { API_URL } from './config';

// What we send to the backend. The names must match the backend DTOs exactly,
// because the backend rejects any extra field with a 400 error.
export interface LoginBody {
  email: string;
  password: string;
}
export interface RegisterBody extends LoginBody {
  fullName: string;
  role: 'student' | 'Instructor'; // the backend writes Instructor with a capital I
}

// What the backend answers for both login and register.
interface AuthResponse {
  message: string;
  token: string;
}

// Register with email codes switched on: no token yet, the backend emailed a code instead.
export interface PendingVerification {
  message: string;
  requiresVerification: true;
  email: string;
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

  // Register returns a token (logged in right away) when email codes are off,
  // or { requiresVerification: true } when a confirmation code was emailed.
  register(body: RegisterBody) {
    return this.http
      .post<AuthResponse | PendingVerification>(`${API_URL}/user/auth/register`, body)
      .pipe(
        tap((res) => {
          if ('token' in res) this.saveToken(res.token);
        }),
      );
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
  googleLogin(credential: string, role?: RegisterBody['role'], signInOnly = false) {
    const body: { credential: string; role?: RegisterBody['role']; signInOnly?: boolean } = { credential };
    if (role) body.role = role;
    if (signInOnly) body.signInOnly = true;
    return this.http
      .post<AuthResponse>(`${API_URL}/user/auth/google`, body)
      .pipe(tap((res) => this.saveToken(res.token)));
  }

  resendCode(email: string) {
    return this.http.post<{ message: string }>(`${API_URL}/user/auth/resend-code`, { email });
  }

  // Forgot password: the backend always answers the same, whether or not the email has an account.
  forgotPassword(email: string) {
    return this.http.post<{ message: string }>(`${API_URL}/user/auth/forgot-password`, { email });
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
