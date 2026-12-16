import type { WeekType } from '../../shared/types/dto';

const MS_PER_DAY = 86_400_000;

/**
 * Parse a `YYYY-MM-DD` calendar date string to UTC midnight epoch milliseconds.
 * Using UTC midnight avoids DST 23h/25h day drift when counting calendar days.
 */
export function parseCalendarDateUtcMs(dateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    throw new Error(`Invalid calendar date string: ${dateStr}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Calendar date out of range: ${dateStr}`);
  }
  return ms;
}

export function formatUtcMsToDateStr(utcMs: number): string {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns ISO day of week: 1 = Monday .. 7 = Sunday.
 */
export function getIsoDayOfWeek(dateStr: string): number {
  const day = new Date(parseCalendarDateUtcMs(dateStr)).getUTCDay();
  return day === 0 ? 7 : day;
}

/**
 * Returns the start-of-week calendar date (`YYYY-MM-DD`) containing `dateStr`.
 */
export function getStartOfWeekDateStr(dateStr: string, firstDayOfWeek: 1 | 7): string {
  const utcMs = parseCalendarDateUtcMs(dateStr);
  const isoDay = getIsoDayOfWeek(dateStr);
  const offsetDays = firstDayOfWeek === 1 ? isoDay - 1 : isoDay % 7;
  return formatUtcMsToDateStr(utcMs - offsetDays * MS_PER_DAY);
}

/**
 * Returns the 7 `YYYY-MM-DD` dates in the week containing `dateStr`.
 */
export function getWeekDates(dateStr: string, firstDayOfWeek: 1 | 7 = 1): string[] {
  const startMs = parseCalendarDateUtcMs(getStartOfWeekDateStr(dateStr, firstDayOfWeek));
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(formatUtcMsToDateStr(startMs + i * MS_PER_DAY));
  }
  return dates;
}

/**
 * Computes whether `targetDateStr` falls in Week A or Week B based on the Monday-aligned
 * reference week containing `startDateStr` and its assigned `startType`.
 */
export function computeWeekType(
  targetDateStr: string,
  startDateStr: string,
  startType: WeekType,
): WeekType {
  const targetMondayMs = parseCalendarDateUtcMs(getStartOfWeekDateStr(targetDateStr, 1));
  const startMondayMs = parseCalendarDateUtcMs(getStartOfWeekDateStr(startDateStr, 1));
  const diffDays = Math.round((targetMondayMs - startMondayMs) / MS_PER_DAY);
  const diffWeeks = Math.trunc(diffDays / 7);
  const isEvenOffset = Math.abs(diffWeeks) % 2 === 0;
  if (isEvenOffset) {
    return startType;
  }
  return startType === 'A' ? 'B' : 'A';
}
