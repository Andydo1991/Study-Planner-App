import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SlotWeekType, SubjectDto, WeekScheduleDto } from '../../../shared/types/dto';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, Input, Modal, Select, SubjectBadge } from '../../ui';
import { ZeroSubjectsEmptyState } from '../subjects/ZeroSubjectsEmptyState';

function addDaysIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + days));
  return dt.toISOString().slice(0, 10);
}

export function TimetableView(): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const openSubjectsSettings = useAppStore((s) => s.openSubjectsSettings);

  const [cursorDate, setCursorDate] = useState(bootstrap?.todayIso ?? '2026-12-16');
  const [schedule, setSchedule] = useState<WeekScheduleDto | null>(null);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [slotModalOpen, setSlotModalOpen] = useState(false);

  const [subjectId, setSubjectId] = useState('');
  const [weekType, setWeekType] = useState<SlotWeekType>('BOTH');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [periodIndex, setPeriodIndex] = useState(1);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('09:20');
  const [roomOverride, setRoomOverride] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [weekRes, subjRes] = await Promise.all([
      window.studyPlanner.timetable.getWeek({ dateIso: cursorDate }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (weekRes.ok) setSchedule(weekRes.data);
    if (subjRes.ok) {
      setSubjects(subjRes.data);
      if (!subjectId && subjRes.data[0]) setSubjectId(subjRes.data[0].id);
    }
  }, [cursorDate, subjectId]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const handleSaveSlot = async (): Promise<void> => {
    if (!subjectId) return;
    const res = await window.studyPlanner.timetable.upsertSlot({
      subjectId,
      weekType,
      dayOfWeek,
      periodIndex,
      startTime,
      endTime,
      roomOverride: roomOverride.trim() || null,
    });
    if (!res.ok) {
      setFormError(t(res.error.messageKey));
      return;
    }
    setSlotModalOpen(false);
    setFormError(null);
    bumpDataRevision();
  };

  const handleDeleteSlot = async (id: string): Promise<void> => {
    await window.studyPlanner.timetable.deleteSlot({ id });
    bumpDataRevision();
  };

  const schoolDays = settings?.timetable.schoolDays ?? [1, 2, 3, 4, 5];
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <div className="sp-row">
          <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:timetable.title')}</h1>
          {schedule ? (
            <Badge tone="accent">{t('modules:today.weekBadge', { week: schedule.weekType })}</Badge>
          ) : null}
        </div>
        <div className="sp-row">
          <Button size="sm" onClick={() => setCursorDate((d) => addDaysIso(d, -7))}>
            {t('modules:timetable.prevWeek')}
          </Button>
          <Button size="sm" onClick={() => setCursorDate(bootstrap?.todayIso ?? cursorDate)}>
            {t('modules:timetable.thisWeek')}
          </Button>
          <Button size="sm" onClick={() => setCursorDate((d) => addDaysIso(d, 7))}>
            {t('modules:timetable.nextWeek')}
          </Button>
          <Button onClick={openSubjectsSettings}>
            {t('modules:timetable.manageSubjects')}
          </Button>
          <Button
            variant="primary"
            disabled={subjects.length === 0}
            onClick={() => setSlotModalOpen(true)}
          >
            + {t('modules:timetable.addSlot')}
          </Button>
        </div>
      </div>

      {subjects.length === 0 ? (
        <ZeroSubjectsEmptyState descriptionKey="modules:timetable.noSubjects" />
      ) : (
        <div className="sp-grid-2">
          {schoolDays.map((day) => {
            const slots = (schedule?.slots ?? []).filter((s) => s.dayOfWeek === day);
            return (
              <Card key={day} title={t(`common:weekdays.${day}`)}>
                {slots.length === 0 ? (
                  <p className="sp-muted">{t('modules:timetable.noSlots')}</p>
                ) : (
                  <div className="sp-stack">
                    {slots.map((slot) => {
                      const subj = subjectMap.get(slot.subjectId);
                      return (
                        <div
                          key={slot.id}
                          className="sp-row"
                          style={{
                            justifyContent: 'space-between',
                            borderLeft: `3px solid ${subj?.color ?? '#2563eb'}`,
                            paddingLeft: 'var(--space-2)',
                          }}
                        >
                          <div>
                            <div className="sp-row">
                              {subj ? (
                                <SubjectBadge
                                  name={subj.name}
                                  shortName={subj.shortName}
                                  color={subj.color}
                                  compact
                                />
                              ) : null}
                              <strong>{subj ? subj.name : slot.subjectId}</strong>
                            </div>
                            <div className="sp-muted">
                              {slot.startTime}–{slot.endTime} · {slot.weekType} ·{' '}
                              {slot.roomOverride ?? subj?.room ?? '—'}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleDeleteSlot(slot.id)}
                          >
                            {t('common:actions.delete')}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        title={t('modules:timetable.addSlot')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setSlotModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveSlot()}>
              {t('common:actions.save')}
            </Button>
          </>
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
          {formError ? <p className="sp-error-text">{formError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
