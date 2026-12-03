import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../session/session';
import { mensajeDeError } from '../../common/http-error';

type VerificationState = 'ready' | 'loading' | 'success' | 'invalid' | 'missing' | 'error';

@Component({
  imports: [RouterLink],
  selector: 'app-verify-email',
  styleUrl: './verify-email.css',
  templateUrl: './verify-email.html',
})
export class VerifyEmail {
  readonly token = input<string | undefined>();
  private readonly session = inject(Session);

  readonly state = linkedSignal(
    (): VerificationState => this.token() ? 'ready' : 'missing',
  );
  readonly errorMessage = signal('');

  confirmVerification(): void {
    const token = this.token();
    if (!token || this.state() !== 'ready') return;

    this.errorMessage.set('');
    this.state.set('loading');
    this.session.verifyEmail(token).subscribe({
      next: () => this.state.set('success'),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 400) {
          this.state.set('invalid');
          return;
        }

        this.errorMessage.set(mensajeDeError(error, 'No se pudo verificar el correo'));
        this.state.set('error');
      },
    });
  }

  retryVerification(): void {
    if (this.state() !== 'error') return;
    this.state.set('ready');
    this.confirmVerification();
  }
}
