import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Session } from './session';
import { environment } from '../../../environments/enviroment';
import { CredentialRegister } from '../../models/user.model';
import { authInterceptor } from '../interceptors/auth-interceptor';
import { ToastService } from '../../common/toast-service';

describe('Session', () => {
  let service: Session;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    service = TestBed.inject(Session);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('registers with the complete registration payload', () => {
    const registration: CredentialRegister = {
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: 'ada@example.com',
      phone: '123456789',
      username: 'ada',
      password: 'secure-password',
    };

    service.registerUser(registration).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/auth/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(registration);
    request.flush({ mensaje: 'Revisá tu correo' }, { status: 201, statusText: 'Created' });
  });

  it('requests a verification resend with an encoded email query parameter and no body', () => {
    service.resendVerification('ada+test@example.com').subscribe();

    const request = http.expectOne(`${environment.apiUrl}/auth/resend-verification?email=ada%2Btest@example.com`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    expect(request.request.params.get('email')).toBe('ada+test@example.com');
    request.flush({ mensaje: 'Solicitud procesada' });
  });

  it('sends the verification token in the POST body', () => {
    service.verifyEmail('verification-token').subscribe();

    const request = http.expectOne(`${environment.apiUrl}/auth/verify-email`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ token: 'verification-token' });
    request.flush({ mensaje: 'Correo verificado' });
  });

  it('sends the bearer token on logout and clears local state when logout returns 401', () => {
    service.loginUser({ username: 'ada', password: 'secure-password' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 'current-token',
      tipo: 'Bearer',
      rol: 'ROLE_CLIENT',
      consumerId: 1,
    });
    http.expectOne(`${environment.apiUrl}/usuarios/1`).flush({
      credentials: { username: 'ada', isActive: true, rol: 'ROLE_CLIENT', deactivationReason: null },
    });

    service.logoutUser();

    const request = http.expectOne(`${environment.apiUrl}/auth/logout`);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer current-token');
    request.flush({ codigo: 'TOKEN_EXPIRED' }, { status: 401, statusText: 'Unauthorized' });

    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('session')).toBeNull();
    expect(service.username()).toBeNull();
  });

  it('shows only one session notice when multiple authentication errors arrive', () => {
    service.loginUser({ username: 'ada', password: 'secure-password' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 'current-token',
      tipo: 'Bearer',
      rol: 'ROLE_CLIENT',
      consumerId: 1,
    });
    http.expectOne(`${environment.apiUrl}/usuarios/1`).flush({
      credentials: { username: 'ada', isActive: true, rol: 'ROLE_CLIENT', deactivationReason: null },
    });

    const toastService = TestBed.inject(ToastService);
    service.handleAuthenticationFailure('TOKEN_EXPIRED');
    service.handleAuthenticationFailure('TOKEN_REVOKED');

    expect(service.isLoggedIn()).toBe(false);
    expect(toastService.toasts()).toHaveLength(1);
    expect(toastService.toasts()[0].text).toContain('Iniciá sesión nuevamente');
  });
});
