import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../environments/enviroment';

//Estado de la cuenta de Mercado Pago del usuario (GET /mercadopago/account). Nunca incluye tokens
export interface MercadoPagoAccountStatus {
    connected: boolean;
    mpUserId?: number;
    connectedAt?: string;
    expiresAt?: string | null;
    liveMode?: boolean;
}

//Conexión de la cuenta de Mercado Pago de los oferentes (OAuth). Los pagos de sus espacios se cobran en esa cuenta
@Service()
export class MercadoPago {
    private readonly http = inject(HttpClient)
    private readonly baseUrl = `${environment.apiUrl}/mercadopago`

    //Estado de la cuenta conectada. Se vuelve a pedir con reload()
    accountStatus() {
        return httpResource<MercadoPagoAccountStatus>(() => `${this.baseUrl}/account`)
    }

    //URL de Mercado Pago a la que hay que mandar al oferente para que autorice la conexión
    getAuthorizationUrl() {
        return this.http.get<{ url: string }>(`${this.baseUrl}/oauth/url`)
    }

    //Completa la conexión con el code y el state que Mercado Pago agregó a la URL de retorno
    completeConnection(code: string, state: string) {
        return this.http.post<MercadoPagoAccountStatus>(`${this.baseUrl}/oauth/callback`, { code, state })
    }

    disconnect() {
        return this.http.delete<void>(`${this.baseUrl}/account`)
    }
}
