import { Component, input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReservationModalComponent } from './reservation-modal';

@Component({
  selector: 'app-reservation-create',
  template: '<span class="initial-date">{{ initialDate() }}</span>',
})
class ReservationCreateStub {
  readonly idSpace = input.required<string>();
  readonly initialDate = input<string | null>(null);
}

describe('ReservationModalComponent', () => {
  let fixture: ComponentFixture<ReservationModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservationModalComponent],
    })
      .overrideComponent(ReservationModalComponent, {
        set: { imports: [ReservationCreateStub] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ReservationModalComponent);
    fixture.componentRef.setInput('idSpace', '42');
    fixture.detectChanges();
  });

  it('passes the selected date to the reservation form and closes on request', () => {
    fixture.componentRef.setInput('initialDate', '2026-12-11');
    fixture.componentRef.setInput('open', true);

    let closed = false;
    fixture.componentInstance.closed.subscribe(() => {
      closed = true;
      fixture.componentRef.setInput('open', false);
    });
    fixture.detectChanges();

    const backdrop: HTMLElement = fixture.nativeElement.querySelector('.reservation-modal-backdrop');
    expect(backdrop.hidden).toBe(false);
    expect(fixture.nativeElement.querySelector('.initial-date').textContent).toBe('2026-12-11');

    fixture.nativeElement.querySelector('.modal-close').click();
    fixture.detectChanges();

    expect(closed).toBe(true);
    expect(backdrop.hidden).toBe(true);
  });
});
