import { Component, inject, input, output, signal } from '@angular/core';
import { FormField, form, max, min, required } from '@angular/forms/signals';
import { FormErrorMessage } from '../../../common/form-error-message/form-error-message';
import { mensajeDeError } from '../../../common/http-error';
import { ClienteRatingNew } from '../../../models/ClienteRating';
import { Session } from '../../../auth/session/session';
import { ClientRating } from '../client-rating';
import { ToastService } from '../../../common/toast-service';

@Component({
  imports: [FormField, FormErrorMessage],
  selector: 'app-client-rating-form',
  styleUrl: './client-rating-form.css',
  templateUrl: './client-rating-form.html',
})
export class ClientRatingForm {
  private readonly clientRatingService = inject(ClientRating);
  private readonly session = inject(Session);
  private readonly toastService = inject(ToastService);

  readonly idReservation = input.required<number>();
  readonly idConsumer = input.required<number>();
  readonly idProvider = input.required<number>();
  readonly saved = output<void>();

  readonly model = signal({ rating: 5, comment: '' });
  readonly ratingForm = form(this.model, (path) => {
    required(path.rating, { message: 'La calificación es obligatoria.' });
    min(path.rating, 1, { message: 'La calificación mínima es 1 estrella.' });
    max(path.rating, 5, { message: 'La calificación máxima es 5 estrellas.' });
  });

  readonly enviando = signal(false);
  readonly error = signal('');

  onSubmit(event: Event): void {
    event.preventDefault();
    if (this.ratingForm().invalid() || this.enviando()) {
      return;
    }

    if (this.session.session()?.consumerId !== this.idProvider()) {
      this.error.set('Solo el oferente de la reserva puede calificar al cliente.');
      return;
    }

    const entrada: ClienteRatingNew = {
      idReservation: this.idReservation(),
      idConsumer: this.idConsumer(),
      idProvider: this.idProvider(),
      ...this.model(),
    };

    this.enviando.set(true);
    this.error.set('');
    this.clientRatingService.postClientRating(entrada, entrada.idReservation).subscribe({
      next: () => {
        this.enviando.set(false);
        this.toastService.success('Tu calificación se publicó correctamente.');
        this.saved.emit();
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.error.set(mensajeDeError(error, 'No se pudo publicar la calificación'));
      },
    });
  }
}
