import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  cellKey,
  colIndexToLetter,
  evaluateSheetDisplayValues,
  parseCellRef,
} from '../../../../shared/library/formulaEngine';
import type {
  CellAlign,
  CellBorder,
  CellNumFmt,
  CellValign,
  SpreadsheetCell,
  SpreadsheetSheetModel,
  SpreadsheetWorkbookModel,
} from '../../../../shared/types/library';
import { EDITOR_FILL_PRESETS, EDITOR_TEXT_PRESETS } from '../../../../shared/utils/colorMath';
import { Button, ColorPicker, Select } from '../../../ui';
import {
  applyTsvPaste,
  contrastInk,
  deleteColAt,
  deleteRowAt,
  formatCellDisplay,
  insertColAt,
  insertRowAt,
  isCellInRange,
  normalizeRange,
  rangeKeys,
  rangeToTsv,
  sortSheetByCol,
} from './spreadsheetUtils';

interface SpreadsheetEditorProps {
  workbook: SpreadsheetWorkbookModel;
  onChange: (next: SpreadsheetWorkbookModel) => void;
}

const FONT_SIZES = [9, 10, 11, 12, 14, 16, 18, 22, 26];

export function SpreadsheetEditor({ workbook, onChange }: SpreadsheetEditorProps): JSX.Element {
  const { t } = useTranslation(['modules']);
  const [anchorCell, setAnchorCell] = useState('A1');
  const [focusCell, setFocusCell] = useState('A1');
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [selecting, setSelecting] = useState(false);

  const [historyPast, setHistoryPast] = useState<SpreadsheetWorkbookModel[]>([]);
  const [historyFuture, setHistoryFuture] = useState<SpreadsheetWorkbookModel[]>([]);

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const resizeRef = useRef<{ colIdx: number; startX: number; origW: number } | null>(null);
  const gridWrapRef = useRef<HTMLDivElement | null>(null);

  const activeSheet: SpreadsheetSheetModel =
    workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0]!;

  const displayValues = useMemo(
    () => evaluateSheetDisplayValues(activeSheet, workbook.sheets),
    [activeSheet, workbook.sheets],
  );
  const mergeLayout = useMemo(() => {
    const masters = new Map<string, { colSpan: number; rowSpan: number }>();
    const covered = new Set<string>();
    for (const m of activeSheet.merges ?? []) {
      const [aRef, bRef] = m.split(':');
      if (!aRef || !bRef) continue;
      const a = parseCellRef(aRef);
      const b = parseCellRef(bRef);
      if (!a || !b) continue;
      const r0 = Math.min(a.row, b.row);
      const r1 = Math.max(a.row, b.row);
      const c0 = Math.min(a.col, b.col);
      const c1 = Math.max(a.col, b.col);
      if (r0 === r1 && c0 === c1) continue;
      masters.set(cellKey(r0, c0), { colSpan: c1 - c0 + 1, rowSpan: r1 - r0 + 1 });
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (r !== r0 || c !== c0) covered.add(cellKey(r, c));
        }
      }
    }
    return { masters, covered };
  }, [activeSheet.merges]);
  const isDarkTheme =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark';
  const selection = useMemo(() => normalizeRange(anchorCell, focusCell), [anchorCell, focusCell]);
  const selectedData = activeSheet.cells[anchorCell] ?? { raw: '' };
  const anchorRef = parseCellRef(anchorCell) ?? { row: 0, col: 0 };

  const pushWorkbookChange = (next: SpreadsheetWorkbookModel): void => {
    setHistoryPast((prev) => [...prev.slice(-40), workbook]);
    setHistoryFuture([]);
    onChange(next);
  };

  const undo = (): void => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1]!;
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [workbook, ...f.slice(0, 40)]);
    onChange(prev);
  };

  const redo = (): void => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0]!;
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-40), workbook]);
    onChange(next);
  };

  const updateSheet = (updater: (s: SpreadsheetSheetModel) => SpreadsheetSheetModel): void => {
    pushWorkbookChange({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    });
  };

  const updateSelectedRange = (patch: Partial<SpreadsheetCell>): void => {
    const keys = rangeKeys(selection);
    updateSheet((sheet) => {
      const nextCells = { ...sheet.cells };
      for (const k of keys) {
        const prev = nextCells[k] ?? { raw: '' };
        const next: SpreadsheetCell = { ...prev, ...patch };
        if (
          !next.raw &&
          !next.bg &&
          !next.bold &&
          !next.italic &&
          !next.underline &&
          !next.strike &&
          !next.border &&
          !next.color
        ) {
          delete nextCells[k];
        } else {
          nextCells[k] = next;
        }
      }
      return { ...sheet, cells: nextCells };
    });
  };

  const updateSingleCellRaw = (key: string, raw: string): void => {
    updateSheet((sheet) => {
      const prev = sheet.cells[key] ?? { raw: '' };
      const next: SpreadsheetCell = { ...prev, raw, cachedResult: undefined };
      const nextCells = { ...sheet.cells };
      if (!next.raw && !next.bold && !next.italic && !next.align && !next.bg && !next.color && !next.border) {
        delete nextCells[key];
      } else {
        nextCells[key] = next;
      }
      return { ...sheet, cells: nextCells };
    });
  };

  const commitInlineEdit = (): void => {
    if (!editingCell) return;
    updateSingleCellRaw(editingCell, draftValue);
    setEditingCell(null);
  };

  const startInlineEdit = (key: string, seed?: string): void => {
    setAnchorCell(key);
    setFocusCell(key);
    setEditingCell(key);
    setDraftValue(seed ?? activeSheet.cells[key]?.raw ?? '');
  };

  useEffect(() => {
    const onMouseUp = (): void => {
      setSelecting(false);
      resizeRef.current = null;
    };
    const onMouseMove = (ev: MouseEvent): void => {
      const rs = resizeRef.current;
      if (!rs) return;
      const nextW = Math.max(48, Math.min(520, Math.round(rs.origW + (ev.clientX - rs.startX))));
      onChange({
        ...workbook,
        sheets: workbook.sheets.map((s) =>
          s.id === activeSheet.id
            ? { ...s, colWidths: { ...(s.colWidths ?? {}), [rs.colIdx]: nextW } }
            : s,
        ),
      });
    };
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [activeSheet.id, onChange, workbook]);

  const selectionStats = useMemo(() => {
    const keys = rangeKeys(selection);
    let count = 0;
    let numCount = 0;
    let sum = 0;
    for (const k of keys) {
      const val = displayValues[k];
      if (val === undefined || val === '') continue;
      count++;
      const n = Number(val);
      if (Number.isFinite(n)) {
        numCount++;
        sum += n;
      }
    }
    return {
      cells: keys.length,
      count,
      numCount,
      sum: Math.round(sum * 10000) / 10000,
      avg: numCount > 0 ? Math.round((sum / numCount) * 100) / 100 : 0,
    };
  }, [displayValues, selection]);

  const handleCopy = (): void => {
    const tsv = rangeToTsv(displayValues, selection);
    void navigator.clipboard?.writeText(tsv);
  };

  const handleCut = (): void => {
    handleCopy();
    updateSelectedRange({ raw: '' });
  };

  const handlePaste = async (): Promise<void> => {
    try {
      const text = await navigator.clipboard?.readText();
      if (text) updateSheet((s) => applyTsvPaste(s, anchorCell, text));
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleGridKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (editingCell) return;
    if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      handleCopy();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
      e.preventDefault();
      handleCut();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      void handlePaste();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setFindOpen(true);
      return;
    }

    const cur = parseCellRef(focusCell) ?? anchorRef;
    const moveTo = (r: number, c: number): void => {
      const key = cellKey(
        Math.max(0, Math.min(activeSheet.rowCount - 1, r)),
        Math.max(0, Math.min(activeSheet.colCount - 1, c)),
      );
      if (e.shiftKey) {
        setFocusCell(key);
      } else {
        setAnchorCell(key);
        setFocusCell(key);
      }
    };

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo(cur.row - 1, cur.col);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(cur.row + 1, cur.col);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveTo(cur.row, cur.col - 1);
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      moveTo(cur.row, cur.col + 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      startInlineEdit(anchorCell);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      updateSelectedRange({ raw: '' });
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      startInlineEdit(anchorCell, e.key);
    }
  };

  const handleAutoFitCol = (colIdx: number): void => {
    let maxLen = 6;
    for (let r = 0; r < activeSheet.rowCount; r++) {
      const txt = displayValues[cellKey(r, colIdx)] ?? '';
      if (txt.length > maxLen) maxLen = txt.length;
    }
    const widthPx = Math.max(64, Math.min(400, maxLen * 8 + 24));
    updateSheet((s) => ({ ...s, colWidths: { ...(s.colWidths ?? {}), [colIdx]: widthPx } }));
  };

  const handleReplaceAll = (): void => {
    if (!findQuery) return;
    const re = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    updateSheet((s) => {
      const nextCells: Record<string, SpreadsheetCell> = {};
      for (const [k, cell] of Object.entries(s.cells)) {
        nextCells[k] = { ...cell, raw: cell.raw.replace(re, replaceText) };
      }
      return { ...s, cells: nextCells };
    });
  };

  const addSheet = (): void => {
    const id = `sheet-${Date.now()}`;
    pushWorkbookChange({
      sheets: [
        ...workbook.sheets,
        { id, name: `Sheet ${workbook.sheets.length + 1}`, rowCount: 30, colCount: 12, cells: {} },
      ],
      activeSheetId: id,
    });
    setAnchorCell('A1');
    setFocusCell('A1');
  };

  const duplicateActiveSheet = (): void => {
    const id = `sheet-${Date.now()}`;
    pushWorkbookChange({
      sheets: [
        ...workbook.sheets,
        {
          ...activeSheet,
          id,
          name: `${activeSheet.name} Copy`.slice(0, 31),
          cells: { ...activeSheet.cells },
        },
      ],
      activeSheetId: id,
    });
  };

  const deleteActiveSheet = (): void => {
    if (workbook.sheets.length <= 1) return;
    const remaining = workbook.sheets.filter((s) => s.id !== activeSheet.id);
    pushWorkbookChange({ sheets: remaining, activeSheetId: remaining[0]!.id });
    setAnchorCell('A1');
    setFocusCell('A1');
  };

  const rangeLabel =
    anchorCell === focusCell
      ? anchorCell
      : `${cellKey(selection.r0, selection.c0)}:${cellKey(selection.r1, selection.c1)}`;

  const frozenRows = activeSheet.frozenRows ?? 0;
  const frozenCols = activeSheet.frozenCols ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Ribbon Tier 1: History, Clipboard, Font, Marks, Color, Borders, Align, NumFmt */}
      <div className="sp-ed-toolbar sp-ed-ribbon-row">
        <button type="button" className="sp-ed-tbtn" disabled={historyPast.length === 0} title="Undo" onClick={undo}>
          ↶
        </button>
        <button type="button" className="sp-ed-tbtn" disabled={historyFuture.length === 0} title="Redo" onClick={redo}>
          ↷
        </button>
        <span className="sp-ed-sep" />
        <Select
          size="sm"
          triggerStyle={{ width: 64 }}
          popoverMinWidth={76}
          value={String(selectedData.fontSize ?? 13)}
          options={FONT_SIZES.map((sz) => ({ value: String(sz), label: String(sz) }))}
          onChange={(e) => updateSelectedRange({ fontSize: Number(e.target.value) })}
          aria-label="Font Size"
        />
        <button
          type="button"
          className={`sp-ed-tbtn ${selectedData.bold ? 'is-active' : ''}`}
          onClick={() => updateSelectedRange({ bold: !selectedData.bold })}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${selectedData.italic ? 'is-active' : ''}`}
          onClick={() => updateSelectedRange({ italic: !selectedData.italic })}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${selectedData.underline ? 'is-active' : ''}`}
          onClick={() => updateSelectedRange({ underline: !selectedData.underline })}
        >
          <u>U</u>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${selectedData.strike ? 'is-active' : ''}`}
          onClick={() => updateSelectedRange({ strike: !selectedData.strike })}
        >
          <s>S</s>
        </button>
        <span className="sp-ed-sep" />
        <ColorPicker
          size="sm"
          indicator="underline"
          triggerLabel="A"
          value={selectedData.color ?? '#1e1b16'}
          presets={EDITOR_TEXT_PRESETS}
          onChange={(hex) => updateSelectedRange({ color: hex })}
          title={t('modules:library.textColor')}
          aria-label={t('modules:library.textColor')}
        />
        <ColorPicker
          size="sm"
          indicator="swatch"
          triggerLabel="Bg"
          value={selectedData.bg ?? ''}
          placeholderColor="#ffffff"
          allowClear
          presets={EDITOR_FILL_PRESETS}
          onChange={(hex) => updateSelectedRange({ bg: hex })}
          onClear={() => updateSelectedRange({ bg: undefined })}
          title={t('modules:library.fillColor')}
          aria-label={t('modules:library.fillColor')}
        />
        <button
          type="button"
          className="sp-ed-tbtn"
          disabled={!selectedData.bg}
          title={t('modules:library.borderNone')}
          onClick={() => updateSelectedRange({ bg: undefined })}
        >
          ⊘
        </button>
        <Select
          size="sm"
          triggerStyle={{ minWidth: 108 }}
          popoverMinWidth={136}
          value={selectedData.border ?? 'none'}
          options={[
            { value: 'none', label: t('modules:library.borderNone') },
            { value: 'all', label: t('modules:library.borderAll') },
            { value: 'bottom', label: t('modules:library.borderBottom') },
          ]}
          onChange={(e) => updateSelectedRange({ border: e.target.value as CellBorder })}
          aria-label="Borders"
        />
        <span className="sp-ed-sep" />
        {(['left', 'center', 'right'] as CellAlign[]).map((align) => (
          <button
            key={align}
            type="button"
            className={`sp-ed-tbtn ${selectedData.align === align ? 'is-active' : ''}`}
            onClick={() => updateSelectedRange({ align })}
          >
            {align === 'left' ? '⯇' : align === 'center' ? '≡' : '⯈'}
          </button>
        ))}
        <Select
          size="sm"
          triggerStyle={{ width: 78 }}
          popoverMinWidth={96}
          value={selectedData.valign ?? 'middle'}
          options={[
            { value: 'top', label: 'Top' },
            { value: 'middle', label: 'Mid' },
            { value: 'bottom', label: 'Bot' },
          ]}
          onChange={(e) => updateSelectedRange({ valign: e.target.value as CellValign })}
          aria-label="Vertical Align"
        />
        <button
          type="button"
          className={`sp-ed-tbtn ${selectedData.wrap ? 'is-active' : ''}`}
          title="Wrap Text"
          onClick={() => updateSelectedRange({ wrap: !selectedData.wrap })}
        >
          ↵
        </button>
        <Select
          size="sm"
          triggerStyle={{ width: 104 }}
          popoverMinWidth={128}
          popoverAlign="end"
          value={selectedData.numFmt ?? 'general'}
          options={[
            { value: 'general', label: 'General' },
            { value: 'integer', label: '1,234' },
            { value: 'number', label: '1,234.00' },
            { value: 'currency', label: '$ USD' },
            { value: 'percent', label: '%' },
          ]}
          onChange={(e) => updateSelectedRange({ numFmt: e.target.value as CellNumFmt })}
          aria-label="Number Format"
        />
      </div>

      {/* Ribbon Tier 2: Rows/Cols, Sort, Freeze, Find */}
      <div className="sp-ed-toolbar sp-ed-ribbon-row">
        <button type="button" className="sp-ed-tbtn" onClick={() => updateSheet((s) => insertRowAt(s, anchorRef.row))}>
          + {t('modules:library.insertRow')}
        </button>
        <button type="button" className="sp-ed-tbtn" onClick={() => updateSheet((s) => deleteRowAt(s, anchorRef.row))}>
          − {t('modules:library.deleteRow')}
        </button>
        <button type="button" className="sp-ed-tbtn" onClick={() => updateSheet((s) => insertColAt(s, anchorRef.col))}>
          + {t('modules:library.insertCol')}
        </button>
        <button type="button" className="sp-ed-tbtn" onClick={() => updateSheet((s) => deleteColAt(s, anchorRef.col))}>
          − {t('modules:library.deleteCol')}
        </button>
        <span className="sp-ed-sep" />
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() => updateSheet((s) => sortSheetByCol(s, anchorRef.col, displayValues, 'asc'))}
        >
          {t('modules:library.sortAsc')}
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() => updateSheet((s) => sortSheetByCol(s, anchorRef.col, displayValues, 'desc'))}
        >
          {t('modules:library.sortDesc')}
        </button>
        <span className="sp-ed-sep" />
        <button
          type="button"
          className={`sp-ed-tbtn ${frozenRows > 0 ? 'is-active' : ''}`}
          onClick={() => updateSheet((s) => ({ ...s, frozenRows: (s.frozenRows ?? 0) > 0 ? 0 : 1 }))}
        >
          {t('modules:library.freezeRow')}
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${frozenCols > 0 ? 'is-active' : ''}`}
          onClick={() => updateSheet((s) => ({ ...s, frozenCols: (s.frozenCols ?? 0) > 0 ? 0 : 1 }))}
        >
          {t('modules:library.freezeCol')}
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${findOpen ? 'is-active' : ''}`}
          style={{ marginLeft: 'auto' }}
          onClick={() => setFindOpen((v) => !v)}
        >
          ⌕ {t('modules:library.findReplace')}
        </button>
      </div>

      {findOpen ? (
        <div className="sp-ed-subbar">
          <input
            autoFocus
            className="sp-input"
            style={{ height: 28, maxWidth: 180 }}
            placeholder={t('modules:library.findPlaceholder')}
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
          />
          <input
            className="sp-input"
            style={{ height: 28, maxWidth: 180 }}
            placeholder={t('modules:library.replacePlaceholder')}
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
          />
          <button type="button" className="sp-ed-tbtn" onClick={handleReplaceAll}>
            {t('modules:library.replaceAll')}
          </button>
          <button type="button" className="sp-ed-tbtn" style={{ marginLeft: 'auto' }} onClick={() => setFindOpen(false)}>
            ×
          </button>
        </div>
      ) : null}

      {/* Formula Bar */}
      <div className="sp-sheet-formula">
        <span
          className="sp-badge num"
          style={{ minWidth: 64, justifyContent: 'center', fontFamily: 'var(--font-mono)' }}
        >
          {rangeLabel}
        </span>
        <span className="sp-caption" style={{ fontStyle: 'italic', fontWeight: 700 }}>
          fx
        </span>
        <input
          className="sp-input"
          style={{ height: 30, fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}
          value={editingCell === anchorCell ? draftValue : selectedData.raw}
          onChange={(e) => {
            if (editingCell === anchorCell) setDraftValue(e.target.value);
            updateSingleCellRaw(anchorCell, e.target.value);
          }}
          placeholder={t('modules:library.formulaPlaceholder')}
        />
      </div>

      {/* Grid */}
      <div
        ref={gridWrapRef}
        className="sp-sheet-grid-wrap"
        tabIndex={0}
        onKeyDown={handleGridKeyDown}
      >
        <table className="sp-sheet-table">
          <colgroup>
            <col style={{ width: 44 }} />
            {Array.from({ length: activeSheet.colCount }, (_, c) => (
              <col key={c} style={{ width: activeSheet.colWidths?.[c] ?? 112 }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="sp-sheet-corner" />
              {Array.from({ length: activeSheet.colCount }, (_, c) => (
                <th
                  key={c}
                  className={`sp-sheet-col-head ${c < frozenCols ? 'is-frozen-col' : ''}`}
                  onDoubleClick={() => handleAutoFitCol(c)}
                >
                  {colIndexToLetter(c)}
                  <span
                    className="sp-sheet-col-resizer"
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      ev.stopPropagation();
                      resizeRef.current = {
                        colIdx: c,
                        startX: ev.clientX,
                        origW: activeSheet.colWidths?.[c] ?? 112,
                      };
                    }}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: activeSheet.rowCount }, (_, r) => {
              const isFrozenRow = r < frozenRows;
              let topFreeze = 28;
              if (isFrozenRow) {
                for (let i = 0; i < r; i++) topFreeze += activeSheet.rowHeights?.[i] ?? 28;
              }
              const rowH = activeSheet.rowHeights?.[r];
              return (
                <tr key={r} style={rowH ? { height: rowH } : undefined}>
                  <th
                    className={`sp-sheet-row-head num ${isFrozenRow ? 'is-frozen-row' : ''}`}
                    style={isFrozenRow ? { top: topFreeze } : undefined}
                  >
                    {r + 1}
                  </th>
                  {Array.from({ length: activeSheet.colCount }, (_, c) => {
                    const key = cellKey(r, c);
                    if (mergeLayout.covered.has(key)) return null;
                    const mergeSpan = mergeLayout.masters.get(key);
                    const cell = activeSheet.cells[key];
                    const inSel = isCellInRange(r, c, selection);
                    const isAnchor = anchorCell === key;
                    const isEdit = editingCell === key;
                    const shown = formatCellDisplay(displayValues[key] ?? '', cell?.numFmt);
                    const isFrozenCol = c < frozenCols;
                    let leftFreeze = 44;
                    if (isFrozenCol) {
                      for (let i = 0; i < c; i++) leftFreeze += activeSheet.colWidths?.[i] ?? 112;
                    }
                    const borderStyle =
                      cell?.border === 'all'
                        ? { border: '1px solid #9ca3af' }
                        : cell?.border === 'bottom'
                          ? { borderBottom: '2px solid #5c574e' }
                          : undefined;
                    const isNearBlack =
                      !cell?.bg &&
                      Boolean(cell?.color) &&
                      /^#(0|1|2)[0-9a-f](0|1|2)[0-9a-f](0|1|2)[0-9a-f]$/i.test(cell!.color!.trim());
                    const resolvedColor =
                      isDarkTheme && isNearBlack
                        ? undefined
                        : (cell?.color ?? contrastInk(cell?.bg));

                    return (
                      <td
                        key={key}
                        colSpan={mergeSpan?.colSpan}
                        rowSpan={mergeSpan?.rowSpan}
                        className={`sp-sheet-cell ${inSel ? 'is-in-range' : ''} ${isAnchor ? 'is-selected' : ''} ${isFrozenRow ? 'is-frozen-row' : ''} ${isFrozenCol ? 'is-frozen-col' : ''}`}
                        style={{
                          fontWeight: cell?.bold ? 700 : 400,
                          fontStyle: cell?.italic ? 'italic' : 'normal',
                          textDecoration: [
                            cell?.underline ? 'underline' : '',
                            cell?.strike ? 'line-through' : '',
                          ]
                            .filter(Boolean)
                            .join(' ') || undefined,
                          fontSize: cell?.fontSize ? `${cell.fontSize}px` : undefined,
                          textAlign: cell?.align ?? 'left',
                          verticalAlign: cell?.valign ?? 'middle',
                          whiteSpace: cell?.wrap ? 'pre-wrap' : 'nowrap',
                          backgroundColor: cell?.bg ?? undefined,
                          color: resolvedColor,
                          ...(rowH ? { height: rowH } : {}),
                          top: isFrozenRow ? topFreeze : undefined,
                          left: isFrozenCol ? leftFreeze : undefined,
                          ...borderStyle,
                        }}
                        onMouseDown={(ev) => {
                          if (isEdit) return;
                          gridWrapRef.current?.focus();
                          if (editingCell && editingCell !== key) commitInlineEdit();
                          if (ev.shiftKey) {
                            setFocusCell(key);
                          } else {
                            setAnchorCell(key);
                            setFocusCell(key);
                            setSelecting(true);
                          }
                        }}
                        onMouseEnter={() => {
                          if (selecting) setFocusCell(key);
                        }}
                        onDoubleClick={() => startInlineEdit(key)}
                      >
                        {isEdit ? (
                          <input
                            autoFocus
                            className="sp-sheet-cell-input"
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            onBlur={commitInlineEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitInlineEdit();
                                const nextKey = cellKey(Math.min(activeSheet.rowCount - 1, r + 1), c);
                                setAnchorCell(nextKey);
                                setFocusCell(nextKey);
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                e.stopPropagation();
                                setEditingCell(null);
                              } else if (e.key === 'Tab') {
                                e.preventDefault();
                                commitInlineEdit();
                                const nextKey = cellKey(r, Math.min(activeSheet.colCount - 1, c + 1));
                                setAnchorCell(nextKey);
                                setFocusCell(nextKey);
                              }
                            }}
                          />
                        ) : (
                          shown
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Sheet Tabs + Live Selection Summary */}
      <div className="sp-sheet-tabs">
        {workbook.sheets.map((s) =>
          renamingSheetId === s.id ? (
            <input
              key={s.id}
              autoFocus
              className="sp-input"
              style={{ width: 120, height: 28 }}
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              onBlur={() => {
                const name = renameDraft.trim().slice(0, 31);
                if (name) {
                  pushWorkbookChange({
                    ...workbook,
                    sheets: workbook.sheets.map((x) => (x.id === s.id ? { ...x, name } : x)),
                  });
                }
                setRenamingSheetId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                else if (e.key === 'Escape') {
                  e.stopPropagation();
                  setRenamingSheetId(null);
                }
              }}
            />
          ) : (
            <Button
              key={s.id}
              size="sm"
              variant={s.id === activeSheet.id ? 'primary' : 'secondary'}
              onClick={() => {
                commitInlineEdit();
                onChange({ ...workbook, activeSheetId: s.id });
                setAnchorCell('A1');
                setFocusCell('A1');
              }}
              onDoubleClick={() => {
                setRenamingSheetId(s.id);
                setRenameDraft(s.name);
              }}
            >
              {s.name}
            </Button>
          ),
        )}
        <Button size="sm" variant="ghost" onClick={addSheet}>
          + {t('modules:library.addSheet')}
        </Button>
        <Button size="sm" variant="ghost" onClick={duplicateActiveSheet}>
          {t('modules:library.slideDuplicate')}
        </Button>
        {workbook.sheets.length > 1 ? (
          <Button size="sm" variant="danger-outline" onClick={deleteActiveSheet}>
            {t('modules:library.deleteSheet')}
          </Button>
        ) : null}

        <div className="sp-row-nowrap sp-caption num" style={{ marginLeft: 'auto', gap: 12 }}>
          <span>
            {t('modules:library.statCount')}: {selectionStats.count}
          </span>
          {selectionStats.numCount > 0 ? (
            <>
              <span>
                {t('modules:library.statSum')}: {selectionStats.sum}
              </span>
              <span>
                {t('modules:library.statAvg')}: {selectionStats.avg}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
