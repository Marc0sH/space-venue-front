import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Session } from '../session/session';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  const session = {
    registerUser: vi.fn().mockReturnValue(of({ mensaje: 'Revisá tu correo' })),
    resendVerification: vi.fn().mockReturnValue(of({ mensaje: 'Solicitud procesada' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), { provide: Session, useValue: session }],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the verification-pending state and allows a generic resend', () => {
    const registration = {
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: 'ada@example.com',
      phone: '123456789',
      username: 'ada',
      password: 'secure-password',
    };
    component.model.set(registration);

    component.onSubmit({ preventDefault: vi.fn() } as unknown as Event);

    expect(session.registerUser).toHaveBeenCalledWith(registration);
    expect(component.pendingVerification()).toBe(true);
    expect(component.resendEmailModel().email).toBe(registration.email);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Revisá tu correo para activar la cuenta');
    expect(fixture.nativeElement.textContent).toContain('antes de iniciar sesión');

    component.onResendVerification({ preventDefault: vi.fn() } as unknown as Event);

    expect(session.resendVerification).toHaveBeenCalledWith(registration.email);
    expect(component.resendSuccess()).toContain('Si hay una cuenta pendiente asociada');
  });
});
