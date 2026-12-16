import { useTranslation } from 'react-i18next';
import type { CasStrand, SubjectDto } from '../../../shared/types/dto';
import { Button, Input, Modal, Select, TextArea } from '../../ui';

interface CoreItemModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => Promise<void>;
  itemTitle: string;
  setItemTitle: (v: string) => void;
  showSubject: boolean;
  itemSubjectId: string;
  setItemSubjectId: (v: string) => void;
  itemTargetDate: string;
  setItemTargetDate: (v: string) => void;
  subjects: SubjectDto[];
}

export function IbCoreItemModal({
  open,
  onClose,
  onSave,
  itemTitle,
  setItemTitle,
  showSubject,
  itemSubjectId,
  setItemSubjectId,
  itemTargetDate,
  setItemTargetDate,
  subjects,
}: CoreItemModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:ibTracker.addItem')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" onClick={() => void onSave()}>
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
        {showSubject ? (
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
  );
}

interface CasLogModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => Promise<void>;
  casStrand: CasStrand;
  setCasStrand: (v: CasStrand) => void;
  casTitle: string;
  setCasTitle: (v: string) => void;
  casDate: string;
  setCasDate: (v: string) => void;
  casHours: string;
  setCasHours: (v: string) => void;
  casSupervisor: string;
  setCasSupervisor: (v: string) => void;
  casReflection: string;
  setCasReflection: (v: string) => void;
}

export function IbCasLogModal({
  open,
  onClose,
  onSave,
  casStrand,
  setCasStrand,
  casTitle,
  setCasTitle,
  casDate,
  setCasDate,
  casHours,
  setCasHours,
  casSupervisor,
  setCasSupervisor,
  casReflection,
  setCasReflection,
}: CasLogModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:ibTracker.cas.logCas')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" onClick={() => void onSave()}>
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
  );
}
