import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Reservation } from '../reservation';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Session } from '../../auth/session/session';
import { mensajeDeError } from '../../common/http-error';
import { etiquetaEstadoReserva } from '../../models/reservation.model';
import { pesos } from '../../models/cancellation-refund.model';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { ClientRatingForm } from '../../user/client-rating/client-rating-form/client-rating-form';
import { ClientRating as ClientRatingService } from '../../user/client-rating/client-rating';
import { ClientRatingCard } from '../../user/client-rating/client-rating-card/client-rating-card';
import { ClienteRating } from '../../models/ClienteRating';

@Component({
  imports: [DatePipe, CurrencyPipe, RouterLink, ClientRatingForm, ClientRatingCard],
  selector: 'app-reservation-details',
  styleUrl: './reservation-details.css',
  templateUrl: './reservation-details.html',
})
export class ReservationDetails {
  private readonly reservationService = inject(Reservation);
  private readonly clientRatingService = inject(ClientRatingService);
  private readonly session = inject(Session);
  readonly idReservation = input.required<string>();
  protected readonly etiquetaEstado = etiquetaEstadoReserva;
  protected readonly pesos = pesos;
  protected readonly isUpdating = signal(false);
  protected readonly actionError = signal('');
  protected readonly ratingSubmitted = signal(false);
  protected readonly existingClientRating = signal<ClienteRating | null>(null);
  protected readonly ratingLookupStatus = signal<
    'idle' | 'searching' | 'found' | 'not-found' | 'error'
  >('idle');

  readonly reservation = this.reservationService.getReservation(this.idReservation);
  readonly serviceSelected = this.reservationService.getServicesSelected(this.idReservation);

  readonly errorReserva = computed(() =>
    mensajeDeError(this.reservation.error(), 'No se pudieron obtener los datos de la reserva'),
  );

  readonly hoursReservation = computed(() => {
    const reservation = this.reservation.value();

    if (!reservation?.fromDate || !reservation.untilDate) {
      return null;
    }

    const fromDate = new Date(reservation.fromDate).getTime();
    const untilDate = new Date(reservation.untilDate).getTime();

    if (!Number.isFinite(fromDate) || !Number.isFinite(untilDate)) {
      return null;
    }

    return (untilDate - fromDate) / (1000 * 60 * 60);
  });

  protected readonly clientName = computed(() => {
    const consumer = this.reservation.value()?.consumer;
    return [consumer?.firstname, consumer?.lastname].filter(Boolean).join(' ');
  });

  protected readonly esDuenio = computed(() => {
    const s = this.reservation.hasValue() ? this.reservation.value().space : undefined;
    const idLogueado = this.session.session()?.consumerId;
    return !!s && idLogueado != null && s.consumerOwner?.idConsumer === idLogueado;
  });

  protected readonly esCliente = computed(() => {
    const consumer = this.reservation.hasValue() ? this.reservation.value().consumer : undefined;
    const idLogueado = this.session.session()?.consumerId;
    const idCliente = consumer?.idConsumer;
    return idLogueado != null && typeof idCliente === 'number' && idCliente === idLogueado;
  });

  readonly clientRating = this.clientRatingService.getClientRatingByReservationId(() =>
    this.esDuenio() && this.reservation.hasValue() ? this.reservation.value().id : undefined,
  );
  private readonly ratingLookupEffect = effect(() => {
    if (!this.esDuenio() || !this.reservation.hasValue()) {
      this.existingClientRating.set(null);
      this.ratingLookupStatus.set('idle');
      return;
    }

    if (this.clientRating.isLoading()) {
      this.ratingLookupStatus.set('searching');
      return;
    }

    const error = this.clientRating.error();
    if (error) {
      this.existingClientRating.set(null);
      this.ratingLookupStatus.set(
        error instanceof HttpErrorResponse && error.status === 404 ? 'not-found' : 'error',
      );
      return;
    }

    if (!this.clientRating.hasValue()) {
      this.ratingLookupStatus.set('searching');
      return;
    }

    this.existingClientRating.set(this.clientRating.value());
    this.ratingLookupStatus.set(this.clientRating.value() ? 'found' : 'not-found');
  });
  protected readonly ratingLookupError = computed(() => this.ratingLookupStatus() === 'error');
  protected readonly hasExistingRating = computed(() => this.ratingLookupStatus() === 'found');

  // Solo el oferente dueño puede calificar después de que la reserva alcance un estado final.
  protected readonly puedeCalificar = computed(() => {
    const reservation = this.reservation.value();
    if (!reservation || !this.esDuenio() || this.ratingSubmitted()) return false;
    if (!['CONFIRMED', 'CANCELLED', 'REJECTED', 'COMPLETED'].includes(reservation.status)) {
      return false;
    }

    return (
      reservation.consumer.idConsumer != null &&
      reservation.space.consumerOwner?.idConsumer != null &&
      !this.hasExistingRating() &&
      this.ratingLookupStatus() === 'not-found'
    );
  });

  protected onRatingSaved(): void {
    this.ratingSubmitted.set(true);
    this.ratingLookupStatus.set('searching');
    this.clientRating.reload();
  }

  protected onExistingRatingChanged(): void {
    this.ratingSubmitted.set(true);
    this.ratingLookupStatus.set('searching');
    this.clientRating.reload();
  }

  //Reserva cancelada estando pagada: tiene guardado el resultado de la política de cancelación
  protected readonly reembolso = computed(() => {
    const r = this.reservation.hasValue() ? this.reservation.value() : undefined;
    return r?.status === 'CANCELLED' && r.refundPercentage != null ? r : null;
  });

  //Aceptada por el dueño y esperando el pago. Plazo de pago (hora argentina) o null
  protected readonly esperandoPago = computed(
    () => this.reservation.value()?.status === 'PENDING_PAYMENT',
  );
  protected readonly plazoPago = computed(() => this.reservation.value()?.paymentDeadline ?? null);

  //El cliente paga con Mercado Pago una vez que el dueño aceptó la reserva, hasta el plazo de pago
  protected readonly puedePagar = computed(() => this.esCliente() && this.esperandoPago());
  protected readonly pagando = signal(false);
  protected readonly pagoError = signal('');

  //Crea el pago en el back y redirige al checkout de Mercado Pago. Al terminar, Mercado Pago vuelve a /pago/resultado
  onPay() {
    const r = this.reservation.value();
    if (!r || this.pagando()) return;
    this.pagando.set(true);
    this.pagoError.set('');
    this.reservationService.checkout(r.id).subscribe({
      next: ({ initPoint }) => {
        window.location.href = initPoint;
      },
      error: (error: unknown) => {
        this.pagoError.set(mensajeDeError(error, 'No se pudo iniciar el pago'));
        this.pagando.set(false);
        this.reservation.reload();
      },
    });
  }

  //Solo el dueño puede responder, y solo mientras la reserva sigue pendiente (mismo criterio que reservation-card)
  protected readonly puedeResponder = computed(
    () =>
      this.esDuenio() &&
      this.reservation.value()?.status === 'TENTATIVE' &&
      !this.reservation.value()?.space?.deletedByOwner,
  );

  onAccept() {
    this.responder((id) => this.reservationService.confirmReservation(id));
  }

  onReject() {
    this.responder((id) => this.reservationService.rejectReservation(id));
  }

  private responder(action: (id: string) => Observable<unknown>) {
    if (this.isUpdating()) return;
    this.isUpdating.set(true);
    this.actionError.set('');
    action(this.idReservation()).subscribe({
      next: () => {
        this.isUpdating.set(false);
        this.reservation.reload(); //el estado y la etiqueta se actualizan solos
      },
      error: (error: unknown) => {
        this.actionError.set(mensajeDeError(error, 'No se pudo actualizar la reserva'));
        this.isUpdating.set(false);
      },
    });
  }
}
