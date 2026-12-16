import type { DateFormat, SupportedLocale, TimeFormat } from '../types/dto';
import { getIntlTag } from './locales';

export function formatDateTimeLocal(
  isoOrDate: string,
  locale: SupportedLocale,
  dateFormat: DateFormat = 'auto',
  timeFormat: TimeFormat = '24h',
  includeTime = true,
): string {
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate);
  const date = isDateOnly ? new Date(`${isoOrDate}T12:00:00`) : new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  let datePart: string;
  if (dateFormat === 'YYYY-MM-DD') {
    datePart = `${y}-${m}-${d}`;
  } else if (dateFormat === 'DD/MM/YYYY') {
    datePart = `${d}/${m}/${y}`;
  } else if (dateFormat === 'MM/DD/YYYY') {
    datePart = `${m}/${d}/${y}`;
  } else {
    datePart = new Intl.DateTimeFormat(getIntlTag(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  }

  if (!includeTime || isDateOnly) {
    return datePart;
  }

  const timePart = new Intl.DateTimeFormat(getIntlTag(locale), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  }).format(date);

  return `${datePart} ${timePart}`;
}

export function formatNumberLocal(
  value: number,
  locale: SupportedLocale,
  maximumFractionDigits = 1,
): string {
  return new Intl.NumberFormat(getIntlTag(locale), { maximumFractionDigits }).format(value);
}

export function formatRelativeDaysLocal(
  targetIso: string,
  nowIso: string,
  locale: SupportedLocale,
): string {
  const diffMs = Date.parse(targetIso) - Date.parse(nowIso);
  const diffDays = Math.round(diffMs / 86_400_000);
  const rtf = new Intl.RelativeTimeFormat(getIntlTag(locale), { numeric: 'auto' });
  return rtf.format(diffDays, 'day');
}
