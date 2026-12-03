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
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 3,
      score: 4,
      privateComment: 'Muy bueno',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    },
    {
      idClientRating: 2,
      idReservation: 11,
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 3,
      score: 5,
      privateComment: 'Excelente',
      createdAt: '2026-01-02',
      updatedAt: '2026-01-02',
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

  it('orders ratings from newest to oldest', () => {
    expect(component.ratings().map((rating) => rating.idClientRating)).toEqual([2, 1]);
  });
});
