import { useTranslation } from 'react-i18next';
import type { CellAlign, SlideElement, SlideModel } from '../../../../shared/types/library';
import { Button } from '../../../ui';

interface SlideInspectorPanelProps {
  slide: SlideModel;
  selectedEl: SlideElement | null;
  onUpdateSlide: (patch: Partial<SlideModel>) => void;
  onUpdateEl: (elId: string, patch: Partial<SlideElement>) => void;
  onDeleteEl: (elId: string) => void;
  onDuplicateEl: (elId: string) => void;
  onArrangeLayer: (elId: string, mode: 'front' | 'forward' | 'backward' | 'back') => void;
}

const SLIDE_THEMES = [
  { name: 'Paper', bg: '#FAF8F3' },
  { name: 'Pure', bg: '#FFFFFF' },
  { name: 'Slate', bg: '#1E293B' },
  { name: 'Forest', bg: '#1B4332' },
  { name: 'Indigo', bg: '#312E81' },
  { name: 'Sand', bg: '#F5EBDC' },
];

const FONT_FAMILIES = ['', 'Inter', 'Arial', 'Georgia', 'Times New Roman', 'Courier New'];

export function SlideInspectorPanel({
  slide,
  selectedEl,
  onUpdateSlide,
  onUpdateEl,
  onDeleteEl,
  onDuplicateEl,
  onArrangeLayer,
}: SlideInspectorPanelProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);

  if (!selectedEl) {
    return (
      <aside className="sp-slide-inspector">
        <div className="sp-eyebrow">{t('modules:library.inspectorSlide')}</div>
        <label className="sp-field">
          <span className="sp-caption">{t('modules:library.slideBg')}</span>
          <div className="sp-row-nowrap" style={{ gap: 8 }}>
            <input
              type="color"
              value={slide.background}
              onChange={(e) => onUpdateSlide({ background: e.target.value, backgroundImageDataUrl: undefined })}
              style={{ width: 28, height: 28, border: 0, padding: 0, background: 'transparent' }}
            />
            <span className="sp-caption num">{slide.background}</span>
          </div>
        </label>

        <div className="sp-field">
          <span className="sp-caption">{t('modules:library.themePresets')}</span>
          <div className="sp-swatch-grid">
            {SLIDE_THEMES.map((th) => (
              <button
                key={th.name}
                type="button"
                className="sp-swatch-btn"
                title={th.name}
                style={{ background: th.bg }}
                onClick={() => onUpdateSlide({ background: th.bg, backgroundImageDataUrl: undefined })}
              />
            ))}
          </div>
        </div>

        <p className="sp-caption" style={{ marginTop: 8 }}>
          {t('modules:library.inspectorHint')}
        </p>
      </aside>
    );
  }

  return (
    <aside className="sp-slide-inspector">
      <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
        <span className="sp-eyebrow">{t('modules:library.inspectorElement')}</span>
        <span className="sp-badge">{selectedEl.type}</span>
      </div>

      {/* Position & Size */}
      <div className="sp-inspector-grid">
        <label className="sp-field">
          <span className="sp-caption">X %</span>
          <input
            type="number"
            className="sp-input sp-insp-num"
            value={Math.round(selectedEl.x * 10) / 10}
            onChange={(e) => onUpdateEl(selectedEl.id, { x: Number(e.target.value) })}
          />
        </label>
        <label className="sp-field">
          <span className="sp-caption">Y %</span>
          <input
            type="number"
            className="sp-input sp-insp-num"
            value={Math.round(selectedEl.y * 10) / 10}
            onChange={(e) => onUpdateEl(selectedEl.id, { y: Number(e.target.value) })}
          />
        </label>
        <label className="sp-field">
          <span className="sp-caption">W %</span>
          <input
            type="number"
            className="sp-input sp-insp-num"
            value={Math.round(selectedEl.w * 10) / 10}
            onChange={(e) => onUpdateEl(selectedEl.id, { w: Math.max(1, Number(e.target.value)) })}
          />
        </label>
        <label className="sp-field">
          <span className="sp-caption">H %</span>
          <input
            type="number"
            className="sp-input sp-insp-num"
            value={Math.round(selectedEl.h * 10) / 10}
            onChange={(e) => onUpdateEl(selectedEl.id, { h: Math.max(0.5, Number(e.target.value)) })}
          />
        </label>
      </div>

      {/* Rotation & Opacity */}
      <div className="sp-inspector-grid">
        <label className="sp-field">
          <span className="sp-caption">{t('modules:library.rotation')}</span>
          <input
            type="number"
            className="sp-input sp-insp-num"
            value={selectedEl.rotation ?? 0}
            onChange={(e) => onUpdateEl(selectedEl.id, { rotation: Number(e.target.value) })}
          />
        </label>
        <label className="sp-field">
          <span className="sp-caption">{t('modules:library.opacity')}</span>
          <input
            type="number"
            min={0.1}
            max={1}
            step={0.1}
            className="sp-input sp-insp-num"
            value={selectedEl.opacity ?? 1}
            onChange={(e) =>
              onUpdateEl(selectedEl.id, {
                opacity: Math.max(0.1, Math.min(1, Number(e.target.value))),
              })
            }
          />
        </label>
      </div>

      {/* Typography for text-bearing elements */}
      {selectedEl.type !== 'image' && selectedEl.type !== 'line' ? (
        <div className="sp-field" style={{ gap: 6 }}>
          <span className="sp-caption">{t('modules:library.typography')}</span>
          <select
            className="sp-ed-select"
            style={{ width: '100%' }}
            value={selectedEl.fontFamily ?? ''}
            onChange={(e) =>
              onUpdateEl(selectedEl.id, { fontFamily: e.target.value || undefined })
            }
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f || 'default'} value={f}>
                {f || 'Default'}
              </option>
            ))}
          </select>
          <div className="sp-row-nowrap" style={{ gap: 4 }}>
            <input
              type="number"
              min={8}
              max={120}
              className="sp-input sp-insp-num"
              style={{ width: 62 }}
              value={selectedEl.fontSize ?? 18}
              onChange={(e) =>
                onUpdateEl(selectedEl.id, {
                  fontSize: Math.max(8, Math.min(120, Number(e.target.value))),
                })
              }
            />
            <button
              type="button"
              className={`sp-ed-tbtn ${selectedEl.bold ? 'is-active' : ''}`}
              onClick={() => onUpdateEl(selectedEl.id, { bold: !selectedEl.bold })}
            >
              <strong>B</strong>
            </button>
            <button
              type="button"
              className={`sp-ed-tbtn ${selectedEl.italic ? 'is-active' : ''}`}
              onClick={() => onUpdateEl(selectedEl.id, { italic: !selectedEl.italic })}
            >
              <em>I</em>
            </button>
            <button
              type="button"
              className={`sp-ed-tbtn ${selectedEl.underline ? 'is-active' : ''}`}
              onClick={() => onUpdateEl(selectedEl.id, { underline: !selectedEl.underline })}
            >
              <u>U</u>
            </button>
          </div>
          <div className="sp-row-nowrap" style={{ gap: 4 }}>
            {(['left', 'center', 'right'] as CellAlign[]).map((a) => (
              <button
                key={a}
                type="button"
                className={`sp-ed-tbtn ${selectedEl.align === a ? 'is-active' : ''}`}
                onClick={() => onUpdateEl(selectedEl.id, { align: a })}
              >
                {a === 'left' ? '⯇' : a === 'center' ? '≡' : '⯈'}
              </button>
            ))}
            <span className="sp-ed-sep" />
            {(['top', 'middle', 'bottom'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={`sp-ed-tbtn ${selectedEl.valign === v ? 'is-active' : ''}`}
                onClick={() => onUpdateEl(selectedEl.id, { valign: v })}
              >
                {v === 'top' ? '↑' : v === 'middle' ? '↕' : '↓'}
              </button>
            ))}
          </div>
          <label className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
            <span className="sp-caption">{t('modules:library.textColor')}</span>
            <input
              type="color"
              value={selectedEl.color ?? '#1E1B16'}
              onChange={(e) => onUpdateEl(selectedEl.id, { color: e.target.value })}
              style={{ width: 26, height: 22, border: 0, padding: 0, background: 'transparent' }}
            />
          </label>
        </div>
      ) : null}

      {/* Fill & Border */}
      <div className="sp-field" style={{ gap: 6 }}>
        {selectedEl.type !== 'image' && selectedEl.type !== 'line' && selectedEl.type !== 'table' ? (
          <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
            <span className="sp-caption">{t('modules:library.fillColor')}</span>
            <div className="sp-row-nowrap" style={{ gap: 4 }}>
              <input
                type="color"
                value={selectedEl.bg ?? '#E0DBFA'}
                onChange={(e) => onUpdateEl(selectedEl.id, { bg: e.target.value })}
                style={{ width: 26, height: 22, border: 0, padding: 0, background: 'transparent' }}
              />
              {selectedEl.bg ? (
                <button type="button" className="sp-ed-tbtn" onClick={() => onUpdateEl(selectedEl.id, { bg: undefined })}>
                  ×
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {selectedEl.type !== 'image' && selectedEl.type !== 'table' ? (
          <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
            <span className="sp-caption">{t('modules:library.borderColor')}</span>
            <div className="sp-row-nowrap" style={{ gap: 4 }}>
              <input
                type="color"
                value={selectedEl.borderColor ?? '#64748B'}
                onChange={(e) =>
                  onUpdateEl(selectedEl.id, { borderColor: e.target.value, borderWidth: selectedEl.borderWidth ?? 2 })
                }
                style={{ width: 26, height: 22, border: 0, padding: 0, background: 'transparent' }}
              />
              {selectedEl.borderColor ? (
                <button
                  type="button"
                  className="sp-ed-tbtn"
                  onClick={() => onUpdateEl(selectedEl.id, { borderColor: undefined })}
                >
                  ×
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Table row/col helpers */}
      {selectedEl.type === 'table' && selectedEl.tableData ? (
        <div className="sp-field" style={{ gap: 4 }}>
          <span className="sp-caption">{t('modules:library.editorTable')}</span>
          <div className="sp-row-nowrap" style={{ gap: 4 }}>
            <button
              type="button"
              className="sp-ed-tbtn"
              onClick={() => {
                const cols = selectedEl.tableData!.rows[0]?.length ?? 2;
                onUpdateEl(selectedEl.id, {
                  tableData: {
                    ...selectedEl.tableData!,
                    rows: [...selectedEl.tableData!.rows, Array.from({ length: cols }, () => '')],
                  },
                });
              }}
            >
              + Row
            </button>
            <button
              type="button"
              className="sp-ed-tbtn"
              onClick={() => {
                onUpdateEl(selectedEl.id, {
                  tableData: {
                    ...selectedEl.tableData!,
                    rows: selectedEl.tableData!.rows.map((row) => [...row, '']),
                  },
                });
              }}
            >
              + Col
            </button>
          </div>
        </div>
      ) : null}

      {/* Layer ordering */}
      <div className="sp-field" style={{ gap: 4 }}>
        <span className="sp-caption">{t('modules:library.layerOrder')}</span>
        <div className="sp-row-nowrap" style={{ gap: 4 }}>
          <button type="button" className="sp-ed-tbtn" title="Send to Back" onClick={() => onArrangeLayer(selectedEl.id, 'back')}>
            ⤓
          </button>
          <button type="button" className="sp-ed-tbtn" title="Backward" onClick={() => onArrangeLayer(selectedEl.id, 'backward')}>
            ↓
          </button>
          <button type="button" className="sp-ed-tbtn" title="Forward" onClick={() => onArrangeLayer(selectedEl.id, 'forward')}>
            ↑
          </button>
          <button type="button" className="sp-ed-tbtn" title="Bring to Front" onClick={() => onArrangeLayer(selectedEl.id, 'front')}>
            ⤒
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="sp-row-nowrap" style={{ gap: 6, marginTop: 'auto' }}>
        <Button size="sm" onClick={() => onDuplicateEl(selectedEl.id)}>
          {t('modules:library.slideDuplicate')}
        </Button>
        <Button size="sm" variant="danger-outline" onClick={() => onDeleteEl(selectedEl.id)}>
          {t('common:actions.delete')}
        </Button>
      </div>
    </aside>
  );
}
