import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Reservation } from '../reservation';
import { Session } from '../../auth/session/session';
import { ReservationFormModel, VoidNewReservation } from '../../models/reservation.model';
import { SelectServiceInput, ServiceSpace } from '../../models/service.model';
import { form, FormField, max, min, required, validate } from '@angular/forms/signals';
import { Space } from '../../models/space.model';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { FormErrorMessage } from '../../common/form-error-message/form-error-message';
import { Spaceservice } from '../../spaces/spaceservice';
import { mensajeDeError } from '../../common/http-error';
import { hasChangedFrom } from '../../common/unsaved-changes';
import { ToastService } from '../../common/toast-service';
import { durationRuleError, durationSummary, formatHours, ruleFieldError, scheduleRuleError, scheduleSummary } from '../../spaces/reservation-rules';

const MIN_DURATION_MINUTES = 10;
const INITIAL_RESERVATION_FIELDS = {
  title: '',
  description: '',
  fromDate: '',
  durationHours: 1,
  durationMinutes: 0,
  servicesSelected: [] as SelectServiceInput[],
};

@Component({
  imports: [FormField, CurrencyPipe, DatePipe, FormErrorMessage],
  selector: 'app-reservation-create',
  styleUrl: './reservation-create.css',
  templateUrl: './reservation-create.html',
})
export class ReservationCreate {
  private readonly toastService = inject(ToastService);
  private session = inject(Session);
  private reservationService = inject(Reservation);
  private spaceService = inject(Spaceservice)
  private router = inject(Router)

  idSpace = input.required<string>() 
  readonly initialDate = input<string | null>(null);
  spaceToReserve = this.spaceService.getById(this.idSpace)

  model = signal<ReservationFormModel>({
    ...VoidNewReservation(-1, this.session.session()?.consumerId ?? -1),
    fromDate: '',
    durationHours: 1,
    durationMinutes: 0,
    servicesSelected: []
  })

  // Se mantienen separadas para permitir que el usuario elija la fecha desde el calendario
  // sin borrar una hora escrita previamente ni exigir que ambos campos estén definidos al mismo tiempo.
  readonly reservationDate = signal('');
  readonly reservationTime = signal('');

  // El calendario comunica la fecha seleccionada a este formulario mediante esta acción pública.
  selectDateFromCalendar(date: string): void {
    this.reservationDate.set(date);
    this.updateStartDateTime();
  }

  // Actualiza únicamente la parte de fecha seleccionada desde el campo de tipo date.
  updateReservationDate(date: string): void {
    this.reservationDate.set(date);
    this.updateStartDateTime();
  }

  // Actualiza únicamente la parte horaria sin modificar la duración configurada.
  updateReservationTime(time: string): void {
    this.reservationTime.set(time);
    this.updateStartDateTime();
  }

  // fromDate usa el formato datetime-local; se completa solo cuando existen fecha y hora válidas.
  private updateStartDateTime(): void {
    const date = this.reservationDate();
    const time = this.reservationTime();
    this.model.update(reservation => ({
      ...reservation,
      fromDate: date && time ? `${date}T${time}` : '',
    }));
  }

  /** Servicios activos del espacio, que son los que se pueden contratar. */
  activeServices = computed(() =>
    (this.spaceToReserve.value()?.services ?? []).filter(service => service.isActive)
  );

  /** Duración total del evento en minutos (0 si los campos no son válidos). */
  durationInMinutes = computed(() => {
    const { durationHours, durationMinutes } = this.model();
    const hours = Number(durationHours);
    const minutes = Number(durationMinutes);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
      return 0;
    }
    return hours * 60 + minutes;
  });

  /** Fecha de fin calculada a partir de la fecha de inicio y la duración. */
  untilDate = computed<Date | null>(() => {
    const { fromDate } = this.model();
    const start = new Date(fromDate).getTime();
    const duration = this.durationInMinutes();
    if (!fromDate || !Number.isFinite(start) || duration <= 0) {
      return null;
    }
    return new Date(start + duration * 60 * 1000);
  });

  /** Condiciones del espacio para mostrar arriba del formulario (null si no tiene reglas). */
  rulesNote = computed(() => {
    const space = this.spaceToReserve.value();
    const duration = durationSummary(space);
    const schedule = scheduleSummary(space);
    return duration || schedule ? { duration, schedule } : null;
  });

  /** Ayuda de la duración: usa los límites del espacio cuando los tiene. */
  durationHelp = computed(() => {
    const space = this.spaceToReserve.value();
    const min = space?.minReservationHours ?? null;
    const max = space?.maxReservationHours ?? null;
    const minText = min !== null ? formatHours(min) : `${MIN_DURATION_MINUTES} minutos`;
    const maxText = max !== null ? formatHours(max) : '23 h 59 min';
    return `La duración mínima es de ${minText} y la máxima de ${maxText}.`;
  });

  constructor() {
    effect(() => {
      const space = this.spaceToReserve.value();
      this.model.update(reservation => ({
        ...reservation,
        idSpace: space?.idSpace ?? -1
      }));
    });
    effect(() => {
      const date = this.initialDate();
      if (date) {
        // Reutiliza el mismo camino del calendario y conserva hora y duración actuales.
        this.selectDateFromCalendar(date);
      }
    });
  } 

  formReservation = form(this.model, (path) => {
    required(path.title, {message: 'El título es obligatorio'})
    required(path.description, {message: 'La descripción es obligatoria'})
    required(path.fromDate, {message: 'La fecha y hora de inicio son obligatorias'})
    required(path.durationHours, {message: 'Las horas de duración son obligatorias'})
    required(path.durationMinutes, {message: 'Los minutos de duración son obligatorios'})
    
    validate(path.title, (ctx) => 
      ctx.value() && ctx.value().trim() !== '' 
    ? null 
    : {kind: 'campo vacio', message: 'El título no puede estar vacío'})

    validate(path.description, (ctx) => 
      ctx.value() && ctx.value().trim() !== '' 
    ? null 
    : {kind: 'campo vacio', message: 'La descripción no puede estar vacía'})

    const paseHoras = 1000 * 60 * 60; // 1 hora en milisegundos
    validate(path.fromDate, (ctx) => {
      const fromDate = new Date(ctx.value());
      const now = new Date();
      const diffInHours = (fromDate.getTime() - now.getTime()) / paseHoras;
      return ctx.value() && diffInHours >= (this.spaceToReserve.value()?.bufferTime ?? 60) / 60
      ? null 
      : {kind: 'fecha invalida', message: 'La fecha de inicio choca con el tiempo en que el dueño necesita preparar el espacio'}
    })

    const anticipacionMinimaMs = (2 * 60 + 15) * 60 * 1000; //Anticipacion minima en ms igual a 2 horas y 15 minutos
    validate(path.fromDate, (ctx) =>
      !ctx.value() || new Date(ctx.value()).getTime() - Date.now() >= anticipacionMinimaMs
    ? null
    : {kind: 'fecha invalida', message: 'La reserva tiene que empezar al menos 2 h 15 min después de ahora, para que el dueño pueda aceptarla y haya tiempo de pagarla'})

    validate(path.fromDate, (ctx) =>
      ctx.value() && new Date(ctx.value()) >= new Date()
    ? null 
    : {kind: 'fecha invalida', message: 'La fecha de inicio debe ser igual o posterior a la fecha actual'})

    min(path.durationHours, 0, {message: 'Las horas no pueden ser negativas'})
    max(path.durationHours, 23, {message: 'El evento no puede durar 24 horas o más'})
    validate(path.durationHours, (ctx) =>
      Number.isInteger(Number(ctx.value()))
    ? null
    : {kind: 'duracion invalida', message: 'Las horas deben ser un número entero'})

    min(path.durationMinutes, 0, {message: 'Los minutos no pueden ser negativos'})
    max(path.durationMinutes, 59, {message: 'Los minutos deben estar entre 0 y 59'})
    validate(path.durationMinutes, (ctx) =>
      Number.isInteger(Number(ctx.value()))
    ? null
    : {kind: 'duracion invalida', message: 'Los minutos deben ser un número entero'})

    validate(path.durationMinutes, () => 
      this.durationInMinutes() >= MIN_DURATION_MINUTES
    ? null
    : {kind: 'duracion invalida', message: `La duración mínima del evento es de ${MIN_DURATION_MINUTES} minutos`})

    // Reglas del espacio (el back las vuelve a validar): duración y horario diario
    validate(path.durationMinutes, () => {
      const minutes = this.durationInMinutes()
      return minutes >= MIN_DURATION_MINUTES
        ? ruleFieldError(durationRuleError(this.spaceToReserve.value(), minutes))
        : null
    })

    validate(path.fromDate, () => {
      const start = new Date(this.model().fromDate)
      const end = this.untilDate()
      if (!end || Number.isNaN(start.getTime())) return null
      return ruleFieldError(scheduleRuleError(this.spaceToReserve.value(), start, end))
    })
  })

  error = signal<string>("")
  private readonly savedModel = signal({ ...INITIAL_RESERVATION_FIELDS })

  hasUnsavedChanges(): boolean {
    const { title, description, fromDate, durationHours, durationMinutes, servicesSelected } = this.model();
    return hasChangedFrom(
      { title, description, fromDate, durationHours, durationMinutes, servicesSelected },
      this.savedModel(),
    );
  }

  finalPrice = computed(() => {
    const space = this.spaceToReserve.value();
    const { servicesSelected } = this.model();

    if (!space || !this.untilDate()) {
      return 0;
    }

    const hours = this.durationInMinutes() / 60;

    // Cada servicio suma precio unitario × cantidad elegida
    const servicesTotal = servicesSelected.reduce((total, selection) => {
      const service = space.services.find(s => s.id === selection.idService && s.isActive);
      return service ? total + service.price * selection.quantity : total;
    }, 0);

    return space.basePrice * hours + servicesTotal;
  });

  /** Unidades elegidas de un servicio (0 si no está elegido). */
  quantityOf(serviceId: number): number {
    return this.model().servicesSelected.find(s => s.idService === serviceId)?.quantity ?? 0;
  }

  /** Máximo por reserva de un servicio (1 = no acumulable). */
  maxOf(service: ServiceSpace): number {
    return service.maxQuantity ?? 1;
  }

  private setQuantity(service: ServiceSpace, quantity: number): void {
    const q = Math.max(0, Math.min(quantity, this.maxOf(service)));
    this.model.update(reservation => {
      const rest = reservation.servicesSelected.filter(s => s.idService !== service.id);
      return { ...reservation, servicesSelected: q > 0 ? [...rest, { idService: service.id, quantity: q }] : rest };
    });
  }

  /** Servicios no acumulables: agrega o quita. */
  toggleService(service: ServiceSpace): void {
    this.setQuantity(service, this.quantityOf(service.id) > 0 ? 0 : 1);
  }

  /** Servicios acumulables: suma o resta unidades dentro del máximo. */
  changeQuantity(service: ServiceSpace, delta: number): void {
    this.setQuantity(service, this.quantityOf(service.id) + delta);
  }

  onSubmit(event: Event){
    event.preventDefault()
    const submittedModel = { ...this.model() };

    if (!this.session.session()) {
      const e = "Necesita iniciar sesión para reservar un espacio"
      this.error.set(e)
      console.error(e)
      return;
    }

    // servicesSelected no se manda al crear: se registran después con insertServicesSelected
    const { durationHours, durationMinutes, servicesSelected, ...reservation } = submittedModel;
    const untilDate = this.untilDate();

    if (!untilDate) {
      this.error.set("La fecha de inicio y la duración del evento no son válidas");
      return;
    }

    this.reservationService.createReservation({
      ...reservation,
      fromDate: this.reservationService.localDateTimeWithSeconds(reservation.fromDate),
      untilDate: this.toLocalDateTime(untilDate),
      finalPrice: this.finalPrice()
    }).subscribe({
      next: response => {
        console.log("La reserva fue creada con éxito: " + response);
        const { title, description, fromDate } = submittedModel;
        this.savedModel.set({
          title,
          description,
          fromDate,
          durationHours: submittedModel.durationHours,
          durationMinutes: submittedModel.durationMinutes,
          servicesSelected,
        });

        // Se redirige al detalle de la reserva recién creada una vez guardados los servicios,
        // para que el detalle ya los muestre. Si fallan, igual se redirige pq la reserva ya existe
        const irAlDetalle = () => {
          this.toastService.success('La reserva se creó correctamente. Queda pendiente hasta que el dueño del espacio la apruebe; te vamos a avisar cuando responda.')
          this.router.navigate(['/reservas', response.id])
        }

        if (servicesSelected.length === 0) {
          irAlDetalle();
          return;
        }

        this.reservationService.insertServicesSelected(response.id, servicesSelected).subscribe({
          next: (res) => {
            console.log("Los servicios se ingresaron con éxito");
            irAlDetalle();
          },
          error: (e) => {
            console.error("Hubo un error: " + e);
            irAlDetalle();
          }
        })
      },
      error: (error) => {
        const e = mensajeDeError(error, 'No se pudo crear la reserva')
        this.error.set(e)
        console.error(e);
      }
    });
  }

  /** Formatea una fecha como 'yyyy-MM-ddTHH:mm:ss' en hora local (lo que espera el backend). */
  private toLocalDateTime(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
      + `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }
}