import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Spaceservice } from '../spaceservice';
import { etiquetaEstadoEspacio } from '../../models/space.model';
import { mensajeDeError } from '../../common/http-error';
import { Paginator } from '../../common/paginator/paginator';

@Component({
  imports: [RouterLink, CurrencyPipe, DatePipe, Paginator],
  selector: 'app-admin-spaces',
  styleUrl: './admin-spaces.css',
  templateUrl: './admin-spaces.html',
})
export class AdminSpaces {
  private readonly spaceService = inject(Spaceservice)
  readonly busqueda = signal('');
  readonly etiquetaEstado = etiquetaEstadoEspacio;

  //Además de Todos/Activos/Inactivos se puede filtrar por motivo de baja (OWNER_DELETED, ADMIN, PENDING_APPROVAL)
  readonly estado = signal<string>('Todos');
  readonly page = signal(0);

  //La búsqueda y el estado se filtran en el back: cada cambio pide de nuevo la página
  readonly espacios = this.spaceService.getAllSpaces(
    computed(() => ({ texto: this.busqueda(), estado: this.estado(), page: this.page() }))
  );
  readonly lista = computed(() => this.espacios.value()?.content ?? []);
  //Id del espacio que se está actualizando, para deshabilitar su botón
  readonly actualizando = signal<number | null>(null);
  readonly error = signal<string | null>(null);

  //Cambiar un filtro vuelve a la primera página
  cambiarBusqueda(texto: string) {
    this.busqueda.set(texto);
    this.page.set(0);
  }

  cambiarFiltroEstado(estado: string) {
    this.estado.set(estado);
    this.page.set(0);
  }

  cambiarEstado(id: number, active: boolean) {
    this.actualizando.set(id);
    this.error.set(null);
    this.spaceService.setActive(id, active).subscribe({
      next: () => {
        //Actualizamos la página local en vez de volver a pedirla (mismo criterio que el back para el motivo)
        this.espacios.value.update(pagina => pagina && {
          ...pagina,
          content: pagina.content.map(s => s.idSpace === id
            ? { ...s, isActive: active, deactivationReason: active ? null : 'ADMIN' as const }
            : s)
        });
        this.actualizando.set(null);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudo cambiar el estado del espacio'));
        this.actualizando.set(null);
      },
    });
  }
}
