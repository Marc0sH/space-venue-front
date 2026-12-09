import { Component, output, signal } from '@angular/core';
import { ServiceReg } from '../../../models/service.model';
import { form, FormField, maxLength, min, required, validate } from '@angular/forms/signals';
import { FormErrorMessage } from '../../../common/form-error-message/form-error-message';

// Datos del formulario. "accumulable" + "maxQuantity" se convierten en el maxQuantity que recibe el back
interface ServiceDraft {
  description: string;
  price: number;
  accumulable: boolean;
  maxQuantity: number;
}

const EMPTY_DRAFT: ServiceDraft = { description: '', price: 0, accumulable: false, maxQuantity: 2 };

@Component({
  imports: [FormField, FormErrorMessage],
  selector: 'app-service-creation',
  styleUrl: './service-creation.css',
  templateUrl: './service-creation.html',
})
export class ServiceCreation {
  serviceModel = signal<ServiceDraft>({ ...EMPTY_DRAFT })
  serviceForm = form(this.serviceModel, (path) => {
    required(path.description, {message: 'La descripción es obligatoria'})
    // La columna description de space_service_items es varchar(255).
    maxLength(path.description, 255, {message: 'La descripción no puede superar los 255 caracteres'})
    required(path.price, {message: 'El precio es obligatorio'})
    min(path.price, 0, {message: 'El precio no puede ser negativo'})
    validate(path.maxQuantity, (ctx) => {
      if (!this.serviceModel().accumulable) return null;
      const value = Number(ctx.value());
      return Number.isInteger(value) && value >= 2 && value <= 99
        ? null
        : {kind: 'maximo invalido', message: 'El máximo debe ser un entero entre 2 y 99'}
    })
  })

  dataEntry = output<ServiceReg>()

  hasUnsavedChanges(): boolean {
    return this.serviceModel().description.trim() !== '' || this.serviceModel().price !== 0 || this.serviceModel().accumulable;
  }

  updateDescription(value: string){
    this.serviceModel.update((current) => ({
      ...current, description: value
    }))
  }
  
  updatePrice(value: number){
    this.serviceModel.update((current) => ({
      ...current, price: Number(value) || 0
    }))
  }

  showErrors = signal(false)

  addService(){
    this.showErrors.set(true)

    if (this.serviceForm().invalid()) {
      return;
    }

    const { description, price, accumulable, maxQuantity } = this.serviceModel();
    const servicio: ServiceReg = {
      description,
      price: Number(price) || 0,
      // 1 = no acumulable; si se tilda el checkbox, el máximo que eligió el dueño
      maxQuantity: accumulable ? Number(maxQuantity) : 1,
    };

    this.dataEntry.emit(servicio)
    this.serviceModel.set({ ...EMPTY_DRAFT })
    this.showErrors.set(false)
  }
}