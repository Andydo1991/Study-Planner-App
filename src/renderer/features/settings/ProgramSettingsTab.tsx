import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppScreen, AppSettings } from '../../../shared/types/dto';
import type {
  EducationLevel,
  ProgramPreset,
  ProgramRecordDto,
  TermDto,
} from '../../../shared/types/programs';
import { useAppStore } from '../../store/useAppStore';
import { Badge, Button, Card, Icon, Input, Modal, Select } from '../../ui';
import { CustomProgramModal } from './CustomProgramModal';

interface ProgramSettingsTabProps {
  settings: AppSettings;
  onPatch: (patch: Partial<AppSettings>) => Promise<void>;
}

const LEVEL_FILTERS: Array<'all' | EducationLevel> = ['all', 'primary', 'middle', 'high'];

export function ProgramSettingsTab({ settings, onPatch }: ProgramSettingsTabProps): JSX.Element {
  const { t } = useTranslation(['settings', 'modules', 'common']);
  const { bumpDataRevision, showToast, setWizardOpen } = useAppStore();

  const [presets, setPresets] = useState<ProgramPreset[]>([]);
  const [installed, setInstalled] = useState<ProgramRecordDto[]>([]);
  const [terms, setTerms] = useState<TermDto[]>([]);
  const [switchLevelFilter, setSwitchLevelFilter] = useState<'all' | EducationLevel>('all');
  const [switchPresetId, setSwitchPresetId] = useState(settings.profile.primaryProgramId || 'vn-thpt');
  const [applyDefaultsOnSwitch, setApplyDefaultsOnSwitch] = useState(true);
  const [addPresetId, setAddPresetId] = useState('vn-thpt');

  const [editingCustom, setEditingCustom] = useState<ProgramRecordDto | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<ProgramRecordDto | null>(null);
  const [duplicateName, setDuplicateName] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [exportJsonText, setExportJsonText] = useState<string | null>(null);

  const [newTermLabel, setNewTermLabel] = useState('');
  const [newTermWeight, setNewTermWeight] = useState('1');

  const primaryId = settings.profile.primaryProgramId;

  const load = useCallback(async () => {
    const [pRes, iRes, tRes] = await Promise.all([
      window.studyPlanner.programs.listPresets(),
      window.studyPlanner.programs.listInstalled({ enabledOnly: false }),
      window.studyPlanner.programs.listTerms({ programId: primaryId }),
    ]);
    if (pRes.ok) {
      setPresets(pRes.data);
      const unadded = pRes.data.find(
        (pr) => !iRes.ok || !iRes.data.some((inst) => inst.presetId === pr.id && inst.isEnabled),
      );
      if (unadded) setAddPresetId(unadded.id);
    }
    if (iRes.ok) setInstalled(iRes.data);
    if (tRes.ok) setTerms(tRes.data);
  }, [primaryId]);

  useEffect(() => {
    void load();
  }, [load]);

  const reloadApp = async (): Promise<void> => {
    const sRes = await window.studyPlanner.settings.getAll();
    if (sRes.ok) useAppStore.getState().setSettings(sRes.data);
    bumpDataRevision();
    await load();
  };

  const handleDuplicate = async (): Promise<void> => {
    if (!duplicateSource || !duplicateName.trim()) return;
    const res = await window.studyPlanner.programs.duplicateAsCustom({
      sourceId: duplicateSource.id,
      customName: duplicateName.trim(),
    });
    if (res.ok) {
      setDuplicateSource(null);
      setDuplicateName('');
      await reloadApp();
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleImportJson = async (): Promise<void> => {
    const res = await window.studyPlanner.programs.importCustomJson({ jsonText: importText });
    if (res.ok) {
      setImportOpen(false);
      setImportText('');
      showToast(t('settings:programs.customSaved'), 'success');
      await reloadApp();
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleAddTerm = async (): Promise<void> => {
    if (!newTermLabel.trim()) return;
    const yr = settings.profile.academicYearStart.slice(0, 4) || String(new Date().getFullYear());
    const res = await window.studyPlanner.programs.upsertTerm({
      programId: primaryId,
      label: newTermLabel.trim(),
      startDate: `${yr}-09-01`,
      endDate: `${Number(yr) + 1}-06-30`,
      weight: Math.max(0.1, Number(newTermWeight) || 1),
      sortOrder: terms.length,
    });
    if (res.ok) {
      setNewTermLabel('');
      setNewTermWeight('1');
      await reloadApp();
    }
  };

  const enabledPrograms = installed.filter((p) => p.isEnabled);

  const filteredSwitchPresets = useMemo(
    () =>
      presets.filter(
        (p) =>
          switchLevelFilter === 'all' ||
          p.educationLevel === 'all' ||
          p.educationLevel === switchLevelFilter,
      ),
    [presets, switchLevelFilter],
  );

  const effectiveSwitchId = filteredSwitchPresets.some((p) => p.id === switchPresetId)
    ? switchPresetId
    : (filteredSwitchPresets[0]?.id ?? primaryId);

  const handleSwitchProgram = async (): Promise<void> => {
    const targetPreset = presets.find((p) => p.id === effectiveSwitchId);
    if (!targetPreset) return;
    const prevPrimary = primaryId;
    const wasSingleProgram = enabledPrograms.length <= 1;

    await window.studyPlanner.programs.enable({
      presetOrProgramId: effectiveSwitchId,
      makePrimary: true,
    });
    await window.studyPlanner.programs.setPrimary({ id: effectiveSwitchId });

    if (wasSingleProgram && prevPrimary && prevPrimary !== effectiveSwitchId) {
      await window.studyPlanner.programs.disable({ id: prevPrimary });
    }

    if (applyDefaultsOnSwitch) {
      const nextModules: AppScreen[] = targetPreset.recommendedModules
        ? Array.from(new Set<AppScreen>(['today', ...targetPreset.recommendedModules]))
        : [
            'today',
            'timetable',
            'calendar',
            'homework',
            'exams',
            'grades',
            'focus',
            'ib-tracker',
          ];
      await window.studyPlanner.settings.update({
        features: { enabledModules: nextModules },
        timetable: {
          ...settings.timetable,
          useWeekAb: targetPreset.useWeekAbDefault ?? false,
        },
      });
    }

    await reloadApp();
    showToast(t('settings:programs.switchedToast'), 'success');
  };

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-4)' }}>
      <div
        className="sp-row"
        style={{
          padding: 'var(--space-2) var(--space-3)',
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
        }}
      >
        <Icon name="warning" size={16} />
        <span className="sp-caption">{t('settings:programs.estimateBanner')}</span>
      </div>

      <Card
        title={t('settings:programs.switchTitle')}
        actions={
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            {t('modules:subjects.runWizard')}
          </Button>
        }
      >
        <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
          <p className="sp-caption" style={{ margin: 0 }}>
            {t('settings:programs.switchHint')}
          </p>
          <div className="sp-row" style={{ gap: 'var(--space-1)', flexWrap: 'wrap' }}>
            {LEVEL_FILTERS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`sp-cal-region-btn ${switchLevelFilter === lvl ? 'is-active' : ''}`}
                onClick={() => setSwitchLevelFilter(lvl)}
              >
                {t(`modules:programs.educationLevels.${lvl}`)}
              </button>
            ))}
          </div>
          <div className="sp-row" style={{ alignItems: 'flex-end', gap: 'var(--space-2)' }}>
            <div style={{ flex: 1 }}>
              <Select
                label={t('settings:programs.primaryProgram')}
                value={effectiveSwitchId}
                onChange={(e) => setSwitchPresetId(e.target.value)}
                options={filteredSwitchPresets.map((p) => ({
                  value: p.id,
                  label: `${t(p.nameKey)} (${t(`modules:programs.educationLevels.${p.educationLevel}`)})`,
                }))}
              />
            </div>
            <Button variant="primary" onClick={() => void handleSwitchProgram()}>
              {t('settings:programs.switchButton')}
            </Button>
          </div>
          <label className="sp-row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={applyDefaultsOnSwitch}
              onChange={(e) => setApplyDefaultsOnSwitch(e.target.checked)}
            />
            <span className="sp-caption">{t('settings:programs.applyRecommendedOnSwitch')}</span>
          </label>
          <div style={{ maxWidth: 280 }}>
            <Input
              label={t('settings:programs.academicYearStart')}
              type="date"
              value={settings.profile.academicYearStart}
              onChange={(e) =>
                void onPatch({
                  profile: { ...settings.profile, academicYearStart: e.target.value },
                })
              }
            />
          </div>
        </div>
      </Card>

      <Card title={t('settings:programs.dualProgramTitle')}>
        <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
          <p className="sp-caption" style={{ margin: 0 }}>
            {t('settings:programs.dualProgramHint')}
          </p>
          {enabledPrograms.length > 1 ? (
            <Select
              label={t('settings:programs.primaryProgram')}
              value={primaryId}
              onChange={async (e) => {
                const res = await window.studyPlanner.programs.setPrimary({ id: e.target.value });
                if (res.ok) await reloadApp();
              }}
              options={enabledPrograms.map((p) => ({
                value: p.id,
                label: p.isCustom ? p.name : t(p.definition.nameKey),
              }))}
            />
          ) : null}

          <div className="sp-row" style={{ alignItems: 'flex-end', gap: 'var(--space-2)' }}>
            <div style={{ flex: 1 }}>
              <Select
                label={t('settings:programs.addProgram')}
                value={addPresetId}
                onChange={(e) => setAddPresetId(e.target.value)}
                options={presets.map((p) => ({
                  value: p.id,
                  label: `${t(p.nameKey)} (${t(`modules:programs.regions.${p.region}`)})`,
                }))}
              />
            </div>
            <Button
              variant="secondary"
              onClick={async () => {
                const res = await window.studyPlanner.programs.enable({
                  presetOrProgramId: addPresetId,
                });
                if (res.ok) await reloadApp();
              }}
            >
              <Icon name="plus" size={16} />
              <span>{t('common:actions.add')}</span>
            </Button>
            <Button onClick={() => setImportOpen(true)}>{t('settings:programs.importJson')}</Button>
          </div>
        </div>
      </Card>

      <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
        <strong>{t('settings:programs.enabledPrograms')}</strong>
        {installed.map((prog) => {
          const isPrimary = prog.id === primaryId;
          const displayName = prog.isCustom ? prog.name : t(prog.definition.nameKey);
          return (
            <Card
              key={prog.id}
              title={displayName}
              actions={
                <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
                  {isPrimary ? (
                    <Badge tone="accent">{t('settings:programs.primaryBadge')}</Badge>
                  ) : null}
                  <Badge tone={prog.definition.verified ? 'success' : 'warning'}>
                    {prog.definition.verified
                      ? t('settings:programs.verifiedBadge')
                      : t('settings:programs.unverifiedBadge')}
                  </Badge>
                  <span className="sp-caption num">
                    {t('settings:programs.lastReviewed', { date: prog.definition.lastReviewed })}
                  </span>
                </div>
              }
            >
              <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
                <p className="sp-caption" style={{ margin: 0 }}>
                  {prog.definition.notes}
                </p>

                {prog.definition.stages.length > 0 && prog.isEnabled ? (
                  <div style={{ maxWidth: 280 }}>
                    <Select
                      label={t('settings:programs.stageLabel')}
                      value={prog.stageId ?? prog.definition.stages[0]!.id}
                      onChange={async (e) => {
                        await window.studyPlanner.programs.setStage({
                          programId: prog.id,
                          stageId: e.target.value,
                        });
                        await reloadApp();
                      }}
                      options={prog.definition.stages.map((st) => ({
                        value: st.id,
                        label: t(st.labelKey),
                      }))}
                    />
                  </div>
                ) : null}

                <div className="sp-row" style={{ gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  {!isPrimary && prog.isEnabled ? (
                    <Button
                      size="sm"
                      onClick={async () => {
                        await window.studyPlanner.programs.setPrimary({ id: prog.id });
                        await reloadApp();
                      }}
                    >
                      {t('settings:programs.setPrimary')}
                    </Button>
                  ) : null}
                  {!prog.isEnabled ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={async () => {
                        await window.studyPlanner.programs.enable({ presetOrProgramId: prog.id });
                        await reloadApp();
                      }}
                    >
                      {t('settings:programs.enableProgram')}
                    </Button>
                  ) : !isPrimary ? (
                    <Button
                      size="sm"
                      onClick={async () => {
                        const res = await window.studyPlanner.programs.disable({ id: prog.id });
                        if (res.ok) await reloadApp();
                        else showToast(t(res.error.messageKey), 'danger');
                      }}
                    >
                      {t('settings:programs.disableProgram')}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    onClick={() => {
                      setDuplicateSource(prog);
                      setDuplicateName(`${prog.name} (Custom)`);
                    }}
                  >
                    {t('settings:programs.duplicateCustom')}
                  </Button>
                  {prog.isCustom ? (
                    <Button size="sm" variant="primary" onClick={() => setEditingCustom(prog)}>
                      {t('settings:programs.editCustom')}
                    </Button>
                  ) : null}
                  {prog.presetId ? (
                    <Button
                      size="sm"
                      onClick={async () => {
                        await window.studyPlanner.programs.resetToPreset({ id: prog.id });
                        await reloadApp();
                      }}
                    >
                      {t('settings:programs.resetToPreset')}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await window.studyPlanner.programs.exportCustomJson({
                        id: prog.id,
                      });
                      if (res.ok) setExportJsonText(res.data);
                    }}
                  >
                    {t('settings:programs.exportJson')}
                  </Button>
                  {prog.isCustom && !isPrimary ? (
                    <Button
                      size="sm"
                      variant="danger-soft"
                      onClick={async () => {
                        const res = await window.studyPlanner.programs.deleteCustom({
                          id: prog.id,
                        });
                        if (res.ok) await reloadApp();
                        else showToast(t(res.error.messageKey), 'danger');
                      }}
                    >
                      {t('settings:programs.deleteCustom')}
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card title={t('settings:programs.termsSection')}>
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          {terms.map((tm) => (
            <div key={tm.id} className="sp-divider-row">
              <div className="sp-row" style={{ gap: 'var(--space-3)' }}>
                <strong>{tm.label}</strong>
                <span className="sp-caption num">
                  {tm.startDate} – {tm.endDate}
                </span>
                <Badge>×{tm.weight}</Badge>
              </div>
              <Button
                variant="ghost"
                iconOnly
                aria-label={t('common:actions.delete')}
                onClick={async () => {
                  await window.studyPlanner.programs.deleteTerm({ id: tm.id });
                  await reloadApp();
                }}
              >
                <Icon name="trash" size={14} />
              </Button>
            </div>
          ))}
          <div className="sp-row" style={{ alignItems: 'flex-end', gap: 'var(--space-2)' }}>
            <div style={{ flex: 1 }}>
              <Input
                label={t('settings:programs.termLabel')}
                value={newTermLabel}
                onChange={(e) => setNewTermLabel(e.target.value)}
              />
            </div>
            <div style={{ width: 110 }}>
              <Input
                label={t('settings:programs.termWeight')}
                type="number"
                step="0.5"
                min={0.5}
                value={newTermWeight}
                onChange={(e) => setNewTermWeight(e.target.value)}
              />
            </div>
            <Button onClick={() => void handleAddTerm()}>
              <Icon name="plus" size={14} />
              <span>{t('settings:programs.addTerm')}</span>
            </Button>
          </div>
        </div>
      </Card>

      <CustomProgramModal
        open={Boolean(editingCustom)}
        program={editingCustom}
        onClose={() => setEditingCustom(null)}
        onSaved={() => {
          showToast(t('settings:programs.customSaved'), 'success');
          void reloadApp();
        }}
      />

      <Modal
        open={Boolean(duplicateSource)}
        onClose={() => setDuplicateSource(null)}
        title={t('settings:programs.duplicateCustom')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setDuplicateSource(null)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleDuplicate()}>
              {t('common:actions.confirm')}
            </Button>
          </>
        }
      >
        <Input
          label={t('settings:programs.customNamePrompt')}
          value={duplicateName}
          onChange={(e) => setDuplicateName(e.target.value)}
        />
      </Modal>

      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title={t('settings:programs.importJson')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setImportOpen(false)}>{t('common:actions.cancel')}</Button>
            <Button variant="primary" onClick={() => void handleImportJson()}>
              {t('common:actions.confirm')}
            </Button>
          </>
        }
      >
        <textarea
          className="sp-textarea"
          rows={10}
          placeholder={t('settings:programs.importPlaceholder')}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
      </Modal>

      <Modal
        open={Boolean(exportJsonText)}
        onClose={() => setExportJsonText(null)}
        title={t('settings:programs.exportJson')}
        closeLabel={t('common:actions.close')}
        size="md"
        footer={<Button onClick={() => setExportJsonText(null)}>{t('common:actions.close')}</Button>}
      >
        <textarea className="sp-textarea" rows={12} readOnly value={exportJsonText ?? ''} />
      </Modal>
    </div>
  );
}
