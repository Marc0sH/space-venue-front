import { Component, computed, inject, input, signal } from '@angular/core';
import { Reservation } from '../reservation';
import { ReservationChange, ReservationComplete, ReservationListQuery } from '../../models/reservation.model';
import { ReservationCard } from '../reservation-card/reservation-card';
import { mensajeDeError } from '../../common/http-error';
import { Paginator } from '../../common/paginator/paginator';

type ReservationSort = 'recent' | 'upcoming' | 'price-high';

interface MyReservationsFilters {
  text: string;
  status: string;
  date: string; // yyyy-MM-dd
  sort: ReservationSort;
}

@Component({
  imports: [ReservationCard, Paginator],
  selector: 'app-reservation-list',
  styleUrl: './reservation-list.css',
  templateUrl: './reservation-list.html',
})
export class ReservationList {
  private readonly reservationService = inject(Reservation)
  readonly idSpace = input<string>()

  //Pestañas de estado (mismos valores que usa el panel del oferente; '' = todas)
  protected readonly quickStatuses = [
    { value: '', label: 'Todas' },
    { value: 'TENTATIVE', label: 'Pendientes' },
    { value: 'PENDING_PAYMENT', label: 'Esperando pago' },
    { value: 'CONFIRMED', label: 'Confirmadas' },
    { value: 'IN_PROGRESS', label: 'En curso' },
    { value: 'COMPLETED', label: 'Completadas' },
    { value: 'CANCELLED', label: 'Canceladas' },
    { value: 'REJECTED', label: 'Rechazadas' },
  ]

  //Los filtros, el orden y la página se mandan al back, que devuelve solo la página pedida
  protected readonly filters = signal<MyReservationsFilters>({ text: '', status: '', date: '', sort: 'recent' })
  protected readonly page = signal(0)

  private readonly consulta = computed<ReservationListQuery>(() => ({
    ...this.filters(),
    idSpace: this.idSpace() ?? '',
    page: this.page(),
  }))

  protected readonly resultado = this.reservationService.getReservationsPage(this.consulta)

  protected readonly reservations = computed<ReservationComplete[]>(() =>
    this.resultado.hasValue() ? this.resultado.value().content : [])
  protected readonly isLoading = this.resultado.isLoading
  protected readonly error = computed(() => {
    const e = this.resultado.error()
    return e ? mensajeDeError(e, 'No se pudieron cargar las reservas') : ''
  })

  protected readonly hayFiltros = computed(() => {
    const f = this.filters()
    return !!(f.text.trim() || f.status || f.date)
  })

  //Cualquier cambio de filtro u orden vuelve a la primera página
  protected setFilter<K extends keyof MyReservationsFilters>(key: K, value: MyReservationsFilters[K]): void {
    this.filters.update(f => ({ ...f, [key]: value }))
    this.page.set(0)
  }

  //Limpiar no toca el orden elegido
  protected clearFilters(): void {
    this.filters.update(f => ({ ...f, text: '', status: '', date: '' }))
    this.page.set(0)
  }

  protected onStatusChange(id: number, cambio: ReservationChange): void {
    this.resultado.update(pagina => pagina && {
      ...pagina,
      content: pagina.content.map(reservation =>
        reservation.id === id ? { ...reservation, ...cambio } : reservation
      )
    })
  }
}
