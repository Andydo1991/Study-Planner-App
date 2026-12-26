import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  CasStrand,
  CasSummaryDto,
  IbCategory,
  IbCoreItemWithMilestonesDto,
  IbItemStatus,
  SubjectDto,
} from '../../../shared/types/dto';
import type { ProgramRecordDto } from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Icon,
  Input,
  ProgressBar,
  ProgressRing,
  Select,
  Stagger,
  SubjectBadge,
  Tabs,
} from '../../ui';
import { IbCasLogModal, IbCoreItemModal } from './IbTrackerModals';
import { ProgramTrackerView } from './ProgramTrackerView';

export function IbTrackerView(): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

  const [installedPrograms, setInstalledPrograms] = useState<ProgramRecordDto[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [tab, setTab] = useState<'IA' | 'EE' | 'TOK' | 'CAS'>('IA');
  const [coreItems, setCoreItems] = useState<IbCoreItemWithMilestonesDto[]>([]);
  const [casSummary, setCasSummary] = useState<CasSummaryDto | null>(null);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemTitle, setItemTitle] = useState('');
  const [itemSubjectId, setItemSubjectId] = useState('');
  const [itemTargetDate, setItemTargetDate] = useState('');

  const [casModalOpen, setCasModalOpen] = useState(false);
  const [casStrand, setCasStrand] = useState<CasStrand>('creativity');
  const [casTitle, setCasTitle] = useState('');
  const [casDate, setCasDate] = useState(new Date().toISOString().slice(0, 10));
  const [casHours, setCasHours] = useState('1.5');
  const [casSupervisor, setCasSupervisor] = useState('');
  const [casReflection, setCasReflection] = useState('');

  const ibCoreCfg = settings?.ibCore ?? { eeEnabled: true, tokEnabled: true, casEnabled: true };
  const visibleTabs: Array<{ id: 'IA' | 'EE' | 'TOK' | 'CAS'; label: string }> = [
    { id: 'IA', label: t('modules:ibTracker.tabs.ia') },
    ...(ibCoreCfg.eeEnabled ? [{ id: 'EE' as const, label: t('modules:ibTracker.tabs.ee') }] : []),
    ...(ibCoreCfg.tokEnabled ? [{ id: 'TOK' as const, label: t('modules:ibTracker.tabs.tok') }] : []),
    ...(ibCoreCfg.casEnabled ? [{ id: 'CAS' as const, label: t('modules:ibTracker.tabs.cas') }] : []),
  ];
  const effectiveTab = visibleTabs.some((x) => x.id === tab) ? tab : 'IA';

  const load = useCallback(async () => {
    const [itemsRes, casRes, subjRes, progRes] = await Promise.all([
      window.studyPlanner.ib.listCoreItems(
        effectiveTab === 'CAS' ? undefined : { category: effectiveTab },
      ),
      window.studyPlanner.ib.listCasLogs(),
      window.studyPlanner.subjects.list({ includeArchived: false }),
      window.studyPlanner.programs.listInstalled({ enabledOnly: true }),
    ]);
    if (itemsRes.ok) setCoreItems(itemsRes.data);
    if (casRes.ok) setCasSummary(casRes.data);
    if (subjRes.ok) setSubjects(subjRes.data);
    if (progRes.ok) {
      setInstalledPrograms(progRes.data);
      const primary =
        progRes.data.find((p) => p.id === settings?.profile.primaryProgramId) ?? progRes.data[0];
      if (!selectedProgramId && primary) setSelectedProgramId(primary.id);
    }
  }, [effectiveTab, selectedProgramId, settings?.profile.primaryProgramId]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const targetHours = settings?.data.casTargetHoursPerStrand ?? 50;

  const handleSaveCoreItem = async (): Promise<void> => {
    if (!itemTitle.trim()) return;
    const res = await window.studyPlanner.ib.upsertCoreItem({
      category: effectiveTab as IbCategory,
      title: itemTitle,
      subjectId:
        (effectiveTab === 'IA' || effectiveTab === 'EE') && itemSubjectId ? itemSubjectId : null,
      targetDate: itemTargetDate || null,
      status: 'in_progress',
    });
    if (res.ok) {
      setItemModalOpen(false);
      setItemTitle('');
      setItemTargetDate('');
      bumpDataRevision();
    }
  };

  const handleSaveCas = async (): Promise<void> => {
    const hrs = Number(casHours);
    if (!casTitle.trim() || !(hrs > 0)) return;
    const res = await window.studyPlanner.ib.upsertCasLog({
      strand: casStrand,
      title: casTitle,
      activityDate: casDate,
      hours: hrs,
      supervisorName: casSupervisor.trim() || null,
      reflection: casReflection.trim() || null,
    });
    if (res.ok) {
      setCasModalOpen(false);
      setCasTitle('');
      setCasReflection('');
      setCasSupervisor('');
      bumpDataRevision();
    }
  };

  const activeProg =
    installedPrograms.find((p) => p.id === selectedProgramId) ??
    installedPrograms.find((p) => p.id === settings?.profile.primaryProgramId) ??
    installedPrograms[0];

  const isIbProgram = !activeProg || activeProg.presetId === 'ib-dp';

  if (activeProg && !isIbProgram) {
    return (
      <div className="sp-stack">
        {installedPrograms.length > 1 ? (
          <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
            {installedPrograms.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={p.id === activeProg.id ? 'primary' : 'secondary'}
                onClick={() => setSelectedProgramId(p.id)}
              >
                {p.isCustom ? p.name : t(p.definition.nameKey)}
              </Button>
            ))}
          </div>
        ) : null}
        <ProgramTrackerView program={activeProg} />
      </div>
    );
  }

  return (
    <div className="sp-stack">
      {installedPrograms.length > 1 ? (
        <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
          {installedPrograms.map((p) => (
            <Button
              key={p.id}
              size="sm"
              variant={p.id === (activeProg?.id ?? 'ib-dp') ? 'primary' : 'secondary'}
              onClick={() => setSelectedProgramId(p.id)}
            >
              {p.isCustom ? p.name : t(p.definition.nameKey)}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <Tabs
          activeId={effectiveTab}
          onChange={(id) => setTab(id as 'IA' | 'EE' | 'TOK' | 'CAS')}
          items={visibleTabs}
        />
        {effectiveTab === 'CAS' ? (
          <Button variant="primary" onClick={() => setCasModalOpen(true)}>
            <Icon name="plus" size={16} />
            <span>{t('modules:ibTracker.cas.logCas')}</span>
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setItemModalOpen(true)}>
            <Icon name="plus" size={16} />
            <span>{t('modules:ibTracker.addItem')}</span>
          </Button>
        )}
      </div>

      {effectiveTab === 'CAS' && casSummary ? (
        <div className="sp-stack">
          <Stagger className="sp-grid-3">
            {(['creativity', 'activity', 'service'] as CasStrand[]).map((strand) => {
              const pct = Math.min(
                100,
                Math.round((casSummary.totalsByStrand[strand] / targetHours) * 100),
              );
              return (
                <Card key={strand} title={t(`modules:ibTracker.cas.${strand}`)}>
                  <div className="sp-row">
                    <ProgressRing percent={pct} size={72} strokeWidth={7}>
                      <span className="sp-caption num" style={{ fontWeight: 600 }}>
                        {pct}%
                      </span>
                    </ProgressRing>
                    <div className="sp-stack" style={{ gap: 2 }}>
                      <strong className="num">
                        {t('modules:ibTracker.cas.strandTarget', {
                          hours: casSummary.totalsByStrand[strand],
                          target: targetHours,
                        })}
                      </strong>
                    </div>
                  </div>
                </Card>
              );
            })}
          </Stagger>

          <Card title={t('modules:ibTracker.cas.totalHours', { hours: casSummary.totalHours })}>
            {casSummary.logs.length === 0 ? (
              <EmptyState icon="ib-tracker" title={t('modules:ibTracker.cas.empty')} />
            ) : (
              <table className="sp-table">
                <colgroup>
                  <col style={{ width: '116px' }} />
                  <col style={{ width: '132px' }} />
                  <col />
                  <col style={{ width: '76px' }} />
                  <col style={{ width: '56px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>{t('common:labels.date')}</th>
                    <th>{t('common:labels.status')}</th>
                    <th>{t('common:labels.title')}</th>
                    <th style={{ textAlign: 'right' }}>{t('modules:ibTracker.cas.hours')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {casSummary.logs.map((log) => (
                    <tr key={log.id}>
                      <td className="num">{log.activityDate}</td>
                      <td>
                        <Badge tone="accent">{t(`modules:ibTracker.cas.${log.strand}`)}</Badge>
                      </td>
                      <td title={log.reflection ? `${log.title} — ${log.reflection}` : log.title}>
                        <strong className="sp-truncate" dir="auto">
                          {log.title}
                        </strong>
                        {log.reflection ? (
                          <div className="sp-caption sp-truncate" dir="auto">
                            {log.reflection}
                          </div>
                        ) : null}
                      </td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 600 }}>
                        {log.hours}h
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Button
                          variant="ghost"
                          iconOnly
                          aria-label={t('common:actions.delete')}
                          onClick={async () => {
                            await window.studyPlanner.ib.deleteCasLog({ id: log.id });
                            bumpDataRevision();
                          }}
                        >
                          <Icon name="trash" size={16} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      ) : coreItems.length === 0 ? (
        <Card>
          <EmptyState
            icon="ib-tracker"
            title={t('modules:ibTracker.emptyItems')}
            action={
              <Button variant="primary" onClick={() => setItemModalOpen(true)}>
                <Icon name="plus" size={16} />
                <span>{t('modules:ibTracker.addItem')}</span>
              </Button>
            }
          />
        </Card>
      ) : (
        <Stagger className="sp-stack">
          {coreItems.map((item) => {
            const subj = item.subjectId ? subjects.find((s) => s.id === item.subjectId) : undefined;
            const doneMs = item.milestones.filter((m) => m.isCompleted).length;
            const msPct = item.milestones.length > 0 ? (doneMs / item.milestones.length) * 100 : 0;
            return (
              <Card
                key={item.id}
                title={item.title}
                actions={
                  <div className="sp-row-nowrap">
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
                          await window.studyPlanner.ib.upsertCoreItem({
                            id: item.id,
                            category: item.category,
                            subjectId: item.subjectId,
                            title: item.title,
                            targetDate: item.targetDate,
                            status: e.target.value as IbItemStatus,
                          });
                          bumpDataRevision();
                        }}
                        options={(
                          ['not_started', 'in_progress', 'submitted', 'completed'] as IbItemStatus[]
                        ).map((st) => ({ value: st, label: t(`modules:ibTracker.statuses.${st}`) }))}
                      />
                    </div>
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
                          onChange={async () => {
                            await window.studyPlanner.ib.upsertMilestone({
                              id: ms.id,
                              ibCoreItemId: item.id,
                              title: ms.title,
                              dueAt: ms.dueAt,
                              isCompleted: !ms.isCompleted,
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
                      {ms.dueAt ? (
                        <span className="sp-caption num" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                          {ms.dueAt.slice(0, 10)}
                        </span>
                      ) : null}
                    </label>
                  ))}
                  <div className="sp-row">
                    <Input
                      placeholder={t('modules:ibTracker.milestonePlaceholder')}
                      value={milestoneDrafts[item.id] ?? ''}
                      onChange={(e) =>
                        setMilestoneDrafts((p) => ({ ...p, [item.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        const text = (milestoneDrafts[item.id] ?? '').trim();
                        if (!text) return;
                        await window.studyPlanner.ib.upsertMilestone({
                          ibCoreItemId: item.id,
                          title: text,
                        });
                        setMilestoneDrafts((p) => ({ ...p, [item.id]: '' }));
                        bumpDataRevision();
                      }}
                    >
                      {t('modules:ibTracker.addMilestone')}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </Stagger>
      )}

      <IbCoreItemModal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveCoreItem}
        itemTitle={itemTitle}
        setItemTitle={setItemTitle}
        showSubject={effectiveTab === 'IA' || effectiveTab === 'EE'}
        itemSubjectId={itemSubjectId}
        setItemSubjectId={setItemSubjectId}
        itemTargetDate={itemTargetDate}
        setItemTargetDate={setItemTargetDate}
        subjects={subjects}
      />

      <IbCasLogModal
        open={casModalOpen}
        onClose={() => setCasModalOpen(false)}
        onSave={handleSaveCas}
        casStrand={casStrand}
        setCasStrand={setCasStrand}
        casTitle={casTitle}
        setCasTitle={setCasTitle}
        casDate={casDate}
        setCasDate={setCasDate}
        casHours={casHours}
        setCasHours={setCasHours}
        casSupervisor={casSupervisor}
        setCasSupervisor={setCasSupervisor}
        casReflection={casReflection}
        setCasReflection={setCasReflection}
      />
    </div>
  );
}
