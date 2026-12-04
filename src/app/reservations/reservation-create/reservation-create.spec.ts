import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReservationCreate } from './reservation-create';

describe('ReservationCreate', () => {
  let component: ReservationCreate;
  let fixture: ComponentFixture<ReservationCreate>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservationCreate],
    }).compileComponents();

    fixture = TestBed.createComponent(ReservationCreate);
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
});
