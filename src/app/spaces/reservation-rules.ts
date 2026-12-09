// Reglas de reserva de un espacio: duración mínima/máxima (en horas) y horario diario de apertura/cierre.
// Todas son opcionales (null = sin restricción). El back vuelve a validarlas, esto solo da feedback inmediato.

export const MAX_RESERVATION_HOURS = 23;

/** Reglas tal como las devuelve el back en el espacio. Los horarios son "HH:mm" en hora local. */
export interface ReservationRules {
  minReservationHours?: number | null;
  maxReservationHours?: number | null;
  openingTime?: string | null;
  closingTime?: string | null;
}

/** Reglas como las manejan los formularios de crear/editar espacio (horario vacío = ''). */
export interface ReservationRulesForm {
  minReservationHours: number | null;
  maxReservationHours: number | null;
  openingTime: string;
  closingTime: string;
}

export interface CapacityForm {
  minCapacity: number | null;
  maxCapacity: number | null;
}

export interface CapacityErrors {
  min: string | null;
  max: string | null;
}

export const EMPTY_RESERVATION_RULES_FORM: ReservationRulesForm = {
  minReservationHours: null,
  maxReservationHours: null,
  openingTime: '',
  closingTime: '',
};

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** "08:00:00" -> "08:00". Devuelve '' si no hay horario. */
export function normalizeTime(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : '';
}

/** "HH:mm" -> minutos desde medianoche (null si no hay horario válido). */
export function timeToMinutes(value: string | null | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function formatHours(hours: number): string {
  return `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
}

/** Precarga el formulario de edición con las reglas actuales del espacio. */
export function rulesFromSpace(space: ReservationRules | null | undefined): ReservationRulesForm {
  return {
    minReservationHours: toNumber(space?.minReservationHours),
    maxReservationHours: toNumber(space?.maxReservationHours),
    openingTime: normalizeTime(space?.openingTime),
    closingTime: normalizeTime(space?.closingTime),
  };
}

/** Convierte el formulario al cuerpo que espera el back: lo vacío se manda como null. */
export function rulesFormToPayload(form: ReservationRulesForm) {
  return {
    minReservationHours: toNumber(form.minReservationHours),
    maxReservationHours: toNumber(form.maxReservationHours),
    openingTime: form.openingTime || null,
    closingTime: form.closingTime || null,
  };
}

export interface ReservationRulesErrors {
  min: string | null;
  max: string | null;
  opening: string | null;
  closing: string | null;
}

/** Valida las reglas al crear/editar un espacio. Mismas reglas que el back (más el tope de 23 h del mínimo). */
export function reservationRulesErrors(form: ReservationRulesForm): ReservationRulesErrors {
  const errors: ReservationRulesErrors = { min: null, max: null, opening: null, closing: null };
  const min = toNumber(form.minReservationHours);
  const max = toNumber(form.maxReservationHours);

  if (min !== null) {
    if (!Number.isInteger(min) || min < 1) {
      errors.min = 'La duración mínima debe ser un número entero de al menos 1 hora';
    } else if (min > MAX_RESERVATION_HOURS) {
      errors.min = `La duración mínima no puede superar las ${MAX_RESERVATION_HOURS} horas`;
    }
  }

  if (max !== null) {
    if (!Number.isInteger(max) || max < 1) {
      errors.max = 'La duración máxima debe ser un número entero de al menos 1 hora';
    } else if (max > MAX_RESERVATION_HOURS) {
      errors.max = `La duración máxima no puede superar las ${MAX_RESERVATION_HOURS} horas`;
    } else if (min !== null && errors.min === null && max < min) {
      errors.max = 'La duración máxima no puede ser menor que la mínima';
    }
  }

  const opening = timeToMinutes(form.openingTime);
  const closing = timeToMinutes(form.closingTime);
  if (form.openingTime && !form.closingTime) {
    errors.closing = 'Indicá también el horario de cierre';
  } else if (!form.openingTime && form.closingTime) {
    errors.opening = 'Indicá también el horario de apertura';
  } else if (opening !== null && closing !== null) {
    if (opening >= closing) {
      errors.closing = 'El horario de cierre debe ser posterior al de apertura';
    } else if (min !== null && errors.min === null && closing - opening < min * 60) {
      errors.closing = 'El horario disponible es más corto que la duración mínima de reserva';
    }
  }

  return errors;
}

export function capacityErrors(form: CapacityForm): CapacityErrors {
  const errors: CapacityErrors = { min: null, max: null };
  const min = form.minCapacity;
  const max = form.maxCapacity;

  if (min !== null) {
    if (!Number.isInteger(min)) {
      errors.min = 'El mínimo de personas debe ser un número entero';
    } else if (min <= 0) {
      errors.min = 'El mínimo de personas debe ser mayor a 0';
    }
  }
  if (max !== null) {
    if (!Number.isInteger(max)) {
      errors.max = 'El aforo máximo debe ser un número entero';
    } else if (max <= 0) {
      errors.max = 'El aforo máximo debe ser mayor a 0';
    } else if (min !== null && errors.min === null && max < min) {
      errors.max = 'El mínimo de personas no puede superar el aforo máximo';
    }
  }

  return errors;
}

/** Formato de error que esperan los validate() de los formularios con signals. */
export function ruleFieldError(message: string | null) {
  return message ? { kind: 'regla-de-reserva', message } : null;
}

export function capacityFieldError(message: string | null) {
  return message ? { kind: 'capacidad-invalida', message } : null;
}

/** Error si la duración de la reserva no respeta el mínimo/máximo del espacio. */
export function durationRuleError(rules: ReservationRules | null | undefined, minutes: number): string | null {
  const min = toNumber(rules?.minReservationHours);
  const max = toNumber(rules?.maxReservationHours);
  if (min !== null && minutes < min * 60) {
    return `En este espacio la reserva debe durar al menos ${formatHours(min)}`;
  }
  if (max !== null && minutes > max * 60) {
    return `En este espacio la reserva no puede durar más de ${formatHours(max)}`;
  }
  return null;
}

/** Error si la reserva no empieza y termina el mismo día dentro del horario del espacio. */
export function scheduleRuleError(rules: ReservationRules | null | undefined, start: Date, end: Date): string | null {
  const opening = timeToMinutes(rules?.openingTime);
  const closing = timeToMinutes(rules?.closingTime);
  if (opening === null || closing === null) return null;

  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const endMinutes = end.getHours() * 60 + end.getMinutes();
  const sameDay = start.toDateString() === end.toDateString();
  if (!sameDay || startMinutes < opening || endMinutes > closing) {
    return `Este espacio solo se puede reservar entre las ${normalizeTime(rules?.openingTime)} y las ${normalizeTime(rules?.closingTime)}`;
  }
  return null;
}

/** Texto corto de la duración permitida ("2 a 12 horas"), o null si no hay límites. */
export function durationSummary(rules: ReservationRules | null | undefined): string | null {
  const min = toNumber(rules?.minReservationHours);
  const max = toNumber(rules?.maxReservationHours);
  if (min !== null && max !== null) return min === max ? formatHours(min) : `${min} a ${formatHours(max)}`;
  if (min !== null) return `mínimo ${formatHours(min)}`;
  if (max !== null) return `máximo ${formatHours(max)}`;
  return null;
}

/** Texto corto del horario permitido ("08:00 a 20:00"), o null si no hay horario. */
export function scheduleSummary(rules: ReservationRules | null | undefined): string | null {
  const opening = normalizeTime(rules?.openingTime);
  const closing = normalizeTime(rules?.closingTime);
  return opening && closing ? `${opening} a ${closing}` : null;
}