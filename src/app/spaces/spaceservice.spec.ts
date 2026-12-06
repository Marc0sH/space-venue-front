import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { environment } from '../../environments/enviroment';
import { Spaceservice } from './spaceservice';

describe('Spaceservice', () => {
  let service: Spaceservice;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Spaceservice);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('posts capacity together with the proximity filter', () => {
    TestBed.runInInjectionContext(() => service.getSpaces(
      signal({ latitude: -34, longitude: -58, radiusKm: 5 }),
      signal(80),
      signal('Salón'),
    ));
    TestBed.tick();

    const request = http.expectOne(`${environment.apiUrl}/spaces/byfields`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      lat: -34,
      lng: -58,
      radious: 5,
      nameSpace: 'Salón',
      capacity: 80,
    });
    request.flush([]);
  });

  it('uses the byfields endpoint for capacity without proximity', () => {
    TestBed.runInInjectionContext(() => service.getSpaces(signal(null), signal(80)));
    TestBed.tick();

    const request = http.expectOne(`${environment.apiUrl}/spaces/byfields`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ capacity: 80 });
    request.flush([]);
  });

  it('keeps the unfiltered spaces endpoint when no capacity or proximity is set', () => {
    TestBed.runInInjectionContext(() => service.getSpaces(signal(null), signal(null)));
    TestBed.tick();

    const request = http.expectOne(`${environment.apiUrl}/spaces`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });
});
