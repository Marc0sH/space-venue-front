import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ClientRating } from '../client-rating';
import { ClientRatingCard } from '../client-rating-card/client-rating-card';
import { CommentFilter, CommentFilterOptions } from '../../../spaces/comments/comment-filter/comment-filter';
import { Paginator } from '../../../common/paginator/paginator';
import { ToastService } from '../../../common/toast-service';

@Component({
  imports: [ClientRatingCard, CommentFilter, Paginator, DecimalPipe],
  selector: 'app-client-rating-list',
  styleUrl: './client-rating-list.css',
  templateUrl: './client-rating-list.html',
})
export class ClientRatingList {
  private readonly clientRatingService = inject(ClientRating);
  private readonly toastService = inject(ToastService);
  readonly idClient = input<number | string>();
  readonly idOfferer = input<number | string>();
  readonly name = input<string>();
  readonly clientId = computed(() => this.toNumericId(this.idClient()));
  readonly offererId = computed(() => this.toNumericId(this.idOfferer()));

  readonly page = signal(0);
  readonly filterOptions = signal<CommentFilterOptions>({
    score: null,
    username: '',
    scoreOrder: 'none',
    status: 'all',
  });

  // El listado compartido consulta reseñas recibidas por cliente o realizadas por oferente.
  readonly listClientRatings = this.clientRatingService.getRatingsForTarget(
    this.clientId,
    this.offererId,
    this.filterOptions,
    this.page,
  );
  readonly ratings = computed(() =>
    this.listClientRatings.hasValue() ? this.listClientRatings.value().content : [],
  );

  // El promedio va aparte porque con la lista paginada no se puede calcular en el front
  readonly summary = this.clientRatingService.getClientRatingSummary(() =>
    this.offererId() == null ? this.clientId() : undefined,
  );
  readonly isOffererListing = computed(() => this.offererId() != null);
  readonly title = computed(() => {
    const targetName =
      this.name()?.trim() ||
      (this.isOffererListing() ? this.ratings()[0]?.offererName : this.ratings()[0]?.clientName);
    if (this.isOffererListing()) {
      return targetName
        ? `Reseñas realizadas por ${targetName}`
        : 'Reseñas realizadas por el oferente';
    }
    return targetName ? `Reseñas hacia ${targetName}` : 'Reseñas del cliente';
  });
  readonly accessDenied = computed(() => {
    const error = this.listClientRatings.error();
    return error instanceof HttpErrorResponse && error.status === 403;
  });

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
    let accessDeniedTarget: string | undefined;

    effect(() => {
      const target = this.isOffererListing()
        ? `offerer-${this.offererId()}`
        : `client-${this.clientId()}`;
      if (this.accessDenied()) {
        if (accessDeniedTarget !== target) {
          this.toastService.warning('No tenés permiso para ver estas reseñas.');
          accessDeniedTarget = target;
        }
      } else {
        accessDeniedTarget = undefined;
      }
    });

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

  private toNumericId(id: number | string | undefined): number | undefined {
    if (id == null) return undefined;
    const numericId = Number(id);
    return Number.isSafeInteger(numericId) && numericId > 0 ? numericId : undefined;
  }
}
