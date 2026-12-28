import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import PptxGenJS from 'pptxgenjs';
import type {
  CellAlign,
  CellBorder,
  CellNumFmt,
  CellValign,
  DocxDocumentModel,
  SlidesDeckModel,
  SpreadsheetCell,
  SpreadsheetSheetModel,
  SpreadsheetWorkbookModel,
} from '../../shared/types/library';
import { parseDocxOoxml } from './docxParser';
import { cellKey } from './formulaEngine';
import { readImageDimensions } from './imageDimensions';
import { parseExternalPptx } from './pptxParser';
import { resolveExcelColor } from './xlsxColors';

const SLIDES_META_PATH = 'docProps/study-planner-slides.json';

type ExcelWorkbookCtor = typeof ExcelJS.Workbook;
const ExcelWorkbookClass: ExcelWorkbookCtor =
  (ExcelJS as unknown as { Workbook?: ExcelWorkbookCtor; default?: { Workbook: ExcelWorkbookCtor } })
    .Workbook ??
  (ExcelJS as unknown as { default: { Workbook: ExcelWorkbookCtor } }).default.Workbook;

type PptxCtor = typeof PptxGenJS;
const PptxClass: PptxCtor =
  (PptxGenJS as unknown as { default?: PptxCtor }).default ?? PptxGenJS;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
}

function parseHexColor(color?: string): string | undefined {
  if (!color) return undefined;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.slice(1).toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(trimmed);
  if (rgb) {
    return [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return undefined;
}

function dataUrlToUint8(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null {
  const m = /^data:image\/(png|jpe?g|gif|bmp);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!m) return null;
  const rawType = m[1]!.toLowerCase();
  const type = rawType === 'jpeg' ? 'jpg' : (rawType as 'png' | 'jpg' | 'gif' | 'bmp');
  const buf = Buffer.from(m[2]!, 'base64');
  return { bytes: new Uint8Array(buf), type };
}

/* ============================ DOCX ============================ */

export async function readDocxBuffer(bytes: Uint8Array): Promise<DocxDocumentModel> {
  try {
    return await parseDocxOoxml(bytes);
  } catch (err) {
    const res = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) });
    return {
      html: res.value && res.value.trim().length > 0 ? res.value : '<p></p>',
      warnings: [
        `OOXML fallback: ${err instanceof Error ? err.message : String(err)}`,
        ...res.messages.map((m) => m.message),
      ],
    };
  }
}

interface InlineStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  superScript?: boolean;
  subScript?: boolean;
  color?: string;
  shading?: string;
  font?: string;
  size?: number;
}

function parseAttr(attrs: string, name: string): string {
  const re = new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = re.exec(attrs);
  return m ? (m[1] ?? m[2] ?? '') : '';
}

function alignmentFromAttrs(attrs: string): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const styleAttr = parseAttr(attrs, 'style');
  const alignAttr = parseAttr(attrs, 'align');
  const val = (/text-align\s*:\s*([a-z]+)/i.exec(styleAttr)?.[1] ?? alignAttr).toLowerCase();
  if (val === 'center') return AlignmentType.CENTER;
  if (val === 'right') return AlignmentType.RIGHT;
  if (val === 'justify') return AlignmentType.JUSTIFIED;
  if (val === 'left') return AlignmentType.LEFT;
  return undefined;
}

interface HtmlNode {
  tag: string; // '#text' for text nodes
  attrs: string;
  text: string;
  children: HtmlNode[];
}

const VOID_HTML_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'col', 'wbr']);
const BLOCK_HTML_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'div',
  'section',
  'article',
  'blockquote',
  'pre',
  'ul',
  'ol',
  'table',
  'hr',
]);

function parseHtmlTree(html: string): HtmlNode {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  const root: HtmlNode = { tag: '__root__', attrs: '', text: '', children: [] };
  const stack: HtmlNode[] = [root];
  const tokenRe = /<(\/?)([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    const top = stack[stack.length - 1] ?? root;
    if (m[4] !== undefined) {
      top.children.push({
        tag: '#text',
        attrs: '',
        text: decodeXmlEntities(m[4]),
        children: [],
      });
      continue;
    }
    const isClose = m[1] === '/';
    const tag = m[2]!.toLowerCase();
    const attrs = m[3] ?? '';
    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i]!.tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const node: HtmlNode = { tag, attrs, text: '', children: [] };
    top.children.push(node);
    if (!VOID_HTML_TAGS.has(tag) && !attrs.trim().endsWith('/')) {
      stack.push(node);
    }
  }
  return root;
}

function collectNodeInlineRuns(node: HtmlNode, inherited: InlineStyle = {}): Array<TextRun | ImageRun> {
  if (node.tag === '#text') {
    if (!node.text) return [];
    return [
      new TextRun({
        text: node.text,
        bold: Boolean(inherited.bold),
        italics: Boolean(inherited.italics),
        ...(inherited.underline ? { underline: {} } : {}),
        strike: Boolean(inherited.strike),
        ...(inherited.superScript ? { superScript: true } : {}),
        ...(inherited.subScript ? { subScript: true } : {}),
        ...(inherited.color ? { color: inherited.color } : {}),
        ...(inherited.shading ? { shading: { type: ShadingType.CLEAR, fill: inherited.shading } } : {}),
        ...(inherited.font ? { font: inherited.font } : {}),
        ...(inherited.size ? { size: inherited.size } : {}),
      }),
    ];
  }
  if (node.tag === 'br') {
    return [new TextRun({ break: 1 })];
  }
  if (node.tag === 'img') {
    const src = parseAttr(node.attrs, 'src');
    const parsed = dataUrlToUint8(src);
    if (!parsed) return [];
    const styleStr = parseAttr(node.attrs, 'style');
    const wMatch = /width\s*:\s*(\d+)px/i.exec(styleStr);
    const dims = readImageDimensions(parsed.bytes, parsed.type);
    const rawW = wMatch ? Number(wMatch[1]) : (dims?.width ?? 320);
    const wPx = Math.max(40, Math.min(620, Math.round(rawW)));
    const hPx =
      dims && dims.width > 0
        ? Math.max(24, Math.round((wPx * dims.height) / dims.width))
        : Math.round(wPx * 0.68);
    return [
      new ImageRun({
        data: parsed.bytes,
        transformation: { width: wPx, height: hPx },
        type: parsed.type,
      }),
    ];
  }

  const next: InlineStyle = { ...inherited };
  if (node.tag === 'strong' || node.tag === 'b') next.bold = true;
  if (node.tag === 'em' || node.tag === 'i') next.italics = true;
  if (node.tag === 'u') next.underline = true;
  if (node.tag === 's' || node.tag === 'strike' || node.tag === 'del') next.strike = true;
  if (node.tag === 'sup') next.superScript = true;
  if (node.tag === 'sub') next.subScript = true;
  if (node.tag === 'code') next.font = 'Courier New';
  if (node.tag === 'mark') next.shading = 'FEF08A';

  const styleAttr = parseAttr(node.attrs, 'style');
  if (styleAttr) {
    const colorMatch = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(styleAttr);
    const hex = parseHexColor(colorMatch?.[1]);
    if (hex) next.color = hex;
    const bgMatch = /background(?:-color)?\s*:\s*([^;]+)/i.exec(styleAttr);
    const bgHex = parseHexColor(bgMatch?.[1]);
    if (bgHex) next.shading = bgHex;
    const sizePtMatch = /font-size\s*:\s*(\d+(?:\.\d+)?)pt/i.exec(styleAttr);
    const sizePxMatch = /font-size\s*:\s*(\d+(?:\.\d+)?)px/i.exec(styleAttr);
    if (sizePtMatch) {
      next.size = Math.max(12, Math.min(144, Math.round(Number(sizePtMatch[1]!) * 2)));
    } else if (sizePxMatch) {
      next.size = Math.max(12, Math.min(144, Math.round(Number(sizePxMatch[1]!) * 1.5)));
    }
    const fontMatch = /font-family\s*:\s*['"]?([^;,'"]+)/i.exec(styleAttr);
    if (fontMatch?.[1]?.trim()) {
      next.font = fontMatch[1].trim();
    }
  }
  if (node.tag === 'font') {
    const hex = parseHexColor(parseAttr(node.attrs, 'color'));
    if (hex) next.color = hex;
  }

  const runs: Array<TextRun | ImageRun> = [];
  for (const child of node.children) {
    runs.push(...collectNodeInlineRuns(child, next));
  }
  return runs;
}

function headingLevelForTag(tag: string): (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined {
  if (tag === 'h1') return HeadingLevel.HEADING_1;
  if (tag === 'h2') return HeadingLevel.HEADING_2;
  if (tag === 'h3') return HeadingLevel.HEADING_3;
  if (tag === 'h4') return HeadingLevel.HEADING_4;
  if (tag === 'h5') return HeadingLevel.HEADING_5;
  if (tag === 'h6') return HeadingLevel.HEADING_6;
  return undefined;
}

function htmlNodesToDocxBlocks(nodes: HtmlNode[], out: Array<Paragraph | Table>): void {
  let inlineBuffer: Array<TextRun | ImageRun> = [];

  const flushInline = (): void => {
    if (inlineBuffer.length > 0) {
      out.push(new Paragraph({ children: inlineBuffer }));
      inlineBuffer = [];
    }
  };

  for (const node of nodes) {
    if (node.tag === '#text' || !BLOCK_HTML_TAGS.has(node.tag)) {
      if (node.tag === '#text' && !node.text.trim()) continue;
      inlineBuffer.push(...collectNodeInlineRuns(node));
      continue;
    }

    flushInline();
    const heading = headingLevelForTag(node.tag);
    const align = alignmentFromAttrs(node.attrs);

    if (node.tag === 'hr') {
      const isPageBreak = /data-page-break\s*=\s*["']?true/i.test(node.attrs);
      if (isPageBreak) {
        out.push(new Paragraph({ pageBreakBefore: true, children: [new TextRun('')] }));
      } else {
        out.push(
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1', space: 4 } },
            children: [new TextRun('')],
          }),
        );
      }
      continue;
    }

    if (heading) {
      const runs = collectNodeInlineRuns({ ...node, tag: 'span' });
      out.push(
        new Paragraph({
          heading,
          ...(align ? { alignment: align } : {}),
          children: runs.length > 0 ? runs : [new TextRun('')],
        }),
      );
      continue;
    }

    if (node.tag === 'ul' || node.tag === 'ol') {
      const emitList = (listNode: HtmlNode, depth: number): void => {
        let idx = 1;
        for (const li of listNode.children) {
          if (li.tag !== 'li') continue;
          const nestedLists = li.children.filter((c) => c.tag === 'ul' || c.tag === 'ol');
          const inlineParts = li.children.filter((c) => c.tag !== 'ul' && c.tag !== 'ol');
          const runs: Array<TextRun | ImageRun> = [];
          for (const part of inlineParts) {
            runs.push(...collectNodeInlineRuns(part));
          }
          const indentPrefix = depth > 0 ? '  '.repeat(Math.min(4, depth)) : '';
          const isTaskList = /data-type\s*=\s*["']?taskList/i.test(listNode.attrs);
          const isChecked = /data-checked\s*=\s*["']?true/i.test(li.attrs);
          const marker = isTaskList
            ? `${indentPrefix}${isChecked ? '☑ ' : '☐ '}`
            : listNode.tag === 'ol'
              ? `${indentPrefix}${idx++}. `
              : `${indentPrefix}• `;
          out.push(new Paragraph({ children: [new TextRun(marker), ...runs] }));
          for (const sub of nestedLists) {
            emitList(sub, depth + 1);
          }
        }
      };
      emitList(node, 0);
      continue;
    }

    if (node.tag === 'table') {
      const collectRows = (cur: HtmlNode, acc: HtmlNode[]): void => {
        for (const c of cur.children) {
          if (c.tag === 'tr') acc.push(c);
          else if (c.tag === 'thead' || c.tag === 'tbody' || c.tag === 'tfoot') collectRows(c, acc);
        }
      };
      const trNodes: HtmlNode[] = [];
      collectRows(node, trNodes);
      const rows: TableRow[] = [];
      for (const tr of trNodes) {
        const cells: TableCell[] = [];
        for (const cellNode of tr.children) {
          if (cellNode.tag !== 'td' && cellNode.tag !== 'th') continue;
          const isHeader = cellNode.tag === 'th';
          const cellBlocks: Array<Paragraph | Table> = [];
          htmlNodesToDocxBlocks(cellNode.children, cellBlocks);
          const cellParas = cellBlocks.filter((b): b is Paragraph => b instanceof Paragraph);
          if (isHeader && cellParas.length === 0) {
            const runs = collectNodeInlineRuns(cellNode, { bold: true });
            cellParas.push(new Paragraph({ children: runs.length > 0 ? runs : [new TextRun('')] }));
          }
          const cellStyle = parseAttr(cellNode.attrs, 'style');
          const bgMatch = /background(?:-color)?\s*:\s*([^;]+)/i.exec(cellStyle);
          const cellBg = parseHexColor(bgMatch?.[1]);
          const colSpanRaw = Number(parseAttr(cellNode.attrs, 'colspan'));
          const columnSpan = Number.isFinite(colSpanRaw) && colSpanRaw > 1 ? colSpanRaw : undefined;
          cells.push(
            new TableCell({
              ...(columnSpan ? { columnSpan } : {}),
              ...(cellBg ? { shading: { type: ShadingType.CLEAR, fill: cellBg } } : {}),
              children: cellParas.length > 0 ? cellParas : [new Paragraph({ children: [new TextRun('')] })],
            }),
          );
        }
        if (cells.length > 0) rows.push(new TableRow({ children: cells }));
      }
      if (rows.length > 0) {
        out.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }));
      }
      continue;
    }

    // p, div, section, article, blockquote, pre
    const hasBlockChild = node.children.some((c) => BLOCK_HTML_TAGS.has(c.tag));
    if (hasBlockChild && (node.tag === 'div' || node.tag === 'section' || node.tag === 'article')) {
      htmlNodesToDocxBlocks(node.children, out);
    } else if (node.tag === 'blockquote') {
      if (hasBlockChild) {
        const innerBlocks: Array<Paragraph | Table> = [];
        htmlNodesToDocxBlocks(node.children, innerBlocks);
        out.push(...innerBlocks);
      } else {
        const runs = collectNodeInlineRuns(node);
        out.push(
          new Paragraph({
            ...(align ? { alignment: align } : {}),
            indent: { left: 420 },
            border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'CBD5E1', space: 10 } },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: runs.length > 0 ? runs : [new TextRun('')],
          }),
        );
      }
    } else if (node.tag === 'pre') {
      const runs = collectNodeInlineRuns(node, { font: 'Courier New' });
      out.push(
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: 'F4F3EF' },
          children: runs.length > 0 ? runs : [new TextRun('')],
        }),
      );
    } else {
      const styleStr = parseAttr(node.attrs, 'style');
      const padLeftPx = Number(/padding-left\s*:\s*(\d+(?:\.\d+)?)px/i.exec(styleStr)?.[1]);
      const lineHeightRaw = Number(/line-height\s*:\s*(\d+(?:\.\d+)?)/i.exec(styleStr)?.[1]);
      const runs = collectNodeInlineRuns(node);
      out.push(
        new Paragraph({
          ...(align ? { alignment: align } : {}),
          ...(Number.isFinite(padLeftPx) && padLeftPx > 0
            ? { indent: { left: Math.round(padLeftPx * 15) } }
            : {}),
          ...(Number.isFinite(lineHeightRaw) && lineHeightRaw >= 0.8 && lineHeightRaw <= 3
            ? { spacing: { line: Math.round(lineHeightRaw * 240) } }
            : {}),
          children: runs.length > 0 ? runs : [new TextRun('')],
        }),
      );
    }
  }
  flushInline();
}

function htmlToDocxChildren(html: string): Array<Paragraph | Table> {
  const tree = parseHtmlTree(html);
  const blocks: Array<Paragraph | Table> = [];
  htmlNodesToDocxBlocks(tree.children, blocks);
  if (blocks.length === 0) {
    blocks.push(new Paragraph({ children: [new TextRun('')] }));
  }
  return blocks;
}

export async function writeDocxBuffer(model: DocxDocumentModel): Promise<Uint8Array> {
  const doc = new Document({
    sections: [{ children: htmlToDocxChildren(model.html) }],
  });
  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}

/* ============================ XLSX / XLS ============================ */

function formatExcelScalar(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if (typeof obj['formula'] === 'string' && obj['formula'].trim().length > 0) {
      return `=${obj['formula']}`;
    }
    if ('result' in obj && obj['result'] !== undefined && obj['result'] !== null) {
      const inner = obj['result'];
      if (typeof inner === 'object' && inner !== null && 'error' in inner) {
        return String((inner as { error: unknown }).error);
      }
      if (inner instanceof Date) return inner.toISOString().slice(0, 10);
      return String(inner);
    }
    if (Array.isArray(obj['richText'])) {
      return (obj['richText'] as Array<{ text?: string }>).map((r) => r.text ?? '').join('');
    }
    if ('hyperlink' in obj) {
      const text = typeof obj['text'] === 'string' ? obj['text'] : '';
      const link = typeof obj['hyperlink'] === 'string' ? obj['hyperlink'] : '';
      return text || link;
    }
    if ('error' in obj && obj['error'] !== undefined) {
      return String(obj['error']);
    }
    return '';
  }
  return String(val);
}

function extractExcelCachedResult(val: unknown): string | undefined {
  if (!val || typeof val !== 'object') return undefined;
  const obj = val as Record<string, unknown>;
  if (!('result' in obj) || obj['result'] === undefined || obj['result'] === null) {
    return undefined;
  }
  const inner = obj['result'];
  if (typeof inner === 'object' && inner !== null && 'error' in inner) {
    return String((inner as { error: unknown }).error);
  }
  if (inner instanceof Date) return inner.toISOString().slice(0, 10);
  if (typeof inner === 'boolean') return inner ? 'TRUE' : 'FALSE';
  return String(inner);
}

function mapExcelNumFmt(fmt?: string): CellNumFmt | undefined {
  if (!fmt || fmt === 'General') return undefined;
  if (fmt.includes('%')) return 'percent';
  if (fmt.includes('$') || fmt.includes('€') || fmt.includes('₫') || fmt.includes('¥')) return 'currency';
  if (/^#*,*##0$/.test(fmt) || fmt === '0') return 'integer';
  if (fmt.includes('0.0')) return 'number';
  return undefined;
}

function excelNumFmtString(fmt?: CellNumFmt): string | undefined {
  if (fmt === 'percent') return '0.0%';
  if (fmt === 'currency') return '$#,##0.00';
  if (fmt === 'integer') return '#,##0';
  if (fmt === 'number') return '#,##0.00';
  return undefined;
}

export async function readXlsxBuffer(bytes: Uint8Array): Promise<SpreadsheetWorkbookModel> {
  const wb = new ExcelWorkbookClass();
  await wb.xlsx.load(Buffer.from(bytes) as unknown as Parameters<typeof wb.xlsx.load>[0]);
  const sheets: SpreadsheetSheetModel[] = [];

  wb.eachSheet((ws, idx) => {
    const cells: Record<string, SpreadsheetCell> = {};
    const colWidths: Record<number, number> = {};
    const rowHeights: Record<number, number> = {};
    let maxRow = 30;
    let maxCol = 12;

    ws.columns?.forEach((col, cIdx) => {
      if (typeof col.width === 'number' && col.width > 0) {
        colWidths[cIdx] = Math.max(40, Math.min(560, Math.round(col.width * 8)));
      }
    });

    const rawMerges = (ws.model as { merges?: string[] } | undefined)?.merges;
    const merges = Array.isArray(rawMerges)
      ? rawMerges.filter((m): m is string => typeof m === 'string' && m.includes(':'))
      : [];

    const firstView = ws.views?.[0] as { state?: string; ySplit?: number; xSplit?: number } | undefined;
    const frozenRows = firstView?.state === 'frozen' && (firstView.ySplit ?? 0) > 0 ? Math.min(10, firstView.ySplit!) : undefined;
    const frozenCols = firstView?.state === 'frozen' && (firstView.xSplit ?? 0) > 0 ? Math.min(10, firstView.xSplit!) : undefined;

    ws.eachRow({ includeEmpty: false }, (row, rowNum) => {
      maxRow = Math.max(maxRow, rowNum + 4);
      if (typeof row.height === 'number' && row.height > 0) {
        rowHeights[rowNum - 1] = Math.max(22, Math.min(240, Math.round(row.height * 1.333)));
      }
      row.eachCell({ includeEmpty: false }, (cell, colNum) => {
        maxCol = Math.max(maxCol, colNum + 2);
        const key = cellKey(rowNum - 1, colNum - 1);
        let raw = formatExcelScalar(cell.value);
        let cachedResult: string | undefined;
        const valObj =
          cell.value && typeof cell.value === 'object'
            ? (cell.value as { formula?: string; sharedFormula?: string; result?: unknown })
            : null;
        if (valObj && (valObj.formula || valObj.sharedFormula)) {
          const resolvedFormula =
            typeof valObj.formula === 'string' && valObj.formula.trim().length > 0
              ? valObj.formula
              : cell.formula;
          if (resolvedFormula && resolvedFormula.trim().length > 0) {
            raw = `=${resolvedFormula}`;
            cachedResult = extractExcelCachedResult(cell.value);
          } else {
            cachedResult = extractExcelCachedResult(cell.value);
            if (cachedResult !== undefined) raw = cachedResult;
          }
        }

        const fillHex =
          cell.fill &&
          cell.fill.type === 'pattern' &&
          cell.fill.pattern &&
          cell.fill.pattern !== 'none'
            ? resolveExcelColor(cell.fill.fgColor)
            : undefined;
        const fontHex = resolveExcelColor(cell.font?.color, {
          isDefaultBlackAuto: !fillHex,
        });
        const hAlign = cell.alignment?.horizontal;
        const align: CellAlign | undefined =
          hAlign === 'center' || hAlign === 'right' || hAlign === 'left' ? hAlign : undefined;
        const vAlignRaw = cell.alignment?.vertical;
        const valign: CellValign | undefined =
          vAlignRaw === 'top' || vAlignRaw === 'middle' || vAlignRaw === 'bottom' ? vAlignRaw : undefined;
        const hasAllBorders = Boolean(
          cell.border?.top && cell.border?.bottom && cell.border?.left && cell.border?.right,
        );
        const border: CellBorder | undefined = hasAllBorders
          ? 'all'
          : cell.border?.bottom
            ? 'bottom'
            : undefined;
        const numFmt = mapExcelNumFmt(cell.numFmt);
        const fontSize =
          typeof cell.font?.size === 'number' && cell.font.size >= 6 && cell.font.size <= 72 && cell.font.size !== 11
            ? cell.font.size
            : undefined;

        cells[key] = {
          raw,
          ...(cachedResult !== undefined ? { cachedResult } : {}),
          ...(cell.font?.bold ? { bold: true } : {}),
          ...(cell.font?.italic ? { italic: true } : {}),
          ...(cell.font?.underline ? { underline: true } : {}),
          ...(cell.font?.strike ? { strike: true } : {}),
          ...(fontSize ? { fontSize } : {}),
          ...(align ? { align } : {}),
          ...(valign ? { valign } : {}),
          ...(cell.alignment?.wrapText ? { wrap: true } : {}),
          ...(border ? { border } : {}),
          ...(numFmt ? { numFmt } : {}),
          ...(fillHex ? { bg: fillHex } : {}),
          ...(fontHex ? { color: fontHex } : {}),
        };
      });
    });

    sheets.push({
      id: `sheet-${idx}`,
      name: ws.name || `Sheet ${idx}`,
      rowCount: Math.min(500, maxRow),
      colCount: Math.min(78, maxCol),
      cells,
      ...(Object.keys(colWidths).length > 0 ? { colWidths } : {}),
      ...(Object.keys(rowHeights).length > 0 ? { rowHeights } : {}),
      ...(merges.length > 0 ? { merges } : {}),
      ...(frozenRows ? { frozenRows } : {}),
      ...(frozenCols ? { frozenCols } : {}),
    });
  });

  if (sheets.length === 0) {
    sheets.push({
      id: 'sheet-1',
      name: 'Sheet 1',
      rowCount: 30,
      colCount: 12,
      cells: {},
    });
  }

  return {
    sheets,
    activeSheetId: sheets[0]!.id,
  };
}

export async function writeXlsxBuffer(model: SpreadsheetWorkbookModel): Promise<Uint8Array> {
  const wb = new ExcelWorkbookClass();
  for (const sheet of model.sheets) {
    const ws = wb.addWorksheet(sheet.name.slice(0, 31) || 'Sheet');
    if (sheet.frozenRows || sheet.frozenCols) {
      ws.views = [
        {
          state: 'frozen',
          xSplit: sheet.frozenCols ?? 0,
          ySplit: sheet.frozenRows ?? 0,
        },
      ];
    }
    if (sheet.colWidths) {
      for (const [colIdxStr, px] of Object.entries(sheet.colWidths)) {
        const colIdx = Number(colIdxStr);
        if (Number.isInteger(colIdx) && colIdx >= 0) {
          ws.getColumn(colIdx + 1).width = Math.max(8, Math.round(px / 8));
        }
      }
    }
    if (sheet.rowHeights) {
      for (const [rowIdxStr, px] of Object.entries(sheet.rowHeights)) {
        const rowIdx = Number(rowIdxStr);
        if (Number.isInteger(rowIdx) && rowIdx >= 0) {
          ws.getRow(rowIdx + 1).height = Math.max(14, Math.round(px / 1.333));
        }
      }
    }
    if (sheet.merges) {
      for (const range of sheet.merges) {
        try {
          ws.mergeCells(range);
        } catch {
          // Skip overlapping or invalid merge ranges
        }
      }
    }
    for (const [key, cellData] of Object.entries(sheet.cells)) {
      if (
        !cellData.raw &&
        !cellData.bg &&
        !cellData.bold &&
        !cellData.italic &&
        !cellData.underline &&
        !cellData.strike &&
        !cellData.color &&
        !cellData.border
      ) {
        continue;
      }
      const cell = ws.getCell(key);
      if (cellData.raw.startsWith('=')) {
        cell.value = { formula: cellData.raw.slice(1) };
      } else if (cellData.raw !== '' && !Number.isNaN(Number(cellData.raw.trim()))) {
        cell.value = Number(cellData.raw.trim());
      } else {
        cell.value = cellData.raw;
      }
      const fontHex = parseHexColor(cellData.color);
      if (
        cellData.bold ||
        cellData.italic ||
        cellData.underline ||
        cellData.strike ||
        cellData.fontSize ||
        fontHex
      ) {
        cell.font = {
          ...(cellData.bold ? { bold: true } : {}),
          ...(cellData.italic ? { italic: true } : {}),
          ...(cellData.underline ? { underline: true } : {}),
          ...(cellData.strike ? { strike: true } : {}),
          ...(cellData.fontSize ? { size: cellData.fontSize } : {}),
          ...(fontHex ? { color: { argb: `FF${fontHex}` } } : {}),
        };
      }
      if (cellData.align || cellData.valign || cellData.wrap) {
        cell.alignment = {
          ...(cellData.align ? { horizontal: cellData.align } : {}),
          ...(cellData.valign ? { vertical: cellData.valign } : {}),
          ...(cellData.wrap ? { wrapText: true } : {}),
        };
      }
      const fmtStr = excelNumFmtString(cellData.numFmt);
      if (fmtStr) {
        cell.numFmt = fmtStr;
      }
      if (cellData.border === 'all') {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD4CFC4' } },
          bottom: { style: 'thin', color: { argb: 'FFD4CFC4' } },
          left: { style: 'thin', color: { argb: 'FFD4CFC4' } },
          right: { style: 'thin', color: { argb: 'FFD4CFC4' } },
        };
      } else if (cellData.border === 'bottom') {
        cell.border = {
          bottom: { style: 'thin', color: { argb: 'FF5C574E' } },
        };
      }
      const bgHex = parseHexColor(cellData.bg);
      if (bgHex) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: `FF${bgHex}` },
        };
      }
    }
  }
  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out as ArrayBuffer);
}

/* ============================ PPTX ============================ */

export async function readPptxBuffer(bytes: Uint8Array): Promise<SlidesDeckModel> {
  const zip = await JSZip.loadAsync(bytes);

  // 1. Check lossless Study Planner slide JSON first
  const metaEntry = zip.file(SLIDES_META_PATH);
  if (metaEntry) {
    try {
      const jsonText = await metaEntry.async('string');
      const parsed = JSON.parse(jsonText) as SlidesDeckModel;
      if (parsed && Array.isArray(parsed.slides) && parsed.slides.length > 0) {
        return {
          ...parsed,
          slideWidth: parsed.slideWidth ?? 960,
          slideHeight: parsed.slideHeight ?? 540,
        };
      }
    } catch {
      // Fallback to OOXML slide extraction
    }
  }

  // 2. Full OOXML parser for external .pptx files (layouts, masters, theme colors, images, groups, tables)
  return parseExternalPptx(zip);
}

export async function writePptxBuffer(model: SlidesDeckModel): Promise<Uint8Array> {
  const pptx = new PptxClass();
  const ptW = model.slideWidth ?? 960;
  const ptH = model.slideHeight ?? 540;
  const SLIDE_W = Math.max(4, ptW / 72);
  const SLIDE_H = Math.max(3, ptH / 72);
  if (Math.abs(ptW - 960) < 2 && Math.abs(ptH - 540) < 2) {
    pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  } else {
    pptx.defineLayout({ name: 'CUSTOM_SP', width: SLIDE_W, height: SLIDE_H });
    pptx.layout = 'CUSTOM_SP';
  }

  for (const slide of model.slides) {
    const s = pptx.addSlide();
    const bgHex = parseHexColor(slide.background) ?? 'FFFFFF';
    if (slide.backgroundImageDataUrl) {
      s.background = { data: slide.backgroundImageDataUrl };
    } else {
      s.background = { color: bgHex };
    }

    if (slide.notes && slide.notes.trim().length > 0) {
      s.addNotes(slide.notes);
    }

    for (const el of slide.elements) {
      const xIn = (el.x / 100) * SLIDE_W;
      const yIn = (el.y / 100) * SLIDE_H;
      const wIn = Math.max(0.15, (el.w / 100) * SLIDE_W);
      const hIn = Math.max(0.05, (el.h / 100) * SLIDE_H);
      const lineOpt = el.borderColor
        ? {
            line: {
              color: parseHexColor(el.borderColor) ?? 'C9C2B6',
              width: el.borderWidth ?? 1,
            },
          }
        : {};
      const rotOpt = el.rotation ? { rotate: el.rotation } : {};

      if (el.type === 'image' && el.imageDataUrl) {
        s.addImage({
          data: el.imageDataUrl,
          x: xIn,
          y: yIn,
          w: wIn,
          h: hIn,
          ...rotOpt,
        });
      } else if (el.type === 'line') {
        s.addShape(pptx.ShapeType.line, {
          x: xIn,
          y: yIn,
          w: wIn,
          h: Math.max(0.01, hIn),
          line: {
            color: parseHexColor(el.borderColor ?? el.color) ?? '1E1B16',
            width: el.borderWidth ?? 2,
          },
          ...rotOpt,
        });
      } else if (el.type === 'table' && el.tableData?.rows.length) {
        const tblRows = el.tableData.rows.map((row, rIdx) =>
          row.map((cellTxt) => ({
            text: cellTxt,
            options: {
              bold: Boolean(el.tableData?.headerRow && rIdx === 0),
              fill:
                el.tableData?.headerRow && rIdx === 0
                  ? { color: parseHexColor(el.tableData.headerBg) ?? 'EEF2FF' }
                  : { color: 'FFFFFF' },
              color: parseHexColor(el.color) ?? '1E1B16',
              fontSize: Math.max(8, el.fontSize ?? 12),
              border: { pt: 1, color: parseHexColor(el.tableData?.borderColor) ?? 'CBD5E1' },
            },
          })),
        );
        s.addTable(tblRows, { x: xIn, y: yIn, w: wIn, h: hIn });
      } else if (
        el.type === 'rect' ||
        el.type === 'roundRect' ||
        el.type === 'circle' ||
        el.type === 'triangle'
      ) {
        const shapeType =
          el.type === 'circle'
            ? pptx.ShapeType.ellipse
            : el.type === 'roundRect'
              ? pptx.ShapeType.roundRect
              : el.type === 'triangle'
                ? pptx.ShapeType.triangle
                : pptx.ShapeType.rect;
        const fillHex = parseHexColor(el.bg);
        const textHex = parseHexColor(el.color) ?? '1E1B16';
        s.addText(el.text ?? '', {
          shape: shapeType,
          x: xIn,
          y: yIn,
          w: wIn,
          h: hIn,
          ...(fillHex ? { fill: { color: fillHex } } : {}),
          ...lineOpt,
          ...rotOpt,
          color: textHex,
          fontSize: el.fontSize ?? 16,
          ...(el.fontFamily ? { fontFace: el.fontFamily } : {}),
          bold: Boolean(el.bold),
          italic: Boolean(el.italic),
          ...(el.underline ? { underline: { style: 'sng' } } : {}),
          align: el.align ?? 'center',
          valign: el.valign ?? 'middle',
        });
      } else {
        const textHex = parseHexColor(el.color) ?? '1E1B16';
        const bgShapeHex = parseHexColor(el.bg);
        const richText =
          el.paragraphs && el.paragraphs.length > 0
            ? el.paragraphs.flatMap((p, pIdx) => {
                const isLast = pIdx === el.paragraphs!.length - 1;
                return p.runs.map((run, rIdx) => {
                  const isRunLast = rIdx === p.runs.length - 1;
                  const runHex = parseHexColor(run.color) ?? textHex;
                  const runFont = run.fontFamily ?? el.fontFamily;
                  const pAlign = p.align ?? el.align;
                  return {
                    text: run.text === '\n' ? '' : `${rIdx === 0 && p.bullet ? `${p.bullet} ` : ''}${run.text}`,
                    options: {
                      color: runHex,
                      fontSize: run.fontSize ?? el.fontSize ?? 18,
                      ...(runFont ? { fontFace: runFont } : {}),
                      bold: Boolean(run.bold ?? el.bold),
                      italic: Boolean(run.italic ?? el.italic),
                      ...(run.underline || el.underline ? { underline: { style: 'sng' as const } } : {}),
                      ...(pAlign ? { align: pAlign } : {}),
                      ...(run.text === '\n' || (isRunLast && !isLast) ? { breakLine: true } : {}),
                    },
                  };
                });
              })
            : null;
        if (richText && richText.length > 0) {
          s.addText(richText, {
            x: xIn,
            y: yIn,
            w: wIn,
            h: hIn,
            align: el.align ?? 'left',
            valign: el.valign ?? 'top',
            ...lineOpt,
            ...rotOpt,
            ...(bgShapeHex ? { fill: { color: bgShapeHex } } : {}),
          });
        } else {
          s.addText(el.text ?? '', {
            x: xIn,
            y: yIn,
            w: wIn,
            h: hIn,
            color: textHex,
            fontSize: el.fontSize ?? 18,
            ...(el.fontFamily ? { fontFace: el.fontFamily } : {}),
            bold: Boolean(el.bold),
            italic: Boolean(el.italic),
            ...(el.underline ? { underline: { style: 'sng' } } : {}),
            align: el.align ?? 'left',
            valign: el.valign ?? 'top',
            ...lineOpt,
            ...rotOpt,
            ...(bgShapeHex ? { fill: { color: bgShapeHex } } : {}),
          });
        }
      }
    }
  }

  const rawOut = await pptx.write({ outputType: 'uint8array' });
  const zip = await JSZip.loadAsync(rawOut as Uint8Array);
  zip.file(SLIDES_META_PATH, JSON.stringify({ ...model, slideWidth: ptW, slideHeight: ptH }));
  const finalBuf = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  return finalBuf;
}

export async function createEmptyOfficeBuffer(
  kind: 'docx' | 'xlsx' | 'pptx',
  title: string,
): Promise<Uint8Array> {
  const safeTitle = escapeHtml(title.replace(/\.(docx|xlsx|pptx)$/i, '') || 'Untitled');
  if (kind === 'docx') {
    return writeDocxBuffer({
      html: `<h1>${safeTitle}</h1><p></p>`,
      warnings: [],
    });
  }
  if (kind === 'xlsx') {
    return writeXlsxBuffer({
      activeSheetId: 'sheet-1',
      sheets: [
        {
          id: 'sheet-1',
          name: 'Sheet 1',
          rowCount: 30,
          colCount: 12,
          cells: {},
        },
      ],
    });
  }
  return writePptxBuffer({
    slides: [
      {
        id: 'slide-1',
        background: '#FAF8F3',
        elements: [
          {
            id: 'title-1',
            type: 'text',
            x: 10,
            y: 28,
            w: 80,
            h: 20,
            text: title.replace(/\.pptx$/i, '') || 'Untitled',
            fontSize: 36,
            bold: true,
            color: '#1E1B16',
            align: 'center',
          },
          {
            id: 'subtitle-1',
            type: 'text',
            x: 16,
            y: 52,
            w: 68,
            h: 14,
            text: '',
            fontSize: 18,
            color: '#5C574E',
            align: 'center',
          },
        ],
      },
    ],
  });
}
