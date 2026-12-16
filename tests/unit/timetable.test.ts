import { describe, expect, it } from 'vitest';
import {
  computeWeekType,
  getIsoDayOfWeek,
  getWeekDates,
} from '../../src/core/timetable/weekAbCalculator';

describe('weekAbCalculator', () => {
  it('returns startType for the reference week and alternates on subsequent weeks', () => {
    expect(computeWeekType('2026-09-07', '2026-09-07', 'A')).toBe('A');
    expect(computeWeekType('2026-09-11', '2026-09-07', 'A')).toBe('A');
    expect(computeWeekType('2026-09-14', '2026-09-07', 'A')).toBe('B');
    expect(computeWeekType('2026-09-21', '2026-09-07', 'A')).toBe('A');
    expect(computeWeekType('2026-09-14', '2026-09-07', 'B')).toBe('A');
  });

  it('handles dates prior to startDate symmetrically', () => {
    expect(computeWeekType('2026-08-31', '2026-09-07', 'A')).toBe('B');
    expect(computeWeekType('2026-08-24', '2026-09-07', 'A')).toBe('A');
  });

  it('remains exact across leap year and DST boundary dates', () => {
    // 2024 leap year Feb 26 -> Mar 4
    expect(computeWeekType('2024-02-29', '2024-02-26', 'A')).toBe('A');
    expect(computeWeekType('2024-03-04', '2024-02-26', 'A')).toBe('B');
    // US/EU DST transition weeks in March & November
    expect(computeWeekType('2026-03-09', '2026-03-02', 'A')).toBe('B');
    expect(computeWeekType('2026-11-02', '2026-10-26', 'A')).toBe('B');
  });

  it('returns 7 dates starting from configured firstDayOfWeek', () => {
    expect(getIsoDayOfWeek('2026-12-16')).toBe(3); // Wednesday
    const monStart = getWeekDates('2026-12-16', 1);
    expect(monStart).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    const sunStart = getWeekDates('2026-12-16', 7);
    expect(sunStart[0]).toBe('2026-12-13');
    expect(sunStart[6]).toBe('2026-12-19');
  });
});
