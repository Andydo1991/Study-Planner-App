import { describe, expect, it } from 'vitest';
import {
  buildBreadcrumbs,
  classifyFileExt,
  ensureExtension,
  sanitizeDisplayName,
  wouldCreateFolderCycle,
} from '../../src/core/library/fileKind';
import {
  cellKey,
  colIndexToLetter,
  evaluateSheetDisplayValues,
  letterToColIndex,
} from '../../src/core/library/formulaEngine';
import type { LibraryFolderDto, SpreadsheetSheetModel } from '../../src/shared/types/library';

describe('library fileKind & folder tree helpers', () => {
  it('classifies office, pdf, image, text and legacy extensions accurately', () => {
    expect(classifyFileExt('notes.DOCX')).toMatchObject({ kind: 'docx', editableInApp: true });
    expect(classifyFileExt('legacy.doc')).toMatchObject({ kind: 'doc', editableInApp: false });
    expect(classifyFileExt('sheet.xlsx')).toMatchObject({ kind: 'xlsx', editableInApp: true });
    expect(classifyFileExt('deck.pptx')).toMatchObject({ kind: 'pptx', editableInApp: true });
    expect(classifyFileExt('old.ppt')).toMatchObject({ kind: 'ppt', editableInApp: false });
    expect(classifyFileExt('chapter1.pdf')).toMatchObject({ kind: 'pdf', editableInApp: false });
    expect(classifyFileExt('diagram.png')).toMatchObject({ kind: 'image', editableInApp: false });
    expect(classifyFileExt('todo.txt')).toMatchObject({ kind: 'text', editableInApp: true });
  });

  it('sanitizes names and appends extension only when missing', () => {
    expect(sanitizeDisplayName('  My / Bad: <Name>?  ')).toBe('My Bad Name');
    expect(ensureExtension('Chapter 1', 'docx')).toBe('Chapter 1.docx');
    expect(ensureExtension('Chapter 1.DOCX', 'docx')).toBe('Chapter 1.DOCX');
  });

  it('detects folder cycles and builds ordered breadcrumbs', () => {
    const folders: LibraryFolderDto[] = [
      { id: 'r', subjectId: 's1', parentId: null, name: 'Math', isSystemRoot: true, createdAt: '', updatedAt: '' },
      { id: 'a', subjectId: 's1', parentId: 'r', name: 'Unit 1', isSystemRoot: false, createdAt: '', updatedAt: '' },
      { id: 'b', subjectId: 's1', parentId: 'a', name: 'Notes', isSystemRoot: false, createdAt: '', updatedAt: '' },
    ];
    expect(wouldCreateFolderCycle(folders, 'a', 'b')).toBe(true);
    expect(wouldCreateFolderCycle(folders, 'a', 'a')).toBe(true);
    expect(wouldCreateFolderCycle(folders, 'b', 'r')).toBe(false);
    expect(buildBreadcrumbs(folders, 'b').map((f) => f.id)).toEqual(['r', 'a', 'b']);
  });
});

describe('spreadsheet formulaEngine', () => {
  it('converts column letters and cell keys', () => {
    expect(colIndexToLetter(0)).toBe('A');
    expect(colIndexToLetter(25)).toBe('Z');
    expect(colIndexToLetter(26)).toBe('AA');
    expect(letterToColIndex('AA')).toBe(26);
    expect(cellKey(2, 1)).toBe('B3');
  });

  it('evaluates arithmetic, ranges, SUM, AVERAGE, MIN, MAX, COUNT, IF, ROUND, ABS', () => {
    const sheet: SpreadsheetSheetModel = {
      id: 's1',
      name: 'Scores',
      rowCount: 10,
      colCount: 6,
      cells: {
        A1: { raw: '10' },
        A2: { raw: '20' },
        A3: { raw: '30' },
        B1: { raw: '=SUM(A1:A3)' },
        B2: { raw: '=AVERAGE(A1:A3)' },
        B3: { raw: '=MIN(A1:A3)' },
        B4: { raw: '=MAX(A1:A3)' },
        B5: { raw: '=COUNT(A1:A3)' },
        C1: { raw: '=IF(B1>=60,"Pass","Fail")' },
        C2: { raw: '=ROUND(10/3, 2)' },
        C3: { raw: '=ABS(-15.5)' },
        D1: { raw: '=A1/0' },
      },
    };
    const out = evaluateSheetDisplayValues(sheet);
    expect(out['B1']).toBe('60');
    expect(out['B2']).toBe('20');
    expect(out['B3']).toBe('10');
    expect(out['B4']).toBe('30');
    expect(out['B5']).toBe('3');
    expect(out['C1']).toBe('Pass');
    expect(out['C2']).toBe('3.33');
    expect(out['C3']).toBe('15.5');
    expect(out['D1']).toBe('#DIV/0!');
  });

  it('catches circular cell references safely without hanging', () => {
    const sheet: SpreadsheetSheetModel = {
      id: 's1',
      name: 'Loop',
      rowCount: 5,
      colCount: 5,
      cells: {
        A1: { raw: '=B1+1' },
        B1: { raw: '=A1+1' },
      },
    };
    const out = evaluateSheetDisplayValues(sheet);
    expect(out['A1']).toBe('#CYCLE!');
    expect(out['B1']).toBe('#CYCLE!');
  });

  it('evaluates expanded Excel/Sheets functions, &, %, IFERROR, SUMIF, COUNTIF, and VLOOKUP', () => {
    const sheet: SpreadsheetSheetModel = {
      id: 's1',
      name: 'Pro',
      rowCount: 10,
      colCount: 8,
      cells: {
        A1: { raw: 'Math' },
        B1: { raw: '7' },
        A2: { raw: 'Bio' },
        B2: { raw: '6' },
        A3: { raw: 'Chem' },
        B3: { raw: '5' },
        A4: { raw: 'Bio' },
        B4: { raw: '7' },
        C1: { raw: '=SUMIF(A1:A4,"Bio",B1:B4)' },
        C2: { raw: '=COUNTIF(B1:B4,">=6")' },
        C3: { raw: '=MEDIAN(B1:B4)' },
        C4: { raw: '=IFERROR(1/0,"Safe")' },
        D1: { raw: '=UPPER(TRIM("  ib diploma  "))' },
        D2: { raw: '="Score: "&B1' },
        D3: { raw: '=VLOOKUP("Chem",A1:B4,2,FALSE)' },
        D4: { raw: '=50%+0.25' },
        E1: { raw: '=AND(B1>5,B2>5)' },
        E2: { raw: '=SQRT(16)+POWER(2,3)' },
        E3: { raw: '=MOD(10,3)+INT(2.9)' },
      },
    };
    const out = evaluateSheetDisplayValues(sheet);
    expect(out['C1']).toBe('13');
    expect(out['C2']).toBe('3');
    expect(out['C3']).toBe('6.5');
    expect(out['C4']).toBe('Safe');
    expect(out['D1']).toBe('IB DIPLOMA');
    expect(out['D2']).toBe('Score: 7');
    expect(out['D3']).toBe('5');
    expect(out['D4']).toBe('0.75');
    expect(out['E1']).toBe('TRUE');
    expect(out['E2']).toBe('12');
    expect(out['E3']).toBe('3');
  });

  it('evaluates scientific notation, cross-sheet refs, STEM functions, and cachedResult fallback', () => {
    const refSheet: SpreadsheetSheetModel = {
      id: 's-ref',
      name: 'Lab Data',
      rowCount: 10,
      colCount: 5,
      cells: {
        A1: { raw: '10' },
        A2: { raw: '20' },
        A3: { raw: '30' },
      },
    };
    const sheet: SpreadsheetSheetModel = {
      id: 's-main',
      name: 'Calc',
      rowCount: 10,
      colCount: 6,
      cells: {
        A1: { raw: 'A' },
        B1: { raw: '10' },
        A2: { raw: 'B' },
        B2: { raw: '20' },
        A3: { raw: 'A' },
        B3: { raw: '30' },
        C1: { raw: '=1.5E-2*100' },
        C2: { raw: "=SUM('Lab Data'!A1:A3)" },
        C3: { raw: '=SUMIFS(B1:B3,A1:A3,"A",B1:B3,">15")' },
        C4: { raw: '=AVERAGEIF(A1:A3,"A",B1:B3)' },
        C5: { raw: '=INDEX(B1:B3,MATCH("B",A1:A3,0))' },
        C6: { raw: '=IFNA(MATCH("Z",A1:A3,0),0)' },
        C7: { raw: '=ROUND(LOG10(1000)+LN(EXP(2)),2)' },
        C8: { raw: '=ROUND(SIN(RADIANS(90)),4)' },
        C9: { raw: '=XLOOKUP(1,A1:A3,B1:B3)', cachedResult: '42' },
        C10: { raw: '=ROUND(STDEV.P(B1:B3),2)' },
      },
    };
    const out = evaluateSheetDisplayValues(sheet, [refSheet, sheet]);
    expect(out['C1']).toBe('1.5');
    expect(out['C2']).toBe('60');
    expect(out['C3']).toBe('30');
    expect(out['C4']).toBe('20');
    expect(out['C5']).toBe('20');
    expect(out['C6']).toBe('0');
    expect(out['C7']).toBe('5');
    expect(out['C8']).toBe('1');
    expect(out['C9']).toBe('42');
    expect(out['C10']).toBe('8.16');
  });
});
