import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';

@Component({
  imports: [DatePipe],
  selector: 'app-client-rating-card',
  styleUrl: './client-rating-card.css',
  templateUrl: './client-rating-card.html',
})
export class ClientRatingCard {
  private readonly reservationService = inject(Reservation);

  readonly clientRating = input.required<ClienteRating>();

  // La calificación solo guarda el id de la reserva; el recurso obtiene sus datos asociados.
  readonly reservationId = computed(() => String(this.clientRating().idReservation));
  readonly reservationData = this.reservationService.getReservation(this.reservationId);
}
