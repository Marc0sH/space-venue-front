import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from '../auth/session/session';

export const guestGuard: CanActivateFn = (route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  return session.isLoggedIn()
    ? router.createUrlTree(['/espacios'], { queryParams: { returnUrl: state.url } })
    : true
};
