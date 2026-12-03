import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Session } from '../../../auth/session/session';
import { ClienteRating } from '../../../models/ClienteRating';
import { Reservation } from '../../../reservations/reservation';
import { ToastService } from '../../../common/toast-service';
import { ClientRating } from '../client-rating';
import { ClientRatingCard } from './client-rating-card';

describe('ClientRatingCard', () => {
  let component: ClientRatingCard;
  let fixture: ComponentFixture<ClientRatingCard>;
  let putClientRating: ReturnType<typeof vi.fn>;
  let deleteClientRating: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    putClientRating = vi.fn(() => of({}));
    deleteClientRating = vi.fn(() => of({ message: 'Calificación dada de baja' }));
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
          provide: ClientRating,
          useValue: { putClientRating, deleteClientRating },
        },
        { provide: Session, useValue: { session: () => ({ consumerId: 3 }) } },
        { provide: ToastService, useValue: { success: vi.fn() } },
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

  it('updates the rating with the original reservation id', () => {
    component.startEditing();
    component.editModel.set({ rating: 3, comment: 'Actualizada' });
    component.saveChanges(new Event('submit'));

    expect(putClientRating).toHaveBeenCalledWith(
      expect.objectContaining({ idClientRating: 1, rating: 3, comment: 'Actualizada' }),
      12,
    );
  });

  it('deactivates the rating through the delete endpoint', () => {
    component.deactivate();

    expect(deleteClientRating).toHaveBeenCalledWith(1);
  });
});
