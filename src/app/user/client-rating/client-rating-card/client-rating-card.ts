import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormField, form, max, min, required } from '@angular/forms/signals';
import { Session } from '../../../auth/session/session';
import { FormErrorMessage } from '../../../common/form-error-message/form-error-message';
import { mensajeDeError } from '../../../common/http-error';
import { ToastService } from '../../../common/toast-service';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';
import { ClientRating } from '../client-rating';

@Component({
  imports: [DatePipe, FormField, FormErrorMessage],
  selector: 'app-client-rating-card',
  styleUrl: './client-rating-card.css',
  templateUrl: './client-rating-card.html',
})
export class ClientRatingCard {
  private readonly reservationService = inject(Reservation);
  private readonly clientRatingService = inject(ClientRating);
  private readonly session = inject(Session);
  private readonly toastService = inject(ToastService);

  readonly clientRating = input.required<ClienteRating>();
  // El listado vuelve a consultar los datos para reflejar cambios en la tarjeta y en el promedio.
  readonly changed = output<void>();

  // La calificación solo guarda el id de la reserva; el recurso obtiene sus datos asociados.
  readonly reservationId = computed(() => String(this.clientRating().idReservation));
  readonly reservationData = this.reservationService.getReservation(this.reservationId);

  // Solo el oferente que publicó una calificación activa puede modificarla o darla de baja.
  readonly canManage = computed(
    () =>
      this.clientRating().active &&
      this.session.session()?.consumerId === this.clientRating().idProvider,
  );
  readonly editModel = signal({ rating: 5, comment: '' });
  readonly editForm = form(this.editModel, (path) => {
    required(path.rating, { message: 'La calificación es obligatoria.' });
    min(path.rating, 1, { message: 'La calificación mínima es 1 estrella.' });
    max(path.rating, 5, { message: 'La calificación máxima es 5 estrellas.' });
  });
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly confirmingDeactivation = signal(false);
  readonly deactivating = signal(false);
  readonly actionError = signal('');

  startEditing(): void {
    if (!this.canManage()) return;

    const rating = this.clientRating();
    this.editModel.set({ rating: rating.rating, comment: rating.comment });
    this.actionError.set('');
    this.confirmingDeactivation.set(false);
    this.editing.set(true);
  }

  cancelEditing(): void {
    if (this.saving()) return;
    this.editing.set(false);
    this.actionError.set('');
  }

  saveChanges(event: Event): void {
    event.preventDefault();
    if (!this.canManage() || this.editForm().invalid() || this.saving()) return;

    const currentRating = this.clientRating();
    const updatedRating: ClienteRating = {
      ...currentRating,
      ...this.editModel(),
      // PUT envía el objeto completo, conservando sus identificadores y actualizando la fecha.
      lastUpdate: new Date(),
    };

    this.saving.set(true);
    this.actionError.set('');
    this.clientRatingService.putClientRating(updatedRating, currentRating.idReservation).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
        this.toastService.success('La calificación se modificó correctamente.');
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.actionError.set(mensajeDeError(error, 'No se pudo modificar la calificación'));
      },
    });
  }

  deactivate(): void {
    if (!this.canManage() || this.deactivating()) return;

    this.deactivating.set(true);
    this.actionError.set('');
    // El servicio usa el endpoint DELETE para dar de baja la calificación en el backend.
    this.clientRatingService.deleteClientRating(this.clientRating().idClientRating).subscribe({
      next: () => {
        this.deactivating.set(false);
        this.toastService.success('La calificación se dio de baja.');
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.deactivating.set(false);
        this.actionError.set(mensajeDeError(error, 'No se pudo dar de baja la calificación'));
      },
    });
  }
}
