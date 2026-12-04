import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';
import { environment } from '../../../environments/enviroment';
import { Session } from '../session/session';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => authInterceptor(req, next));
  const activeSession = { token: 'token-123', tipo: 'Bearer' };
  let sessionService: {
    session: ReturnType<typeof vi.fn>;
    isLoggedIn: ReturnType<typeof vi.fn>;
    isLoggingOut: boolean;
    handleAuthenticationFailure: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let currentRoute: { routeConfig: { canActivate?: unknown[] } | null; firstChild: null };

  beforeEach(() => {
    currentRoute = { routeConfig: { canActivate: [vi.fn()] }, firstChild: null };
    router = {
      routerState: { snapshot: { root: currentRoute } },
    } as unknown as Router;
    sessionService = {
      session: vi.fn(() => activeSession),
      isLoggedIn: vi.fn(() => true),
      isLoggingOut: false,
      handleAuthenticationFailure: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: Session, useValue: sessionService },
        { provide: Router, useValue: router },
      ],
    });
  });

  function sendError(status: number, body: unknown, url = `${environment.apiUrl}/spaces`) {
    const request = new HttpRequest('GET', url);
    let interceptedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      interceptedRequest = req;
      return throwError(() => new HttpErrorResponse({ status, error: body }));
    });
    interceptor(request, next).subscribe({ error: () => {} });
    return { next, request: interceptedRequest };
  }

  it.each(['TOKEN_EXPIRED', 'TOKEN_REVOKED', 'TOKEN_INVALID', 'ACCOUNT_INACTIVE'])(
    'clears the session for %s',
    code => {
      sendError(401, { codigo: code });
      expect(sessionService.handleAuthenticationFailure).toHaveBeenCalledWith(code);
    }
  );

  it('handles AUTHENTICATION_REQUIRED on a protected route with a local session', () => {
    sendError(401, { codigo: 'AUTHENTICATION_REQUIRED' });
    expect(sessionService.handleAuthenticationFailure).toHaveBeenCalledWith('AUTHENTICATION_REQUIRED');
  });

  it('does not handle AUTHENTICATION_REQUIRED without a local session', () => {
    sessionService.isLoggedIn.mockReturnValue(false);
    sessionService.session.mockReturnValue(null);

    sendError(401, { codigo: 'AUTHENTICATION_REQUIRED' });

    expect(sessionService.handleAuthenticationFailure).not.toHaveBeenCalled();
  });

  it('does not handle AUTHENTICATION_REQUIRED on a public route', () => {
    currentRoute.routeConfig = null;

    sendError(401, { codigo: 'AUTHENTICATION_REQUIRED' });

    expect(sessionService.handleAuthenticationFailure).not.toHaveBeenCalled();
  });

  it('does not clear the session for INVALID_CREDENTIALS from login', () => {
    sendError(401, { codigo: 'INVALID_CREDENTIALS' }, `${environment.apiUrl}/auth/login`);
    expect(sessionService.handleAuthenticationFailure).not.toHaveBeenCalled();
  });

  it('does not clear the session for 403 or an unrecognized 401', () => {
    sendError(403, { codigo: 'FORBIDDEN' });
    sendError(401, { codigo: 'SOME_OTHER_CODE' });
    sendError(401, { mensaje: 'Token vencido' });
    expect(sessionService.handleAuthenticationFailure).not.toHaveBeenCalled();
  });

  it('adds the current bearer token to logout and leaves its 401 to the logout flow', () => {
    const { request } = sendError(401, { codigo: 'TOKEN_EXPIRED' }, `${environment.apiUrl}/auth/logout`);

    expect(request?.headers.get('Authorization')).toBe('Bearer token-123');
    expect(sessionService.handleAuthenticationFailure).not.toHaveBeenCalled();
  });
});
