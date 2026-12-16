import { inject, Service, Signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/enviroment';
import { ClienteRating, ClienteRatingNew, ClienteRatingSummary, ClienteRatingUpdate } from '../../models/ClienteRating';
import { Page } from '../../models/page.model';
import type { CommentFilterOptions } from '../../spaces/comments/comment-filter/comment-filter';

// Filtros, orden y página tal como los espera el back (de a 5 calificaciones), igual que en los comentarios
function ratingParams(f: CommentFilterOptions, page: number) {
    const params: Record<string, string | number | boolean | string[]> = { page, size: 5 }
    if (f.score !== null) params['score'] = f.score
    // El estado solo lo tiene en cuenta el back para el admin (el oferente siempre ve las activas)
    if (f.status !== 'all') params['active'] = f.status === 'active'
    // Sin orden por puntaje queda el del back: las más nuevas primero
    if (f.scoreOrder !== 'none') params['sort'] = [`score,${f.scoreOrder}`, 'createdAt,desc']
    return params
}

@Service()
export class ClientRating {
    private baseUrl = environment.apiUrl + "/reservations";
    private http = inject(HttpClient);

    getRatingsForTarget(
        idClient: () => number | undefined,
        idOfferer: () => number | undefined,
        filters: Signal<CommentFilterOptions>,
        page: Signal<number>,
    ) {
        return httpResource<Page<ClienteRating>>(() =>
            idClient() != null && idOfferer() == null
                ? { url: `${this.baseUrl}/${idClient()}/ratings`, params: ratingParams(filters(), page()) }
                : idOfferer() != null && idClient() == null
                  ? { url: `${this.baseUrl}/offerer/${idOfferer()}/ratings`, params: ratingParams(filters(), page()) }
                  : undefined,
        );
    }

    getClientRatingSummary(idClient: () => number | undefined){
        return httpResource<ClienteRatingSummary>(() =>
            idClient() != null ? `${this.baseUrl}/${idClient()}/ratings/summary` : undefined
        );
    }

    getClientRatingByReservationId(idReservation: () => number | undefined) {
        return httpResource<ClienteRating>(() =>
            idReservation() != null ? `${this.baseUrl}/${idReservation()}/client-rating` : undefined
        );
    }

    postClientRating(ClientRatingNew: ClienteRatingNew, idReservation: number){         /// podria usar el idReservation de ClientRatingNew, pero lo paso aparte para que quede mas claro
        return this.http.post<ClienteRating>(`${this.baseUrl}/${idReservation}/client-rating`, ClientRatingNew);
    }

    putClientRating(ClientRating: ClienteRatingUpdate, idReservation: number){         /// igual que antes, podria usar el idReservation de ClientRatingNew, pero lo paso aparte para que quede mas claro
        return this.http.put<ClienteRating>(`${this.baseUrl}/${idReservation}/client-rating`, ClientRating);
    }

    // Baja lógica: la usa el oferente autor ("Dar de baja") y el admin ("Desactivar")
    deleteClientRating(idClientRating: number){ 
        return this.http.delete<{ mensaje: string }>(`${this.baseUrl}/client-rating/${idClientRating}`);
    }

    // Solo admin: vuelve a activar una calificación dada de baja
    activateClientRating(idClientRating: number){
        return this.http.put<{ mensaje: string }>(`${this.baseUrl}/client-rating/${idClientRating}/activate`, null);
    }
}
