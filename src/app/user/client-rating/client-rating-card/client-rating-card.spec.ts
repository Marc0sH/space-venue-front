import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClientRatingCard } from './client-rating-card';

describe('ClientRatingCard', () => {
  let component: ClientRatingCard;
  let fixture: ComponentFixture<ClientRatingCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientRatingCard],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientRatingCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
