import { describe, expect, it } from 'vitest';
import {
  ALL_HOLIDAY_REGIONS,
  computeEasterSunday,
  computeQingming,
  expandDayOffRange,
  getPublicHolidaysForYears,
} from '../../src/shared/holidays/publicHolidays';

describe('publicHolidays offline holiday engine', () => {
  it('computes fixed solar holidays for VN, CN, and International in 2026', () => {
    const all = getPublicHolidaysForYears([2026], ALL_HOLIDAY_REGIONS);
    const byId = new Map(all.map((h) => [h.id, h]));

    expect(byId.get('newYear-2026')?.dateKey).toBe('2026-01-01');
    expect(byId.get('reunificationDay-2026')?.dateKey).toBe('2026-04-30');
    expect(byId.get('vnNationalDay-2026')?.dateKey).toBe('2026-09-02');
    expect(byId.get('cnNationalDay-2026')?.dateKey).toBe('2026-10-01');
    expect(byId.get('christmas-2026')?.dateKey).toBe('2026-12-25');
  });

  it('computes Lunar and astronomical holidays accurately for 2026', () => {
    const all = getPublicHolidaysForYears([2026], ALL_HOLIDAY_REGIONS);
    const byId = new Map(all.map((h) => [h.id, h]));

    expect(byId.get('lunarNewYearEve-2026')?.dateKey).toBe('2026-02-16');
    expect(byId.get('lunarNewYear-2026')?.dateKey).toBe('2026-02-17');
    expect(byId.get('midAutumn-2026')?.dateKey).toBe('2026-09-25');
    expect(computeEasterSunday(2026)).toBe('2026-04-05');
    expect(computeQingming(2026)).toBe('2026-04-05');
    expect(byId.get('easter-2026')?.dateKey).toBe('2026-04-05');
    expect(byId.get('qingming-2026')?.dateKey).toBe('2026-04-05');
  });

  it('deduplicates shared holidays and filters by selected regions', () => {
    const all = getPublicHolidaysForYears([2026, 2026], ALL_HOLIDAY_REGIONS);
    const newYearMatches = all.filter((h) => h.id === 'newYear-2026');
    expect(newYearMatches).toHaveLength(1);

    const intlOnly = getPublicHolidaysForYears([2026], ['intl']);
    const intlIds = new Set(intlOnly.map((h) => h.id));
    expect(intlIds.has('christmas-2026')).toBe(true);
    expect(intlIds.has('newYear-2026')).toBe(true);
    expect(intlIds.has('reunificationDay-2026')).toBe(false);
    expect(intlIds.has('cnNationalDay-2026')).toBe(false);

    expect(getPublicHolidaysForYears([2026], [])).toEqual([]);
  });

  it('expands user day-off ranges clamped to the visible calendar window', () => {
    expect(expandDayOffRange('2026-12-20', '2026-12-23', '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
    ]);
    expect(expandDayOffRange('2026-11-28', '2026-12-02', '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-01',
      '2026-12-02',
    ]);
    expect(expandDayOffRange('2026-10-01', '2026-10-05', '2026-12-01', '2026-12-31')).toEqual([]);
  });
});
