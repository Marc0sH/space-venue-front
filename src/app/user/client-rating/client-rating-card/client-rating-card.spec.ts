import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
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
  let activateClientRating: ReturnType<typeof vi.fn>;
  let isAdmin: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    putClientRating = vi.fn(() => of({}));
    deleteClientRating = vi.fn(() => of({ message: 'Calificación dada de baja' }));
    activateClientRating = vi.fn(() => of({ mensaje: 'Calificación privada reactivada.' }));
    isAdmin = signal(false);
    const reservationResource = {
      value: signal({
        title: 'Cumpleaños',
        fromDate: '2026-03-15T10:00:00',
        space: { idSpace: 7, nameSpace: 'Salón de eventos' },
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
          useValue: { putClientRating, deleteClientRating, activateClientRating },
        },
        provideRouter([]),
        { provide: Session, useValue: { session: () => ({ consumerId: 3 }), isAdmin } },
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
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 3,
      offererName: 'Carlos Gómez',
      score: 5,
      privateComment: 'Cliente puntual',
      createdAt: '2026-03-16T12:00:00',
      updatedAt: '2026-03-16T12:00:00',
      isActive: true,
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
    expect(text).toContain('Carlos Gómez');
    expect(text).toContain('5 / 5');
    expect(text).toContain('16/03/2026');
  });

  it('shows the reviewed client when the card is used in an offerer profile', () => {
    fixture.componentRef.setInput('showClientName', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cliente: Ana Pérez');
    expect(fixture.nativeElement.textContent).not.toContain('Oferente: Carlos Gómez');
  });

  it('updates the rating with the original reservation id', () => {
    component.startEditing();
    component.editModel.set({ score: 3, privateComment: 'Actualizada' });
    component.saveChanges(new Event('submit'));

    expect(putClientRating).toHaveBeenCalledWith(
      { idClientRating: 1, score: 3, privateComment: 'Actualizada' },
      12,
    );
  });

  it('deactivates the rating through the delete endpoint', () => {
    component.deactivate();

    expect(deleteClientRating).toHaveBeenCalledWith(1);
  });

  it('links the space name to its detail page', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a.space-link');

    expect(link.textContent?.trim()).toBe('Salón de eventos');
    expect(link.getAttribute('href')).toBe('/espacios/7');
  });

  describe('as an admin viewing another offerer\'s rating', () => {
    const otherOffererRating = (isActive: boolean): ClienteRating => ({
      idClientRating: 1,
      idReservation: 12,
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 99,
      offererName: 'Otra oferente',
      score: 5,
      privateComment: 'Cliente puntual',
      createdAt: '2026-03-16T12:00:00',
      updatedAt: '2026-03-16T12:00:00',
      isActive,
    });

    beforeEach(() => {
      isAdmin.set(true);
    });

    it('can deactivate an active rating but not edit it', () => {
      fixture.componentRef.setInput('clientRating', otherOffererRating(true));
      fixture.detectChanges();

      expect(component.canManage()).toBe(false);
      expect(component.canModerate()).toBe(true);
      expect(fixture.nativeElement.textContent).toContain('Desactivar');
      expect(fixture.nativeElement.textContent).not.toContain('Modificar');

      component.deactivate();
      expect(deleteClientRating).toHaveBeenCalledWith(1);
    });

    it('shows the inactive badge and reactivates the rating', () => {
      fixture.componentRef.setInput('clientRating', otherOffererRating(false));
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('Dada de baja');
      expect(fixture.nativeElement.textContent).toContain('Activar');

      component.activate();
      expect(activateClientRating).toHaveBeenCalledWith(1);
    });
  });
});
