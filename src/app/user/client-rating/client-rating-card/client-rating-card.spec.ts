import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';
import { ClientRatingCard } from './client-rating-card';

describe('ClientRatingCard', () => {
  let component: ClientRatingCard;
  let fixture: ComponentFixture<ClientRatingCard>;

  beforeEach(async () => {
    const reservationResource = {
      value: signal({
        title: 'Cumpleaños',
        fromDate: '2026-03-15T10:00:00',
        space: { nameSpace: 'Salón de eventos' },
      }),
      hasValue: signal(true),
      isLoading: signal(false),
      error: signal(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [ClientRatingCard],
      providers: [
        {
          provide: Reservation,
          useValue: { getReservation: () => reservationResource },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientRatingCard);
    fixture.componentRef.setInput('clientRating', {
      idClientRating: 1,
      idReservation: 12,
      idConsumer: 2,
      idProvider: 3,
      rating: 5,
      comment: 'Excelente lugar',
      createdAt: new Date('2026-03-16T12:00:00'),
      lastUpdate: new Date('2026-03-16T12:00:00'),
      active: true,
    } satisfies ClienteRating);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows reservation details and the actual rating date field', () => {
    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Cumpleaños');
    expect(text).toContain('Salón de eventos');
    expect(text).toContain('5 / 5');
    expect(text).toContain('16/03/2026');
  });
});
