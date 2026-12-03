import { ReservationComplete, ReservationForServicesSelected } from "./reservation.model"

export interface ServiceSpace{
    id: number,
    description: string,
    price: number,
    isActive: boolean,
    //Cantidad máxima por reserva (1 = no acumulable)
    maxQuantity?: number
}
export interface ServiceReg{
    description: string,
    price: number,
    maxQuantity?: number
}
//Servicio elegido al reservar: qué servicio y cuántas unidades
export interface SelectServiceInput{
    idService: number,
    quantity: number
}
export interface ServiceSpaceItemDTO{
    id?: number | null,
    description: string,
    price: number,
    isActive: boolean,
    idSpace: number,
    maxQuantity?: number
}
export interface ServiceSpaceUpdateDTO extends ServiceSpaceItemDTO{
    id: number
}

export interface ServiceSelected {
  id: number;
  priceAtReservation: number;
  descriptionFrozen: string;
  idReservation: number;
  idService?: number;
  quantity?: number;
}