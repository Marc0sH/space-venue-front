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

describe('ReservationDetails', () => {
  let fixture: ComponentFixture<ReservationDetails>;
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
    const clientRatingResource = {
      value: signal(undefined),
      hasValue: signal(false),
      isLoading: signal(false),
      error: signal(new HttpErrorResponse({ status: 404 })),
      reload: vi.fn(),
    };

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
          useValue: { getClientRatingByReservationId: vi.fn(() => clientRatingResource) },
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
