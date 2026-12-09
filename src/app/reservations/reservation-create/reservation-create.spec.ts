import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Session } from '../../auth/session/session';
import { ToastService } from '../../common/toast-service';
import { Spaceservice } from '../../spaces/spaceservice';
import { Reservation } from '../reservation';
import { ReservationCreate } from './reservation-create';

describe('ReservationCreate', () => {
  let component: ReservationCreate;
  let fixture: ComponentFixture<ReservationCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservationCreate],
      providers: [
        { provide: Session, useValue: { session: () => null } },
        { provide: ToastService, useValue: { success: () => undefined } },
        { provide: Spaceservice, useValue: { getById: () => ({ value: () => undefined }) } },
        { provide: Reservation, useValue: {} },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReservationCreate);
    fixture.componentRef.setInput('idSpace', '1');
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Verifica que seleccionar un día no complete ni cambie automáticamente la hora o duración.
  it('uses the calendar date without choosing a start time or changing the duration', () => {
    component.model.update(model => ({ ...model, durationHours: 2, durationMinutes: 15 }));

    component.selectDateFromCalendar('2026-12-10');

    expect(component.reservationDate()).toBe('2026-12-10');
    expect(component.reservationTime()).toBe('');
    expect(component.model().fromDate).toBe('');
    expect(component.model().durationHours).toBe(2);
    expect(component.model().durationMinutes).toBe(15);
  });

  it('combines the separately selected date and time for the reservation', () => {
    component.updateReservationTime('14:30');
    component.selectDateFromCalendar('2026-12-10');

    expect(component.model().fromDate).toBe('2026-12-10T14:30');
  });

  it('prefills the date passed by the reservation modal', async () => {
    fixture.componentRef.setInput('initialDate', '2026-12-11');
    await fixture.whenStable();

    expect(component.reservationDate()).toBe('2026-12-11');
  });
});
