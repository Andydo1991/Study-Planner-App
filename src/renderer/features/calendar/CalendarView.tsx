import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { SubjectDto, SupportedLocale } from '../../../shared/types/dto';
import type { NavRoute } from '../../app/RouterShell';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, Icon, SkeletonList } from '../../ui';

type EventKind = 'task' | 'exam' | 'milestone';

interface CalendarEvent {
  id: string;
  kind: EventKind;
  title: string;
  dateKey: string;
  time: string | null;
  color: string;
  done: boolean;
  route: NavRoute;
}

const KIND_COLOR: Record<EventKind, string> = {
  task: 'var(--primary)',
  exam: 'var(--spark)',
  milestone: 'var(--orchid)',
};
const MAX_CHIPS = 3;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function keyOf(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

// Date-only strings stay as-is; full ISO instants are converted to the local calendar day.
function toLocalParts(iso: string): { dateKey: string; time: string | null } {
  if (iso.length === 10) return { dateKey: iso, time: null };
  const d = new Date(iso);
  return {
    dateKey: keyOf(d.getFullYear(), d.getMonth(), d.getDate()),
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export function CalendarView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const setActiveRoute = useAppStore((s) => s.setActiveRoute);

  const locale = ((i18n.language as SupportedLocale) || 'en') as string;
  const todayKey = bootstrap?.todayIso.slice(0, 10) ?? keyOf(1970, 0, 1);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selected, setSelected] = useState<string>(todayKey);
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);

  const load = useCallback(async () => {
    const [taskRes, examRes, ibRes, subjRes] = await Promise.all([
      window.studyPlanner.tasks.list({ status: 'all' }),
      window.studyPlanner.exams.list({ includeCompleted: true }),
      window.studyPlanner.ib.listCoreItems(),
      window.studyPlanner.subjects.list({ includeArchived: true }),
    ]);
    const subjects: SubjectDto[] = subjRes.ok ? subjRes.data : [];
    const colorOf = (id: string | null, fallback: string): string =>
      subjects.find((s) => s.id === id)?.color ?? fallback;
    const out: CalendarEvent[] = [];

    if (taskRes.ok) {
      for (const task of taskRes.data) {
        if (!task.dueAt) continue;
        const p = toLocalParts(task.dueAt);
        out.push({
          id: `task-${task.id}`,
          kind: 'task',
          title: task.title,
          dateKey: p.dateKey,
          time: p.time,
          color: colorOf(task.subjectId, KIND_COLOR.task),
          done: task.status === 'completed',
          route: 'homework',
        });
      }
    }
    if (examRes.ok) {
      for (const exam of examRes.data) {
        const p = toLocalParts(exam.examAt);
        out.push({
          id: `exam-${exam.id}`,
          kind: 'exam',
          title: exam.title,
          dateKey: p.dateKey,
          time: p.time,
          color: colorOf(exam.subjectId, KIND_COLOR.exam),
          done: exam.status === 'completed',
          route: 'exams',
        });
      }
    }
    if (ibRes.ok) {
      for (const item of ibRes.data) {
        for (const ms of item.milestones) {
          if (!ms.dueAt) continue;
          const p = toLocalParts(ms.dueAt);
          out.push({
            id: `ms-${ms.id}`,
            kind: 'milestone',
            title: `${item.category} · ${ms.title}`,
            dateKey: p.dateKey,
            time: p.time,
            color: KIND_COLOR.milestone,
            done: ms.isCompleted,
            route: 'ib-tracker',
          });
        }
      }
    }
    out.sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
    setEvents(out);
  }, []);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events ?? []) {
      const list = map.get(ev.dateKey);
      if (list) list.push(ev);
      else map.set(ev.dateKey, [ev]);
    }
    return map;
  }, [events]);

  const weekStart = settings?.general.firstDayOfWeek === 7 ? 0 : 1; // JS weekday index of column 0
  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const offset = (first.getDay() - weekStart + 7) % 7;
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const rows = Math.ceil((offset + daysInMonth) / 7);
    return Array.from({ length: rows * 7 }, (_, i) => {
      const d = new Date(cursor.year, cursor.month, 1 - offset + i);
      return {
        key: keyOf(d.getFullYear(), d.getMonth(), d.getDate()),
        day: d.getDate(),
        inMonth: d.getMonth() === cursor.month,
      };
    });
  }, [cursor, weekStart]);

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    // 2024-01-07 is a Sunday.
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + weekStart + i)));
  }, [locale, weekStart]);

  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(cursor.year, cursor.month, 1),
  );

  const shiftMonth = (delta: number): void =>
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });

  const goToday = (): void => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelected(todayKey);
  };

  if (!events) return <SkeletonList count={4} />;

  const selectedEvents = byDay.get(selected) ?? [];
  const selectedLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${selected}T12:00:00`));

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-row">
          <h2 className="sp-display" style={{ minWidth: 200 }}>
            {monthTitle}
          </h2>
          <Button
            variant="ghost"
            iconOnly
            onClick={() => shiftMonth(-1)}
            aria-label={t('modules:calendar.prevMonth')}
            title={t('modules:calendar.prevMonth')}
          >
            <Icon name="chevron-left" size={18} />
          </Button>
          <Button
            variant="ghost"
            iconOnly
            onClick={() => shiftMonth(1)}
            aria-label={t('modules:calendar.nextMonth')}
            title={t('modules:calendar.nextMonth')}
          >
            <Icon name="chevron-right" size={18} />
          </Button>
          <Button size="sm" onClick={goToday}>
            {t('modules:calendar.goToday')}
          </Button>
        </div>
        <div className="sp-row sp-cal-legend">
          {(['task', 'exam', 'milestone'] as EventKind[]).map((kind) => (
            <span key={kind} className="sp-row" style={{ gap: 'var(--space-1)' }}>
              <span className="sp-cal-dot" style={{ background: KIND_COLOR[kind] }} />
              <span className="sp-caption">
                {t(
                  kind === 'task'
                    ? 'modules:calendar.legendTask'
                    : kind === 'exam'
                      ? 'modules:calendar.legendExam'
                      : 'modules:calendar.legendMilestone',
                )}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="sp-cal-layout">
        <div className="sp-card sp-cal">
          <div className="sp-cal-head">
            {weekdayLabels.map((label, i) => (
              <span key={i} className="sp-eyebrow">
                {label}
              </span>
            ))}
          </div>
          <div className="sp-cal-grid">
            {cells.map((cell) => {
              const dayEvents = byDay.get(cell.key) ?? [];
              const isToday = cell.key === todayKey;
              const cls = [
                'sp-cal-cell',
                cell.inMonth ? '' : 'is-outside',
                cell.key === selected ? 'is-selected' : '',
              ]
                .join(' ')
                .trim();
              return (
                <button
                  key={cell.key}
                  type="button"
                  className={cls}
                  onClick={() => setSelected(cell.key)}
                  aria-label={cell.key}
                  aria-pressed={cell.key === selected}
                >
                  <span className={`sp-cal-daynum num ${isToday ? 'is-today' : ''}`}>
                    {cell.day}
                  </span>
                  {dayEvents.slice(0, MAX_CHIPS).map((ev) => (
                    <span
                      key={ev.id}
                      className={`sp-cal-chip ${ev.done ? 'is-done' : ''}`}
                      style={{ '--chip-color': ev.color } as CSSProperties}
                      dir="auto"
                    >
                      {ev.title}
                    </span>
                  ))}
                  {dayEvents.length > MAX_CHIPS ? (
                    <span className="sp-caption">
                      {t('modules:calendar.more', { count: dayEvents.length - MAX_CHIPS })}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <Card title={selectedLabel}>
          {selectedEvents.length === 0 ? (
            <p className="sp-muted" style={{ margin: 0 }}>
              {t('modules:calendar.noEvents')}
            </p>
          ) : (
            <div className="sp-divider-list">
              {selectedEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="sp-divider-row sp-cal-event"
                  onClick={() => setActiveRoute(ev.route)}
                >
                  <span className="sp-row" style={{ gap: 'var(--space-2)', minWidth: 0 }}>
                    <span className="sp-cal-dot" style={{ background: ev.color }} />
                    <span
                      dir="auto"
                      style={{
                        textAlign: 'left',
                        textDecoration: ev.done ? 'line-through' : 'none',
                        color: ev.done ? 'var(--text-muted)' : 'var(--text)',
                      }}
                    >
                      {ev.title}
                    </span>
                  </span>
                  <span className="sp-row" style={{ gap: 'var(--space-2)' }}>
                    {ev.done ? (
                      <Badge tone="success">{t('modules:calendar.done')}</Badge>
                    ) : ev.dateKey < todayKey ? (
                      <Badge tone="danger">{t('modules:calendar.overdue')}</Badge>
                    ) : null}
                    {ev.time ? <span className="sp-caption num">{ev.time}</span> : null}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
