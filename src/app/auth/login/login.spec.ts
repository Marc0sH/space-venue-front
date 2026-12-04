import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { Session } from '../session/session';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  const session = {
    loginUser: vi.fn().mockReturnValue(of({})),
    resendVerification: vi.fn().mockReturnValue(of({ mensaje: 'Solicitud procesada' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: Session, useValue: session }],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the invalid-credentials message for INVALID_CREDENTIALS', () => {
    session.loginUser.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 401,
      error: { codigo: 'INVALID_CREDENTIALS', mensaje: 'Credenciales inválidas' },
    })));
    component.model.set({ username: 'ada', password: 'secure-password' });

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);

    expect(component.error()).toBe('Nombre de usuario o contraseña incorrectos.');
    expect(component.showResendVerification()).toBe(false);
  });

  it('activates the verification resend flow for EMAIL_NOT_VERIFIED', () => {
    session.loginUser.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 401,
      error: { codigo: 'EMAIL_NOT_VERIFIED', mensaje: 'Mensaje del backend' },
    })));
    component.model.set({ username: 'ada', password: 'secure-password' });

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);
    fixture.detectChanges();

    expect(component.error()).toBe('Debés verificar tu dirección de correo electrónico para iniciar sesión.');
    expect(component.showResendVerification()).toBe(true);
    expect(fixture.nativeElement.querySelector('.resend-verification')).not.toBeNull();
  });

  it('shows the inactive-account error without offering verification resend', () => {
    session.loginUser.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 401,
      error: { codigo: 'ACCOUNT_INACTIVE', mensaje: 'Mensaje del backend' },
    })));
    component.model.set({ username: 'ada', password: 'secure-password' });

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);

    expect(component.error()).toBe('Tu cuenta está inactiva. No podés iniciar sesión.');
    expect(component.showResendVerification()).toBe(false);
  });

  it('does not interpret an unrecognized 401 as invalid credentials', () => {
    session.loginUser.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 401,
      error: { mensaje: 'La cuenta todavía no fue verificada' },
    })));
    component.model.set({ username: 'ada', password: 'secure-password' });

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);

    expect(component.error()).toBe('No se pudo iniciar sesión: La cuenta todavía no fue verificada');
    expect(component.showResendVerification()).toBe(false);
  });

  it('uses the entered email and preserves the generic resend response', () => {
    session.resendVerification.mockReturnValueOnce(of({
      mensaje: 'Si hay una cuenta pendiente asociada, recibirás un enlace.',
    }));
    component.resendEmailModel.set({ email: 'ada@example.com' });

    component.onResendVerification({ preventDefault: vi.fn() } as unknown as Event);

    expect(session.resendVerification).toHaveBeenCalledWith('ada@example.com');
    expect(component.resendSuccess()).toBe('Si hay una cuenta pendiente asociada, recibirás un enlace.');
  });
});
