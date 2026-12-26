import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  IB_GROUP_PRESETS,
  pickNextSubjectColor,
} from '../../../shared/constants/subjectColors';
import type { SubjectLevel } from '../../../shared/types/dto';
import type { ProgramPreset } from '../../../shared/types/programs';
import { Button, ColorSwatchPicker, Input, Select, SubjectBadge } from '../../ui';
import { deriveShortNameLocal, type WizardSubjectDraft } from './wizardTypes';

interface IbPresetStepProps {
  drafts: WizardSubjectDraft[];
  onChange: (next: WizardSubjectDraft[]) => void;
}

export function WizardIbPresetStep({ drafts, onChange }: IbPresetStepProps): JSX.Element {
  const { t } = useTranslation(['modules']);

  const updateGroup = (groupIndex: number, patch: Partial<WizardSubjectDraft>): void => {
    onChange(drafts.map((d, idx) => (idx === groupIndex ? { ...d, ...patch } : d)));
  };

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
      <p className="sp-muted" style={{ margin: 0 }}>
        {t('modules:wizard.ibPresetHint')}
      </p>
      <div className="sp-stack" style={{ gap: 'var(--space-2)', maxHeight: '56vh', overflowY: 'auto', paddingRight: 4 }}>
      {IB_GROUP_PRESETS.map((preset, idx) => {
        const draft = drafts[idx];
        if (!draft) return null;
        return (
          <div
            key={preset.group}
            className="sp-card sp-stack"
            style={{ padding: 'var(--space-3)', gap: 'var(--space-2)' }}
          >
            <strong>{t(`modules:wizard.ibGroups.group${preset.group}`)}</strong>
            <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-1)' }}>
              {preset.suggestionKeys.map((slug: string) => {
                const label = t(`modules:wizard.suggestions.${slug}`);
                const selected = draft.name.trim().toLowerCase() === label.trim().toLowerCase();
                return (
                  <Button
                    key={slug}
                    size="sm"
                    variant={selected ? 'primary' : 'secondary'}
                    onClick={() =>
                      updateGroup(idx, {
                        name: label,
                        shortName: draft.shortName || deriveShortNameLocal(label),
                      })
                    }
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
            <div className="sp-grid-2">
              <Input
                label={t('modules:subjects.name')}
                placeholder={t('modules:wizard.freeTextPlaceholder')}
                value={draft.name}
                onChange={(e) => updateGroup(idx, { name: e.target.value })}
              />
              <div className="sp-grid-2">
                <Input
                  label={t('modules:subjects.shortName')}
                  maxLength={6}
                  value={draft.shortName}
                  onChange={(e) => updateGroup(idx, { shortName: e.target.value })}
                />
                <Select
                  label={t('modules:subjects.level')}
                  value={draft.level}
                  onChange={(e) => updateGroup(idx, { level: e.target.value as SubjectLevel })}
                  options={[
                    { value: 'HL', label: t('modules:subjects.levelHL') },
                    { value: 'SL', label: t('modules:subjects.levelSL') },
                    { value: 'NONE', label: t('modules:subjects.levelNone') },
                  ]}
                />
              </div>
              <Input
                label={t('modules:subjects.teacher')}
                value={draft.teacher}
                onChange={(e) => updateGroup(idx, { teacher: e.target.value })}
              />
              <Input
                label={t('modules:subjects.room')}
                value={draft.room}
                onChange={(e) => updateGroup(idx, { room: e.target.value })}
              />
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

interface BlankAddStepProps {
  drafts: WizardSubjectDraft[];
  onChange: (next: WizardSubjectDraft[]) => void;
  activePreset?: ProgramPreset | undefined;
  programOptions?: Array<{ id: string; label: string }>;
  defaultProgramId?: string;
}

export function WizardBlankAddStep({
  drafts,
  onChange,
  activePreset,
  programOptions,
  defaultProgramId,
}: BlankAddStepProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'errors', 'settings']);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [color, setColor] = useState(() => pickNextSubjectColor(drafts.map((d) => d.color)));
  const [level, setLevel] = useState<SubjectLevel>('NONE');
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');
  const [programId, setProgramId] = useState(defaultProgramId ?? activePreset?.id ?? '');
  const [countsTowardTotal, setCountsTowardTotal] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isIb = activePreset?.id === 'ib-dp' || activePreset?.id === 'ib-pyp-myp';
  const usesPointsTotal = activePreset?.calculators.some((c) => c.type === 'ordinal_points_total');

  const addDraftByName = (rawName: string): void => {
    const trimmed = rawName.trim();
    if (!trimmed) {
      setError(t('errors:validation.required'));
      return;
    }
    const dup = drafts.some((d) => d.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (dup) {
      setError(t('errors:subjects.duplicateName'));
      return;
    }
    const nextColor = color;
    const nextList: WizardSubjectDraft[] = [
      ...drafts,
      {
        tempId: `blank-${Date.now()}-${drafts.length}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        shortName: (shortName.trim() || deriveShortNameLocal(trimmed)).slice(0, 6),
        color: nextColor,
        level,
        ibGroup: 'NONE',
        countsTowardTotal,
        teacher: teacher.trim(),
        room: room.trim(),
        ...(programId ? { programId } : {}),
      },
    ];
    onChange(nextList);
    setName('');
    setShortName('');
    setTeacher('');
    setRoom('');
    setColor(pickNextSubjectColor(nextList.map((d) => d.color)));
    setError(null);
  };

  const handleAdd = (): void => {
    addDraftByName(name);
  };

  const suggestions = activePreset?.subjectSuggestions ?? [];

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
      <p className="sp-muted" style={{ margin: 0 }}>
        {suggestions.length > 0
          ? t('modules:programs.picker.suggestionsHint')
          : t('modules:wizard.blankHint')}
      </p>

      {suggestions.length > 0 ? (
        <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
          {suggestions.map((grp) => (
            <div key={grp.groupKey} className="sp-stack" style={{ gap: 4 }}>
              <span className="sp-caption">{t(grp.groupKey)}</span>
              <div className="sp-row" style={{ flexWrap: 'wrap', gap: 'var(--space-1)' }}>
                {grp.items.map((item) => {
                  const alreadyAdded = drafts.some(
                    (d) => d.name.trim().toLowerCase() === item.toLowerCase(),
                  );
                  return (
                    <Button
                      key={item}
                      size="sm"
                      variant={alreadyAdded ? 'primary' : 'secondary'}
                      disabled={alreadyAdded}
                      onClick={() => addDraftByName(item)}
                    >
                      {alreadyAdded ? `✓ ${item}` : `+ ${item}`}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="sp-grid-2">
        <Input
          label={t('modules:subjects.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label={t('modules:subjects.shortName')}
          maxLength={6}
          value={shortName}
          onChange={(e) => setShortName(e.target.value)}
        />
        {isIb ? (
          <Select
            label={t('modules:subjects.level')}
            value={level}
            onChange={(e) => setLevel(e.target.value as SubjectLevel)}
            options={[
              { value: 'NONE', label: t('modules:subjects.levelNone') },
              { value: 'HL', label: t('modules:subjects.levelHL') },
              { value: 'SL', label: t('modules:subjects.levelSL') },
            ]}
          />
        ) : null}
        <Input
          label={t('modules:subjects.teacher')}
          value={teacher}
          onChange={(e) => setTeacher(e.target.value)}
        />
        <Input
          label={t('modules:subjects.room')}
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
        {programOptions && programOptions.length > 1 ? (
          <Select
            label={t('settings:programs.primaryProgram')}
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            options={programOptions.map((o) => ({ value: o.id, label: o.label }))}
          />
        ) : null}
      </div>
      <ColorSwatchPicker
        label={t('modules:subjects.color')}
        customHexLabel={t('modules:subjects.customHex')}
        value={color}
        onChange={setColor}
      />
      {usesPointsTotal ? (
        <label className="sp-row">
          <input
            type="checkbox"
            checked={countsTowardTotal}
            onChange={(e) => setCountsTowardTotal(e.target.checked)}
          />
          <span>{t('modules:subjects.countsTowardTotal')}</span>
        </label>
      ) : null}
      {error ? <p className="sp-error-text">{error}</p> : null}
      <Button variant="secondary" onClick={handleAdd}>
        + {t('modules:subjects.add')}
      </Button>

      {drafts.length > 0 ? (
        <div className="sp-stack">
          {drafts.map((d) => (
            <div key={d.tempId} className="sp-list-item" style={{ flexWrap: 'nowrap' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SubjectBadge
                  name={d.name}
                  shortName={d.shortName}
                  color={d.color}
                  level={d.level}
                  showLevel
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange(drafts.filter((x) => x.tempId !== d.tempId))}
              >
                {t('common:actions.delete')}
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

interface ReviewStepProps {
  drafts: WizardSubjectDraft[];
  onChange: (next: WizardSubjectDraft[]) => void;
}

export function WizardReviewStep({ drafts, onChange }: ReviewStepProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);

  const move = (idx: number, delta: -1 | 1): void => {
    const target = idx + delta;
    if (target < 0 || target >= drafts.length) return;
    const copy = [...drafts];
    const [item] = copy.splice(idx, 1);
    if (!item) return;
    copy.splice(target, 0, item);
    onChange(copy);
  };

  return (
    <div className="sp-stack" style={{ gap: 'var(--space-2)' }}>
      <p className="sp-muted" style={{ margin: 0 }}>
        {t('modules:wizard.reviewHint')}
      </p>
      {drafts.length === 0 ? (
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('modules:wizard.reviewEmpty')}
        </p>
      ) : (
        <div className="sp-stack" style={{ gap: 'var(--space-2)', maxHeight: '50vh', overflowY: 'auto', paddingRight: 4 }}>
        {drafts.map((d, idx) => (
          <div
            key={d.tempId}
            className="sp-card sp-stack"
            style={{ padding: 'var(--space-3)', gap: 'var(--space-2)' }}
          >
            <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SubjectBadge
                  name={d.name}
                  shortName={d.shortName}
                  color={d.color}
                  level={d.level}
                  showLevel
                />
              </div>
              <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  aria-label={t('common:actions.moveUp')}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === drafts.length - 1}
                  onClick={() => move(idx, 1)}
                  aria-label={t('common:actions.moveDown')}
                >
                  ↓
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onChange(drafts.filter((x) => x.tempId !== d.tempId))}
                >
                  {t('common:actions.delete')}
                </Button>
              </div>
            </div>
            <div className="sp-grid-2">
              <Input
                label={t('modules:subjects.name')}
                value={d.name}
                onChange={(e) =>
                  onChange(
                    drafts.map((x) => (x.tempId === d.tempId ? { ...x, name: e.target.value } : x)),
                  )
                }
              />
              <Input
                label={t('modules:subjects.shortName')}
                maxLength={6}
                value={d.shortName}
                onChange={(e) =>
                  onChange(
                    drafts.map((x) =>
                      x.tempId === d.tempId ? { ...x, shortName: e.target.value } : x,
                    ),
                  )
                }
              />
            </div>
            <ColorSwatchPicker
              label={t('modules:subjects.color')}
              customHexLabel={t('modules:subjects.customHex')}
              value={d.color}
              onChange={(color) =>
                onChange(drafts.map((x) => (x.tempId === d.tempId ? { ...x, color } : x)))
              }
            />
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
