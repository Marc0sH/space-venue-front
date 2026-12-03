import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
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
    fixture.componentRef.setInput('idConsumer', 8);
    fixture.componentRef.setInput('idProvider', 4);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('submits the provider and the rated consumer ids from the reservation', () => {
    component.model.set({ rating: 4, comment: 'Muy buena experiencia' });
    component.onSubmit(new Event('submit'));

    expect(postClientRating).toHaveBeenCalledWith(
      {
        idReservation: 12,
        idConsumer: 8,
        idProvider: 4,
        rating: 4,
        comment: 'Muy buena experiencia',
      },
      12,
    );
  });

  it('does not submit a rating outside the allowed range', () => {
    component.model.set({ rating: 6, comment: '' });
    component.onSubmit(new Event('submit'));

    expect(postClientRating).not.toHaveBeenCalled();
  });
});
