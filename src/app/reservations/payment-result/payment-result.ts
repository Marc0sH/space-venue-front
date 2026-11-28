import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/enviroment';

//Pantalla a la que vuelve Mercado Pago después de pagar (PAYMENT_*_URL en el back).
//El back agrega a la URL ?reserva=<id>; Mercado Pago puede agregar external_reference (id de la reserva) y status.
//Se le pide al back que consulte el pago a Mercado Pago (payment-sync) hasta ver la reserva confirmada:
//no hace falta esperar el aviso (webhook), que puede tardar o no estar configurado
@Component({
  imports: [RouterLink],
  selector: 'app-payment-result',
  styleUrl: './payment-result.css',
  templateUrl: './payment-result.html',
})
export class PaymentResult implements OnInit {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  readonly reserva = input<string>()
  readonly external_reference = input<string>()
  readonly status = input<string>()
  readonly collection_status = input<string>()

  private static readonly INTENTOS = 15
  private static readonly ESPERA_MS = 2000

  protected readonly estado = signal<'esperando' | 'confirmada' | 'rechazado' | 'demora' | 'sin-datos'>('esperando')
  protected readonly idReserva = computed(() => this.reserva() ?? this.external_reference())

  ngOnInit() {
    const id = this.idReserva()
    const status = this.status() ?? this.collection_status()
    if (!id) {
      this.estado.set('sin-datos')
      return
    }
    if (status && status !== 'approved') {
      this.estado.set('rechazado')
      return
    }
    this.consultar(id, 0)
  }

  private consultar(id: string, intento: number) {
    this.http.post<{ status: string }>(`${environment.apiUrl}/reservations/${id}/payment-sync`, null).subscribe({
      next: (r) => {
        if (r.status === 'CONFIRMED') {
          this.estado.set('confirmada')
        } else {
          this.reintentar(id, intento)
        }
      },
      error: () => this.reintentar(id, intento),
    })
  }

  private reintentar(id: string, intento: number) {
    if (intento + 1 >= PaymentResult.INTENTOS) {
      this.estado.set('demora')
      return
    }
    const timer = setTimeout(() => this.consultar(id, intento + 1), PaymentResult.ESPERA_MS)
    this.destroyRef.onDestroy(() => clearTimeout(timer))
  }
}
