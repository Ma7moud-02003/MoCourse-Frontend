import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';

// An interceptor sees every HTTP request before it leaves the app.
// Here it adds "Authorization: Bearer <token>" so the backend knows who we are.
// And when the backend answers 401 (the token's time passed or it is no longer
// accepted), it logs the person out and sends him to the login page instead of
// leaving every page showing broken data.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  // only our own backend gets the token, never other websites
  if (token && req.url.startsWith(API_URL)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((err: unknown) => {
      // A 401 on the login/register calls just means wrong data; the page shows
      // its own message for that. Any other 401 means the session is over.
      // The backend also answers 401 for "you did not buy this course" (lessons,
      // progress), so only a 401 about the token itself ends the session.
      const isAuthCall = req.url.includes('/user/auth/');
      const body: unknown = err instanceof HttpErrorResponse ? err.error : null;
      const message = String((body as { message?: unknown } | null)?.message ?? '');
      const tokenProblem = /token/i.test(message);
      if (
        err instanceof HttpErrorResponse &&
        err.status === 401 &&
        !isAuthCall &&
        tokenProblem &&
        auth.token()
      ) {
        auth.logout();
      }
      return throwError(() => err);
    }),
  );
};
