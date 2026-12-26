import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  SUBJECT_COLOR_PALETTE,
  isValidHexColor,
  pickNextSubjectColor,
} from '../../../shared/constants/subjectColors';
import type { SubjectDto, SubjectLinkedCountsDto } from '../../../shared/types/dto';
import type { ProgramRecordDto } from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EmptyState, Icon, SubjectBadge } from '../../ui';
import {
  DeleteSubjectConfirmModal,
  SubjectFormModal,
  type SubjectFormState,
} from './SubjectModals';

export function SubjectsManager(): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'errors']);
  const { settings, bumpDataRevision, setWizardOpen, showToast } = useAppStore();

  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [programs, setPrograms] = useState<ProgramRecordDto[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [countsMap, setCountsMap] = useState<Record<string, SubjectLinkedCountsDto>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const defaultProgramId = settings?.profile.primaryProgramId ?? 'ib-dp';
  const [form, setForm] = useState<SubjectFormState>({
    name: '',
    shortName: '',
    color: SUBJECT_COLOR_PALETTE[0],
    level: 'NONE',
    ibGroup: 'NONE',
    countsTowardTotal: true,
    teacher: '',
    room: '',
    programId: defaultProgramId,
    scaleOverrideId: '',
    creditWeight: '1',
  });
  const [deleteTarget, setDeleteTarget] = useState<{
    subject: SubjectDto;
    counts: SubjectLinkedCountsDto;
  } | null>(null);

  const load = useCallback(async () => {
    const [res, pRes] = await Promise.all([
      window.studyPlanner.subjects.list({ includeArchived }),
      window.studyPlanner.programs.listInstalled({ enabledOnly: true }),
    ]);
    if (pRes.ok) setPrograms(pRes.data);
    if (!res.ok) return;
    setSubjects(res.data);
    const entries = await Promise.all(
      res.data.map(async (s) => {
        const cRes = await window.studyPlanner.subjects.getLinkedCounts({ id: s.id });
        return [s.id, cRes.ok ? cRes.data : null] as const;
      }),
    );
    const nextMap: Record<string, SubjectLinkedCountsDto> = {};
    for (const [id, c] of entries) {
      if (c) nextMap[id] = c;
    }
    setCountsMap(nextMap);
  }, [includeArchived]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeSubjects = subjects.filter((s) => !s.archivedAt);
  const archivedSubjects = subjects.filter((s) => Boolean(s.archivedAt));

  const openCreate = (): void => {
    setFormError(null);
    setForm({
      name: '',
      shortName: '',
      color: pickNextSubjectColor(activeSubjects.map((s) => s.color)),
      level: 'NONE',
      ibGroup: 'NONE',
      countsTowardTotal: true,
      teacher: '',
      room: '',
      programId: programs[0]?.id ?? defaultProgramId,
      scaleOverrideId: '',
      creditWeight: '1',
    });
    setFormOpen(true);
  };

  const openEdit = (s: SubjectDto): void => {
    setFormError(null);
    setForm({
      id: s.id,
      name: s.name,
      shortName: s.shortName,
      color: s.color,
      level: s.level,
      ibGroup: s.ibGroup,
      countsTowardTotal: s.countsTowardTotal,
      teacher: s.teacher ?? '',
      room: s.room ?? '',
      programId: s.programId ?? programs[0]?.id ?? defaultProgramId,
      scaleOverrideId: s.scaleOverrideId ?? '',
      creditWeight: String(s.creditWeight ?? 1),
    });
    setFormOpen(true);
  };

  const handleSave = async (): Promise<void> => {
    if (!form.name.trim()) {
      setFormError(t('errors:validation.required'));
      return;
    }
    if (form.shortName.trim().length > 6) {
      setFormError(t('errors:subjects.shortNameTooLong'));
      return;
    }
    if (!isValidHexColor(form.color)) {
      setFormError(t('errors:subjects.invalidColor'));
      return;
    }
    const res = await window.studyPlanner.subjects.upsert({
      ...(form.id ? { id: form.id } : {}),
      name: form.name.trim(),
      shortName: form.shortName.trim(),
      color: form.color.trim().toLowerCase(),
      level: form.level,
      ibGroup: form.ibGroup,
      countsTowardTotal: form.countsTowardTotal,
      teacher: form.teacher.trim() || null,
      room: form.room.trim() || null,
      programId: form.programId || null,
      scaleOverrideId: form.scaleOverrideId || null,
      creditWeight: Math.max(0.1, Number(form.creditWeight) || 1),
      sortOrder: form.id
        ? subjects.find((s) => s.id === form.id)?.sortOrder ?? activeSubjects.length
        : activeSubjects.length,
    });
    if (!res.ok) {
      setFormError(t(res.error.messageKey));
      return;
    }
    setFormOpen(false);
    setFormError(null);
    bumpDataRevision();
    await load();
  };

  const handleMove = async (index: number, delta: -1 | 1): Promise<void> => {
    const target = index + delta;
    if (target < 0 || target >= activeSubjects.length) return;
    const reordered = [...activeSubjects];
    const [item] = reordered.splice(index, 1);
    if (!item) return;
    reordered.splice(target, 0, item);
    await window.studyPlanner.subjects.reorder({ orderedIds: reordered.map((s) => s.id) });
    bumpDataRevision();
    await load();
  };

  const handleArchiveToggle = async (s: SubjectDto, archived: boolean): Promise<void> => {
    const res = await window.studyPlanner.subjects.archive({ id: s.id, archived });
    if (!res.ok) {
      showToast(t(res.error.messageKey), 'danger');
      return;
    }
    bumpDataRevision();
    await load();
  };

  const openDeleteModal = async (s: SubjectDto): Promise<void> => {
    const cRes = await window.studyPlanner.subjects.getLinkedCounts({ id: s.id });
    if (!cRes.ok) return;
    setDeleteTarget({ subject: s, counts: cRes.data });
  };

  const confirmDelete = async (): Promise<void> => {
    if (!deleteTarget) return;
    const res = await window.studyPlanner.subjects.deletePermanent({ id: deleteTarget.subject.id });
    if (!res.ok) {
      showToast(t(res.error.messageKey), 'danger');
      return;
    }
    setDeleteTarget(null);
    bumpDataRevision();
    await load();
  };

  return (
    <div className="sp-stack">
      <Card
        title={t('modules:subjects.title')}
        actions={
          <div className="sp-row">
            <Button variant="secondary" size="sm" onClick={() => setWizardOpen(true)}>
              {t('modules:subjects.runWizard')}
            </Button>
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Icon name="plus" size={14} />
              <span>{t('modules:subjects.add')}</span>
            </Button>
          </div>
        }
      >
        <div className="sp-stack">
          <label className="sp-row">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
            />
            <span>{t('modules:subjects.showArchived')}</span>
          </label>

          {activeSubjects.length === 0 ? (
            <EmptyState
              title={t('modules:subjects.emptyTitle')}
              description={t('modules:subjects.emptyDescription')}
              action={
                <Button variant="primary" onClick={() => setWizardOpen(true)}>
                  {t('modules:subjects.setupCta')}
                </Button>
              }
            />
          ) : (
            activeSubjects.map((s, idx) => {
              const counts = countsMap[s.id];
              const subMeta = [
                [s.teacher, s.room].filter(Boolean).join(' \u00b7 '),
                counts && counts.total > 0
                  ? t('modules:subjects.linkedSummary', {
                      tasks: counts.tasks,
                      exams: counts.exams,
                      classes: counts.timetableSlots,
                    })
                  : '',
              ]
                .filter(Boolean)
                .join(' \u00b7 ');
              return (
                <div key={s.id} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
                  <div className="sp-stack" style={{ gap: '2px', flex: 1, minWidth: 0, overflow: 'hidden' }}>
                    <div className="sp-row-nowrap" style={{ minWidth: 0 }}>
                      <SubjectBadge
                        name={s.name}
                        shortName={s.shortName}
                        color={s.color}
                        level={s.level}
                        showLevel
                      />
                      {s.shortName ? <Badge>{s.shortName}</Badge> : null}
                      {programs.length > 1 && s.programId ? (
                        <Badge tone="neutral">
                          {programs.find((p) => p.id === s.programId)?.definition.shortName ??
                            s.programId}
                        </Badge>
                      ) : null}
                      {s.ibGroup !== 'NONE' ? (
                        <Badge tone="accent">
                          {s.ibGroup === 'OTHER'
                            ? t('modules:subjects.ibGroupOther')
                            : t('modules:subjects.ibGroupBadge', { group: s.ibGroup })}
                        </Badge>
                      ) : null}
                      {s.countsTowardTotal ? (
                        <span className="sp-muted sp-truncate" style={{ fontSize: 'var(--text-xs)' }}>
                          {t('modules:subjects.countedLabel')}
                        </span>
                      ) : null}
                    </div>
                    {s.teacher || s.room || (counts && counts.total > 0) ? (
                      <div
                        className="sp-meta-row"
                        style={{ fontSize: 'var(--text-xs)' }}
                        title={subMeta}
                      >
                        {s.teacher ? (
                          <span className="sp-muted sp-meta-flex" dir="auto" style={{ fontSize: 'inherit' }}>
                            {s.teacher}
                          </span>
                        ) : null}
                        {s.teacher && s.room ? (
                          <span className="sp-meta-sep" aria-hidden="true">
                            ·
                          </span>
                        ) : null}
                        {s.room ? (
                          <span className="sp-muted sp-meta-keep num" dir="auto" style={{ fontSize: 'inherit' }}>
                            {s.room}
                          </span>
                        ) : null}
                        {(s.teacher || s.room) && counts && counts.total > 0 ? (
                          <span className="sp-meta-sep" aria-hidden="true">
                            ·
                          </span>
                        ) : null}
                        {counts && counts.total > 0 ? (
                          <span
                            className="sp-muted"
                            style={{ fontSize: 'inherit', flexShrink: 0, whiteSpace: 'nowrap' }}
                          >
                            {t('modules:subjects.linkedSummary', {
                              tasks: counts.tasks,
                              exams: counts.exams,
                              classes: counts.timetableSlots,
                            })}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                    <Button
                      variant="ghost"
                      iconOnly
                      disabled={idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      aria-label={t('common:actions.moveUp')}
                      title={t('common:actions.moveUp')}
                    >
                      <Icon name="chevron-up" size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      iconOnly
                      disabled={idx === activeSubjects.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      aria-label={t('common:actions.moveDown')}
                      title={t('common:actions.moveDown')}
                    >
                      <Icon name="chevron-down" size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      iconOnly
                      aria-label={t('common:actions.edit')}
                      title={t('common:actions.edit')}
                      onClick={() => openEdit(s)}
                    >
                      <Icon name="edit" size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      iconOnly
                      aria-label={t('modules:subjects.archive')}
                      title={t('modules:subjects.archive')}
                      onClick={() => void handleArchiveToggle(s, true)}
                    >
                      <Icon name="archive" size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      iconOnly
                      aria-label={t('common:actions.delete')}
                      title={t('common:actions.delete')}
                      onClick={() => void openDeleteModal(s)}
                    >
                      <Icon name="trash" size={16} />
                    </Button>
                  </div>
                </div>
              );
            })
          )}

          {includeArchived && archivedSubjects.length > 0 ? (
            <div className="sp-stack" style={{ marginTop: 'var(--space-2)' }}>
              <strong>{t('modules:subjects.archivedSection')}</strong>
              {archivedSubjects.map((s) => (
                <div key={s.id} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <SubjectBadge name={s.name} color={s.color} level={s.level} showLevel />
                  </div>
                  <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleArchiveToggle(s, false)}
                    >
                      {t('modules:subjects.restore')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void openDeleteModal(s)}
                    >
                      {t('common:actions.delete')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      <SubjectFormModal
        open={formOpen}
        form={form}
        setForm={setForm}
        programs={programs}
        formError={formError}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
      />

      <DeleteSubjectConfirmModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onArchive={(s) => handleArchiveToggle(s, true)}
        onConfirmDelete={confirmDelete}
      />
    </div>
  );
}
