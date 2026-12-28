import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type {
  DocxDocumentModel,
  LibraryFileContentDto,
  LibrarySavePayload,
  SlidesDeckModel,
  SpreadsheetWorkbookModel,
} from '../../../../shared/types/library';
import { Badge, Button, Icon, Modal, SkeletonList } from '../../../ui';
import { DocxEditor } from './DocxEditor';
import { PdfViewer } from './PdfViewer';
import { SlidesEditor } from './SlidesEditor';
import { SpreadsheetEditor } from './SpreadsheetEditor';
import {
  ExternalFallbackViewer,
  ImageViewer,
  TextEditor,
} from './TextImageFallbackViewers';

interface DocumentWorkspaceModalProps {
  fileId: string | null;
  onClose: () => void;
  onSaved: () => void;
  onToast: (msg: string, tone: 'success' | 'danger') => void;
}

const AUTO_SAVE_DELAY_MS = 1200;

function formatSavedTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function DocumentWorkspaceModal({
  fileId,
  onClose,
  onSaved,
  onToast,
}: DocumentWorkspaceModalProps): JSX.Element | null {
  const { t } = useTranslation(['modules', 'common']);
  const tRef = useRef(t);
  tRef.current = t;

  const [content, setContent] = useState<LibraryFileContentDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const [docDraft, setDocDraft] = useState<DocxDocumentModel | null>(null);
  const [wbDraft, setWbDraft] = useState<SpreadsheetWorkbookModel | null>(null);
  const [deckDraft, setDeckDraft] = useState<SlidesDeckModel | null>(null);
  const [textDraft, setTextDraft] = useState<string>('');

  const fileIdRef = useRef<string | null>(fileId);
  fileIdRef.current = fileId;
  const latestPayloadRef = useRef<LibrarySavePayload | null>(null);
  const inFlightRef = useRef(false);
  const pendingResaveRef = useRef(false);
  const dirtyRef = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);

  const clearAutoSaveTimer = useCallback(() => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearAutoSaveTimer();
    latestPayloadRef.current = null;
    inFlightRef.current = false;
    pendingResaveRef.current = false;
    dirtyRef.current = false;
    setConfirmCloseOpen(false);
    setLastSavedAt(null);

    if (!fileId) {
      setContent(null);
      setDirty(false);
      setLoadError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setDirty(false);
    void window.studyPlanner.library.readFile({ id: fileId }).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        setLoadError(tRef.current(res.error.messageKey));
        return;
      }
      setContent(res.data);
      if (res.data.kind === 'docx') setDocDraft(res.data.doc);
      if (res.data.kind === 'xlsx' || res.data.kind === 'xls') setWbDraft(res.data.workbook);
      if (res.data.kind === 'pptx') setDeckDraft(res.data.deck);
      if (res.data.kind === 'text') setTextDraft(res.data.text);
    });
    return () => {
      cancelled = true;
      clearAutoSaveTimer();
    };
  }, [fileId, clearAutoSaveTimer]);

  const canSave =
    content?.kind === 'docx' ||
    content?.kind === 'xlsx' ||
    content?.kind === 'pptx' ||
    content?.kind === 'text';

  const performSave = useCallback(
    async (opts?: { silent?: boolean }): Promise<boolean> => {
      const targetId = fileIdRef.current;
      const payload = latestPayloadRef.current;
      if (!targetId || !payload) return true;

      if (inFlightRef.current) {
        pendingResaveRef.current = true;
        return false;
      }

      clearAutoSaveTimer();
      inFlightRef.current = true;
      setSaving(true);
      const savedSnapshot = payload;

      const res = await window.studyPlanner.library.saveDocument({ id: targetId, payload });
      inFlightRef.current = false;

      if (!res.ok) {
        setSaving(false);
        onToast(tRef.current(res.error.messageKey), 'danger');
        return false;
      }

      const changedDuringSave = latestPayloadRef.current !== savedSnapshot;
      if (pendingResaveRef.current || changedDuringSave) {
        pendingResaveRef.current = false;
        setSaving(false);
        return performSave({ silent: opts?.silent ?? true });
      }

      setSaving(false);
      dirtyRef.current = false;
      setDirty(false);
      setLastSavedAt(formatSavedTime(new Date()));
      onSaved();
      if (!opts?.silent) {
        onToast(tRef.current('modules:library.savedToast'), 'success');
      }
      return true;
    },
    [clearAutoSaveTimer, onSaved, onToast],
  );

  const scheduleAutoSave = useCallback(() => {
    clearAutoSaveTimer();
    if (!autoSaveEnabled) return;
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      if (dirtyRef.current && latestPayloadRef.current) {
        void performSave({ silent: true });
      }
    }, AUTO_SAVE_DELAY_MS);
  }, [autoSaveEnabled, clearAutoSaveTimer, performSave]);

  const markDirty = useCallback(
    (payload: LibrarySavePayload) => {
      latestPayloadRef.current = payload;
      dirtyRef.current = true;
      setDirty(true);
      scheduleAutoSave();
    },
    [scheduleAutoSave],
  );

  useEffect(() => {
    if (autoSaveEnabled && dirty && latestPayloadRef.current && !inFlightRef.current) {
      scheduleAutoSave();
    } else if (!autoSaveEnabled) {
      clearAutoSaveTimer();
    }
  }, [autoSaveEnabled, dirty, scheduleAutoSave, clearAutoSaveTimer]);

  const requestClose = useCallback(() => {
    if (canSave && (dirtyRef.current || inFlightRef.current)) {
      setConfirmCloseOpen(true);
      return;
    }
    clearAutoSaveTimer();
    onClose();
  }, [canSave, clearAutoSaveTimer, onClose]);

  const handleSaveAndClose = useCallback(async () => {
    clearAutoSaveTimer();
    const ok = await performSave({ silent: true });
    if (ok) {
      setConfirmCloseOpen(false);
      onClose();
    }
  }, [clearAutoSaveTimer, onClose, performSave]);

  const handleDiscardAndClose = useCallback(() => {
    clearAutoSaveTimer();
    dirtyRef.current = false;
    pendingResaveRef.current = false;
    setDirty(false);
    setConfirmCloseOpen(false);
    onClose();
  }, [clearAutoSaveTimer, onClose]);

  useEffect(() => {
    if (!fileId) return;
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (canSave && dirtyRef.current) {
          void performSave({ silent: false });
        }
      } else if (e.key === 'Escape') {
        if (e.defaultPrevented || confirmCloseOpen) return;
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        requestClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fileId, canSave, confirmCloseOpen, performSave, requestClose]);

  if (!fileId) return null;

  const file = content?.file;
  const pillKind =
    file?.kind === 'doc'
      ? 'docx'
      : file?.kind === 'ppt'
        ? 'pptx'
        : file?.kind === 'xls'
          ? 'xlsx'
          : file?.kind === 'other'
            ? 'text'
            : (file?.kind ?? 'text');

  return createPortal(
    <>
      <div
        className="sp-ws-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={file?.name ?? t('modules:library.title')}
      >
        <div className="sp-ws-shell">
          <header className="sp-ws-header">
            <div className="sp-row-nowrap" style={{ flex: 1, minWidth: 0 }}>
              {file ? (
                <span className={`sp-lib-type-pill sp-lib-type-${pillKind}`}>
                  {file.ext.toUpperCase()}
                </span>
              ) : null}
              <strong className="sp-truncate" dir="auto" title={file?.name}>
                {file?.name ?? t('common:labels.loading')}
              </strong>
              {canSave ? (
                saving ? (
                  <Badge tone="info">{t('modules:library.savingStatus')}</Badge>
                ) : dirty ? (
                  <Badge tone="warning">{t('modules:library.unsaved')}</Badge>
                ) : lastSavedAt ? (
                  <Badge tone="success">
                    {t('modules:library.savedAt', { time: lastSavedAt })}
                  </Badge>
                ) : null
              ) : null}
            </div>

            <div className="sp-row-nowrap" style={{ flexShrink: 0, gap: 'var(--space-2)' }}>
              {canSave ? (
                <>
                  <label
                    className="sp-row-nowrap sp-autosave-toggle"
                    title={t('modules:library.autoSave')}
                  >
                    <input
                      type="checkbox"
                      checked={autoSaveEnabled}
                      onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                    />
                    <span className="sp-caption">{t('modules:library.autoSave')}</span>
                  </label>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={saving}
                    disabled={!dirty}
                    onClick={() => void performSave({ silent: false })}
                  >
                    <Icon name="save" size={14} />
                    <span>{t('common:actions.save')}</span>
                  </Button>
                </>
              ) : null}
              {file ? (
                <Button
                  size="sm"
                  onClick={async () => {
                    const res = await window.studyPlanner.library.openExternal({ id: file.id });
                    if (!res.ok) onToast(t(res.error.messageKey), 'danger');
                  }}
                >
                  <Icon name="external-link" size={14} />
                  <span>{t('modules:library.openSystemApp')}</span>
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                aria-label={t('common:actions.close')}
                onClick={requestClose}
              >
                <Icon name="close" size={18} />
              </Button>
            </div>
          </header>

          <div className="sp-ws-body">
            {loading ? (
              <div style={{ padding: 'var(--space-6)' }}>
                <SkeletonList count={4} />
              </div>
            ) : loadError ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--space-4)',
                  padding: 'var(--space-6)',
                  textAlign: 'center',
                }}
              >
                <p className="sp-error-text" style={{ margin: 0 }}>
                  {loadError}
                </p>
                <div className="sp-row">
                  <Button
                    variant="primary"
                    onClick={async () => {
                      const res = await window.studyPlanner.library.openExternal({ id: fileId });
                      if (!res.ok) onToast(t(res.error.messageKey), 'danger');
                    }}
                  >
                    <Icon name="external-link" size={14} />
                    <span>{t('modules:library.openSystemApp')}</span>
                  </Button>
                  <Button
                    onClick={() => void window.studyPlanner.library.revealInFolder({ id: fileId })}
                  >
                    <Icon name="folder" size={14} />
                    <span>{t('modules:library.revealInFolder')}</span>
                  </Button>
                </div>
              </div>
            ) : content?.kind === 'pdf' ? (
              <PdfViewer key={content.file.id} bytesBase64={content.bytesBase64} />
            ) : content?.kind === 'docx' && docDraft ? (
              <DocxEditor
                key={content.file.id}
                doc={docDraft}
                onChange={(next) => {
                  setDocDraft(next);
                  markDirty({ kind: 'docx', doc: next });
                }}
              />
            ) : content?.kind === 'xlsx' && wbDraft ? (
              <SpreadsheetEditor
                key={content.file.id}
                workbook={wbDraft}
                onChange={(next) => {
                  setWbDraft(next);
                  markDirty({ kind: 'xlsx', workbook: next });
                }}
              />
            ) : content?.kind === 'pptx' && deckDraft ? (
              <SlidesEditor
                key={content.file.id}
                deck={deckDraft}
                onChange={(next) => {
                  setDeckDraft(next);
                  markDirty({ kind: 'pptx', deck: next });
                }}
              />
            ) : content?.kind === 'text' ? (
              <TextEditor
                key={content.file.id}
                text={textDraft}
                onChange={(next) => {
                  setTextDraft(next);
                  markDirty({ kind: 'text', text: next });
                }}
              />
            ) : content?.kind === 'image' ? (
              <ImageViewer key={content.file.id} dataUrl={content.dataUrl} name={content.file.name} />
            ) : content ? (
              <ExternalFallbackViewer
                file={content.file}
                onOpenExternal={() => void window.studyPlanner.library.openExternal({ id: content.file.id })}
                onReveal={() => void window.studyPlanner.library.revealInFolder({ id: content.file.id })}
              />
            ) : null}
          </div>
        </div>
      </div>

      <Modal
        open={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        title={t('modules:library.unsavedTitle')}
        closeLabel={t('common:actions.close')}
        footer={
          <>
            <Button onClick={() => setConfirmCloseOpen(false)}>
              {t('modules:library.keepEditing')}
            </Button>
            <Button variant="danger-outline" onClick={handleDiscardAndClose}>
              {t('modules:library.discardChanges')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void handleSaveAndClose()}>
              {t('modules:library.saveAndClose')}
            </Button>
          </>
        }
      >
        <p className="sp-muted" style={{ margin: 0 }}>
          {t('modules:library.unsavedPrompt')}
        </p>
      </Modal>
    </>,
    document.body,
  );
}
