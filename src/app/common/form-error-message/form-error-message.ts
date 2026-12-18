import { Component, input } from '@angular/core';
import { FieldState, ValidationError } from '@angular/forms/signals';

const MENSAJES_POR_DEFECTO: Record<string, string> = {
  parse: 'Ingresá un número válido',
};

@Component({
  imports: [],
  selector: 'app-form-error-message',
  styleUrl: './form-error-message.css',
  templateUrl: './form-error-message.html',
})
export class FormErrorMessage {
  campo = input.required<FieldState<unknown>>()

  mensaje(error: ValidationError): string {
    return error.message || MENSAJES_POR_DEFECTO[error.kind] || 'Valor inválido';
  }
}
