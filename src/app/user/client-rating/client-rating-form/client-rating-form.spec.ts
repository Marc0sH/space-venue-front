import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Session } from '../../../auth/session/session';
import { ToastService } from '../../../common/toast-service';
import { ClientRating } from '../client-rating';
import { ClientRatingForm } from './client-rating-form';

describe('ClientRatingForm', () => {
  let component: ClientRatingForm;
  let fixture: ComponentFixture<ClientRatingForm>;
  let postClientRating: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    postClientRating = vi.fn(() => of({}));

    await TestBed.configureTestingModule({
      imports: [ClientRatingForm],
      providers: [
        { provide: ClientRating, useValue: { postClientRating } },
        { provide: Session, useValue: { session: () => ({ consumerId: 4 }) } },
        { provide: ToastService, useValue: { success: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientRatingForm);
    fixture.componentRef.setInput('idReservation', 12);
    fixture.componentRef.setInput('idProvider', 4);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('submits only the score and private comment for the reservation', () => {
    component.model.set({ score: 4, privateComment: 'Muy buen cliente' });
    component.onSubmit(new Event('submit'));

    expect(postClientRating).toHaveBeenCalledWith(
      { score: 4, privateComment: 'Muy buen cliente' },
      12,
    );
  });

  it('does not submit a rating outside the allowed range', () => {
    component.model.set({ score: 6, privateComment: '' });
    component.onSubmit(new Event('submit'));

    expect(postClientRating).not.toHaveBeenCalled();
  });

  it('shows the backend rejection when a rating already exists for the client and offerer', () => {
    postClientRating.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { mensaje: 'Ya existe una calificación para este cliente.' },
          }),
      ),
    );

    component.onSubmit(new Event('submit'));

    expect(component.error()).toBe(
      'No se pudo publicar la calificación: Ya existe una calificación para este cliente.',
    );
  });
});
