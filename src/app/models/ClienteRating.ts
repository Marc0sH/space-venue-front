export interface ClienteRating {
    idClientRating: number,

    // idConsumer identifica al usuario calificado; idProvider identifica al oferente que publicó la calificación.
    idReservation: number,
    idConsumer: number,
    idProvider: number,
    
    rating: number,
    comment: string,
    createdAt: Date,
    lastUpdate: Date,
    active: boolean
}

export interface ClienteRatingNew {
    idReservation: number,
    idConsumer: number,
    idProvider: number,
    rating: number,
    comment: string,
}