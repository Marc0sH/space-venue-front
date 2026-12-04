import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Session } from '../session/session';
import { environment } from '../../../environments/enviroment';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { codigoDeError } from '../../common/http-error';

//Este interceptor manda la info de la sesion para las peticiones donde es necesaria
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionService = inject(Session);
  const router = inject(Router);
  const session = sessionService.session();
  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const isAuthRequest = req.url.startsWith(`${environment.apiUrl}/auth/`);
  const logoutUrl = `${environment.apiUrl}/auth/logout`;
  const isLogoutRequest = req.url === logoutUrl || req.url.startsWith(`${logoutUrl}?`);

  const authReq = session && isApiRequest && (!isAuthRequest || isLogoutRequest)
    ? req.clone({ setHeaders: { Authorization: `${session.tipo} ${session.token}` } })
    : req;

  // Las operaciones de autenticación tienen flujos de error propios; logout conserva su Bearer.
  if (!isApiRequest || isAuthRequest) {
    return next(authReq);
  }

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      const code = codigoDeError(err);
      if (err.status === 401 && sessionService.isLoggedIn() && !sessionService.isLoggingOut) {
        if (code === 'TOKEN_EXPIRED' || code === 'TOKEN_REVOKED' ||
            code === 'TOKEN_INVALID' || code === 'ACCOUNT_INACTIVE') {
          sessionService.handleAuthenticationFailure(code);
        } else if (code === 'AUTHENTICATION_REQUIRED' && activeRouteRequiresAuthentication(router)) {
          sessionService.handleAuthenticationFailure(code);
        }
      }
      return throwError(() => err);
    })
  );
};

function activeRouteRequiresAuthentication(router: Router): boolean {
  let route = router.routerState.snapshot.root;
  while (route) {
    if (route.routeConfig?.canActivate?.length || route.routeConfig?.canActivateChild?.length) {
      return true;
    }
    if (!route.firstChild) break;
    route = route.firstChild;
  }
  return false;
}
