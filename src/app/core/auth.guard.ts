import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// A guard decides if a page can open. No token: go to the login page.
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/login']);
};

// The admin pages open for an admin only; anyone else goes to the page of their own role.
// (The backend checks the role again on every call, so this is only about not showing a dead page.)
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn()) return inject(Router).createUrlTree(['/login']);
  return (auth.role() ?? '').toLowerCase() === 'admin' ? true : inject(Router).createUrlTree([auth.home()]);
};
