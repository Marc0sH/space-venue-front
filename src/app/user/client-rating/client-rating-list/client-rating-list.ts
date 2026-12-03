import { Component, computed, inject, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ClientRating } from '../client-rating';
import { ClientRatingCard } from '../client-rating-card/client-rating-card';

@Component({
  imports: [ClientRatingCard, DecimalPipe],
  selector: 'app-client-rating-list',
  styleUrl: './client-rating-list.css',
  templateUrl: './client-rating-list.html',
})
export class ClientRatingList {
  private readonly clientRatingService = inject(ClientRating);
  readonly idClient = input.required<number>();

  readonly listClientRatings = this.clientRatingService.getClientRatingByClientId(() =>
    this.idClient(),
  );

  // httpResource expone el resultado mediante value(); la lista derivada evita repetir esa lectura.
  // El back solo devuelve calificaciones activas, así que no hace falta filtrar las dadas de baja.
  // Ordenar de más reciente a más antigua facilita encontrar la última actividad.
  readonly ratings = computed(() =>
    [...(this.listClientRatings.value() ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
  );

  readonly avgRatingByClientId = computed(() => {
    const ratings = this.ratings();
    // Si todavía no hay datos o la lista está vacía, no se calcula una división inválida.
    if (ratings.length === 0) {
      return 0;
    }

    const totalRating = ratings.reduce((sum, rating) => sum + rating.score, 0);
    return totalRating / ratings.length;
  });
}
