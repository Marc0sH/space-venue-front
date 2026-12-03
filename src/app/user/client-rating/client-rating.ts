import { inject, Service } from '@angular/core';
import { Session } from '../../auth/session/session';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/enviroment';
import { ClienteRating, ClienteRatingNew, ClienteRatingUpdate } from '../../models/ClienteRating';

@Service()
export class ClientRating {
    private baseUrl = environment.apiUrl + "/reservations";
    private http = inject(HttpClient);
    private sessionService = inject(Session);



    getClientRatingByClientId(idClient: () => number | undefined){
        // El getter mantiene la URL reactiva: al cambiar el input se vuelve a pedir el recurso.
        return httpResource<ClienteRating[]>(() =>
            idClient() != null ? `${this.baseUrl}/${idClient()}/ratings` : undefined
        );
    }

    getClientRatingByReservationId(idReservation: number){
        return httpResource<ClienteRating>(() => `${this.baseUrl}/${idReservation}/client-rating`);
    }

    postClientRating(ClientRatingNew: ClienteRatingNew, idReservation: number){         /// podria usar el idReservation de ClientRatingNew, pero lo paso aparte para que quede mas claro
        return this.http.post<ClienteRating>(`${this.baseUrl}/${idReservation}/client-rating`, ClientRatingNew);
    }

    putClientRating(ClientRating: ClienteRatingUpdate, idReservation: number){         /// igual que antes, podria usar el idReservation de ClientRatingNew, pero lo paso aparte para que quede mas claro
        return this.http.put<ClienteRating>(`${this.baseUrl}/${idReservation}/client-rating`, ClientRating);
    }

    deleteClientRating(idClientRating: number){ 
        return this.http.delete<{ mensaje: string }>(`${this.baseUrl}/client-rating/${idClientRating}`);
    }    
}
