import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SUBJECT_COLOR_TOKENS } from '../../../shared/constants/defaults';
import type { SubjectDto, SubjectLevel } from '../../../shared/types/dto';
import { Badge, Button, Input, Modal, Select } from '../../ui';

interface SubjectManagerModalProps {
  open: boolean;
  subjects: SubjectDto[];
  onClose: () => void;
  onChanged: () => void;
}

export function SubjectManagerModal({
  open,
  subjects,
  onClose,
  onChanged,
}: SubjectManagerModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [level, setLevel] = useState<SubjectLevel>('HL');
  const [colorToken, setColorToken] = useState<string>(SUBJECT_COLOR_TOKENS[0]);
  const [room, setRoom] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (): Promise<void> => {
    const res = await window.studyPlanner.subjects.upsert({
      name,
      shortCode,
      level,
      colorToken,
      room: room.trim() || null,
      sortOrder: subjects.length,
    });
    if (!res.ok) {
      setError(t(res.error.messageKey));
      return;
    }
    setName('');
    setShortCode('');
    setRoom('');
    setError(null);
    onChanged();
  };

  const handleArchive = async (id: string, archived: boolean): Promise<void> => {
    await window.studyPlanner.subjects.archive({ id, archived });
    onChanged();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:timetable.manageSubjects')}
      closeLabel={t('common:actions.close')}
    >
      <div className="sp-stack">
        <div className="sp-grid-2">
          <Input
            label={t('modules:timetable.subjectName')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label={t('modules:timetable.shortCode')}
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value)}
          />
          <Select
            label={t('modules:timetable.level')}
            value={level}
            onChange={(e) => setLevel(e.target.value as SubjectLevel)}
            options={[
              { value: 'HL', label: 'HL' },
              { value: 'SL', label: 'SL' },
            ]}
          />
          <Select
            label={t('modules:timetable.color')}
            value={colorToken}
            onChange={(e) => setColorToken(e.target.value)}
            options={SUBJECT_COLOR_TOKENS.map((c) => ({ value: c, label: c }))}
          />
          <Input
            label={t('modules:timetable.room')}
            value={room}
            onChange={(e) => setRoom(e.target.value)}
          />
        </div>
        {error ? <p className="sp-error-text">{error}</p> : null}
        <Button variant="primary" onClick={() => void handleAdd()}>
          + {t('modules:timetable.addSubject')}
        </Button>

        <hr
          style={{ width: '100%', border: 'none', borderTop: '1px solid var(--border-subtle)' }}
        />

        <div className="sp-stack">
          {subjects.map((s) => (
            <div key={s.id} className="sp-row" style={{ justifyContent: 'space-between' }}>
              <span>
                <Badge>{s.level}</Badge> <strong>{s.shortCode}</strong> {s.name}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void handleArchive(s.id, !s.archivedAt)}
              >
                {s.archivedAt ? t('common:actions.restore') : t('common:actions.archive')}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
