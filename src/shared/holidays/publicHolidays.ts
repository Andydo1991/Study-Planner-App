export type HolidayRegion = 'vn' | 'cn' | 'intl';

export const ALL_HOLIDAY_REGIONS: readonly HolidayRegion[] = ['vn', 'cn', 'intl'];

export interface PublicHoliday {
  id: string;
  dateKey: string;
  nameKey: string;
  regions: HolidayRegion[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDaysIso(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + delta));
  return dt.toISOString().slice(0, 10);
}

/**
 * Anonymous Gregorian algorithm for Easter Sunday.
 */
export function computeEasterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Solar Qingming Festival date (April 4 or 5) using the 21st-century astronomical offset.
 */
export function computeQingming(year: number): string {
  let day = 4;
  if (year >= 2000 && year <= 2099) {
    const y = year % 100;
    day = Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
  } else if (year >= 1900 && year <= 1999) {
    const y = year % 100;
    day = Math.floor(y * 0.2422 + 5.59) - Math.floor(y / 4);
  }
  return `${year}-04-${pad2(day)}`;
}

const LUNAR_FMT = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
  timeZone: 'UTC',
  month: 'numeric',
  day: 'numeric',
});

interface LunarRule {
  id: string;
  month: number;
  day: number;
  nameKey: string;
  regions: HolidayRegion[];
}

const LUNAR_RULES: readonly LunarRule[] = [
  {
    id: 'lunarNewYear',
    month: 1,
    day: 1,
    nameKey: 'modules:calendar.holidays.lunarNewYear',
    regions: ['vn', 'cn'],
  },
  {
    id: 'lunarNewYearDay2',
    month: 1,
    day: 2,
    nameKey: 'modules:calendar.holidays.lunarNewYearDay2',
    regions: ['vn', 'cn'],
  },
  {
    id: 'lunarNewYearDay3',
    month: 1,
    day: 3,
    nameKey: 'modules:calendar.holidays.lunarNewYearDay3',
    regions: ['vn', 'cn'],
  },
  {
    id: 'lanternFestival',
    month: 1,
    day: 15,
    nameKey: 'modules:calendar.holidays.lanternFestival',
    regions: ['cn', 'vn'],
  },
  {
    id: 'hungKingsDay',
    month: 3,
    day: 10,
    nameKey: 'modules:calendar.holidays.hungKingsDay',
    regions: ['vn'],
  },
  {
    id: 'dragonBoat',
    month: 5,
    day: 5,
    nameKey: 'modules:calendar.holidays.dragonBoat',
    regions: ['cn', 'vn'],
  },
  {
    id: 'midAutumn',
    month: 8,
    day: 15,
    nameKey: 'modules:calendar.holidays.midAutumn',
    regions: ['vn', 'cn'],
  },
];

interface FixedSolarRule {
  id: string;
  mmdd: string;
  nameKey: string;
  regions: HolidayRegion[];
}

const FIXED_SOLAR_RULES: readonly FixedSolarRule[] = [
  {
    id: 'newYear',
    mmdd: '01-01',
    nameKey: 'modules:calendar.holidays.newYear',
    regions: ['intl', 'vn', 'cn'],
  },
  {
    id: 'valentinesDay',
    mmdd: '02-14',
    nameKey: 'modules:calendar.holidays.valentinesDay',
    regions: ['intl'],
  },
  {
    id: 'womensDay',
    mmdd: '03-08',
    nameKey: 'modules:calendar.holidays.womensDay',
    regions: ['intl', 'vn'],
  },
  {
    id: 'reunificationDay',
    mmdd: '04-30',
    nameKey: 'modules:calendar.holidays.reunificationDay',
    regions: ['vn'],
  },
  {
    id: 'labourDay',
    mmdd: '05-01',
    nameKey: 'modules:calendar.holidays.labourDay',
    regions: ['intl', 'vn', 'cn'],
  },
  {
    id: 'vnNationalDay',
    mmdd: '09-02',
    nameKey: 'modules:calendar.holidays.vnNationalDay',
    regions: ['vn'],
  },
  {
    id: 'cnNationalDay',
    mmdd: '10-01',
    nameKey: 'modules:calendar.holidays.cnNationalDay',
    regions: ['cn'],
  },
  {
    id: 'halloween',
    mmdd: '10-31',
    nameKey: 'modules:calendar.holidays.halloween',
    regions: ['intl'],
  },
  {
    id: 'vnTeachersDay',
    mmdd: '11-20',
    nameKey: 'modules:calendar.holidays.vnTeachersDay',
    regions: ['vn'],
  },
  {
    id: 'christmasEve',
    mmdd: '12-24',
    nameKey: 'modules:calendar.holidays.christmasEve',
    regions: ['intl'],
  },
  {
    id: 'christmas',
    mmdd: '12-25',
    nameKey: 'modules:calendar.holidays.christmas',
    regions: ['intl'],
  },
  {
    id: 'newYearsEve',
    mmdd: '12-31',
    nameKey: 'modules:calendar.holidays.newYearsEve',
    regions: ['intl'],
  },
];

const yearCache = new Map<number, PublicHoliday[]>();

function buildHolidaysForYear(year: number): PublicHoliday[] {
  const cached = yearCache.get(year);
  if (cached) return cached;

  const list: PublicHoliday[] = [];

  for (const rule of FIXED_SOLAR_RULES) {
    list.push({
      id: `${rule.id}-${year}`,
      dateKey: `${year}-${rule.mmdd}`,
      nameKey: rule.nameKey,
      regions: [...rule.regions],
    });
  }

  list.push({
    id: `qingming-${year}`,
    dateKey: computeQingming(year),
    nameKey: 'modules:calendar.holidays.qingming',
    regions: ['cn'],
  });

  list.push({
    id: `easter-${year}`,
    dateKey: computeEasterSunday(year),
    nameKey: 'modules:calendar.holidays.easter',
    regions: ['intl'],
  });

  const targetKeys = new Map<string, LunarRule>();
  for (const rule of LUNAR_RULES) {
    targetKeys.set(`${rule.month}-${rule.day}`, rule);
  }

  const endMs = Date.UTC(year + 1, 0, 1, 12);
  let curMs = Date.UTC(year, 0, 1, 12);
  while (curMs < endMs) {
    const dt = new Date(curMs);
    const parts = LUNAR_FMT.formatToParts(dt);
    const monthStr = parts.find((p) => p.type === 'month')?.value ?? '';
    const dayStr = parts.find((p) => p.type === 'day')?.value ?? '';
    // Skip intercalary (leap) lunar months such as "6bis".
    if (/^\d+$/.test(monthStr) && /^\d+$/.test(dayStr)) {
      const rule = targetKeys.get(`${Number(monthStr)}-${Number(dayStr)}`);
      if (rule) {
        const dateKey = dt.toISOString().slice(0, 10);
        if (rule.id === 'lunarNewYear') {
          list.push({
            id: `lunarNewYearEve-${year}`,
            dateKey: addDaysIso(dateKey, -1),
            nameKey: 'modules:calendar.holidays.lunarNewYearEve',
            regions: ['vn', 'cn'],
          });
        }
        list.push({
          id: `${rule.id}-${year}`,
          dateKey,
          nameKey: rule.nameKey,
          regions: [...rule.regions],
        });
      }
    }
    curMs += 86_400_000;
  }

  yearCache.set(year, list);
  return list;
}

export function getPublicHolidaysForYears(
  years: number[],
  enabledRegions: readonly HolidayRegion[],
): PublicHoliday[] {
  if (enabledRegions.length === 0 || years.length === 0) return [];
  const regionSet = new Set(enabledRegions);
  const seen = new Set<string>();
  const out: PublicHoliday[] = [];

  for (const year of years) {
    for (const h of buildHolidaysForYear(year)) {
      if (seen.has(h.id)) continue;
      if (!h.regions.some((r) => regionSet.has(r))) continue;
      seen.add(h.id);
      out.push(h);
    }
  }
  return out;
}

/**
 * Expands a [startDate, endDate] range (YYYY-MM-DD) clamped to [minDate, maxDate].
 */
export function expandDayOffRange(
  startDate: string,
  endDate: string,
  minDate: string,
  maxDate: string,
): string[] {
  const from = startDate > minDate ? startDate : minDate;
  const safeEnd = endDate >= startDate ? endDate : startDate;
  const to = safeEnd < maxDate ? safeEnd : maxDate;
  if (from > to) return [];

  const dates: string[] = [];
  let cur = from;
  // Guard against malformed date strings causing runaway loops.
  for (let i = 0; i < 400 && cur <= to; i++) {
    dates.push(cur);
    cur = addDaysIso(cur, 1);
  }
  return dates;
}
