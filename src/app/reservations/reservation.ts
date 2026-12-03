import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service, Signal } from '@angular/core';
import { NewReservation, OwnerReservationFilters, ReservationCalendarEntry, ReservationComplete } from '../models/reservation.model';
import { environment } from '../../environments/enviroment';
import { SelectServiceInput, ServiceSelected, ServiceSpace } from '../models/service.model';
import { CancellationRefund } from '../models/cancellation-refund.model';

@Service()
export class Reservation {
    private readonly http = inject(HttpClient)

    localDateTimeWithSeconds(value: string): string {
        return value.length === 16 ? `${value}:00` : value;
    }

    createReservation(reservation: NewReservation) {
        return this.http.post<ReservationComplete>(
            `${environment.apiUrl}/reservations`,
            reservation
        );
    }

    insertServicesSelected(idReservation : number, services : SelectServiceInput[]){
        return this.http.post<ServiceSelected[]>(
            `${environment.apiUrl}/servicesselected/insert/list/${idReservation}`,
            services
        );
    }

    getReservationsOfLoggedUser(){
        return this.http.get<ReservationComplete[]>(`${environment.apiUrl}/reservations/me`)
    }

    getReservationsOfAnSpace(idSpace : string){
        return this.http.get<ReservationComplete[]>(`${environment.apiUrl}/reservations/space/${idSpace}`)
    }

    //Reservas pendientes y confirmadas de un espacio entre dos fechas (yyyy-MM-dd, ambas inclusive).
    //Devuelve undefined en la request (no pide nada) mientras range() sea null.
    getCalendarOfSpace(idSpace : Signal<string>, range : Signal<{ from: string, to: string } | null>){
        return httpResource<ReservationCalendarEntry[]>(() => {
            const r = range();
            if (!r) return undefined;
            return {
                url: `${environment.apiUrl}/reservations/space/${idSpace()}/calendar`,
                params: { from: r.from, to: r.to }
            };
        }, { defaultValue: [] });
    }

    getReservation(idReservation : Signal<string>){
        return httpResource<ReservationComplete>(() => `${environment.apiUrl}/reservations/${idReservation()}`)
    }
    
    getServicesSelected(idReservation : Signal<string>){
        return httpResource<ServiceSelected[]>(() => `${environment.apiUrl}/servicesselected/reservation/${idReservation()}`)
    }

    rejectReservation(id: string) {
        return this.http.put<void>(
            `${environment.apiUrl}/reservations/reject/${id}`,
            id
        );
    }

    //El dueño acepta: la reserva pasa a PENDING_PAYMENT con plazo de pago. Devuelve la reserva actualizada
    confirmReservation(idReservation : string){
        return this.http.put<ReservationComplete>(`${environment.apiUrl}/reservations/confirm/${idReservation}`, idReservation)
    }
    
    cancelReservation(idReservation : string){
        return this.http.put<ReservationComplete>(`${environment.apiUrl}/reservations/cancel/${idReservation}`, idReservation)
    }

    //Lo que le correspondería al cliente si quien consulta cancelara la reserva ahora (no modifica nada)
    getCancellationPreview(idReservation : string){
        return this.http.get<CancellationRefund>(`${environment.apiUrl}/reservations/${idReservation}/cancellation-preview`)
    }

    //Crea el pago en Mercado Pago y devuelve la URL a la que hay que mandar al cliente.
    //Solo para reservas PENDING_PAYMENT dentro del plazo de pago
    checkout(idReservation : number){
        return this.http.post<{ initPoint: string }>(`${environment.apiUrl}/reservations/${idReservation}/checkout`, null)
    }

    getOwnerReservations(filters: Signal<OwnerReservationFilters>) {
    return httpResource<ReservationComplete[]>(() => {
        const f = filters();
        const params: Record<string, string> = {};
        if (f.idSpace) params['idSpace'] = f.idSpace;
        if (f.status) params['status'] = f.status;
        if (f.title.trim()) params['title'] = f.title.trim();
        if (f.date) params['date'] = f.date;
        return { url: `${environment.apiUrl}/reservations/owner`, params };
    }, { defaultValue: [] });
}
}