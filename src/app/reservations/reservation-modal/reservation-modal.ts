import { Component, HostListener, input, output, viewChild } from '@angular/core';
import { ReservationCreate } from '../reservation-create/reservation-create';

@Component({
  selector: 'app-reservation-modal',
  imports: [ReservationCreate],
  templateUrl: './reservation-modal.html',
  styleUrl: './reservation-modal.css',
})
export class ReservationModalComponent {
  readonly idSpace = input.required<string>();
  readonly open = input(false);
  readonly initialDate = input<string | null>(null);
  readonly closed = output<void>();

  private readonly reservationCreate = viewChild(ReservationCreate);

  // La ficha delega aquí el estado del formulario para que el guard también lo tenga en cuenta.
  hasUnsavedChanges(): boolean {
    return this.reservationCreate()?.hasUnsavedChanges() ?? false;
  }

  protected close(): void {
    this.closed.emit();
  }

  protected closeFromBackdrop(event: MouseEvent): void {
    // Ignora clics dentro del diálogo; solo el fondo exterior debe cerrarlo.
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    // Permite cerrar con Escape, pero solo mientras el modal está visible.
    if (this.open() && event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  }
}
