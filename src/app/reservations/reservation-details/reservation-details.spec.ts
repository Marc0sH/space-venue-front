import { computed, signal, WritableSignal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { Session } from '../../auth/session/session';
import { ToastService } from '../../common/toast-service';
import { ClientRating as ClientRatingService } from '../../user/client-rating/client-rating';
import { Reservation } from '../reservation';
import { ReservationDetails } from './reservation-details';
import { ClienteRating } from '../../models/ClienteRating';

describe('ReservationDetails', () => {
  let fixture: ComponentFixture<ReservationDetails>;
  let clientRatingValue: WritableSignal<ClienteRating | undefined>;
  let ratingLookupError: WritableSignal<unknown>;
  type ReservationFixture = {
    id: number;
    title: string;
    description: string;
    fromDate: string;
    untilDate: string;
    finalPrice: number;
    status: string;
    createdAt: Date;
    isActive: boolean;
    consumer: { idConsumer: number; firstname: string; lastname: string; email: string };
    space: {
      idSpace: number;
      nameSpace: string;
      description: string;
      basePrice: number;
      consumerOwner: { idConsumer: number; firstname: string; lastname: string };
    };
  };
  let reservationValue: WritableSignal<ReservationFixture>;
  let sessionUser: WritableSignal<{ consumerId: number }>;

  beforeEach(async () => {
    const reservation = {
      id: 12,
      title: 'Evento',
      description: 'Descripción',
      fromDate: '2026-03-15T10:00:00',
      untilDate: '2026-03-15T12:00:00',
      finalPrice: 100,
      status: 'CONFIRMED',
      createdAt: new Date(),
      isActive: true,
      consumer: {
        idConsumer: 20,
        firstname: 'Ana',
        lastname: 'Pérez',
        email: 'ana@example.com',
      },
      space: {
        idSpace: 7,
        nameSpace: 'Salón',
        description: 'Espacio para eventos',
        basePrice: 50,
        consumerOwner: { idConsumer: 10, firstname: 'Carlos', lastname: 'Gómez' },
      },
    };
    reservationValue = signal(reservation);
    sessionUser = signal({ consumerId: 10 });

    const reservationResource = {
      value: reservationValue,
      hasValue: computed(() => reservationValue() !== undefined),
      isLoading: signal(false),
      error: signal(undefined),
      reload: vi.fn(),
    };
    const servicesResource = {
      value: signal([]),
      hasValue: signal(true),
      isLoading: signal(false),
      error: signal(undefined),
    };
    clientRatingValue = signal<ClienteRating | undefined>(undefined);
    ratingLookupError = signal<unknown>(undefined);
    const clientRatingResource = {
      value: clientRatingValue,
      hasValue: computed(() => clientRatingValue() !== undefined),
      isLoading: signal(false),
      error: ratingLookupError,
      reload: vi.fn(),
    };
    ratingLookupError.set(new HttpErrorResponse({ status: 404 }));

    await TestBed.configureTestingModule({
      imports: [ReservationDetails],
      providers: [
        provideRouter([]),
        {
          provide: Reservation,
          useValue: {
            getReservation: vi.fn(() => reservationResource),
            getServicesSelected: vi.fn(() => servicesResource),
          },
        },
        {
          provide: ClientRatingService,
          useValue: {
            getClientRatingByReservationId: vi.fn(() => clientRatingResource),
          },
        },
        { provide: Session, useValue: { session: sessionUser } },
        { provide: ToastService, useValue: { success: vi.fn(), warning: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReservationDetails);
    fixture.componentRef.setInput('idReservation', '12');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('allows the space owner to review a client in each eligible reservation state', () => {
    for (const status of ['CONFIRMED', 'CANCELLED', 'REJECTED', 'COMPLETED']) {
      reservationValue.set({ ...reservationValue(), status });
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeTruthy();
    }
  });

  it('shows an existing rating returned for this client and offerer instead of the create form', () => {
    const existingRating: ClienteRating = {
      idClientRating: 3,
      idReservation: 12,
      idClient: 20,
      clientName: 'Ana Pérez',
      idOfferer: 10,
      offererName: 'Carlos Gómez',
      score: 4,
      privateComment: 'Buena experiencia',
      createdAt: '2026-03-15T12:00:00',
      updatedAt: '2026-03-15T12:00:00',
      isActive: true,
    };
    ratingLookupError.set(undefined);
    clientRatingValue.set(existingRating);

    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-client-rating-card')).toBeTruthy();
  });

  it('keeps the form available after a 404 but warns that the pair may have an inactive rating', () => {
    expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain(
      'Si ya calificaste a este cliente y la diste de baja, no se puede crear otra',
    );
  });

  it('does not allow a new rating when checking the client ratings fails', () => {
    ratingLookupError.set(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain(
      'No se pudo comprobar si ya existe una reseña para este cliente.',
    );
  });

  it('does not allow a client or another user to review the reservation client', () => {
    sessionUser.set({ consumerId: 20 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeNull();

    sessionUser.set({ consumerId: 99 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-client-rating-form')).toBeNull();
  });

  it('links the owner to the client review list from the client details', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.reviews-button');
    const link = fixture.debugElement.query(By.css('.reviews-button')).injector.get(RouterLink);

    expect(button.textContent).toContain('Ver reseñas de otros oferentes');
    expect(TestBed.inject(Router).serializeUrl(link.urlTree!).split('?')[0]).toBe(
      '/clientes/20/resenas',
    );
    expect(link.urlTree?.queryParams['name']).toBe('Ana Pérez');
  });
});
