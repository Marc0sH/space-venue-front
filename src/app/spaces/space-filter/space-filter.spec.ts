import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SpaceSearch } from '../../models/space.model';
import { SpaceFilter } from './space-filter';

describe('SpaceFilter', () => {
  let component: SpaceFilter;
  let fixture: ComponentFixture<SpaceFilter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpaceFilter],
    }).compileComponents();

    fixture = TestBed.createComponent(SpaceFilter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits a positive attendee capacity and clears it with the other filters', () => {
    fixture.componentRef.setInput('conBusqueda', true);
    fixture.detectChanges();
    const searches: SpaceSearch[] = [];
    component.busquedaSalida.subscribe(search => searches.push(search));
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#capacity');

    input.value = '80';
    input.dispatchEvent(new Event('input'));

    expect(component.capacity()).toBe(80);
    expect(searches.at(-1)?.capacity).toBe(80);

    component.limpiarBusqueda();

    expect(component.capacity()).toBeNull();
    expect(searches.at(-1)?.capacity).toBeNull();
  });
});
