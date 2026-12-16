import { useTranslation } from 'react-i18next';
import type {
  IbGroup,
  SubjectDto,
  SubjectLevel,
  SubjectLinkedCountsDto,
} from '../../../shared/types/dto';
import type { ProgramRecordDto } from '../../../shared/types/programs';
import { Button, ColorSwatchPicker, Icon, Input, Modal, Select } from '../../ui';

export interface SubjectFormState {
  id?: string;
  name: string;
  shortName: string;
  color: string;
  level: SubjectLevel;
  ibGroup: IbGroup;
  countsTowardTotal: boolean;
  teacher: string;
  room: string;
  programId: string;
  scaleOverrideId: string;
  creditWeight: string;
}

interface SubjectFormModalProps {
  open: boolean;
  form: SubjectFormState;
  setForm: React.Dispatch<React.SetStateAction<SubjectFormState>>;
  programs: ProgramRecordDto[];
  formError: string | null;
  onClose: () => void;
  onSave: () => Promise<void>;
}

export function SubjectFormModal({
  open,
  form,
  setForm,
  programs,
  formError,
  onClose,
  onSave,
}: SubjectFormModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common', 'settings']);

  const ibGroupOptions: Array<{ value: IbGroup; label: string }> = [
    { value: 'NONE', label: t('modules:subjects.ibGroupNone') },
    { value: '1', label: t('modules:wizard.ibGroups.group1') },
    { value: '2', label: t('modules:wizard.ibGroups.group2') },
    { value: '3', label: t('modules:wizard.ibGroups.group3') },
    { value: '4', label: t('modules:wizard.ibGroups.group4') },
    { value: '5', label: t('modules:wizard.ibGroups.group5') },
    { value: '6', label: t('modules:wizard.ibGroups.group6') },
    { value: 'OTHER', label: t('modules:subjects.ibGroupOther') },
  ];

  const activeProg = programs.find((p) => p.id === form.programId) ?? programs[0];
  const isIbProgram =
    activeProg?.presetId === 'ib-dp' ||
    activeProg?.id === 'ib-dp' ||
    activeProg?.presetId === 'ib-pyp-myp' ||
    activeProg?.id === 'ib-pyp-myp';
  const usesGpaCredits = activeProg?.definition.calculators.some((c) => c.type === 'gpa_points');
  const usesPointsTotal = activeProg?.definition.calculators.some(
    (c) => c.type === 'ordinal_points_total',
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={form.id ? t('modules:subjects.editTitle') : t('modules:subjects.addTitle')}
      closeLabel={t('common:actions.close')}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button variant="primary" onClick={() => void onSave()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <div className="sp-stack">
        <div className="sp-grid-2">
          <Input
            label={t('modules:subjects.name')}
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label={t('modules:subjects.shortName')}
            value={form.shortName}
            maxLength={6}
            onChange={(e) => setForm((f) => ({ ...f, shortName: e.target.value }))}
          />
          {isIbProgram ? (
            <>
              <Select
                label={t('modules:subjects.level')}
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as SubjectLevel }))}
                options={[
                  { value: 'NONE', label: t('modules:subjects.levelNone') },
                  { value: 'HL', label: t('modules:subjects.levelHL') },
                  { value: 'SL', label: t('modules:subjects.levelSL') },
                ]}
              />
              <Select
                label={t('modules:subjects.ibGroup')}
                value={form.ibGroup}
                onChange={(e) => setForm((f) => ({ ...f, ibGroup: e.target.value as IbGroup }))}
                options={ibGroupOptions}
              />
            </>
          ) : null}
          <Input
            label={t('modules:subjects.teacher')}
            value={form.teacher}
            onChange={(e) => setForm((f) => ({ ...f, teacher: e.target.value }))}
          />
          <Input
            label={t('modules:subjects.room')}
            value={form.room}
            onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
          />
          {programs.length > 1 ? (
            <Select
              label={t('settings:programs.primaryProgram')}
              value={form.programId}
              onChange={(e) => setForm((f) => ({ ...f, programId: e.target.value, scaleOverrideId: '' }))}
              options={programs.map((p) => ({
                value: p.id,
                label: p.isCustom ? p.name : t(p.definition.nameKey),
              }))}
            />
          ) : null}
          {activeProg && activeProg.definition.gradeScales.length > 1 ? (
            <Select
              label={t('modules:programs.gradesMulti.scaleLabel')}
              value={form.scaleOverrideId}
              onChange={(e) => setForm((f) => ({ ...f, scaleOverrideId: e.target.value }))}
              options={[
                { value: '', label: t(activeProg.definition.gradeScales[0]!.nameKey) },
                ...activeProg.definition.gradeScales.map((sc) => ({
                  value: sc.id,
                  label: t(sc.nameKey),
                })),
              ]}
            />
          ) : null}
          {usesGpaCredits ? (
            <Input
              label={t('modules:programs.gradesMulti.creditWeightLabel')}
              type="number"
              step="0.5"
              min={0.5}
              max={20}
              value={form.creditWeight}
              onChange={(e) => setForm((f) => ({ ...f, creditWeight: e.target.value }))}
            />
          ) : null}
        </div>

        <ColorSwatchPicker
          label={t('modules:subjects.color')}
          customHexLabel={t('modules:subjects.customHex')}
          value={form.color}
          onChange={(color) => setForm((f) => ({ ...f, color }))}
        />

        {usesPointsTotal ? (
          <label className="sp-row">
            <input
              type="checkbox"
              checked={form.countsTowardTotal}
              onChange={(e) => setForm((f) => ({ ...f, countsTowardTotal: e.target.checked }))}
            />
            <span>{t('modules:subjects.countsTowardTotal')}</span>
          </label>
        ) : null}

        {formError ? <p className="sp-error-text">{formError}</p> : null}
      </div>
    </Modal>
  );
}

interface DeleteSubjectConfirmModalProps {
  target: { subject: SubjectDto; counts: SubjectLinkedCountsDto } | null;
  onClose: () => void;
  onArchive: (s: SubjectDto) => Promise<void>;
  onConfirmDelete: () => Promise<void>;
}

export function DeleteSubjectConfirmModal({
  target,
  onClose,
  onArchive,
  onConfirmDelete,
}: DeleteSubjectConfirmModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={t('modules:subjects.deleteConfirmTitle')}
      closeLabel={t('common:actions.close')}
      footer={
        target ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t('common:actions.cancel')}
            </Button>
            {!target.subject.archivedAt ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const sub = target.subject;
                  onClose();
                  void onArchive(sub);
                }}
              >
                {t('modules:subjects.archive')}
              </Button>
            ) : null}
            <Button variant="danger" onClick={() => void onConfirmDelete()}>
              {t('modules:subjects.deletePermanentConfirm')}
            </Button>
          </>
        ) : undefined
      }
    >
      {target ? (
        <div className="sp-stack">
          <p className="sp-row" style={{ margin: 0, color: 'var(--danger)' }}>
            <Icon name="warning" size={18} />
            <strong>{t('modules:subjects.deleteConfirmBody', { name: target.subject.name })}</strong>
          </p>
          <ul style={{ margin: 0, paddingLeft: 'var(--space-4)' }}>
            <li>
              {t('modules:subjects.deleteCountsLine', {
                tasks: target.counts.tasks,
                exams: target.counts.exams,
                grades: target.counts.grades,
                classes: target.counts.timetableSlots,
                ibItems: target.counts.ibCoreItems,
                sessions: target.counts.focusSessions,
              })}
            </li>
          </ul>
          <p className="sp-muted" style={{ margin: 0 }}>
            {t('modules:subjects.deleteArchiveHint')}
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
