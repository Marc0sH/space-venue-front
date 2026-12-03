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

  it('keeps 401 errors generic and lets the user request a resend', () => {
    session.loginUser.mockReturnValueOnce(throwError(() => new HttpErrorResponse({
      status: 401,
      error: { mensaje: 'La cuenta todavía no fue verificada' },
    })));
    component.model.set({ username: 'ada', password: 'secure-password' });

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);

    expect(component.error()).toBe('Nombre de usuario o contraseña incorrectos.');
    expect(component.showResendVerification()).toBe(true);
    expect(component.error()).not.toContain('todavía no fue verificada');

    component.resendEmailModel.set({ email: 'ada@example.com' });
    component.onResendVerification({ preventDefault: vi.fn() } as unknown as Event);

    expect(session.resendVerification).toHaveBeenCalledWith('ada@example.com');
    expect(component.resendSuccess()).toContain('Si hay una cuenta pendiente asociada');
  });
});
