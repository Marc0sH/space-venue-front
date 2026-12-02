import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClientRatingList } from './client-rating-list';

describe('ClientRatingList', () => {
  let component: ClientRatingList;
  let fixture: ComponentFixture<ClientRatingList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientRatingList],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientRatingList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
