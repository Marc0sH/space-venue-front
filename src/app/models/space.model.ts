import { inject } from "@angular/core"
import { Coordinates, Location, NearbyFilter } from "./location.model"
import { ServiceReg, ServiceSpace } from "./service.model"
import { consumerOwner } from "./user.model"
import { Comment } from "../spaces/comments/comment"

export interface Space{
    idSpace: number,
    consumerOwner: consumerOwner,
    location: Location,
    floor?: number | null,

    nameSpace: string,
    description: string,
    basePrice: number,
    minCapacity?: number | null,
    maxCapacity?: number | null,
    publicationDate: Date,
    bufferTime: number,
    //Reglas de reserva opcionales (null = sin restricción). Los horarios son "HH:mm" en hora local
    minReservationHours?: number | null,
    maxReservationHours?: number | null,
    openingTime?: string | null,
    closingTime?: string | null,
    isActive: boolean,
    rating: number,
    commentCount: number,
    //true si el dueño lo eliminó (soft delete); el admin lo sigue viendo pero no puede reactivarlo
    deletedByOwner: boolean,
    //Por qué está inactivo (ESpaceDeactivationReason en el back). null si está activo
    deactivationReason: SpaceDeactivationReason | null,
    //false si el dueño está dado de baja, ya no es oferente o no tiene su cuenta de Mercado Pago conectada:
    //el espacio queda oculto y no se puede reservar aunque isActive sea true
    ownerAvailable: boolean,
    services: ServiceSpace[]
}

//Filtro por nombre, rango de precio y calificación mínima de la lista de espacios; los campos vacíos no filtran
export interface SpaceSearch {
    nombre: string,
    precioMin: number | null,
    precioMax: number | null,
    calificacionMin: number | null,
    capacity: number | null
}

export function capacitySummary(space: Pick<Space, 'minCapacity' | 'maxCapacity'>): string | null {
    const { minCapacity, maxCapacity } = space;
    if (minCapacity != null && maxCapacity != null) return `${minCapacity}–${maxCapacity} personas`;
    if (minCapacity != null) return `Mínimo ${minCapacity} personas`;
    if (maxCapacity != null) return `Aforo máximo ${maxCapacity} personas`;
    return null;
}

//Consulta completa del listado de espacios: filtros, cercanía, orden y página
export interface SpaceQuery {
    busqueda: SpaceSearch,
    cercania: NearbyFilter | null,
    orden: string,
    page: number
}

export type SpaceDeactivationReason = 'OWNER_DELETED' | 'OWNER_PAUSED' | 'ADMIN' | 'PENDING_APPROVAL';

//Texto del estado de un espacio para mostrar en la tabla del admin y en las tarjetas
export function etiquetaEstadoEspacio(s: Pick<Space, 'isActive' | 'deactivationReason' | 'ownerAvailable'>): string {
    if (s.isActive) return s.ownerAvailable === false ? 'Oculto: dueño no disponible o sin Mercado Pago' : 'Activo';
    switch (s.deactivationReason) {
        case 'OWNER_DELETED': return 'Eliminado por el dueño';
        case 'OWNER_PAUSED': return 'Pausado'
        case 'ADMIN': return 'Desactivado por el admin';
        case 'PENDING_APPROVAL': return 'Pendiente de aprobación';
        default: return 'Inactivo'; //Espacios desactivados antes de que existiera el motivo
    }
}

export type NewSpace = Omit<
    Space,
    'idSpace' | 'consumerOwner' | 'publicationDate' | 'isActive' | 'deletedByOwner' | 'deactivationReason' | 'ownerAvailable' | 'location' | 'services' | 'rating' | 'commentCount'
> & {
    location: Coordinates
    services: ServiceReg[]
}

// Al editar no se mandan los servicios: tienen sus propias rutas en el back
export type SpaceUpdate = Omit<NewSpace, 'services'>