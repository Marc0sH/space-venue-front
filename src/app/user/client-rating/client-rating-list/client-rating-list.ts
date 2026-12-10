import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ClientRating } from '../client-rating';
import { ClientRatingCard } from '../client-rating-card/client-rating-card';
import { CommentFilter, CommentFilterOptions } from '../../../spaces/comments/comment-filter/comment-filter';
import { Paginator } from '../../../common/paginator/paginator';

@Component({
  imports: [ClientRatingCard, CommentFilter, Paginator, DecimalPipe],
  selector: 'app-client-rating-list',
  styleUrl: './client-rating-list.css',
  templateUrl: './client-rating-list.html',
})
export class ClientRatingList {
  private readonly clientRatingService = inject(ClientRating);
  readonly idClient = input.required<number>();

  readonly page = signal(0);
  readonly filterOptions = signal<CommentFilterOptions>({
    score: null,
    username: '',
    scoreOrder: 'none',
    status: 'all',
  });

  // Filtros, orden y página se resuelven en el back (igual que los comentarios de un usuario).
  // El oferente solo recibe sus calificaciones activas; el admin, las de todos y también las dadas de baja.
  readonly listClientRatings = this.clientRatingService.getClientRatingByClientId(
    () => this.idClient(),
    this.filterOptions,
    this.page,
  );
  readonly ratings = computed(() =>
    this.listClientRatings.hasValue() ? this.listClientRatings.value().content : [],
  );

  // El promedio va aparte porque con la lista paginada no se puede calcular en el front
  readonly summary = this.clientRatingService.getClientRatingSummary(() => this.idClient());

  // Hay filtros activos: el mensaje de lista vacía cambia
  readonly hayFiltros = computed(() => {
    const f = this.filterOptions();
    return f.score !== null || f.status !== 'all';
  });

  changeFilters(value: CommentFilterOptions): void {
    this.filterOptions.set(value);
    this.page.set(0);
  }

  constructor() {
    // Si una página que no es la primera queda vacía (por ejemplo, se dio de baja su única calificación), se vuelve a la anterior
    effect(() => {
      if (this.listClientRatings.hasValue() && this.ratings().length === 0 && this.page() > 0) {
        this.page.update((p) => p - 1);
      }
    });
  }

  onRatingChanged(): void {
    this.summary.reload();
    this.listClientRatings.reload();
  }
}
