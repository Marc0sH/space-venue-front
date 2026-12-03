import { inject } from "@angular/core";
import { User } from "../user/user";

export interface UserComplete {
    idUser: number;
    idConsumer?: number;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    username: string;
    password: string;
    isActive: boolean;
    role: string;
}

export type CredentialRegister = Omit<UserComplete, 'idUser' | 'isActive' | 'role'>; //Lo que se manda al registrarse en la app

export interface consumerOwner{
    idConsumer: number,
    firstname: string,
    lastname: string
}

export interface LoginRequest{ //Representa los datos que se mandan del front para la autenticacion
    username: string;
    password: string;
}

//Roles del back (ERoles). Solo ADMIN y OFFERER pueden publicar y gestionar espacios
export type Rol = 'ROLE_ADMIN' | 'ROLE_CLIENT' | 'ROLE_OFFERER';

//Texto del rol para mostrar en la lista de usuarios y en la ficha
export function etiquetaRol(rol: string | undefined): string {
    switch (rol) {
        case 'ROLE_ADMIN': return 'Admin';
        case 'ROLE_OFFERER': return 'Oferente';
        default: return 'Cliente';
    }
}

export interface LoginResponse{ //Formato del DTO de respuesta que manda el backend
    token: string;
    tipo: string;
    rol: Rol;
    consumerId: number;
}

export interface UserProfileData {
    idConsumer: number;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    credentials: { username: string; isActive: boolean; rol: Rol; deactivationReason: DeactivationReason | null };
}

//Motivo por el que una cuenta está inactiva (EDeactivationReason en el back). null si está activa
export type DeactivationReason = 'USER_REQUEST' | 'ADMIN';

//Texto del estado de una cuenta para mostrar en la lista y en la ficha
export function etiquetaEstadoCuenta(c: UserProfileData['credentials'] | undefined): string {
    if (c?.isActive) return 'Activa';
    switch (c?.deactivationReason) {
        case 'USER_REQUEST': return 'Baja del usuario';
        case 'ADMIN': return 'Desactivada por el admin';
        default: return 'Desactivada'; //Cuentas desactivadas antes de que existiera el motivo
    }
}

export type UserUpdate = Omit<CredentialRegister, 'username' | 'password'>;

//Lo que pasaría al desactivar una cuenta o pasarla a cliente (GET /usuarios/{id}/impacto, AccountImpactDTO). No cambia nada
export type AccionImpacto = 'DESACTIVAR' | 'CAMBIAR_A_CLIENTE';
export interface ImpactoCuenta {
    espaciosOcultos: number;
    reservasACancelar: number;
    reservasPagadas: number;
    bloqueado: boolean;      //true si el back va a rechazar la operación
    motivoBloqueo: string | null;
}

//Filtros de /usuarios/byfields (ConsumerFilterDTO). null = no filtrar por ese campo
export interface ConsumerFilter {
    firstname: string | null;
    lastname: string | null;
    email: string | null;
    phone: string | null; //El back lo compara exacto, no parcial
    username: string | null;
}
