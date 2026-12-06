import { Component, computed, input, output } from '@angular/core';
import { Page } from '../../models/page.model';

//Botones Anterior/Siguiente para cualquier listado paginado. No se muestra si hay una sola página
@Component({
  selector: 'app-paginator',
  styleUrl: './paginator.css',
  templateUrl: './paginator.html',
})
export class Paginator {
  readonly page = input<Page<unknown> | undefined>();
  readonly pageChange = output<number>();

  protected readonly actual = computed(() => this.page()?.page.number ?? 0);
  protected readonly total = computed(() => this.page()?.page.totalPages ?? 0);

  protected ir(pagina: number) {
    if (pagina >= 0 && pagina < this.total()) this.pageChange.emit(pagina);
  }
}
