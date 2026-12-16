// Refleja ClientRatingDTO del back. El back solo devuelve calificaciones activas
// y asigna él mismo el cliente, el oferente y las fechas.
export interface ClienteRating {
    idClientRating: number,

    // idClient identifica al cliente calificado; idOfferer, al oferente que hizo la calificación.
    idReservation: number,
    idClient: number,
    clientName: string,
    idOfferer: number,
    offererName: string,

    score: number,
    privateComment: string | null,
    createdAt: string,
    updatedAt: string,
    // false = dada de baja. Solo el admin recibe calificaciones inactivas
    isActive: boolean
}

// Promedio y cantidad de calificaciones activas del cliente (no dependen de filtros ni de la página)
export interface ClienteRatingSummary {
    average: number | null,
    total: number
}

// Alta: el cliente y el oferente salen de la reserva y de la sesión, así que no se envían.
export interface ClienteRatingNew {
    score: number,
    privateComment: string,
}

// Modificación: el back exige el id de la calificación existente.
export interface ClienteRatingUpdate extends ClienteRatingNew {
    idClientRating: number,
}
