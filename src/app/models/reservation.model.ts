import { SelectServiceInput, ServiceSpace } from "./service.model";
import { Space } from "./space.model";
import { UserComplete } from "./user.model";

export interface ReservationComplete {
    id: number,
    title: string,
    description: string,
    fromDate: string,
    untilDate: string,
    finalPrice: number,
    status: string,
    //Por qué se canceló (ECancellationReason en el back). Solo si status es CANCELLED; null en las canceladas antes de existir el campo
    cancellationReason?: CancellationReason | null,
    createdAt: Date,
    //Resultado de la política de cancelación, guardado al cancelar una reserva pagada. null en el resto
    refundPercentage?: number | null,
    refundAmount?: number | null,
    //true si tiene un pago aprobado (lo calcula el back al leer la reserva)
    paid?: boolean | null,
    //true mientras el reintegro al cliente no se haya hecho en Mercado Pago (se reintenta solo)
    refundPending?: boolean | null,
    //Hasta cuándo puede pagar el cliente una reserva PENDING_PAYMENT (hora argentina). null en los demás estados
    paymentDeadline?: string | null,
    isActive: boolean,
    consumer: UserComplete,
    space: Space,
    servicesSelected: ServiceSpace[]
}

export type CancellationReason = 'CLIENT' | 'OWNER' | 'EXPIRED' | 'PAYMENT_REJECTED' | 'PAYMENT_EXPIRED' | 'PLATFORM';

//Texto del estado de una reserva; en las canceladas incluye el motivo
export function etiquetaEstadoReserva(r: Pick<ReservationComplete, 'status' | 'cancellationReason' | 'paid'> | undefined): string {
    switch (r?.status) {
        //Desde la integración con Mercado Pago, CONFIRMED significa pagada
        case 'CONFIRMED': return 'Confirmada';
        case 'PENDING_PAYMENT': return 'Esperando el pago';
        case 'REJECTED': return 'Rechazada';
        case 'TENTATIVE': return 'En espera de validación';
        case 'COMPLETED': return 'Completada';
        case 'IN_PROGRESS': return 'En curso';
        case 'CANCELLED':
            switch (r.cancellationReason) {
                case 'CLIENT': return 'Cancelada por el cliente';
                case 'OWNER': return 'Cancelada por el dueño';
                case 'EXPIRED': return 'Cancelada: no se confirmó a tiempo';
                case 'PAYMENT_REJECTED': return 'Cancelada: pago rechazado';
                case 'PAYMENT_EXPIRED': return 'Cancelada: no se pagó a tiempo';
                case 'PLATFORM': return 'Cancelada por la plataforma';
                default: return 'Cancelada'; //Canceladas antes de que existiera el motivo
            }
        default: return '';
    }
}

//Lo que cambia en una reserva al aceptarla, rechazarla o cancelarla (lo emite reservation-card)
export type ReservationChange = Pick<ReservationComplete, 'status'> & Partial<Pick<ReservationComplete,
    'cancellationReason' | 'refundPercentage' | 'refundAmount' | 'refundPending' | 'paymentDeadline'>>;

export interface NewReservation extends Omit<ReservationComplete,
    'id' | 'consumer' | 'space' | 'servicesSelected' | 'cancellationReason'
    | 'refundPercentage' | 'refundAmount' | 'refundPending' | 'paid' | 'paymentDeadline'> {
  idConsumer: number;
  idSpace: number;
}

export function VoidNewReservation(idSpace : number, idConsumer: number) {
    return {
        title: "",
        description: "",
        fromDate: new Date().toString(),
        untilDate: new Date().toString(),
        finalPrice: 0,
        status: "TENTATIVE",
        createdAt: new Date(),
        isActive: false,
        idConsumer: idConsumer,
        idSpace: idSpace
    }
}

export type ReservationFormModel = Omit<NewReservation, 'fromDate' | 'untilDate'> & {
  fromDate: string;
  durationHours: number;
  durationMinutes: number;
  servicesSelected: SelectServiceInput[];
};

export type ReservationForServicesSelected = Omit<ReservationComplete, 'servicesSelected'>

//Reserva reducida que devuelve /reservations/space/{id}/calendar.
//id, title y consumerName vienen en null si el usuario no es el dueño, admin o el cliente de esa reserva.
export interface ReservationCalendarEntry {
    id: number | null,
    fromDate: string,
    untilDate: string,
    status: 'TENTATIVE' | 'PENDING_PAYMENT' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED',
    title: string | null,
    consumerName: string | null
}
export interface OwnerReservationFilters {
    idSpace: string,
    status: string,
    title: string,
    date: string
}
//Consulta paginada de "Mis reservas" o de las reservas de un espacio (idSpace vacío = las del usuario logueado)
export interface ReservationListQuery {
    idSpace: string,
    status: string,
    date: string,
    text: string,
    sort: string,
    page: number
}
