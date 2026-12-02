export interface ClienteRating {
    idClientRating: number,
    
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
    createdAt: Date,
    lastUpdate: Date,
    active: boolean
}