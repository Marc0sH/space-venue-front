import { inject, Service } from '@angular/core';
import { environment } from '../../environments/enviroment';
import { HttpClient, httpResource } from '@angular/common/http';
import { AccionImpacto, ConsumerFilter, ImpactoCuenta, Rol, UserProfileData, UserUpdate } from '../models/user.model';
import { Session } from '../auth/session/session';
import { Page } from '../models/page.model';

@Service()
export class User {
    private baseUrl = environment.apiUrl + "/usuarios";
    private baseUrlSingular = environment.apiUrl + "/usuario"

    private http = inject(HttpClient);
    private sessionService = inject(Session);

    getUserById(id: number){
        return this.http.get(`${this.baseUrl}/${id}`);
    }

    getLoggedProfile(){
        return this.getProfile(() => this.sessionService.session()?.consumerId);
    }

    //Perfil de cualquier usuario. El back solo lo permite si es el propio o si el que pide es ADMIN
    getProfile(id: () => number | undefined){
        return httpResource<UserProfileData>(() => id() != null ? `${this.baseUrl}/${id()}` : undefined);
    }

    //Solo ADMIN: busca cuentas filtrando en el back, de a 15. Se vuelve a pedir cada vez que cambia el filtro, el estado o la página.
    //estado: 'Todos', 'Activos', 'Inactivos' o un motivo de baja (USER_REQUEST, ADMIN)
    searchUsers(filtro: () => ConsumerFilter, estado: () => string, page: () => number){
        return httpResource<Page<UserProfileData>>(() => {
            const params: Record<string, string | number | boolean> = { page: page(), size: 15 };
            const e = estado();
            if (e === 'Activos') params['active'] = true;
            else if (e !== 'Todos') {
                params['active'] = false;
                if (e !== 'Inactivos') params['reason'] = e;
            }
            return { url: `${this.baseUrl}/byfields`, method: 'POST', body: filtro(), params };
        });
    }

    setUserStatus(id: number, active: boolean) {
        return this.http.put<{ message: string }>(`${this.baseUrl}/${id}/status`, null, { params: { active } });
    }

    //Solo ADMIN: pasa a un usuario de cliente a oferente (puede publicar espacios) o al revés
    getImpacto(id: number, accion: AccionImpacto) {
        return this.http.get<ImpactoCuenta>(`${this.baseUrl}/${id}/impacto`, { params: { accion } });
    }

    setUserRol(id: number, rol: Rol) {
        return this.http.put<{ mensaje: string }>(`${this.baseUrl}/${id}/rol`, null, { params: { rol } });
    }

    deleteLoggedUser() {
        return this.http.delete<{ message: string }>(`${this.baseUrlSingular}`);
    }

    updateLoggedUser(data: UserUpdate){
        return this.http.put<{ message: string }>(`${environment.apiUrl}/usuario`, data);
    }


}
