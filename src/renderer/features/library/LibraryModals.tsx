import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LibraryFileDto, LibraryFolderDto } from '../../../shared/types/library';
import { Button, Icon, Input, Modal, Select } from '../../ui';

interface NewFolderModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}

export function NewFolderModal({ open, onClose, onCreate }: NewFolderModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (): Promise<void> => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await onCreate(name.trim());
      setName('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:library.newFolder')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <Input
        autoFocus
        label={t('modules:library.folderName')}
        placeholder={t('modules:library.folderPlaceholder')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void submit();
        }}
      />
    </Modal>
  );
}

interface NewDocumentModalProps {
  open: boolean;
  initialKind: 'docx' | 'xlsx' | 'pptx' | 'text';
  onClose: () => void;
  onCreate: (name: string, kind: 'docx' | 'xlsx' | 'pptx' | 'text') => Promise<void>;
}

export function NewDocumentModal({
  open,
  initialKind,
  onClose,
  onCreate,
}: NewDocumentModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'docx' | 'xlsx' | 'pptx' | 'text'>(initialKind);
  const [saving, setSaving] = useState(false);

  const submit = async (): Promise<void> => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await onCreate(name.trim(), kind);
      setName('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modules:library.newDocument')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" loading={saving} onClick={() => void submit()}>
            {t('common:actions.add')}
          </Button>
        </>
      }
    >
      <div className="sp-stack" style={{ gap: 'var(--space-3)' }}>
        <Select
          label={t('modules:library.docType')}
          value={kind}
          onChange={(e) => setKind(e.target.value as 'docx' | 'xlsx' | 'pptx' | 'text')}
          options={[
            { value: 'docx', label: `${t('modules:library.kindDocx')} (.docx)` },
            { value: 'xlsx', label: `${t('modules:library.kindXlsx')} (.xlsx)` },
            { value: 'pptx', label: `${t('modules:library.kindPptx')} (.pptx)` },
            { value: 'text', label: `${t('modules:library.kindText')} (.txt)` },
          ]}
        />
        <Input
          autoFocus
          label={t('modules:library.fileName')}
          placeholder={t('modules:library.filePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit();
          }}
        />
      </div>
    </Modal>
  );
}

interface RenameItemModalProps {
  target: { type: 'folder' | 'file'; id: string; currentName: string } | null;
  onClose: () => void;
  onRename: (type: 'folder' | 'file', id: string, newName: string) => Promise<void>;
}

export function RenameItemModal({ target, onClose, onRename }: RenameItemModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [name, setName] = useState(target?.currentName ?? '');
  const [lastId, setLastId] = useState<string | null>(null);
  if (target && target.id !== lastId) {
    setLastId(target.id);
    setName(target.currentName);
  } else if (!target && lastId !== null) {
    setLastId(null);
  }

  const submit = async (): Promise<void> => {
    if (!target || !name.trim()) return;
    await onRename(target.type, target.id, name.trim());
    onClose();
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={t('modules:library.rename')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button variant="primary" onClick={() => void submit()}>
            {t('common:actions.save')}
          </Button>
        </>
      }
    >
      <Input
        autoFocus
        label={t('modules:library.newName')}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void submit();
        }}
      />
    </Modal>
  );
}

interface MoveItemModalProps {
  target:
    | { type: 'folder'; item: LibraryFolderDto }
    | { type: 'file'; item: LibraryFileDto }
    | null;
  allFolders: LibraryFolderDto[];
  onClose: () => void;
  onMove: (targetFolderId: string) => Promise<void>;
}

export function MoveItemModal({
  target,
  allFolders,
  onClose,
  onMove,
}: MoveItemModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const eligible = allFolders.filter((f) => {
    if (!target) return true;
    if (target.type === 'folder' && f.id === target.item.id) return false;
    return true;
  });
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const activeDest =
    selectedFolderId && eligible.some((f) => f.id === selectedFolderId)
      ? selectedFolderId
      : (eligible[0]?.id ?? '');

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={t('modules:library.moveTo')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button
            variant="primary"
            disabled={!activeDest}
            onClick={async () => {
              if (!activeDest) return;
              await onMove(activeDest);
              onClose();
            }}
          >
            {t('modules:library.moveAction')}
          </Button>
        </>
      }
    >
      <Select
        label={t('modules:library.destinationFolder')}
        value={activeDest}
        onChange={(e) => setSelectedFolderId(e.target.value)}
        options={eligible.map((f) => ({
          value: f.id,
          label: f.parentId ? `↳ ${f.name}` : f.name,
        }))}
      />
    </Modal>
  );
}

interface DeleteConfirmModalProps {
  target:
    | { type: 'folder'; item: LibraryFolderDto }
    | { type: 'file'; item: LibraryFileDto }
    | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteLibraryItemModal({
  target,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={t('common:actions.delete')}
      closeLabel={t('common:actions.close')}
      footer={
        <>
          <Button onClick={onClose}>{t('common:actions.cancel')}</Button>
          <Button
            variant="danger"
            onClick={async () => {
              await onConfirm();
              onClose();
            }}
          >
            <Icon name="trash" size={14} />
            <span>{t('common:actions.delete')}</span>
          </Button>
        </>
      }
    >
      <p className="sp-muted" style={{ margin: 0 }}>
        {target?.type === 'folder'
          ? t('modules:library.confirmDeleteFolder', { name: target.item.name })
          : t('modules:library.confirmDeleteFile', { name: target?.item.name ?? '' })}
      </p>
    </Modal>
  );
}
