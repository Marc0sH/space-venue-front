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
});
