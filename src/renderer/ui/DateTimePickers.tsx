import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/useAppStore';
import { Button } from './Button';
import { Icon } from './Icon';
import { Popover } from './Popover';

export type PickerKind = 'date' | 'time' | 'datetime-local';

export interface DateTimeFieldProps {
  kind: PickerKind;
  label?: string | undefined;
  helperText?: string | undefined;
  error?: string | null | undefined;
  value?: string | undefined;
  min?: string | undefined;
  max?: string | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
  className?: string | undefined;
  'aria-label'?: string | undefined;
  onChange?: ((e: ChangeEvent<HTMLInputElement>) => void) | undefined;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function keyOf(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function todayLocalKey(): string {
  const d = new Date();
  return keyOf(d.getFullYear(), d.getMonth(), d.getDate());
}

function splitDateTime(val: string): { date: string; time: string } {
  if (!val) return { date: '', time: '' };
  const [datePart = '', timePart = ''] = val.split('T');
  return { date: datePart.slice(0, 10), time: timePart.slice(0, 5) };
}

function CalendarPanel({
  selectedDate,
  minDate,
  maxDate,
  onSelectDate,
  onClear,
}: {
  selectedDate: string;
  minDate?: string;
  maxDate?: string;
  onSelectDate: (dateKey: string) => void;
  onClear: () => void;
}): JSX.Element {
  const { t, i18n } = useTranslation(['common', 'modules']);
  const firstDayOfWeek = useAppStore((s) => s.settings?.general.firstDayOfWeek ?? 1);
  const locale = i18n.language || 'en';
  const todayKey = todayLocalKey();

  const [cursor, setCursor] = useState(() => {
    const base = selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? selectedDate : todayKey;
    const [y, m] = base.split('-').map(Number);
    return { year: y ?? 2026, month: (m ?? 1) - 1 };
  });

  useEffect(() => {
    if (!selectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) return;
    const [y, m] = selectedDate.split('-').map(Number);
    if (y && m) setCursor({ year: y, month: m - 1 });
  }, [selectedDate]);

  const weekStart = firstDayOfWeek === 7 ? 0 : 1;
  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const offset = (first.getDay() - weekStart + 7) % 7;
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(cursor.year, cursor.month, 1 - offset + i);
      const key = keyOf(d.getFullYear(), d.getMonth(), d.getDate());
      const disabled =
        (Boolean(minDate) && key < minDate!) || (Boolean(maxDate) && key > maxDate!);
      return {
        key,
        day: d.getDate(),
        inMonth: d.getMonth() === cursor.month,
        disabled,
      };
    });
  }, [cursor, weekStart, minDate, maxDate]);

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + weekStart + i)));
  }, [locale, weekStart]);

  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(cursor.year, cursor.month, 1),
  );

  const shiftMonth = (delta: number): void => {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="sp-dp">
      <div className="sp-dp-head">
        <strong className="sp-dp-title">{monthLabel}</strong>
        <div className="sp-row" style={{ gap: 2 }}>
          <Button
            variant="ghost"
            iconOnly
            onClick={() => shiftMonth(-1)}
            aria-label={t('modules:calendar.prevMonth')}
          >
            <Icon name="chevron-left" size={15} />
          </Button>
          <Button
            variant="ghost"
            iconOnly
            onClick={() => shiftMonth(1)}
            aria-label={t('modules:calendar.nextMonth')}
          >
            <Icon name="chevron-right" size={15} />
          </Button>
        </div>
      </div>

      <div className="sp-dp-weekdays">
        {weekdayLabels.map((lbl, idx) => (
          <span key={idx}>{lbl}</span>
        ))}
      </div>

      <div className="sp-dp-grid">
        {cells.map((cell) => {
          const isSelected = cell.key === selectedDate;
          const isToday = cell.key === todayKey;
          const cls = [
            'sp-dp-day',
            'num',
            cell.inMonth ? '' : 'is-outside',
            isToday ? 'is-today' : '',
            isSelected ? 'is-selected' : '',
          ]
            .join(' ')
            .trim();
          return (
            <button
              key={cell.key}
              type="button"
              disabled={cell.disabled}
              className={cls}
              onClick={() => onSelectDate(cell.key)}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <div className="sp-dp-foot">
        <Button size="sm" variant="ghost" onClick={onClear}>
          {t('common:actions.clear')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onSelectDate(todayKey)}>
          {t('modules:calendar.goToday')}
        </Button>
      </div>
    </div>
  );
}

function TimeColumnsPanel({
  hour,
  minute,
  onPickHour,
  onPickMinute,
}: {
  hour: string;
  minute: string;
  onPickHour: (h: string) => void;
  onPickMinute: (m: string) => void;
}): JSX.Element {
  const hourListRef = useRef<HTMLDivElement | null>(null);
  const minListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const scrollToSelected = (container: HTMLDivElement | null): void => {
      if (!container) return;
      const active = container.querySelector('.is-selected') as HTMLElement | null;
      if (active) {
        container.scrollTop = Math.max(0, active.offsetTop - container.clientHeight / 2 + 16);
      }
    };
    scrollToSelected(hourListRef.current);
    scrollToSelected(minListRef.current);
  }, []);

  return (
    <div className="sp-tp-cols">
      <div ref={hourListRef} className="sp-tp-col">
        {HOURS.map((h) => (
          <button
            key={h}
            type="button"
            className={`sp-tp-cell num ${h === hour ? 'is-selected' : ''}`.trim()}
            onClick={() => onPickHour(h)}
          >
            {h}
          </button>
        ))}
      </div>
      <div ref={minListRef} className="sp-tp-col">
        {MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            className={`sp-tp-cell num ${m === minute ? 'is-selected' : ''}`.trim()}
            onClick={() => onPickMinute(m)}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}

export function DateTimeField({
  kind,
  label,
  helperText,
  error,
  value = '',
  min,
  max,
  disabled = false,
  id,
  className = '',
  'aria-label': ariaLabel,
  onChange,
}: DateTimeFieldProps): JSX.Element {
  const { i18n } = useTranslation(['common']);
  const autoId = useId();
  const triggerId = id ?? autoId;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  const locale = i18n.language || 'en';
  const emit = (next: string): void => {
    onChange?.({ target: { value: next } } as ChangeEvent<HTMLInputElement>);
  };

  const parts = splitDateTime(value);
  const activeDate = kind === 'date' ? value.slice(0, 10) : parts.date;
  const activeTime = kind === 'time' ? value.slice(0, 5) : parts.time;
  const [curHour = '08', curMin = '00'] = activeTime ? activeTime.split(':') : ['08', '00'];

  const displayText = useMemo(() => {
    if (!value) return kind === 'time' ? '--:--' : kind === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD · --:--';
    const fmtDate = (iso: string): string => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(`${iso}T12:00:00`));
    };
    if (kind === 'time') return activeTime || value;
    if (kind === 'date') return fmtDate(activeDate);
    return `${fmtDate(activeDate)}${activeTime ? ` · ${activeTime}` : ''}`;
  }, [value, kind, locale, activeDate, activeTime]);

  const minDate = min ? min.slice(0, 10) : undefined;
  const maxDate = max ? max.slice(0, 10) : undefined;

  return (
    <div className="sp-field">
      {label ? (
        <label className="sp-label" htmlFor={triggerId}>
          {label}
        </label>
      ) : null}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        aria-expanded={open}
        className={`sp-input sp-picker-trigger ${open ? 'is-open' : ''} ${!value ? 'is-placeholder' : ''} ${error ? 'has-error' : ''} ${className}`.trim()}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span className="sp-select-value num">{displayText}</span>
        <Icon name={kind === 'time' ? 'focus' : 'timetable'} size={16} />
      </button>

      <Popover open={open} anchorRef={triggerRef} onClose={() => setOpen(false)}>
        {kind === 'date' ? (
          <CalendarPanel
            selectedDate={activeDate}
            {...(minDate ? { minDate } : {})}
            {...(maxDate ? { maxDate } : {})}
            onSelectDate={(d) => {
              emit(d);
              setOpen(false);
            }}
            onClear={() => {
              emit('');
              setOpen(false);
            }}
          />
        ) : kind === 'time' ? (
          <TimeColumnsPanel
            hour={activeTime ? curHour : ''}
            minute={activeTime ? curMin : ''}
            onPickHour={(h) => emit(`${h}:${curMin || '00'}`)}
            onPickMinute={(m) => {
              emit(`${curHour || '08'}:${m}`);
              setOpen(false);
            }}
          />
        ) : (
          <div className="sp-dtp-wrap">
            <CalendarPanel
              selectedDate={activeDate}
              {...(minDate ? { minDate } : {})}
              {...(maxDate ? { maxDate } : {})}
              onSelectDate={(d) => emit(`${d}T${activeTime || '09:00'}`)}
              onClear={() => {
                emit('');
                setOpen(false);
              }}
            />
            <TimeColumnsPanel
              hour={activeTime ? curHour : ''}
              minute={activeTime ? curMin : ''}
              onPickHour={(h) => emit(`${activeDate || todayLocalKey()}T${h}:${curMin || '00'}`)}
              onPickMinute={(m) => emit(`${activeDate || todayLocalKey()}T${curHour || '09'}:${m}`)}
            />
          </div>
        )}
      </Popover>

      {error ? (
        <span className="sp-error-text">
          <Icon name="warning" size={14} />
          {error}
        </span>
      ) : helperText ? (
        <span className="sp-caption">{helperText}</span>
      ) : null}
    </div>
  );
}
