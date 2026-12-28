import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ALL_HOLIDAY_REGIONS,
  expandDayOffRange,
  getPublicHolidaysForYears,
  type HolidayRegion,
} from '../../../shared/holidays/publicHolidays';
import type {
  SubjectDto,
  SupportedLocale,
  TaskWithSubtasksDto,
  TimetableHoliday,
} from '../../../shared/types/dto';
import type { NavRoute } from '../../app/RouterShell';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EASE_OUT_EXPO, Icon, SPRING_SMOOTH, SkeletonList, useMotion } from '../../ui';
import { TaskDetailModal } from '../homework/TaskDetailModal';
import { TaskFormModal } from '../homework/TaskFormModal';
import { TimetableHolidaysModal } from '../timetable/TimetableModals';

type EventKind = 'dayoff' | 'holiday' | 'task' | 'exam' | 'milestone';

interface CalendarEvent {
  id: string;
  taskId?: string | undefined;
  kind: EventKind;
  title: string;
  description?: string | null | undefined;
  dateKey: string;
  time: string | null;
  color: string;
  done: boolean;
  route?: NavRoute;
  regions?: HolidayRegion[];
}

const KIND_COLOR: Record<EventKind, string> = {
  dayoff: 'var(--warning)',
  holiday: 'var(--success)',
  task: 'var(--primary)',
  exam: 'var(--spark)',
  milestone: 'var(--orchid)',
};

const KIND_ORDER: Record<EventKind, number> = {
  dayoff: 0,
  holiday: 1,
  exam: 2,
  task: 3,
  milestone: 4,
};

const MAX_CHIPS = 3;
const REGIONS_STORAGE_KEY = 'sp-cal-holiday-regions';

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

function loadSavedRegions(): HolidayRegion[] {
  try {
    const raw = window.localStorage.getItem(REGIONS_STORAGE_KEY);
    if (!raw) return [...ALL_HOLIDAY_REGIONS];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((r): r is HolidayRegion =>
        ALL_HOLIDAY_REGIONS.includes(r as HolidayRegion),
      );
    }
  } catch {
    // Ignore storage errors
  }
  return [...ALL_HOLIDAY_REGIONS];
}

export function CalendarView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const setActiveRoute = useAppStore((s) => s.setActiveRoute);
  const setSettings = useAppStore((s) => s.setSettings);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const showToast = useAppStore((s) => s.showToast);

  const locale = ((i18n.language as SupportedLocale) || 'en') as string;
  const todayKey = bootstrap?.todayIso.slice(0, 10) ?? keyOf(1970, 0, 1);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [navDir, setNavDir] = useState<1 | -1>(1);
  const motionLevel = useMotion();
  const [selected, setSelected] = useState<string>(todayKey);
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  const [tasks, setTasks] = useState<TaskWithSubtasksDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskWithSubtasksDto | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [holidaysModalOpen, setHolidaysModalOpen] = useState(false);
  const [enabledRegions, setEnabledRegions] = useState<HolidayRegion[]>(loadSavedRegions);

  const load = useCallback(async () => {
    const [taskRes, examRes, ibRes, progTrRes, subjRes] = await Promise.all([
      window.studyPlanner.tasks.list({ status: 'all' }),
      window.studyPlanner.exams.list({ includeCompleted: true }),
      window.studyPlanner.ib.listCoreItems(),
      window.studyPlanner.programs.listTrackerItems(),
      window.studyPlanner.subjects.list({ includeArchived: true }),
    ]);
    const loadedSubjects: SubjectDto[] = subjRes.ok ? subjRes.data : [];
    setSubjects(loadedSubjects);
    setTasks(taskRes.ok ? taskRes.data : []);
    const colorOf = (id: string | null, fallback: string): string =>
      loadedSubjects.find((s) => s.id === id)?.color ?? fallback;
    const out: CalendarEvent[] = [];

    if (taskRes.ok) {
      for (const task of taskRes.data) {
        if (!task.dueAt) continue;
        const p = toLocalParts(task.dueAt);
        out.push({
          id: `task-${task.id}`,
          taskId: task.id,
          kind: 'task',
          title: task.title,
          description: task.description,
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
    if (progTrRes.ok) {
      for (const item of progTrRes.data) {
        if (item.targetDate) {
          const p = toLocalParts(item.targetDate);
          out.push({
            id: `prog-tr-${item.id}`,
            kind: 'milestone',
            title: item.title,
            dateKey: p.dateKey,
            time: p.time,
            color: colorOf(item.subjectId, KIND_COLOR.milestone),
            done: item.status === 'completed',
            route: 'ib-tracker',
          });
        }
        for (const ms of item.milestones) {
          if (!ms.dueAt) continue;
          const p = toLocalParts(ms.dueAt);
          out.push({
            id: `prog-ms-${ms.id}`,
            kind: 'milestone',
            title: `${item.title} · ${ms.title}`,
            dateKey: p.dateKey,
            time: p.time,
            color: colorOf(item.subjectId, KIND_COLOR.milestone),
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
        year: d.getFullYear(),
      };
    });
  }, [cursor, weekStart]);

  const userHolidays = useMemo(
    () => settings?.timetable.holidays ?? [],
    [settings?.timetable.holidays],
  );

  const { byDay, dayOffDates } = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const offDates = new Set<string>();
    const pushEvent = (ev: CalendarEvent): void => {
      const list = map.get(ev.dateKey);
      if (list) list.push(ev);
      else map.set(ev.dateKey, [ev]);
    };

    const minDate = cells[0]?.key ?? todayKey;
    const maxDate = cells[cells.length - 1]?.key ?? todayKey;
    const expandedMin = minDate < selected ? minDate : selected;
    const expandedMax = maxDate > selected ? maxDate : selected;

    for (const h of userHolidays) {
      for (const dateKey of expandDayOffRange(h.startDate, h.endDate, expandedMin, expandedMax)) {
        offDates.add(dateKey);
        pushEvent({
          id: `dayoff-${h.id}-${dateKey}`,
          kind: 'dayoff',
          title: h.title,
          dateKey,
          time: null,
          color: KIND_COLOR.dayoff,
          done: false,
          route: 'timetable',
        });
      }
    }

    const years = Array.from(
      new Set([...cells.map((c) => c.year), Number(selected.slice(0, 4)) || cursor.year]),
    );
    for (const pub of getPublicHolidaysForYears(years, enabledRegions)) {
      pushEvent({
        id: `pub-${pub.id}`,
        kind: 'holiday',
        title: t(pub.nameKey),
        dateKey: pub.dateKey,
        time: null,
        color: KIND_COLOR.holiday,
        done: false,
        regions: pub.regions,
      });
    }

    for (const ev of events ?? []) {
      pushEvent(ev);
    }

    for (const list of map.values()) {
      list.sort((a, b) => {
        const orderDiff = KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
        if (orderDiff !== 0) return orderDiff;
        return (a.time ?? '99:99').localeCompare(b.time ?? '99:99');
      });
    }

    return { byDay: map, dayOffDates: offDates };
  }, [cells, cursor.year, enabledRegions, events, selected, t, todayKey, userHolidays]);

  const toggleRegion = (region: HolidayRegion): void => {
    setEnabledRegions((prev) => {
      const next = prev.includes(region) ? prev.filter((r) => r !== region) : [...prev, region];
      try {
        window.localStorage.setItem(REGIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const saveHolidays = async (nextHolidays: TimetableHoliday[]): Promise<void> => {
    if (!settings) return;
    const res = await window.studyPlanner.settings.update({
      timetable: { ...settings.timetable, holidays: nextHolidays },
    });
    if (res.ok) {
      setSettings(res.data);
      bumpDataRevision();
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const markDateAsDayOff = async (dateKey: string, title: string): Promise<void> => {
    const next: TimetableHoliday[] = [
      ...userHolidays,
      { id: `hol-${Date.now()}`, title, startDate: dateKey, endDate: dateKey },
    ].sort((a, b) => a.startDate.localeCompare(b.startDate));
    await saveHolidays(next);
    showToast(t('modules:calendar.alreadyDayOff'), 'success');
  };

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    // 2024-01-07 is a Sunday.
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + weekStart + i)));
  }, [locale, weekStart]);

  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(cursor.year, cursor.month, 1),
  );

  const shiftMonth = (delta: number): void => {
    setNavDir(delta >= 0 ? 1 : -1);
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const goToday = (): void => {
    const now = new Date();
    const targetVal = now.getFullYear() * 12 + now.getMonth();
    const currentVal = cursor.year * 12 + cursor.month;
    setNavDir(targetVal >= currentVal ? 1 : -1);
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

  const regionLabel = (region: HolidayRegion): string =>
    t(
      region === 'vn'
        ? 'modules:calendar.regionVn'
        : region === 'cn'
          ? 'modules:calendar.regionCn'
          : 'modules:calendar.regionIntl',
    );

  const enabledMods = settings?.features?.enabledModules ?? [
    'today',
    'timetable',
    'calendar',
    'homework',
    'exams',
    'grades',
    'focus',
    'ib-tracker',
  ];
  const isIb = settings?.profile.primaryProgramId === 'ib-dp';
  const legendItems: { kind: EventKind; key: string }[] = [
    { kind: 'task', key: 'modules:calendar.legendTask' },
    ...(enabledMods.includes('exams')
      ? [{ kind: 'exam' as const, key: 'modules:calendar.legendExam' }]
      : []),
    ...(enabledMods.includes('ib-tracker')
      ? [
          {
            kind: 'milestone' as const,
            key: isIb ? 'modules:calendar.legendMilestone' : 'modules:programs.milestonesLabel',
          },
        ]
      : []),
    { kind: 'dayoff', key: 'modules:calendar.legendDayOff' },
    { kind: 'holiday', key: 'modules:calendar.legendHoliday' },
  ];

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-row">
          <motion.h2
            key={`${cursor.year}-${cursor.month}`}
            className="sp-display"
            style={{ minWidth: 200 }}
            initial={motionLevel === 'full' ? { opacity: 0, x: navDir * 14 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            {monthTitle}
          </motion.h2>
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

        <div className="sp-row" style={{ gap: 'var(--space-3)' }}>
          <div className="sp-row sp-cal-legend" style={{ gap: 'var(--space-3)' }}>
            {legendItems.map((item) => (
              <span key={item.kind} className="sp-row" style={{ gap: 'var(--space-1)' }}>
                <span className="sp-cal-dot" style={{ background: KIND_COLOR[item.kind] }} />
                <span className="sp-caption">{t(item.key)}</span>
              </span>
            ))}
          </div>

          <div
            className="sp-row"
            style={{ gap: 'var(--space-1)' }}
            role="group"
            aria-label={t('modules:calendar.regionsLabel')}
          >
            {ALL_HOLIDAY_REGIONS.map((region) => {
              const active = enabledRegions.includes(region);
              return (
                <button
                  key={region}
                  type="button"
                  aria-pressed={active}
                  className={`sp-cal-region-btn ${active ? 'is-active' : ''}`}
                  onClick={() => toggleRegion(region)}
                >
                  {regionLabel(region)}
                </button>
              );
            })}
          </div>

          <Button size="sm" onClick={() => setHolidaysModalOpen(true)}>
            <Icon name="calendar" size={14} />
            <span>{t('modules:timetable.daysOff')}</span>
          </Button>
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
          <motion.div
            key={`${cursor.year}-${cursor.month}`}
            className="sp-cal-grid"
            initial={motionLevel === 'full' ? { opacity: 0, x: navDir * 24 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          >
            {cells.map((cell) => {
              const dayEvents = byDay.get(cell.key) ?? [];
              const isToday = cell.key === todayKey;
              const isDayOff = dayOffDates.has(cell.key);
              const isSelected = cell.key === selected;
              const cls = [
                'sp-cal-cell',
                cell.inMonth ? '' : 'is-outside',
                isDayOff ? 'is-dayoff' : '',
                isSelected ? 'is-selected' : '',
              ]
                .join(' ')
                .trim();
              return (
                <button
                  key={cell.key}
                  type="button"
                  className={cls}
                  style={{ position: 'relative' }}
                  onClick={() => setSelected(cell.key)}
                  aria-label={cell.key}
                  aria-pressed={isSelected}
                >
                  {isSelected ? (
                    <motion.span
                      {...(motionLevel === 'off' ? {} : { layoutId: 'sp-cal-selected-ring' })}
                      className="sp-cal-selected-ring"
                      aria-hidden="true"
                      transition={motionLevel === 'full' ? SPRING_SMOOTH : { duration: 0.01 }}
                    />
                  ) : null}
                  <span className={`sp-cal-daynum num ${isToday ? 'is-today' : ''}`}>
                    {cell.day}
                  </span>
                  {dayEvents.slice(0, MAX_CHIPS).map((ev) => (
                    <span
                      key={ev.id}
                      className={`sp-cal-chip ${ev.done ? 'is-done' : ''} ${ev.kind === 'holiday' ? 'is-holiday' : ''}`.trim()}
                      style={{ '--chip-color': ev.color } as CSSProperties}
                      title={ev.title}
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
          </motion.div>
        </div>

        <Card title={selectedLabel}>
          <motion.div
            key={selected}
            initial={motionLevel === 'full' ? { opacity: 0, y: 6 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          >
          {selectedEvents.length === 0 ? (
            <p className="sp-muted" style={{ margin: 0 }}>
              {t('modules:calendar.noEvents')}
            </p>
          ) : (
            <div className="sp-divider-list">
              {selectedEvents.map((ev) => {
                if (ev.kind === 'holiday') {
                  return (
                    <div key={ev.id} className="sp-divider-row" style={{ flexWrap: 'nowrap' }}>
                      <div className="sp-stack" style={{ gap: 4, minWidth: 0, flex: 1 }}>
                        <span className="sp-row-nowrap">
                          <span className="sp-cal-dot" style={{ background: ev.color }} />
                          <span
                            className="sp-truncate"
                            dir="auto"
                            title={ev.title}
                            style={{ color: 'var(--text)', fontWeight: 500 }}
                          >
                            {ev.title}
                          </span>
                        </span>
                        <div className="sp-row" style={{ gap: 'var(--space-1)' }}>
                          {(ev.regions ?? []).map((r) => (
                            <Badge key={r} tone="success">
                              {regionLabel(r)}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {!dayOffDates.has(selected) ? (
                        <Button
                          size="sm"
                          onClick={() => void markDateAsDayOff(selected, ev.title)}
                        >
                          {t('modules:calendar.markAsDayOff')}
                        </Button>
                      ) : null}
                    </div>
                  );
                }

                if (ev.kind === 'dayoff') {
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className="sp-divider-row sp-cal-event"
                      style={{ flexWrap: 'nowrap' }}
                      onClick={() => setHolidaysModalOpen(true)}
                    >
                      <span className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
                        <span className="sp-cal-dot" style={{ background: ev.color }} />
                        <span
                          className="sp-truncate"
                          dir="auto"
                          title={ev.title}
                          style={{ textAlign: 'left', color: 'var(--text)' }}
                        >
                          {ev.title}
                        </span>
                      </span>
                      <Badge tone="warning">{t('modules:timetable.dayOffBadge')}</Badge>
                    </button>
                  );
                }

                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="sp-divider-row sp-cal-event"
                    style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}
                    onClick={() => {
                      if (ev.kind === 'task' && ev.taskId) {
                        setViewingTaskId(ev.taskId);
                      } else if (ev.route) {
                        setActiveRoute(ev.route);
                      }
                    }}
                  >
                    <span
                      className="sp-row-nowrap"
                      style={{ minWidth: 0, flex: 1, alignItems: 'flex-start' }}
                    >
                      <span
                        className="sp-cal-dot"
                        style={{ background: ev.color, marginTop: 6 }}
                      />
                      <span className="sp-stack" style={{ gap: 2, minWidth: 0, flex: 1 }}>
                        <span
                          dir="auto"
                          className="sp-truncate"
                          title={ev.title}
                          style={{
                            textAlign: 'left',
                            textDecoration: ev.done ? 'line-through' : 'none',
                            color: ev.done ? 'var(--text-muted)' : 'var(--text)',
                          }}
                        >
                          {ev.title}
                        </span>
                        {ev.description && ev.description.trim() ? (
                          <span className="sp-task-desc-preview sp-task-desc-preview-1" dir="auto">
                            {ev.description}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                      {ev.done ? (
                        <Badge tone="success">{t('modules:calendar.done')}</Badge>
                      ) : ev.dateKey < todayKey ? (
                        <Badge tone="danger">{t('modules:calendar.overdue')}</Badge>
                      ) : null}
                      {ev.time ? <span className="sp-caption num">{ev.time}</span> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          </motion.div>
        </Card>
      </div>

      <TimetableHolidaysModal
        open={holidaysModalOpen}
        todayIso={selected || todayKey}
        holidays={userHolidays}
        onClose={() => setHolidaysModalOpen(false)}
        onSaveHolidays={saveHolidays}
      />

      {(() => {
        const viewingTask = viewingTaskId
          ? (tasks.find((tk) => tk.id === viewingTaskId) ?? null)
          : null;
        const subjectMap = new Map(subjects.map((s) => [s.id, s]));
        return (
          <>
            <TaskDetailModal
              task={viewingTask}
              subject={viewingTask?.subjectId ? subjectMap.get(viewingTask.subjectId) : undefined}
              onClose={() => setViewingTaskId(null)}
              onEdit={(tk) => {
                setViewingTaskId(null);
                setEditingTask(tk);
                setTaskModalOpen(true);
              }}
              onChanged={bumpDataRevision}
            />
            <TaskFormModal
              open={taskModalOpen}
              subjects={subjects.filter((s) => !s.archivedAt)}
              editingTask={editingTask}
              onClose={() => setTaskModalOpen(false)}
              onSaved={bumpDataRevision}
            />
          </>
        );
      })()}
    </div>
  );
}
