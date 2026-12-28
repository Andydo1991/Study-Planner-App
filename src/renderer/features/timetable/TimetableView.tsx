import { motion, type MotionStyle } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_TIMETABLE_PERIODS } from '../../../shared/constants/defaults';
import type {
  SubjectDto,
  SupportedLocale,
  TimetableHoliday,
  TimetablePeriodDef,
  TimetableSlotDto,
  WeekScheduleDto,
} from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, EASE_OUT_EXPO, Icon, SPRING_SNAPPY, SkeletonList, useMotion } from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';
import {
  TimetableHolidaysModal,
  TimetableScheduleModal,
  TimetableSlotModal,
} from './TimetableModals';

function addDaysIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + days));
  return dt.toISOString().slice(0, 10);
}

function isoWeekday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1)).getUTCDay();
  return day === 0 ? 7 : day;
}

function mondayOfWeek(dateStr: string): string {
  return addDaysIso(dateStr, -(isoWeekday(dateStr) - 1));
}

export function TimetableView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const openSubjectsSettings = useAppStore((s) => s.openSubjectsSettings);

  const todayIso = bootstrap?.todayIso ?? new Date().toISOString().slice(0, 10);
  const locale = (i18n.language as SupportedLocale) || 'en';
  const motionLevel = useMotion();
  const [cursorDate, setCursorDate] = useState(todayIso);
  const [weekDir, setWeekDir] = useState<1 | -1>(1);
  const [schedule, setSchedule] = useState<WeekScheduleDto | null>(null);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimetableSlotDto | null>(null);
  const [draftCell, setDraftCell] = useState({
    day: 1,
    period: 1,
    startTime: '08:15',
    endTime: '09:05',
  });
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [holidaysModalOpen, setHolidaysModalOpen] = useState(false);

  const load = useCallback(async () => {
    const [weekRes, subjRes] = await Promise.all([
      window.studyPlanner.timetable.getWeek({ dateIso: cursorDate }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (weekRes.ok) setSchedule(weekRes.data);
    if (subjRes.ok) setSubjects(subjRes.data);
    setLoading(false);
  }, [cursorDate]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const configuredPeriods: TimetablePeriodDef[] = useMemo(() => {
    const raw = settings?.timetable.periods;
    return raw && raw.length > 0 ? raw : DEFAULT_TIMETABLE_PERIODS;
  }, [settings?.timetable.periods]);

  // Include any orphan periodIndex already stored in DB so existing slots stay visible.
  const effectivePeriods: TimetablePeriodDef[] = useMemo(() => {
    const knownClassIndices = new Set(
      configuredPeriods.filter((p) => p.kind === 'class').map((p) => p.periodIndex),
    );
    const extras: TimetablePeriodDef[] = [];
    for (const slot of schedule?.slots ?? []) {
      if (!knownClassIndices.has(slot.periodIndex)) {
        knownClassIndices.add(slot.periodIndex);
        extras.push({
          id: `orphan-p${slot.periodIndex}`,
          periodIndex: slot.periodIndex,
          label: String(slot.periodIndex),
          startTime: slot.startTime,
          endTime: slot.endTime,
          kind: 'class',
        });
      }
    }
    return [...configuredPeriods, ...extras];
  }, [configuredPeriods, schedule?.slots]);

  const holidays: TimetableHoliday[] = useMemo(
    () => settings?.timetable.holidays ?? [],
    [settings?.timetable.holidays],
  );

  const schoolDays = useMemo(
    () => settings?.timetable.schoolDays ?? [1, 2, 3, 4, 5],
    [settings?.timetable.schoolDays],
  );
  const weekMonday = mondayOfWeek(cursorDate);
  const dayColumns = useMemo(() => {
    const dateFmt = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
    return schoolDays.map((day) => {
      const dateIso = addDaysIso(weekMonday, day - 1);
      const holiday = holidays.find((h) => h.startDate <= dateIso && dateIso <= h.endDate) ?? null;
      return {
        day,
        dateIso,
        shortDate: dateFmt.format(new Date(`${dateIso}T12:00:00`)),
        isToday: dateIso === todayIso,
        holiday,
      };
    });
  }, [schoolDays, weekMonday, holidays, locale, todayIso]);

  const firstClassRowId = effectivePeriods.find((p) => p.kind === 'class')?.id;
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const useWeekAb = settings?.timetable.useWeekAb !== false;

  const savePeriods = async (periods: TimetablePeriodDef[]): Promise<void> => {
    if (!settings) return;
    const res = await window.studyPlanner.settings.update({
      timetable: { ...settings.timetable, periods },
    });
    if (res.ok) {
      setSettings(res.data);
      bumpDataRevision();
    }
  };

  const saveHolidays = async (nextHolidays: TimetableHoliday[]): Promise<void> => {
    if (!settings) return;
    const res = await window.studyPlanner.settings.update({
      timetable: { ...settings.timetable, holidays: nextHolidays },
    });
    if (res.ok) {
      setSettings(res.data);
      bumpDataRevision();
    }
  };

  const openAddForCell = (day: number, period: number, startTime: string, endTime: string): void => {
    if (subjects.length === 0) return;
    setEditingSlot(null);
    setDraftCell({ day, period, startTime, endTime });
    setSlotModalOpen(true);
  };

  const openEditSlot = (slot: TimetableSlotDto): void => {
    setEditingSlot(slot);
    setSlotModalOpen(true);
  };

  const weekRangeLabel =
    dayColumns.length > 0
      ? `${dayColumns[0]!.shortDate} – ${dayColumns[dayColumns.length - 1]!.shortDate}`
      : '';

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
          {schedule && useWeekAb ? (
            <Badge tone="accent">{t('modules:today.weekBadge', { week: schedule.weekType })}</Badge>
          ) : null}
          {weekRangeLabel ? <span className="sp-muted num">{weekRangeLabel}</span> : null}
          <Button
            size="sm"
            onClick={() => {
              setWeekDir(-1);
              setCursorDate((d) => addDaysIso(d, -7));
            }}
          >
            <Icon name="chevron-left" size={14} />
            <span>{t('modules:timetable.prevWeek')}</span>
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setWeekDir(todayIso >= cursorDate ? 1 : -1);
              setCursorDate(todayIso);
            }}
          >
            {t('modules:timetable.thisWeek')}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setWeekDir(1);
              setCursorDate((d) => addDaysIso(d, 7));
            }}
          >
            <span>{t('modules:timetable.nextWeek')}</span>
            <Icon name="chevron-right" size={14} />
          </Button>
        </div>

        <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
          <Button size="sm" onClick={() => setScheduleModalOpen(true)}>
            <Icon name="edit" size={14} />
            <span>{t('modules:timetable.editSchedule')}</span>
          </Button>
          <Button size="sm" onClick={() => setHolidaysModalOpen(true)}>
            <Icon name="calendar" size={14} />
            <span>{t('modules:timetable.daysOff')}</span>
          </Button>
          <Button size="sm" onClick={openSubjectsSettings}>
            {t('modules:timetable.manageSubjects')}
          </Button>
          <Button
            variant="primary"
            disabled={subjects.length === 0}
            onClick={() => {
              const firstClass = effectivePeriods.find((p) => p.kind === 'class');
              openAddForCell(
                schoolDays[0] ?? 1,
                firstClass?.periodIndex ?? 1,
                firstClass?.startTime ?? '08:15',
                firstClass?.endTime ?? '09:05',
              );
            }}
          >
            <Icon name="plus" size={16} />
            <span>{t('modules:timetable.addSlot')}</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <SkeletonList count={5} />
      ) : subjects.length === 0 ? (
        <ZeroSubjectsEmptyState descriptionKey="modules:timetable.noSubjects" />
      ) : (
        <motion.div
          key={weekMonday}
          className="sp-tt-wrap"
          initial={motionLevel === 'full' ? { opacity: 0, x: weekDir * 22 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
        >
          <table className="sp-tt-table">
            <thead>
              <tr>
                <th className="sp-tt-period-head">{t('modules:timetable.periodCol')}</th>
                {dayColumns.map((col) => (
                  <th
                    key={col.day}
                    className={`sp-tt-day-head ${col.isToday ? 'is-today' : ''} ${col.holiday ? 'is-holiday' : ''}`.trim()}
                    title={col.holiday ? `${t(`common:weekdays.${col.day}`)} · ${col.holiday.title}` : undefined}
                  >
                    <div className="sp-tt-day-row">
                      <span className="sp-tt-day-name">{t(`common:weekdays.${col.day}`)}</span>
                      <span className="sp-row-nowrap" style={{ gap: 4, flexShrink: 0 }}>
                        {col.holiday ? (
                          <Badge tone="warning">
                            <span>{t('modules:timetable.dayOffBadge')}</span>
                          </Badge>
                        ) : null}
                        <span className="sp-caption num" style={{ flexShrink: 0 }}>
                          {col.shortDate}
                        </span>
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {effectivePeriods.map((row) => {
                const isBand = row.kind !== 'class';
                const periodLabel = isBand
                  ? row.label
                  : `${t('modules:timetable.periodCol')} ${row.label}`;
                return (
                  <tr key={row.id}>
                    <th className={`sp-tt-period-cell ${isBand ? 'is-band' : ''}`.trim()}>
                      <div className="sp-stack" style={{ gap: 2, minWidth: 0 }}>
                        <span className="sp-tt-period-name" title={periodLabel}>
                          {periodLabel}
                        </span>
                        <span className="sp-caption num sp-truncate">
                          {row.startTime}–{row.endTime}
                        </span>
                      </div>
                    </th>
                    {dayColumns.map((col) => {
                      if (col.holiday) {
                        return (
                          <td
                            key={col.day}
                            className={`sp-tt-cell sp-tt-holiday-cell ${isBand ? 'is-band' : ''}`.trim()}
                            title={col.holiday.title}
                          >
                            {row.id === firstClassRowId ? (
                              <span className="sp-caption sp-truncate">{col.holiday.title}</span>
                            ) : null}
                          </td>
                        );
                      }
                      if (isBand) {
                        return (
                          <td
                            key={col.day}
                            className={`sp-tt-cell sp-tt-band-cell sp-tt-band-${row.kind}`}
                            title={`${row.label} (${row.startTime}–${row.endTime})`}
                          >
                            <span className="sp-tt-band-label">{row.label}</span>
                            <span className="sp-caption num sp-truncate">
                              {row.startTime}–{row.endTime}
                            </span>
                          </td>
                        );
                      }
                      const cellSlots = (schedule?.slots ?? []).filter(
                        (s) => s.dayOfWeek === col.day && s.periodIndex === row.periodIndex,
                      );
                      return (
                        <td key={col.day} className="sp-tt-cell">
                          {cellSlots.length === 0 ? (
                            <button
                              type="button"
                              className="sp-tt-empty-cell"
                              onClick={() =>
                                openAddForCell(col.day, row.periodIndex, row.startTime, row.endTime)
                              }
                            >
                              <Icon name="plus" size={14} />
                              <span className="sp-truncate">{t('modules:timetable.clickToAdd')}</span>
                            </button>
                          ) : (
                            <div
                              className={`sp-tt-slot-list ${cellSlots.length > 1 ? 'is-split' : ''}`.trim()}
                            >
                              {cellSlots.map((slot) => {
                                const subj = subjectMap.get(slot.subjectId);
                                const room = slot.roomOverride ?? subj?.room;
                                const subjName = subj ? subj.name : slot.subjectId;
                                const tooltip = [
                                  subjName,
                                  `${slot.startTime}–${slot.endTime}`,
                                  subj?.teacher,
                                  room,
                                ]
                                  .filter(Boolean)
                                  .join(' · ');
                                return (
                                  <motion.button
                                    key={slot.id}
                                    type="button"
                                    className="subject-block sp-tt-slot-btn"
                                    title={tooltip}
                                    style={
                                      {
                                        '--subject-color': subj?.color ?? 'var(--primary)',
                                      } as MotionStyle
                                    }
                                    onClick={() => openEditSlot(slot)}
                                    {...(motionLevel === 'full' ? { whileTap: { scale: 0.97 } } : {})}
                                    transition={SPRING_SNAPPY}
                                  >
                                    <div className="sp-tt-slot-top">
                                      <span className="sp-caption num sp-truncate">
                                        {slot.startTime}–{slot.endTime}
                                      </span>
                                      {slot.weekType !== 'BOTH' ? (
                                        <Badge tone="accent">{slot.weekType}</Badge>
                                      ) : null}
                                    </div>
                                    <strong dir="auto" className="sp-tt-subj">
                                      {subjName}
                                    </strong>
                                    {subj?.teacher || room ? (
                                      <div className="sp-tt-meta-row">
                                        {subj?.teacher ? (
                                          <span className="sp-caption sp-tt-teacher" dir="auto">
                                            {subj.teacher}
                                          </span>
                                        ) : null}
                                        {room ? (
                                          <span className="sp-caption sp-tt-room num" dir="auto">
                                            {room}
                                          </span>
                                        ) : null}
                                      </div>
                                    ) : null}
                                  </motion.button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      )}

      <TimetableSlotModal
        open={slotModalOpen}
        subjects={subjects}
        editingSlot={editingSlot}
        useWeekAb={useWeekAb}
        initialDay={draftCell.day}
        initialPeriod={draftCell.period}
        initialStartTime={draftCell.startTime}
        initialEndTime={draftCell.endTime}
        onClose={() => setSlotModalOpen(false)}
        onSaved={bumpDataRevision}
      />

      <TimetableScheduleModal
        open={scheduleModalOpen}
        periods={configuredPeriods}
        onClose={() => setScheduleModalOpen(false)}
        onSavePeriods={savePeriods}
      />

      <TimetableHolidaysModal
        open={holidaysModalOpen}
        todayIso={todayIso}
        holidays={holidays}
        onClose={() => setHolidaysModalOpen(false)}
        onSaveHolidays={saveHolidays}
      />
    </div>
  );
}
