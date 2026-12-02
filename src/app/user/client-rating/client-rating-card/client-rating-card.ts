import { Component, computed, inject, input } from '@angular/core';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';

@Component({
  imports: [],
  selector: 'app-client-rating-card',
  styleUrl: './client-rating-card.css',
  templateUrl: './client-rating-card.html',
})
export class ClientRatingCard {
  reservation = inject(Reservation);


  clientRating = input.required<ClienteRating>();

  reservationData = computed(() => {
    const reservationId = this.clientRating()?.idReservation;
    if (reservationId !== undefined) {
      return this.reservation.getReservation(reservationId.toString()).value();
    }
    return undefined;
  });
}
