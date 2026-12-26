import { cellKey, parseCellRef } from '../../../../shared/library/formulaEngine';
import type {
  CellNumFmt,
  SpreadsheetCell,
  SpreadsheetSheetModel,
} from '../../../../shared/types/library';

export interface CellRange {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export function contrastInk(bgHex?: string): string | undefined {
  if (!bgHex) return undefined;
  const clean = bgHex.replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return undefined;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.45 ? '#F6F4EF' : '#1E1B16';
}

export function normalizeRange(aKey: string, bKey: string): CellRange {
  const a = parseCellRef(aKey) ?? { row: 0, col: 0 };
  const b = parseCellRef(bKey) ?? a;
  return {
    r0: Math.min(a.row, b.row),
    c0: Math.min(a.col, b.col),
    r1: Math.max(a.row, b.row),
    c1: Math.max(a.col, b.col),
  };
}

export function rangeKeys(range: CellRange): string[] {
  const out: string[] = [];
  for (let r = range.r0; r <= range.r1; r++) {
    for (let c = range.c0; c <= range.c1; c++) {
      out.push(cellKey(r, c));
    }
  }
  return out;
}

export function isCellInRange(r: number, c: number, range: CellRange): boolean {
  return r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;
}

export function formatCellDisplay(rawEvaluated: string, numFmt?: CellNumFmt): string {
  if (!rawEvaluated || !numFmt || numFmt === 'general') return rawEvaluated;
  if (rawEvaluated.startsWith('#')) return rawEvaluated;
  const n = Number(rawEvaluated);
  if (!Number.isFinite(n)) return rawEvaluated;
  if (numFmt === 'integer') return Math.round(n).toLocaleString('en-US');
  if (numFmt === 'number') {
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  if (numFmt === 'currency') {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  }
  if (numFmt === 'percent') {
    return `${(n * 100).toFixed(1)}%`;
  }
  return rawEvaluated;
}

export function insertRowAt(sheet: SpreadsheetSheetModel, atRow: number): SpreadsheetSheetModel {
  const nextCells: Record<string, SpreadsheetCell> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const ref = parseCellRef(k);
    if (!ref) continue;
    nextCells[ref.row >= atRow ? cellKey(ref.row + 1, ref.col) : k] = v;
  }
  return { ...sheet, rowCount: Math.min(200, sheet.rowCount + 1), cells: nextCells };
}

export function deleteRowAt(sheet: SpreadsheetSheetModel, atRow: number): SpreadsheetSheetModel {
  if (sheet.rowCount <= 1) return sheet;
  const nextCells: Record<string, SpreadsheetCell> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const ref = parseCellRef(k);
    if (!ref || ref.row === atRow) continue;
    nextCells[ref.row > atRow ? cellKey(ref.row - 1, ref.col) : k] = v;
  }
  return { ...sheet, rowCount: sheet.rowCount - 1, cells: nextCells };
}

export function insertColAt(sheet: SpreadsheetSheetModel, atCol: number): SpreadsheetSheetModel {
  const nextCells: Record<string, SpreadsheetCell> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const ref = parseCellRef(k);
    if (!ref) continue;
    nextCells[ref.col >= atCol ? cellKey(ref.row, ref.col + 1) : k] = v;
  }
  return { ...sheet, colCount: Math.min(52, sheet.colCount + 1), cells: nextCells };
}

export function deleteColAt(sheet: SpreadsheetSheetModel, atCol: number): SpreadsheetSheetModel {
  if (sheet.colCount <= 1) return sheet;
  const nextCells: Record<string, SpreadsheetCell> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const ref = parseCellRef(k);
    if (!ref || ref.col === atCol) continue;
    nextCells[ref.col > atCol ? cellKey(ref.row, ref.col - 1) : k] = v;
  }
  return { ...sheet, colCount: sheet.colCount - 1, cells: nextCells };
}

export function sortSheetByCol(
  sheet: SpreadsheetSheetModel,
  colIdx: number,
  displayValues: Record<string, string>,
  dir: 'asc' | 'desc',
): SpreadsheetSheetModel {
  const startRow = sheet.frozenRows ?? 0;
  const dataRows: Array<{ row: Record<number, SpreadsheetCell>; sortVal: string }> = [];
  let maxUsedRow = startRow;

  for (const k of Object.keys(sheet.cells)) {
    const ref = parseCellRef(k);
    if (!ref || ref.row < startRow) continue;
    maxUsedRow = Math.max(maxUsedRow, ref.row);
  }

  for (let r = startRow; r <= maxUsedRow; r++) {
    const rowObj: Record<number, SpreadsheetCell> = {};
    let hasData = false;
    for (let c = 0; c < sheet.colCount; c++) {
      const cell = sheet.cells[cellKey(r, c)];
      if (cell) {
        rowObj[c] = cell;
        hasData = true;
      }
    }
    if (hasData) {
      dataRows.push({ row: rowObj, sortVal: displayValues[cellKey(r, colIdx)] ?? '' });
    }
  }

  dataRows.sort((a, b) => {
    const na = Number(a.sortVal);
    const nb = Number(b.sortVal);
    let cmp: number;
    if (a.sortVal !== '' && b.sortVal !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
      cmp = na - nb;
    } else {
      cmp = a.sortVal.localeCompare(b.sortVal, undefined, { numeric: true, sensitivity: 'base' });
    }
    return dir === 'asc' ? cmp : -cmp;
  });

  const nextCells: Record<string, SpreadsheetCell> = {};
  for (const [k, cell] of Object.entries(sheet.cells)) {
    const ref = parseCellRef(k);
    if (ref && ref.row < startRow) nextCells[k] = cell;
  }
  dataRows.forEach((entry, idx) => {
    const targetRow = startRow + idx;
    for (const [cStr, cell] of Object.entries(entry.row)) {
      nextCells[cellKey(targetRow, Number(cStr))] = cell;
    }
  });
  return { ...sheet, cells: nextCells };
}

export function rangeToTsv(displayValues: Record<string, string>, range: CellRange): string {
  const lines: string[] = [];
  for (let r = range.r0; r <= range.r1; r++) {
    const cols: string[] = [];
    for (let c = range.c0; c <= range.c1; c++) {
      cols.push(displayValues[cellKey(r, c)] ?? '');
    }
    lines.push(cols.join('\t'));
  }
  return lines.join('\n');
}

export function applyTsvPaste(
  sheet: SpreadsheetSheetModel,
  anchorKey: string,
  tsv: string,
): SpreadsheetSheetModel {
  const start = parseCellRef(anchorKey) ?? { row: 0, col: 0 };
  const rows = tsv.replace(/\r/g, '').split('\n');
  if (rows.length > 0 && rows[rows.length - 1] === '') rows.pop();
  const nextCells = { ...sheet.cells };
  let maxR = sheet.rowCount;
  let maxC = sheet.colCount;
  rows.forEach((line, rOff) => {
    const cols = line.split('\t');
    cols.forEach((raw, cOff) => {
      const r = start.row + rOff;
      const c = start.col + cOff;
      if (r >= 200 || c >= 52) return;
      maxR = Math.max(maxR, r + 1);
      maxC = Math.max(maxC, c + 1);
      const k = cellKey(r, c);
      const prev = nextCells[k] ?? { raw: '' };
      if (!raw && !prev.bg && !prev.bold && !prev.italic && !prev.border) {
        delete nextCells[k];
      } else {
        nextCells[k] = { ...prev, raw };
      }
    });
  });
  return { ...sheet, rowCount: maxR, colCount: maxC, cells: nextCells };
}
