import { HttpErrorResponse } from '@angular/common/http';
import { computed, signal, Signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ClienteRating, ClienteRatingSummary } from '../../../models/ClienteRating';
import { Page } from '../../../models/page.model';
import { Session } from '../../../auth/session/session';
import { Reservation } from '../../../reservations/reservation';
import { ClientRating as ClientRatingService } from '../client-rating';
import { ClientRatingList } from './client-rating-list';
import { ToastService } from '../../../common/toast-service';
import { CommentFilterOptions } from '../../../spaces/comments/comment-filter/comment-filter';
import { vi } from 'vitest';

describe('ClientRatingList', () => {
  let component: ClientRatingList;
  let fixture: ComponentFixture<ClientRatingList>;
  let getRatingsForTarget: ReturnType<typeof vi.fn>;
  let ratingListError: WritableSignal<unknown>;
  let warningToast: ReturnType<typeof vi.fn>;

  const ratings: ClienteRating[] = [
    {
      idClientRating: 2,
      idReservation: 11,
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 3,
      offererName: 'Carlos Gómez',
      score: 5,
      privateComment: 'Excelente',
      createdAt: '2026-01-02',
      updatedAt: '2026-01-02',
      isActive: true,
    },
    {
      idClientRating: 1,
      idReservation: 10,
      idClient: 2,
      clientName: 'Ana Pérez',
      idOfferer: 3,
      offererName: 'Carlos Gómez',
      score: 4,
      privateComment: 'Muy bueno',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
      isActive: true,
    },
  ];

  const resource = <T>(value: T) => {
    const v = signal<T | undefined>(value);
    const error = signal<unknown>(undefined);
    return {
      value: v,
      hasValue: computed(() => v() !== undefined),
      isLoading: signal(false),
      error,
      reload: vi.fn(),
    };
  };

  beforeEach(async () => {
    const page: Page<ClienteRating> = {
      content: ratings,
      page: { size: 5, number: 0, totalElements: 2, totalPages: 1 },
    };
    const summary: ClienteRatingSummary = { average: 4.5, total: 2 };
    const ratingsResource = resource(page);
    ratingListError = ratingsResource.error;
    getRatingsForTarget = vi.fn(
      (
        _idClient: () => number | undefined,
        _idOfferer: () => number | undefined,
        _filters: Signal<CommentFilterOptions>,
        _page: Signal<number>,
      ) => ratingsResource,
    );
    warningToast = vi.fn();
    const reservationResource = {
      value: signal({
        title: 'Evento',
        fromDate: '2026-01-01T10:00:00',
        space: { idSpace: 7, nameSpace: 'Salón' },
      }),
      hasValue: signal(true),
      isLoading: signal(false),
      error: signal(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [ClientRatingList],
      providers: [
        provideRouter([]),
        {
          provide: ClientRatingService,
          useValue: {
            getRatingsForTarget,
            getClientRatingSummary: vi.fn(() => resource(summary)),
          },
        },
        { provide: ToastService, useValue: { warning: warningToast } },
        {
          provide: Reservation,
          useValue: { getReservation: vi.fn(() => reservationResource) },
        },
        {
          provide: Session,
          useValue: { session: () => ({ consumerId: 3 }), isAdmin: signal(false) },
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

  it('shows the average from the summary endpoint and renders the cards of the page', () => {
    expect(fixture.nativeElement.textContent).toContain('4.5 / 5');
    expect(fixture.nativeElement.textContent).toContain('2 calificaciones');
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Reseñas de Ana Pérez');
    expect(fixture.nativeElement.querySelectorAll('app-client-rating-card')).toHaveLength(2);
  });

  it('shows the score filters', () => {
    expect(fixture.nativeElement.querySelector('#comment-score-filter')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('#comment-score-order')).toBeTruthy();
  });

  it('includes the client name in the list title', () => {
    fixture.componentRef.setInput('name', 'Ana Pérez');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Reseñas de Ana Pérez');
  });

  it('accepts a client ID bound from a URL parameter', () => {
    fixture.componentRef.setInput('idClient', '2');
    fixture.detectChanges();

    expect(getRatingsForTarget.mock.calls[0][0]()).toBe(2);
  });

  it('uses the shared listing for ratings made by an offerer', () => {
    fixture.componentRef.setInput('idClient', undefined);
    fixture.componentRef.setInput('idOfferer', 3);
    fixture.componentRef.setInput('name', 'Carlos Gómez');
    fixture.detectChanges();

    expect(getRatingsForTarget.mock.calls[0][0]()).toBeUndefined();
    expect(getRatingsForTarget.mock.calls[0][1]()).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('Reseñas realizadas por Carlos Gómez');
    expect(fixture.nativeElement.textContent).toContain('Cliente: Ana Pérez');
    expect(fixture.nativeElement.textContent).not.toContain('Oferente: Carlos Gómez');
  });

  it('shows a warning toast and withholds the list when access is denied', async () => {
    ratingListError.set(new HttpErrorResponse({ status: 403 }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(warningToast).toHaveBeenCalledWith('No tenés permiso para ver estas reseñas.');
    expect(fixture.nativeElement.textContent).toContain('No tenés permiso para ver estas reseñas.');
  });

  it('goes back to the first page when the filters change', () => {
    component.page.set(2);
    component.changeFilters({ score: 5, username: '', scoreOrder: 'desc', status: 'all' });

    expect(component.page()).toBe(0);
    expect(component.filterOptions().score).toBe(5);
    expect(component.hayFiltros()).toBe(true);
  });
});
