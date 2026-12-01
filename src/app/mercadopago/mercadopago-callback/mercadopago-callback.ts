import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MercadoPago } from '../mercadopago';
import { mensajeDeError } from '../../common/http-error';

//Pantalla a la que vuelve Mercado Pago después de que el oferente autoriza (MP_OAUTH_REDIRECT_URI en el back).
//Los parámetros de la URL llegan como inputs (withComponentInputBinding)
@Component({
  imports: [RouterLink],
  selector: 'app-mercadopago-callback',
  styleUrl: './mercadopago-callback.css',
  templateUrl: './mercadopago-callback.html',
})
export class MercadopagoCallback implements OnInit {
  private readonly mercadoPago = inject(MercadoPago)

  readonly code = input<string>()
  readonly state = input<string>()
  //Si el usuario no autoriza, Mercado Pago vuelve con error en lugar de code
  readonly error = input<string>()

  protected readonly estado = signal<'procesando' | 'ok' | 'error'>('procesando')
  protected readonly mensaje = signal('')

  ngOnInit() {
    const code = this.code()
    const state = this.state()
    if (this.error() || !code || !state) {
      this.estado.set('error')
      this.mensaje.set('No se autorizó la conexión con Mercado Pago.')
      return
    }
    this.mercadoPago.completeConnection(code, state).subscribe({
      next: () => this.estado.set('ok'),
      error: (err: unknown) => {
        this.estado.set('error')
        this.mensaje.set(mensajeDeError(err, 'No se pudo conectar la cuenta'))
      },
    })
  }
}
