import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Spaceservice } from '../spaceservice';
import { SpaceCreation } from './space-creation';

describe('SpaceCreation', () => {
  let component: SpaceCreation;
  let fixture: ComponentFixture<SpaceCreation>;
  let createSpace: ReturnType<typeof vi.fn>;
  let uploadImage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createSpace = vi.fn(() => of({ idSpace: 1 }));
    uploadImage = vi.fn(() => of(undefined));

    await TestBed.configureTestingModule({
      imports: [SpaceCreation],
      providers: [
        { provide: Spaceservice, useValue: { createSpace, uploadImage } },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpaceCreation);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('tracks unsaved fields, services, and selected images', () => {
    expect(component.hasUnsavedChanges()).toBe(false);

    component.model.update(current => ({ ...current, nameSpace: 'Salón' }));
    expect(component.hasUnsavedChanges()).toBe(true);

    component.model.update(current => ({ ...current, nameSpace: '' }));
    component.addServices({ description: 'Proyector', price: 250 });
    expect(component.hasUnsavedChanges()).toBe(true);

    component.removeService(0);
    expect(component.hasUnsavedChanges()).toBe(false);

    component.imagenes.set([{
      file: new File(['image'], 'espacio.jpg', { type: 'image/jpeg' }),
      preview: 'blob:preview',
    }]);
    expect(component.hasUnsavedChanges()).toBe(true);

    component.imagenes.set([]);
    expect(component.hasUnsavedChanges()).toBe(false);
  });

  it('requires a location picked on the map', () => {
    expect(component.formSpaceCreation.location().invalid()).toBe(true);

    component.model.update((current) => ({ ...current, location: { latitude: -34, longitude: -58 } }));

    expect(component.formSpaceCreation.location().invalid()).toBe(false);
  });

  it('validates and sends the optional capacity range', () => {
    component.model.update(current => ({
      ...current,
      minCapacity: 80,
      maxCapacity: 40,
    }));

    expect(component.formSpaceCreation.maxCapacity().invalid()).toBe(true);

    component.model.update(current => ({
      ...current,
      nameSpace: 'Salón',
      description: 'Salón de eventos',
      basePrice: 100,
      bufferTime: 1,
      location: { latitude: -34, longitude: -58 },
      minCapacity: 20,
      maxCapacity: 100,
    }));
    component.onSubmit(new Event('submit'));

    expect(createSpace).toHaveBeenCalledWith(expect.objectContaining({
      minCapacity: 20,
      maxCapacity: 100,
    }));
  });

  it('accepts only an integer floor and sends it when provided', () => {
    component.model.update(current => ({ ...current, floor: 1.5 }));
    expect(component.formSpaceCreation.floor().invalid()).toBe(true);

    component.model.update(current => ({
      ...current,
      nameSpace: 'Salón',
      description: 'Salón de eventos',
      basePrice: 100,
      bufferTime: 0,
      location: { latitude: -34, longitude: -58 },
      floor: 2,
    }));

    expect(component.formSpaceCreation.floor().invalid()).toBe(false);
    component.onSubmit(new Event('submit'));

    expect(createSpace).toHaveBeenCalledWith(expect.objectContaining({ floor: 2 }));
  });

  it('sends staged services as space service items', () => {
    component.model.update((current) => ({
      ...current,
      nameSpace: 'Salón',
      description: 'Salón de eventos',
      basePrice: 100,
      bufferTime: 0,
      location: { latitude: -34, longitude: -58 },
    }));
    component.addServices({ description: 'Proyector', price: 250 });

    component.onSubmit(new Event('submit'));

    expect(createSpace).toHaveBeenCalledWith(expect.objectContaining({
      location: { latitude: -34, longitude: -58 },
      nameSpace: 'Salón',
      description: 'Salón de eventos',
      basePrice: 100,
      bufferTime: 0,
      minCapacity: null,
      maxCapacity: null,
      minReservationHours: null,
      maxReservationHours: null,
      openingTime: null,
      closingTime: null,
      services: [{ description: 'Proyector', price: 250 }],
    }));
  });

  it('shows backend validation details when space creation fails', () => {
    createSpace.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: { mensaje: 'Los datos enviados no son válidos.', errores: { nameSpace: 'El nombre es obligatorio' } },
      })),
    );
    component.model.update((current) => ({
      ...current,
      nameSpace: 'Salón',
      description: 'Salón de eventos',
      basePrice: 100,
      location: { latitude: -34, longitude: -58 },
    }));

    component.onSubmit(new Event('submit'));

    expect(component.error()).toBe('No se pudo crear el espacio: El nombre es obligatorio');
  });
});
