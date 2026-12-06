import { capacitySummary } from './space.model';

describe('capacitySummary', () => {
  it('formats the available capacity bounds without inventing missing values', () => {
    expect(capacitySummary({ minCapacity: 20, maxCapacity: 100 })).toBe('20–100 personas');
    expect(capacitySummary({ minCapacity: 20, maxCapacity: null })).toBe('Mínimo 20 personas');
    expect(capacitySummary({ minCapacity: null, maxCapacity: 100 })).toBe('Aforo máximo 100 personas');
    expect(capacitySummary({ minCapacity: null, maxCapacity: null })).toBeNull();
  });
});
