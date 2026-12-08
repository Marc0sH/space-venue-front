import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Session } from '../auth/session/session';
import { logInGuard } from './log-in-guard';

describe('logInGuard', () => {
  const session = { isLoggedIn: vi.fn() };
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => logInGuard(...guardParameters));

  beforeEach(() => {
    session.isLoggedIn.mockReturnValue(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Session, useValue: session }],
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('redirects to login with the requested URL as returnUrl', () => {
    const state = { url: '/perfil/editar?tab=datos#formulario' } as RouterStateSnapshot;

    const result = executeGuard({} as ActivatedRouteSnapshot, state) as UrlTree;

    expect(result.queryParams['returnUrl']).toBe(state.url);
  });

  it('allows an authenticated user to continue', () => {
    session.isLoggedIn.mockReturnValue(true);

    const result = executeGuard({} as ActivatedRouteSnapshot, { url: '/perfil' } as RouterStateSnapshot);

    expect(result).toBe(true);
  });
});
