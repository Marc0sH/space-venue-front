import { Component, computed, inject, input } from '@angular/core';
import { ClientRating } from '../client-rating';

@Component({
  imports: [],
  selector: 'app-client-rating-list',
  styleUrl: './client-rating-list.css',
  templateUrl: './client-rating-list.html',
})
export class ClientRatingList {
  private clientRatingService = inject(ClientRating);
  idClient = input.required<number>();


  listClientRatingsByClientId(idClient: number) {
    return this.clientRatingService.getClientRatingByClientId(idClient);
  }

  avgRatingByClientId= computed(() => {
    const ratings = this.listClientRatingsByClientId(this.idClient());
    if (ratings.length === 0) {
      return 0;
    }
    const totalRating = ratings.reduce((sum, rating) => sum + rating.rating, 0);
    return totalRating / ratings.length;
  });

}
