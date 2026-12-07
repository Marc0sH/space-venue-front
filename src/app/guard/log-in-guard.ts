import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from '../auth/session/session';

export const logInGuard: CanActivateFn = (route, state) => {
  const session = inject(Session);
  const router = inject(Router);
  // Guardamos la URL completa para retomarla después de que el usuario inicie sesión.
  return session.isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
