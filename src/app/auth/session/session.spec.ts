import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Session } from './session';
import { environment } from '../../../environments/enviroment';
import { CredentialRegister } from '../../models/user.model';

describe('Session', () => {
  let service: Session;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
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
});
