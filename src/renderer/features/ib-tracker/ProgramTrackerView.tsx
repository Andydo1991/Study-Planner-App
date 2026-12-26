import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IbItemStatus, SubjectDto } from '../../../shared/types/dto';
import type { ProgramRecordDto, ProgramTrackerItemDto } from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  Modal,
  ProgressBar,
  Select,
  Stagger,
  SubjectBadge,
  Tabs,
} from '../../ui';

interface ProgramTrackerViewProps {
  program: ProgramRecordDto;
}

export function ProgramTrackerView({ program }: ProgramTrackerViewProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const templates = program.definition.trackerTemplates;
  const [activeTemplateId, setActiveTemplateId] = useState<string>(templates[0]?.id ?? 'all');
  const [items, setItems] = useState<ProgramTrackerItemDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemSubjectId, setItemSubjectId] = useState('');
  const [itemTargetDate, setItemTargetDate] = useState('');

  useEffect(() => {
    if (templates.length > 0 && !templates.some((x) => x.id === activeTemplateId)) {
      setActiveTemplateId(templates[0]!.id);
    }
  }, [activeTemplateId, templates]);

  const load = useCallback(async () => {
    const [itRes, subRes] = await Promise.all([
      window.studyPlanner.programs.listTrackerItems({ programId: program.id }),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (itRes.ok) setItems(itRes.data);
    if (subRes.ok) setSubjects(subRes.data);
  }, [program.id]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const currentTemplate = templates.find((x) => x.id === activeTemplateId) ?? templates[0];
  const visibleItems = currentTemplate
    ? items.filter((it) => it.templateKey === currentTemplate.id)
    : items;

  const handleAddItem = async (): Promise<void> => {
    if (!itemTitle.trim()) return;
    const tplKey = currentTemplate?.id ?? 'custom';
    const defaultMs = (currentTemplate?.defaultMilestones ?? []).map((title, idx) => ({
      id: `ms-${Date.now()}-${idx}`,
      title,
      dueAt: null,
      isCompleted: false,
    }));
    const res = await window.studyPlanner.programs.upsertTrackerItem({
      programId: program.id,
      templateKey: tplKey,
      subjectId: itemSubjectId || null,
      title: itemTitle.trim(),
      targetDate: itemTargetDate || null,
      status: 'in_progress',
      milestones: defaultMs,
    });
    if (res.ok) {
      setModalOpen(false);
      setItemTitle('');
      setItemTargetDate('');
      bumpDataRevision();
    }
  };

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        {templates.length > 0 ? (
          <Tabs
            activeId={activeTemplateId}
            onChange={setActiveTemplateId}
            items={templates.map((tpl) => ({ id: tpl.id, label: t(tpl.labelKey) }))}
          />
        ) : (
          <div />
        )}
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Icon name="plus" size={16} />
          <span>{t('modules:programs.trackerUi.addItem')}</span>
        </Button>
      </div>

      {currentTemplate ? (
        <p className="sp-muted" style={{ margin: 0 }}>
          {t(currentTemplate.descriptionKey)}
        </p>
      ) : null}

      {visibleItems.length === 0 ? (
        <Card>
          <EmptyState
            icon="ib-tracker"
            title={t('modules:programs.trackerUi.empty')}
            action={
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                <Icon name="plus" size={16} />
                <span>{t('modules:programs.trackerUi.addItem')}</span>
              </Button>
            }
          />
        </Card>
      ) : (
        <Stagger className="sp-stack">
          {visibleItems.map((item) => {
            const subj = item.subjectId ? subjects.find((s) => s.id === item.subjectId) : undefined;
            const doneMs = item.milestones.filter((m) => m.isCompleted).length;
            const msPct = item.milestones.length > 0 ? (doneMs / item.milestones.length) * 100 : 0;

            return (
              <Card
                key={item.id}
                title={item.title}
                actions={
                  <div className="sp-row-nowrap">
                    {item.targetDate ? <Badge>{item.targetDate}</Badge> : null}
                    {subj ? (
                      <SubjectBadge
                        name={subj.name}
                        shortName={subj.shortName}
                        color={subj.color}
                        compact
                      />
                    ) : null}
                    <div style={{ width: 148, flexShrink: 0 }}>
                      <Select
                        value={item.status}
                        onChange={async (e) => {
                          await window.studyPlanner.programs.upsertTrackerItem({
                            id: item.id,
                            programId: item.programId,
                            templateKey: item.templateKey,
                            subjectId: item.subjectId,
                            title: item.title,
                            targetDate: item.targetDate,
                            status: e.target.value as IbItemStatus,
                            notes: item.notes,
                            milestones: item.milestones,
                          });
                          bumpDataRevision();
                        }}
                        options={(
                          ['not_started', 'in_progress', 'submitted', 'completed'] as IbItemStatus[]
                        ).map((st) => ({ value: st, label: t(`modules:ibTracker.statuses.${st}`) }))}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      iconOnly
                      aria-label={t('common:actions.delete')}
                      onClick={async () => {
                        await window.studyPlanner.programs.deleteTrackerItem({ id: item.id });
                        bumpDataRevision();
                      }}
                    >
                      <Icon name="trash" size={15} />
                    </Button>
                  </div>
                }
              >
                <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
                  {item.milestones.length > 0 ? (
                    <ProgressBar percent={msPct} label={`${doneMs}/${item.milestones.length}`} />
                  ) : null}

                  {item.milestones.map((ms) => (
                    <label
                      key={ms.id}
                      className="sp-list-item"
                      style={{ cursor: 'pointer', flexWrap: 'nowrap' }}
                    >
                      <span className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
                        <input
                          type="checkbox"
                          style={{ width: 16, height: 16, flexShrink: 0 }}
                          checked={ms.isCompleted}
                          onChange={async (e) => {
                            const nextMs = item.milestones.map((x) =>
                              x.id === ms.id ? { ...x, isCompleted: e.target.checked } : x,
                            );
                            await window.studyPlanner.programs.upsertTrackerItem({
                              id: item.id,
                              programId: item.programId,
                              templateKey: item.templateKey,
                              subjectId: item.subjectId,
                              title: item.title,
                              targetDate: item.targetDate,
                              status: item.status,
                              notes: item.notes,
                              milestones: nextMs,
                            });
                            bumpDataRevision();
                          }}
                        />
                        <span
                          className="sp-truncate"
                          dir="auto"
                          title={ms.title}
                          style={{
                            textDecoration: ms.isCompleted ? 'line-through' : 'none',
                            color: ms.isCompleted ? 'var(--text-muted)' : 'var(--text)',
                          }}
                        >
                          {ms.title}
                        </span>
                      </span>
                    </label>
                  ))}

                  <div className="sp-row">
                    <div style={{ flex: 1 }}>
                      <Input
                        placeholder={t('modules:programs.trackerUi.addMilestonePlaceholder')}
                        value={milestoneDrafts[item.id] ?? ''}
                        onChange={(e) =>
                          setMilestoneDrafts((m) => ({ ...m, [item.id]: e.target.value }))
                        }
                      />
                    </div>
                    <Button
                      onClick={async () => {
                        const text = (milestoneDrafts[item.id] ?? '').trim();
                        if (!text) return;
                        const nextMs = [
                          ...item.milestones,
                          { id: `ms-${Date.now()}`, title: text, dueAt: null, isCompleted: false },
                        ];
                        await window.studyPlanner.programs.upsertTrackerItem({
                          id: item.id,
                          programId: item.programId,
                          templateKey: item.templateKey,
                          subjectId: item.subjectId,
                          title: item.title,
                          targetDate: item.targetDate,
                          status: item.status,
                          notes: item.notes,
                          milestones: nextMs,
                        });
                        setMilestoneDrafts((m) => ({ ...m, [item.id]: '' }));
                        bumpDataRevision();
                      }}
                    >
                      <Icon name="plus" size={14} />
                      <span>{t('common:actions.add')}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </Stagger>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('modules:programs.trackerUi.addItem')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleAddItem()}>
              {t('common:actions.save')}
            </Button>
          </>
        }
      >
        <div className="sp-stack">
          <Input
            label={t('modules:programs.trackerUi.itemTitle')}
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
          />
          <Select
            label={t('common:labels.subject')}
            value={itemSubjectId}
            onChange={(e) => setItemSubjectId(e.target.value)}
            options={[
              { value: '', label: t('common:labels.none') },
              ...subjects.map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
          <Input
            label={t('modules:programs.trackerUi.targetDate')}
            type="date"
            value={itemTargetDate}
            onChange={(e) => setItemTargetDate(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
