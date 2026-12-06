import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Spacescard } from '../spacescard/spacescard';
import { Spaceservice } from '../spaceservice';
import { etiquetaEstadoEspacio, Space } from '../../models/space.model';
import { SpaceFilter } from '../space-filter/space-filter';
import { mensajeDeError } from '../../common/http-error';
import { RouterLink } from '@angular/router';
import { MercadoPago } from '../../mercadopago/mercadopago';
import { Paginator } from '../../common/paginator/paginator';
import { Page } from '../../models/page.model';

@Component({
  imports: [Spacescard, SpaceFilter, RouterLink, Paginator],
  selector: 'app-list-my-spaces',
  styleUrl: './list-my-spaces.css',
  templateUrl: './list-my-spaces.html',
})
export class ListMySpaces {
  private readonly spaceService = inject(Spaceservice)
  lista = signal<Space[]>([] as Space[]);
  error = signal<string | null>(null);
  cargando = signal<boolean>(true);
  readonly embedded = input(false)

  //Sin cuenta de Mercado Pago conectada los espacios no se muestran ni se pueden reservar
  protected readonly mpStatus = inject(MercadoPago).accountStatus()
  protected readonly sinMercadoPago = computed(() => this.mpStatus.hasValue() && !this.mpStatus.value().connected)


  readonly orden = signal('Sin ordenar');
  readonly etiquetaEstado = etiquetaEstadoEspacio;
  //Página actual y la última respuesta (para el paginador). recarga fuerza a pedir de nuevo la misma página
  readonly page = signal(0);
  readonly resultado = signal<Page<Space> | undefined>(undefined);
  private readonly recarga = signal(0);

  constructor() {
    effect(() => {
      const page = this.page();
      const orden = this.orden();
      this.recarga();
      this.spaceService.getSpacesByOwnerLogged(page, orden).subscribe({
        next: data => {
          this.cargando.set(false);
          this.resultado.set(data);
          this.lista.set(data.content);
        },
        error: (err) => {
          this.cargando.set(false);
          this.error.set(mensajeDeError(err, 'No se pudieron cargar los espacios'));
        },
      });
    })
  }

  //Id del espacio que espera confirmación de baja y del que se está dando de baja
  readonly confirmandoEliminacion = signal<number | null>(null);
  readonly confirmandoPausa = signal<number | null>(null);
  readonly confirmandoReactivacion = signal<number | null>(null);

  readonly eliminando = signal<number | null>(null);
  readonly pausando = signal<number | null>(null);
  readonly reactivando = signal<number | null>(null);

  readonly errorBaja = signal<string | null>(null);
  readonly errorPausa = signal<string | null>(null);
  readonly errorReactivacion = signal<string | null>(null);

  cambiarOrden(orden : string){
    this.orden.set(orden)
    this.page.set(0)
  }

  pedirConfirmacionDeEliminacion(id: number) {
    this.errorBaja.set(null);
    this.confirmandoEliminacion.set(id);
  }

  pedirConfirmacionDePausa(id: number) {
    this.errorPausa.set(null);
    this.confirmandoPausa.set(id);
  }

  pedirConfirmacionReactivacion(id: number) {
    this.errorReactivacion.set(null);
    this.confirmandoReactivacion.set(id);
  }

  darDeBaja(id: number) {
    this.eliminando.set(id);
    this.errorBaja.set(null);
    this.spaceService.deleteOwnedSpace(id).subscribe({
      next: () => {
        //El back ya no devuelve los espacios eliminados por el dueño: se vuelve a pedir la página para completarla.
        //Si era el último de una página que no es la primera, se vuelve a la anterior
        if (this.lista().length === 1 && this.page() > 0) this.page.update(p => p - 1);
        else this.recarga.update(n => n + 1);
        this.confirmandoEliminacion.set(null);
        this.eliminando.set(null);
      },
      error: (err) => {
        this.errorBaja.set(mensajeDeError(err, 'No se pudo dar de baja el espacio'));
        this.eliminando.set(null);
      },
    });
  }

  pausar(id: number){
    this.pausando.set(id);
    this.errorPausa.set(null);
    this.spaceService.pauseOwnedSpace(id).subscribe({
      next: () => {
        this.lista.update(lista => lista.map(s => s.idSpace === id
          ? { ...s, isActive: false, deactivationReason: 'OWNER_PAUSED' as const }
          : s
        ));
        this.confirmandoPausa.set(null);
        this.pausando.set(null);
      },
      error: (err) => {
        this.errorPausa.set(mensajeDeError(err, 'No se pudo pausar el espacio'));
        this.pausando.set(null);
      },
    });
  }

  reactivar(id: number){
    this.reactivando.set(id);
    this.errorReactivacion.set(null);
    this.spaceService.reactiveOwnedSpace(id).subscribe({
      next: () => {
        this.lista.update(lista => lista.map(s => s.idSpace === id
          ? { ...s, isActive: true, deactivationReason: null }
          : s
        ));
        this.confirmandoReactivacion.set(null);
        this.reactivando.set(null);
      },
      error: (err) => {
        this.errorReactivacion.set(mensajeDeError(err, 'No se pudo reactivar el espacio'));
        this.reactivando.set(null);
      },
    });
  }

  estaEnPausa(id: number): boolean {
    const espacio = this.lista().find(s => s.idSpace === id);
    return espacio !== undefined
      && !espacio.isActive
      && espacio.deactivationReason === 'OWNER_PAUSED';
  }
}
