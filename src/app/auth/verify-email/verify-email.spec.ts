import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Session } from '../session/session';
import { VerifyEmail } from './verify-email';

describe('VerifyEmail', () => {
  let fixture: ComponentFixture<VerifyEmail>;
  let component: VerifyEmail;
  const session = {
    verifyEmail: vi.fn().mockReturnValue(of({ mensaje: 'Correo verificado' })),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VerifyEmail],
      providers: [
        provideRouter([], withComponentInputBinding()),
        { provide: Session, useValue: session },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  function createComponent(token?: string): void {
    fixture = TestBed.createComponent(VerifyEmail);
    component = fixture.componentInstance;
    if (token !== undefined) fixture.componentRef.setInput('token', token);
    fixture.detectChanges();
  }

  it('waits for explicit confirmation before verifying and displays success', () => {
    const response = new Subject<unknown>();
    session.verifyEmail.mockReturnValueOnce(response);
    createComponent('verification-token');

    expect(component.state()).toBe('ready');
    expect(session.verifyEmail).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Verificar mi correo');
    expect(fixture.nativeElement.textContent).not.toContain('verification-token');

    component.confirmVerification();
    component.confirmVerification();

    expect(session.verifyEmail).toHaveBeenCalledTimes(1);
    expect(session.verifyEmail).toHaveBeenCalledWith('verification-token');
    expect(component.state()).toBe('loading');

    response.next({});
    expect(component.state()).toBe('success');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tu cuenta ya está activada');
  });

  it('shows a missing-token state without calling the API', () => {
    createComponent();

    expect(component.state()).toBe('missing');
    expect(session.verifyEmail).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Falta el enlace de verificación');
  });

  it('shows an invalid-link state for a backend 400 response', () => {
    session.verifyEmail.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 400 })));
    createComponent('verification-token');

    component.confirmVerification();

    expect(component.state()).toBe('invalid');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('no es válido, venció o ya fue utilizado');
  });

  it('shows API/network errors and allows retrying', () => {
    session.verifyEmail
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })))
      .mockReturnValueOnce(of({ mensaje: 'Correo verificado' }));
    createComponent('verification-token');

    component.confirmVerification();

    expect(component.state()).toBe('error');
    expect(component.errorMessage()).toContain('No se pudo conectar con el servidor');

    component.retryVerification();

    expect(session.verifyEmail).toHaveBeenCalledTimes(2);
    expect(component.state()).toBe('success');
  });
});
