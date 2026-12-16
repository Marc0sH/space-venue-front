import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormField, form, max, maxLength, min, required } from '@angular/forms/signals';
import { Session } from '../../../auth/session/session';
import { FormErrorMessage } from '../../../common/form-error-message/form-error-message';
import { mensajeDeError } from '../../../common/http-error';
import { ToastService } from '../../../common/toast-service';
import { ClienteRating, ClienteRatingNew, ClienteRatingUpdate } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';
import { ClientRating } from '../client-rating';

@Component({
  imports: [DatePipe, RouterLink, FormField, FormErrorMessage],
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
  readonly showClientName = input(false);
  // El listado vuelve a consultar los datos para reflejar cambios en la tarjeta y en el promedio.
  readonly changed = output<void>();

  // La calificación solo guarda el id de la reserva; el recurso obtiene sus datos asociados.
  readonly reservationId = computed(() => String(this.clientRating().idReservation));
  readonly reservationData = this.reservationService.getReservation(this.reservationId);

  // Solo el oferente que hizo la calificación puede modificarla o darla de baja (el back solo devuelve activas).
  readonly canManage = computed(
    () => this.session.session()?.consumerId === this.clientRating().idOfferer,
  );
  // El admin modera las calificaciones de otros: puede desactivarlas y reactivarlas (no editarlas)
  readonly canModerate = computed(() => this.session.isAdmin() && !this.canManage());
  readonly confirmingActivation = signal(false);
  readonly activating = signal(false);
  readonly editModel = signal<ClienteRatingNew>({ score: 5, privateComment: '' });
  readonly editForm = form(this.editModel, (path) => {
    required(path.score, { message: 'La calificación es obligatoria.' });
    min(path.score, 1, { message: 'La calificación mínima es 1 estrella.' });
    max(path.score, 5, { message: 'La calificación máxima es 5 estrellas.' });
    maxLength(path.privateComment, 500, {
      message: 'El comentario no puede superar los 500 caracteres.',
    });
  });
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly confirmingDeactivation = signal(false);
  readonly deactivating = signal(false);
  readonly actionError = signal('');

  startEditing(): void {
    if (!this.canManage()) return;

    const rating = this.clientRating();
    this.editModel.set({ score: rating.score, privateComment: rating.privateComment ?? '' });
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
    // El back identifica la reserva por la ruta y exige el id de la calificación; las fechas las asigna él.
    const updatedRating: ClienteRatingUpdate = {
      idClientRating: currentRating.idClientRating,
      ...this.editModel(),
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
    if (!(this.canManage() || this.canModerate()) || this.deactivating()) return;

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

  activate(): void {
    if (!this.canModerate() || this.activating()) return;

    this.activating.set(true);
    this.actionError.set('');
    this.clientRatingService.activateClientRating(this.clientRating().idClientRating).subscribe({
      next: () => {
        this.activating.set(false);
        this.confirmingActivation.set(false);
        this.toastService.success('La calificación se reactivó.');
        this.changed.emit();
      },
      error: (error: unknown) => {
        this.activating.set(false);
        this.actionError.set(mensajeDeError(error, 'No se pudo reactivar la calificación'));
      },
    });
  }
}
