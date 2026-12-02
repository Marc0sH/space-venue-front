import { TestBed } from '@angular/core/testing';
import { ClientRating } from './client-rating';

describe('ClientRating', () => {
  let service: ClientRating;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ClientRating);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
