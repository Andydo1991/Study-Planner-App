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
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, EmptyState, Input, Modal, Select, Tabs, TextArea } from '../../ui';

export function IbTrackerView(): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const settings = useAppStore((s) => s.settings);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);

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

  const load = useCallback(async () => {
    const [itemsRes, casRes, subjRes] = await Promise.all([
      window.studyPlanner.ib.listCoreItems(tab === 'CAS' ? undefined : { category: tab }),
      window.studyPlanner.ib.listCasLogs(),
      window.studyPlanner.subjects.list({ includeArchived: false }),
    ]);
    if (itemsRes.ok) setCoreItems(itemsRes.data);
    if (casRes.ok) setCasSummary(casRes.data);
    if (subjRes.ok) setSubjects(subjRes.data);
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const targetHours = settings?.data.casTargetHoursPerStrand ?? 50;

  const handleSaveCoreItem = async (): Promise<void> => {
    if (!itemTitle.trim()) return;
    const res = await window.studyPlanner.ib.upsertCoreItem({
      category: tab as IbCategory,
      title: itemTitle,
      subjectId: tab === 'IA' && itemSubjectId ? itemSubjectId : null,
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

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0, fontSize: 'var(--text-2xl)' }}>{t('modules:ibTracker.title')}</h1>
        {tab === 'CAS' ? (
          <Button variant="primary" onClick={() => setCasModalOpen(true)}>
            + {t('modules:ibTracker.cas.logCas')}
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setItemModalOpen(true)}>
            + {t('modules:ibTracker.addItem')}
          </Button>
        )}
      </div>

      <Tabs
        activeId={tab}
        onChange={(id) => setTab(id as 'IA' | 'EE' | 'TOK' | 'CAS')}
        items={[
          { id: 'IA', label: t('modules:ibTracker.tabs.ia') },
          { id: 'EE', label: t('modules:ibTracker.tabs.ee') },
          { id: 'TOK', label: t('modules:ibTracker.tabs.tok') },
          { id: 'CAS', label: t('modules:ibTracker.tabs.cas') },
        ]}
      />

      {tab === 'CAS' && casSummary ? (
        <div className="sp-stack">
          <div className="sp-grid-2">
            {(['creativity', 'activity', 'service'] as CasStrand[]).map((strand) => (
              <Card key={strand} title={t(`modules:ibTracker.cas.${strand}`)}>
                <div className="sp-row" style={{ justifyContent: 'space-between' }}>
                  <strong>
                    {t('modules:ibTracker.cas.strandTarget', {
                      hours: casSummary.totalsByStrand[strand],
                      target: targetHours,
                    })}
                  </strong>
                  <Badge tone="accent">
                    {Math.min(
                      100,
                      Math.round((casSummary.totalsByStrand[strand] / targetHours) * 100),
                    )}
                    %
                  </Badge>
                </div>
              </Card>
            ))}
          </div>

          <Card title={t('modules:ibTracker.cas.totalHours', { hours: casSummary.totalHours })}>
            {casSummary.logs.length === 0 ? (
              <EmptyState title={t('modules:ibTracker.cas.empty')} />
            ) : (
              <div className="sp-stack">
                {casSummary.logs.map((log) => (
                  <div key={log.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <Badge>{t(`modules:ibTracker.cas.${log.strand}`)}</Badge>{' '}
                      <strong>{log.title}</strong>{' '}
                      <span className="sp-muted">
                        ({log.activityDate} · {log.hours}h)
                      </span>
                      {log.reflection ? <div className="sp-muted">{log.reflection}</div> : null}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await window.studyPlanner.ib.deleteCasLog({ id: log.id });
                        bumpDataRevision();
                      }}
                    >
                      {t('common:actions.delete')}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : coreItems.length === 0 ? (
        <Card>
          <EmptyState title={t('modules:ibTracker.emptyItems')} />
        </Card>
      ) : (
        <div className="sp-stack">
          {coreItems.map((item) => (
            <Card
              key={item.id}
              title={item.title}
              actions={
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
              }
            >
              <div className="sp-stack">
                {item.milestones.map((ms) => (
                  <label key={ms.id} className="sp-row" style={{ cursor: 'pointer' }}>
                    <input
                      type="checkbox"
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
                    <span>{ms.title}</span>
                    {ms.dueAt ? <span className="sp-muted">({ms.dueAt.slice(0, 10)})</span> : null}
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
          ))}
        </div>
      )}

      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={t('modules:ibTracker.addItem')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setItemModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveCoreItem()}>
              {t('common:actions.save')}
            </Button>
          </>
        }
      >
        <div className="sp-stack">
          <Input
            label={t('modules:ibTracker.itemTitle')}
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
          />
          {tab === 'IA' ? (
            <Select
              label={t('common:labels.subject')}
              value={itemSubjectId}
              onChange={(e) => setItemSubjectId(e.target.value)}
              options={[
                { value: '', label: t('common:labels.none') },
                ...subjects.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          ) : null}
          <Input
            label={t('modules:ibTracker.targetDate')}
            type="date"
            value={itemTargetDate}
            onChange={(e) => setItemTargetDate(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={casModalOpen}
        onClose={() => setCasModalOpen(false)}
        title={t('modules:ibTracker.cas.logCas')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setCasModalOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleSaveCas()}>
              {t('common:actions.save')}
            </Button>
          </>
        }
      >
        <div className="sp-stack">
          <Select
            label={t('common:labels.status')}
            value={casStrand}
            onChange={(e) => setCasStrand(e.target.value as CasStrand)}
            options={[
              { value: 'creativity', label: t('modules:ibTracker.cas.creativity') },
              { value: 'activity', label: t('modules:ibTracker.cas.activity') },
              { value: 'service', label: t('modules:ibTracker.cas.service') },
            ]}
          />
          <Input
            label={t('common:labels.title')}
            value={casTitle}
            onChange={(e) => setCasTitle(e.target.value)}
          />
          <div className="sp-grid-2">
            <Input
              label={t('common:labels.date')}
              type="date"
              value={casDate}
              onChange={(e) => setCasDate(e.target.value)}
            />
            <Input
              label={t('modules:ibTracker.cas.hours')}
              type="number"
              step="0.5"
              min="0.5"
              value={casHours}
              onChange={(e) => setCasHours(e.target.value)}
            />
          </div>
          <Input
            label={t('modules:ibTracker.cas.supervisor')}
            value={casSupervisor}
            onChange={(e) => setCasSupervisor(e.target.value)}
          />
          <TextArea
            label={t('modules:ibTracker.cas.reflection')}
            value={casReflection}
            onChange={(e) => setCasReflection(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
