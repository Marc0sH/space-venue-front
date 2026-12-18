import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { form, FormField, maxLength, min, minLength, required, validate } from '@angular/forms/signals';
import { NewSpace } from '../../models/space.model';
import { ServiceReg } from '../../models/service.model';
import { FormErrorMessage } from '../../common/form-error-message/form-error-message';
import { Spaceservice } from '../spaceservice';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { ServiceCreation } from '../Servicios/service-creation/service-creation';
import { catchError, concatMap, from, map, of, toArray } from 'rxjs';
import { Coordinates } from '../../models/location.model';
import { LocationPicker } from '../../common/location-picker/location-picker';
import { CANTIDAD_MAX_IMAGENES, ImagenSeleccionada, seleccionarImagenes } from '../space-images';
import { mensajeDeError } from '../../common/http-error';
import { hasChangedFrom } from '../../common/unsaved-changes';
import { UnsavedChangesDirective } from '../../common/unsaved-changes.directive';
import { ToastService } from '../../common/toast-service';
import { capacityErrors, capacityFieldError, EMPTY_RESERVATION_RULES_FORM, ReservationRulesForm, reservationRulesErrors, ruleFieldError, rulesFormToPayload } from '../reservation-rules';

// La ubicación queda vacía hasta que se marca en el mapa
type SpaceForm = Omit<NewSpace, 'location' | 'floor' | 'minCapacity' | 'maxCapacity' | keyof ReservationRulesForm>
  & ReservationRulesForm
  & { location: Coordinates | null; floor: number | null; minCapacity: number | null; maxCapacity: number | null }

const INITIAL_SPACE_FORM: SpaceForm = {
  location: null,
  floor: null,
  nameSpace: '',
  description: '',
  basePrice: 0,
  bufferTime: 0,
  minCapacity: null,
  maxCapacity: null,
  ...EMPTY_RESERVATION_RULES_FORM,
  services: [],
};

@Component({
  imports: [FormField, FormErrorMessage, RouterLink, ServiceCreation, LocationPicker, UnsavedChangesDirective],
  selector: 'app-space-creation',
  styleUrl: './space-creation.css',
  templateUrl: './space-creation.html',
})
export class SpaceCreation {
mostrarFormServicio = signal(false)

  model = signal<SpaceForm>({
    ...INITIAL_SPACE_FORM,
  });

  formSpaceCreation = form(this.model, (path) => {
    required(path.nameSpace, { message: 'El nombre del espacio es obligatorio' });
    minLength(path.nameSpace, 3, { message: 'El nombre del espacio no puede tener menos de 3 caracteres' });
    maxLength(path.nameSpace, 100, { message: 'El nombre del espacio no puede exceder los 100 caracteres' });
    required(path.description, { message: 'La descripcion es obligatoria' });
    maxLength(path.description, 250, { message: 'La descripcion excede el maximo de caracteres' });
    required(path.basePrice, { message: 'El precio por hora es obligatorio' });
    //Mismos mínimos que la edición y que el back (@Positive)
    min(path.basePrice, 1, { message: 'El precio por hora debe ser mayor a 0' });
    required(path.bufferTime, { message: 'El tiempo de receso es obligatorio' });
    min(path.bufferTime, 1, { message: 'El tiempo de receso debe ser mayor a 0' });
    //Reglas de reserva (opcionales): duración mínima/máxima y horario diario
    const reglas = () => reservationRulesErrors(this.model());
    validate(path.minReservationHours, () => ruleFieldError(reglas().min));
    validate(path.maxReservationHours, () => ruleFieldError(reglas().max));
    validate(path.openingTime, () => ruleFieldError(reglas().opening));
    validate(path.closingTime, () => ruleFieldError(reglas().closing));
    const capacidad = () => capacityErrors(this.model());
    validate(path.minCapacity, () => capacityFieldError(capacidad().min));
    validate(path.maxCapacity, () => capacityFieldError(capacidad().max));
    required(path.location, { message: 'Marcá la ubicación del espacio en el mapa' });
    validate(path.floor, (ctx) => ctx.value() === null || Number.isInteger(ctx.value())
      ? null
      : { kind: 'piso-invalido', message: 'El piso debe ser un número entero' });
  });


  private readonly toastService = inject(ToastService);
  private spaceService = inject(Spaceservice)
  private router = inject(Router)
  private readonly serviceCreation = viewChild(ServiceCreation);

  error = signal('');
  saving = signal(false);
  errorImagenes = signal<string>("")
  imagenes = signal<ImagenSeleccionada[]>([])
  // Si el espacio se creó pero fallaron imágenes, no se permite reenviar para no duplicarlo
  espacioCreado = signal<boolean>(false)
  private readonly savedModel = signal<SpaceForm | null>(null)
  private readonly pendingImages = signal(false)
  // true cuando el espacio y todas sus imágenes ya se guardaron: no queda nada sin guardar y se redirige
  readonly creacionCompleta = signal(false)

  hasUnsavedChanges(): boolean {
    if (this.creacionCompleta()) return false;
    const savedModel = this.savedModel();
    return hasChangedFrom(this.model(), savedModel ?? INITIAL_SPACE_FORM)
      || (savedModel === null && this.imagenes().length > 0)
      || this.pendingImages()
      || (this.serviceCreation()?.hasUnsavedChanges() ?? false);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => this.imagenes().forEach(i => URL.revokeObjectURL(i.preview)))
  }

  addServices(servicio: ServiceReg) {
    this.model.update((current) => ({
      ...current,
      services: [...current.services, servicio],
    }));
    this.error.set('');
  }

  removeService(index: number) {
    this.model.update((current) => ({
      ...current,
      services: current.services.filter((_, serviceIndex) => serviceIndex !== index),
    }));
    this.error.set('');
    this.mostrarFormServicio.set(false)
  }

  onImagenesSeleccionadas(event: Event) {
    const input = event.target as HTMLInputElement
    const archivos = Array.from(input.files ?? [])
    input.value = "" // Permite volver a elegir el mismo archivo

    const { agregadas, error } = seleccionarImagenes(archivos, CANTIDAD_MAX_IMAGENES - this.imagenes().length)
    this.errorImagenes.set(error)
    this.imagenes.update(lista => [...lista, ...agregadas])
  }

  quitarImagen(index: number) {
    URL.revokeObjectURL(this.imagenes()[index].preview)
    this.imagenes.update(lista => lista.filter((_, i) => i !== index))
  }

  onSubmit(event: Event) {
    event.preventDefault();
    const submittedModel = { ...this.model() };
    const { location, floor, minReservationHours, maxReservationHours, openingTime, closingTime, ...datos } = submittedModel;
    if (!location) return;
    const reglas = rulesFormToPayload({ minReservationHours, maxReservationHours, openingTime, closingTime });
    this.saving.set(true);

    this.spaceService.createSpace({ ...datos, ...(floor === null ? {} : { floor }), ...reglas, location }).subscribe({
      next: (res) => {
        this.error.set('');
        this.savedModel.set(submittedModel);
        this.pendingImages.set(this.imagenes().length > 0);
        this.subirImagenes(res.idSpace, this.imagenes());
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(mensajeDeError(e, 'No se pudo crear el espacio'));
        console.error('Error ' + e.status + ' al crear espacio:', e);
      },
    });
  }

  //Sube las imágenes de a una; si alguna falla se siguen subiendo las demás
  private subirImagenes(idSpace: number, imagenes: ImagenSeleccionada[]) {
    from(imagenes).pipe(
      concatMap(({ file }) => this.spaceService.uploadImage(idSpace, file).pipe(
        map(() => true),
        catchError(e => {
          console.error('Error al subir la imagen ' + file.name, e)
          return of(false)
        })
      )),
      toArray()
    ).subscribe(resultados => {
      this.saving.set(false)
      const fallidas = resultados.filter(ok => !ok).length
      this.pendingImages.set(fallidas > 0)

      if (fallidas === 0) {
        // Se marca antes de navegar para que el guard de cambios sin guardar no se interponga
        this.creacionCompleta.set(true)
        this.toastService.success('El espacio se creó correctamente. Un administrador tiene que activarlo antes de que aparezca publicado y se pueda reservar.')
        this.router.navigate(['/espacios'])
      } else {
        this.espacioCreado.set(true)
        this.error.set(`El espacio se creó, pero no se pudieron subir ${fallidas} de ${resultados.length} imágenes`)
      }
    })
  }
}