import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  SlotWeekType,
  SubjectDto,
  TimetableHoliday,
  TimetablePeriodDef,
  TimetablePeriodKind,
  TimetableSlotDto,
} from '../../../shared/types/dto';
import { Badge, Button, Icon, Input, Modal, Select } from '../../ui';

interface SlotModalProps {
  open: boolean;
  subjects: SubjectDto[];
  editingSlot: TimetableSlotDto | null;
  useWeekAb?: boolean | undefined;
  initialDay: number;
  initialPeriod: number;
  initialStartTime: string;
  initialEndTime: string;
  onClose: () => void;
  onSaved: () => void;
}

export function TimetableSlotModal({
  open,
  subjects,
  editingSlot,
  useWeekAb = true,
  initialDay,
  initialPeriod,
  initialStartTime,
  initialEndTime,
  onClose,
  onSaved,
}: SlotModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [subjectId, setSubjectId] = useState('');
  const [weekType, setWeekType] = useState<SlotWeekType>('BOTH');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [periodIndex, setPeriodIndex] = useState(1);
  const [startTime, setStartTime] = useState('08:15');
  const [endTime, setEndTime] = useState('09:05');
  const [roomOverride, setRoomOverride] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingSlot) {
      setSubjectId(editingSlot.subjectId);
      setWeekType(editingSlot.weekType);
      setDayOfWeek(editingSlot.dayOfWeek);
      setPeriodIndex(editingSlot.periodIndex);
      setStartTime(editingSlot.startTime);
      setEndTime(editingSlot.endTime);
      setRoomOverride(editingSlot.roomOverride ?? '');
    } else {
      setSubjectId(subjects[0]?.id ?? '');
      setWeekType('BOTH');
      setDayOfWeek(initialDay);
      setPeriodIndex(initialPeriod);
      setStartTime(initialStartTime);
      setEndTime(initialEndTime);
      setRoomOverride('');
    }
    setError(null);
  }, [open, editingSlot, subjects, initialDay, initialPeriod, initialStartTime, initialEndTime]);

  const handleSave = async (): Promise<void> => {
    if (!subjectId) return;
    const res = await window.studyPlanner.timetable.upsertSlot({
      ...(editingSlot ? { id: editingSlot.id } : {}),
      subjectId,
      weekType,
      dayOfWeek,
      periodIndex,
      startTime,
      endTime,
      roomOverride: roomOverride.trim() || null,
    });
    if (!res.ok) {
      setError(t(res.error.messageKey));
      return;
    }
    onSaved();
    onClose();
  };

  const handleDelete = async (): Promise<void> => {
    if (!editingSlot) return;
    await window.studyPlanner.timetable.deleteSlot({ id: editingSlot.id });
    onSaved();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSlot ? t('modules:timetable.editSlot') : t('modules:timetable.addSlot')}
      closeLabel={t('common:actions.close')}
      size="md"
      footer={
        <div className="sp-row" style={{ width: '100%', justifyContent: 'space-between' }}>
          <div>
            {editingSlot ? (
              <Button variant="danger-soft" onClick={() => void handleDelete()}>
                <Icon name="trash" size={16} />
                <span>{t('common:actions.delete')}</span>
              </Button>
            ) : null}
          </div>
          <div className="sp-row">
            <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSave()}>
              {t('common:actions.save')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="sp-stack">
        <Select
          label={t('common:labels.subject')}
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          options={subjects.map((s) => ({
            value: s.id,
            label: s.shortName ? `${s.shortName} — ${s.name}` : s.name,
          }))}
        />
        <div className="sp-grid-2">
          {useWeekAb ? (
            <Select
              label={t('modules:timetable.weekType')}
              value={weekType}
              onChange={(e) => setWeekType(e.target.value as SlotWeekType)}
              options={[
                { value: 'BOTH', label: t('modules:timetable.bothWeeks') },
                { value: 'A', label: t('modules:timetable.weekA') },
                { value: 'B', label: t('modules:timetable.weekB') },
              ]}
            />
          ) : null}
          <Select
            label={t('modules:timetable.dayOfWeek')}
            value={String(dayOfWeek)}
            onChange={(e) => setDayOfWeek(Number(e.target.value))}
            options={[1, 2, 3, 4, 5, 6, 7].map((d) => ({
              value: String(d),
              label: t(`common:weekdays.${d}`),
            }))}
          />
          <Input
            label={t('modules:timetable.startTime')}
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label={t('modules:timetable.endTime')}
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
          <Input
            label={t('modules:timetable.periodIndex')}
            type="number"
            min={1}
            value={String(periodIndex)}
            onChange={(e) => setPeriodIndex(Number(e.target.value) || 1)}
          />
          <Input
            label={t('modules:timetable.roomOverride')}
            value={roomOverride}
            onChange={(e) => setRoomOverride(e.target.value)}
          />
        </div>
        {error ? <p className="sp-error-text">{error}</p> : null}
      </div>
    </Modal>
  );
}

interface ScheduleModalProps {
  open: boolean;
  periods: TimetablePeriodDef[];
  onClose: () => void;
  onSavePeriods: (next: TimetablePeriodDef[]) => Promise<void>;
}

export function TimetableScheduleModal({
  open,
  periods,
  onClose,
  onSavePeriods,
}: ScheduleModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'errors']);
  const [draft, setDraft] = useState<TimetablePeriodDef[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft(periods.map((p) => ({ ...p })));
    setError(null);
  }, [open, periods]);

  const move = (idx: number, delta: -1 | 1): void => {
    const target = idx + delta;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const next = [...prev];
      const item = next[idx]!;
      next[idx] = next[target]!;
      next[target] = item;
      return next;
    });
  };

  const addRow = (): void => {
    const last = draft[draft.length - 1];
    const start = last?.endTime ?? '08:00';
    const [h, m] = start.split(':').map(Number);
    const endTotal = (h ?? 8) * 60 + (m ?? 0) + 45;
    const endH = String(Math.min(23, Math.floor(endTotal / 60))).padStart(2, '0');
    const endM = String(endTotal % 60).padStart(2, '0');
    const nextClassNum = draft.filter((p) => p.kind === 'class').length + 1;
    setDraft((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length}`,
        periodIndex: nextClassNum,
        label: String(nextClassNum),
        startTime: start,
        endTime: `${endH}:${endM}`,
        kind: 'class',
      },
    ]);
  };

  const handleSave = async (): Promise<void> => {
    for (const row of draft) {
      if (!row.label.trim() || row.startTime >= row.endTime) {
        setError(t('errors:validation.invalidTimeRange'));
        return;
      }
    }
    let classCounter = 0;
    const normalized: TimetablePeriodDef[] = draft.map((row) => {
      const periodIndex = row.kind === 'class' ? ++classCounter : 0;
      return {
        ...row,
        label: row.label.trim(),
        periodIndex,
      };
    });
    await onSavePeriods(normalized);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:timetable.editSchedule')}
      closeLabel={t('common:actions.close')}
      size="lg"
      footer={
        <div className="sp-row" style={{ width: '100%', justifyContent: 'space-between' }}>
          <Button onClick={addRow}>
            <Icon name="plus" size={16} />
            <span>{t('modules:timetable.addRow')}</span>
          </Button>
          <div className="sp-row">
            <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSave()}>
              {t('common:actions.save')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('modules:timetable.scheduleHint')}
        </p>
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          {draft.map((row, idx) => (
            <div key={row.id} className="sp-tt-sched-row">
              <Input
                aria-label={t('modules:timetable.rowLabel')}
                value={row.label}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r)),
                  )
                }
              />
              <Select
                aria-label={t('modules:timetable.rowKind')}
                value={row.kind}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, kind: e.target.value as TimetablePeriodKind } : r,
                    ),
                  )
                }
                options={[
                  { value: 'class', label: t('modules:timetable.kindClass') },
                  { value: 'break', label: t('modules:timetable.kindBreak') },
                  { value: 'homeroom', label: t('modules:timetable.kindHomeroom') },
                  { value: 'activity', label: t('modules:timetable.kindActivity') },
                ]}
              />
              <Input
                type="time"
                aria-label={t('modules:timetable.startTime')}
                value={row.startTime}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, startTime: e.target.value } : r)),
                  )
                }
              />
              <Input
                type="time"
                aria-label={t('modules:timetable.endTime')}
                value={row.endTime}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, endTime: e.target.value } : r)),
                  )
                }
              />
              <div className="sp-row" style={{ gap: '2px', flexWrap: 'nowrap' }}>
                <Button
                  variant="ghost"
                  iconOnly
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label="Up"
                >
                  <Icon name="chevron-up" size={14} />
                </Button>
                <Button
                  variant="ghost"
                  iconOnly
                  disabled={idx === draft.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label="Down"
                >
                  <Icon name="chevron-down" size={14} />
                </Button>
                <Button
                  variant="ghost"
                  iconOnly
                  disabled={draft.length <= 1}
                  onClick={() => setDraft((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={t('common:actions.delete')}
                >
                  <Icon name="trash" size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
        {error ? <p className="sp-error-text">{error}</p> : null}
      </div>
    </Modal>
  );
}

interface HolidaysModalProps {
  open: boolean;
  todayIso: string;
  holidays: TimetableHoliday[];
  onClose: () => void;
  onSaveHolidays: (next: TimetableHoliday[]) => Promise<void>;
}

export function TimetableHolidaysModal({
  open,
  todayIso,
  holidays,
  onClose,
  onSaveHolidays,
}: HolidaysModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setStartDate(todayIso);
    setEndDate(todayIso);
  }, [open, todayIso]);

  const handleAdd = async (): Promise<void> => {
    const trimmed = title.trim() || t('modules:timetable.dayOffBadge');
    const safeEnd = endDate >= startDate ? endDate : startDate;
    const next: TimetableHoliday[] = [
      ...holidays,
      { id: `hol-${Date.now()}`, title: trimmed, startDate, endDate: safeEnd },
    ].sort((a, b) => a.startDate.localeCompare(b.startDate));
    await onSaveHolidays(next);
    setTitle('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:timetable.daysOff')}
      closeLabel={t('common:actions.close')}
      size="md"
      footer={<Button onClick={onClose}>{t('common:actions.close')}</Button>}
    >
      <div className="sp-stack">
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('modules:timetable.holidaysHint')}
        </p>
        <Input
          label={t('modules:timetable.holidayTitle')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="sp-grid-2">
          <Input
            label={t('modules:timetable.startDate')}
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              if (endDate < e.target.value) setEndDate(e.target.value);
            }}
          />
          <Input
            label={t('modules:timetable.endDate')}
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="sp-row" style={{ justifyContent: 'flex-end' }}>
          <Button variant="primary" onClick={() => void handleAdd()}>
            <Icon name="plus" size={16} />
            <span>{t('modules:timetable.addHoliday')}</span>
          </Button>
        </div>

        {holidays.length === 0 ? (
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('modules:timetable.noHolidays')}
          </p>
        ) : (
          <div className="sp-divider-list">
            {holidays.map((h) => (
              <div key={h.id} className="sp-divider-row">
                <div className="sp-stack" style={{ gap: 2 }}>
                  <strong>{h.title}</strong>
                  <span className="sp-caption num">
                    {h.startDate === h.endDate ? h.startDate : `${h.startDate} – ${h.endDate}`}
                  </span>
                </div>
                <div className="sp-row">
                  <Badge tone="warning">{t('modules:timetable.dayOffBadge')}</Badge>
                  <Button
                    variant="ghost"
                    iconOnly
                    aria-label={t('common:actions.delete')}
                    onClick={() => void onSaveHolidays(holidays.filter((x) => x.id !== h.id))}
                  >
                    <Icon name="trash" size={15} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
