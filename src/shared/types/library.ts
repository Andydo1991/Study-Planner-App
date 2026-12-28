export type LibraryFileKind =
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'xlsx'
  | 'pptx'
  | 'ppt'
  | 'xls'
  | 'image'
  | 'text'
  | 'other';

export interface LibraryFolderDto {
  id: string;
  subjectId: string | null;
  parentId: string | null;
  name: string;
  isSystemRoot: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryFileDto {
  id: string;
  folderId: string;
  name: string;
  ext: string;
  kind: LibraryFileKind;
  mimeType: string;
  sizeBytes: number;
  storageRelPath: string;
  editableInApp: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LibraryListingDto {
  rootFolders: LibraryFolderDto[];
  allFolders: LibraryFolderDto[];
  folders: LibraryFolderDto[];
  files: LibraryFileDto[];
  breadcrumbs: LibraryFolderDto[];
  currentFolderId: string | null;
  libraryRootPath: string;
}

export interface DocxDocumentModel {
  html: string;
  warnings: string[];
}

export type CellAlign = 'left' | 'center' | 'right';
export type CellValign = 'top' | 'middle' | 'bottom';
export type CellBorder = 'none' | 'all' | 'bottom';
export type CellNumFmt = 'general' | 'number' | 'currency' | 'percent' | 'integer';

export interface SpreadsheetCell {
  raw: string;
  cachedResult?: string | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  strike?: boolean | undefined;
  fontSize?: number | undefined;
  align?: CellAlign | undefined;
  valign?: CellValign | undefined;
  wrap?: boolean | undefined;
  border?: CellBorder | undefined;
  numFmt?: CellNumFmt | undefined;
  bg?: string | undefined;
  color?: string | undefined;
}

export interface SpreadsheetSheetModel {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  cells: Record<string, SpreadsheetCell>;
  colWidths?: Record<number, number> | undefined;
  rowHeights?: Record<number, number> | undefined;
  merges?: string[] | undefined;
  frozenRows?: number | undefined;
  frozenCols?: number | undefined;
}

export interface SpreadsheetWorkbookModel {
  sheets: SpreadsheetSheetModel[];
  activeSheetId: string;
}

export type SlideElementType =
  | 'text'
  | 'rect'
  | 'roundRect'
  | 'circle'
  | 'triangle'
  | 'line'
  | 'image'
  | 'table';

export interface SlideTextRun {
  text: string;
  fontSize?: number | undefined;
  fontFamily?: string | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  color?: string | undefined;
}

export interface SlideParagraph {
  runs: SlideTextRun[];
  align?: CellAlign | undefined;
  bullet?: string | undefined;
  level?: number | undefined;
}

export interface SlideTableData {
  rows: string[][];
  headerRow?: boolean | undefined;
  borderColor?: string | undefined;
  headerBg?: string | undefined;
  cellBgs?: Record<string, string> | undefined;
}

export interface SlideElement {
  id: string;
  type: SlideElementType;
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string | undefined;
  fontSize?: number | undefined;
  fontFamily?: string | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  color?: string | undefined;
  bg?: string | undefined;
  bgGradient?: string | undefined;
  align?: CellAlign | undefined;
  valign?: 'top' | 'middle' | 'bottom' | undefined;
  padX?: number | undefined;
  padY?: number | undefined;
  lineHeight?: number | undefined;
  fontScale?: number | undefined;
  flipH?: boolean | undefined;
  flipV?: boolean | undefined;
  borderColor?: string | undefined;
  borderWidth?: number | undefined;
  opacity?: number | undefined;
  rotation?: number | undefined;
  imageDataUrl?: string | undefined;
  paragraphs?: SlideParagraph[] | undefined;
  tableData?: SlideTableData | undefined;
}

export interface SlideModel {
  id: string;
  background: string;
  backgroundImageDataUrl?: string | undefined;
  notes?: string | undefined;
  elements: SlideElement[];
}

export interface SlidesDeckModel {
  slides: SlideModel[];
  slideWidth?: number | undefined;
  slideHeight?: number | undefined;
}

export type LibraryFileContentDto =
  | {
      kind: 'pdf';
      file: LibraryFileDto;
      bytesBase64: string;
    }
  | {
      kind: 'docx';
      file: LibraryFileDto;
      doc: DocxDocumentModel;
    }
  | {
      kind: 'xlsx' | 'xls';
      file: LibraryFileDto;
      workbook: SpreadsheetWorkbookModel;
      readOnlyLegacy?: boolean | undefined;
    }
  | {
      kind: 'pptx';
      file: LibraryFileDto;
      deck: SlidesDeckModel;
    }
  | {
      kind: 'image';
      file: LibraryFileDto;
      dataUrl: string;
    }
  | {
      kind: 'text';
      file: LibraryFileDto;
      text: string;
    }
  | {
      kind: 'doc' | 'ppt' | 'other';
      file: LibraryFileDto;
    };

export type LibrarySavePayload =
  | { kind: 'docx'; doc: DocxDocumentModel }
  | { kind: 'xlsx'; workbook: SpreadsheetWorkbookModel }
  | { kind: 'pptx'; deck: SlidesDeckModel }
  | { kind: 'text'; text: string };
