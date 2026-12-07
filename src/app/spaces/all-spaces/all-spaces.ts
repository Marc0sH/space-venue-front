import { Component, computed, inject, signal } from '@angular/core';
import { Spaceservice } from '../spaceservice';
import { Spacescard } from '../spacescard/spacescard';
import { SpaceFilter } from '../space-filter/space-filter';
import { SpaceQuery, SpaceSearch } from '../../models/space.model';
import { NearbyFilter } from '../../models/location.model';
import { Paginator } from '../../common/paginator/paginator';

//Lista paginada de espacios activos. El orden, la cercanía, el nombre, el precio y la calificación se filtran en el back
@Component({
  imports: [Spacescard, SpaceFilter, Paginator],
  selector: 'app-all-spaces',
  styleUrl: './all-spaces.css',
  templateUrl: './all-spaces.html',
})
export class AllSpaces {
  private readonly spaceService = inject(Spaceservice)
  readonly cercania = signal<NearbyFilter | null>(null);
  readonly orden = signal('Sin ordenar');
  readonly busqueda = signal<SpaceSearch>({ nombre: '', precioMin: null, precioMax: null, calificacionMin: null, capacity: null });
  readonly page = signal(0);

  private readonly consulta = computed<SpaceQuery>(() => ({
    busqueda: this.busqueda(),
    cercania: this.cercania(),
    orden: this.orden(),
    page: this.page(),
  }));
  readonly resultado = this.spaceService.searchSpaces(this.consulta);
  readonly spaces = computed(() => this.resultado.value()?.content ?? []);

  readonly hayBusqueda = computed(() => {
    const b = this.busqueda();
    return b.nombre.trim() !== '' || b.precioMin !== null || b.precioMax !== null
      || b.calificacionMin !== null || b.capacity !== null;
  });

  readonly loading = this.resultado.isLoading;
  readonly error = computed(() =>
    this.resultado.error()
      ? 'No se pudieron cargar los espacios'
      : null,
  );

  //Cualquier cambio de filtro u orden vuelve a la primera página
  cambiarOrden(orden: string) {
    this.orden.set(orden)
    this.page.set(0)
  }

  cambiarBusqueda(busqueda: SpaceSearch) {
    this.busqueda.set(busqueda)
    this.page.set(0)
  }

  cambiarCercania(cercania: NearbyFilter | null) {
    this.cercania.set(cercania)
    this.page.set(0)
  }
}
