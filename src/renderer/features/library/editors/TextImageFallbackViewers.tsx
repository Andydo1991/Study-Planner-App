import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LibraryFileDto } from '../../../../shared/types/library';
import { Button, EmptyState, Icon } from '../../../ui';

export function TextEditor({
  text,
  onChange,
}: {
  text: string;
  onChange: (next: string) => void;
}): JSX.Element {
  const { t } = useTranslation(['modules']);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 'var(--space-4)' }}>
      <textarea
        className="sp-textarea"
        style={{
          flex: 1,
          minHeight: 0,
          resize: 'none',
          fontFamily: 'var(--font-mono)',
          lineHeight: 1.6,
        }}
        placeholder={t('modules:library.textPlaceholder')}
        value={text}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function ImageViewer({ dataUrl, name }: { dataUrl: string; name: string }): JSX.Element {
  const [zoom, setZoom] = useState(1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="sp-ed-toolbar">
        <Button size="sm" onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}>
          <Icon name="zoom-out" size={14} />
        </Button>
        <span className="sp-caption num">{Math.round(zoom * 100)}%</span>
        <Button size="sm" onClick={() => setZoom((z) => Math.min(3, z + 0.25))}>
          <Icon name="zoom-in" size={14} />
        </Button>
      </div>
      <div className="sp-pdf-scroll">
        <div className="sp-pdf-stage">
          <img
            src={dataUrl}
            alt={name}
            style={{
              maxWidth: `${Math.round(zoom * 100)}%`,
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-md)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function ExternalFallbackViewer({
  file,
  onOpenExternal,
  onReveal,
}: {
  file: LibraryFileDto;
  onOpenExternal: () => void;
  onReveal: () => void;
}): JSX.Element {
  const { t } = useTranslation(['modules']);
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-6)',
      }}
    >
      <EmptyState
        icon="file"
        title={file.name}
        description={
          file.kind === 'doc' || file.kind === 'ppt' || file.kind === 'xls'
            ? t('modules:library.legacyFormatHint', { ext: file.ext.toUpperCase() })
            : t('modules:library.unsupportedPreviewHint')
        }
        action={
          <div className="sp-row">
            <Button variant="primary" onClick={onOpenExternal}>
              <Icon name="external-link" size={14} />
              <span>{t('modules:library.openSystemApp')}</span>
            </Button>
            <Button onClick={onReveal}>
              <Icon name="folder" size={14} />
              <span>{t('modules:library.revealInFolder')}</span>
            </Button>
          </div>
        }
      />
    </div>
  );
}
