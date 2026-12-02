import { computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';
import { ClientRating as ClientRatingService } from '../client-rating';
import { ClientRatingList } from './client-rating-list';
import { vi } from 'vitest';

describe('ClientRatingList', () => {
  let component: ClientRatingList;
  let fixture: ComponentFixture<ClientRatingList>;

  const ratings: ClienteRating[] = [
    {
      idClientRating: 1,
      idReservation: 10,
      idConsumer: 2,
      idProvider: 3,
      rating: 4,
      comment: 'Muy bueno',
      createdAt: new Date('2026-01-01'),
      lastUpdate: new Date('2026-01-01'),
      active: true,
    },
    {
      idClientRating: 2,
      idReservation: 11,
      idConsumer: 2,
      idProvider: 3,
      rating: 5,
      comment: 'Excelente',
      createdAt: new Date('2026-01-02'),
      lastUpdate: new Date('2026-01-02'),
      active: true,
    },
  ];

  beforeEach(async () => {
    const ratingsValue = signal<ClienteRating[] | undefined>(ratings);
    const ratingsResource = {
      value: ratingsValue,
      hasValue: computed(() => ratingsValue() !== undefined),
      isLoading: signal(false),
      error: signal(undefined),
    };
    const reservationResource = {
      value: signal({
        title: 'Evento',
        fromDate: '2026-01-01T10:00:00',
        space: { nameSpace: 'Salón' },
      }),
      hasValue: signal(true),
      isLoading: signal(false),
      error: signal(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [ClientRatingList],
      providers: [
        {
          provide: ClientRatingService,
          useValue: { getClientRatingByClientId: vi.fn(() => ratingsResource) },
        },
        {
          provide: Reservation,
          useValue: { getReservation: vi.fn(() => reservationResource) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientRatingList);
    fixture.componentRef.setInput('idClient', 2);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('calculates the average from the loaded ratings and renders the cards', () => {
    expect(component.avgRatingByClientId()).toBe(4.5);
    expect(fixture.nativeElement.textContent).toContain('4.5 / 5');
    expect(fixture.nativeElement.querySelectorAll('app-client-rating-card')).toHaveLength(2);
  });

  it('orders active ratings from newest to oldest', () => {
    expect(component.ratings().map((rating) => rating.idClientRating)).toEqual([2, 1]);
  });
});
