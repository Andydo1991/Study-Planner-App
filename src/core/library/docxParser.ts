import JSZip from 'jszip';

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

const HIGHLIGHT_COLORS: Record<string, string> = {
  yellow: '#FEF08A',
  green: '#BBF7D0',
  cyan: '#A5F3FC',
  magenta: '#F5D0FE',
  blue: '#BFDBFE',
  red: '#FECACA',
  darkBlue: '#1E3A8A',
  darkCyan: '#155E75',
  darkGreen: '#166534',
  darkMagenta: '#86198F',
  darkRed: '#991B1B',
  darkYellow: '#854D0E',
  darkGray: '#9CA3AF',
  lightGray: '#E5E7EB',
  black: '#111827',
  white: '#FFFFFF',
};

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/g, '&');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1]!] = decodeXmlEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

function parseXml(xmlText: string): XmlNode {
  const root: XmlNode = { tag: '__root__', attrs: {}, children: [], text: '' };
  const stack: XmlNode[] = [root];
  const cleaned = xmlText
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  const tokenRe = /<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(cleaned)) !== null) {
    const top = stack[stack.length - 1] ?? root;
    if (m[1] !== undefined) {
      top.text += m[1];
      continue;
    }
    if (m[6] !== undefined) {
      top.text += decodeXmlEntities(m[6]);
      continue;
    }
    const isClose = m[2] === '/';
    const tag = m[3]!;
    const attrStr = m[4] ?? '';
    const isSelfClosing = m[5] === '/';
    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i]!.tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    const node: XmlNode = { tag, attrs: parseAttributes(attrStr), children: [], text: '' };
    top.children.push(node);
    if (!isSelfClosing) stack.push(node);
  }
  return root;
}

function localTag(tag: string): string {
  const idx = tag.indexOf(':');
  return idx >= 0 ? tag.slice(idx + 1) : tag;
}

function childOf(node: XmlNode | undefined, local: string): XmlNode | undefined {
  return node?.children.find((c) => localTag(c.tag) === local);
}

function childrenOf(node: XmlNode | undefined, local: string): XmlNode[] {
  return node?.children.filter((c) => localTag(c.tag) === local) ?? [];
}

function findFirst(node: XmlNode | undefined, local: string): XmlNode | undefined {
  if (!node) return undefined;
  for (const child of node.children) {
    if (localTag(child.tag) === local) return child;
    const nested = findFirst(child, local);
    if (nested) return nested;
  }
  return undefined;
}

function hexOrUndef(raw?: string): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(clean) && clean.toLowerCase() !== 'auto') {
    return `#${clean.toUpperCase()}`;
  }
  return undefined;
}

function mimeFromExt(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg' || ext === 'jfif') return 'image/jpeg';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  if (ext === 'svg') return 'image/svg+xml';
  return null;
}

function normalizeZipPath(target: string): string {
  if (target.startsWith('/')) return target.replace(/^\/+/, '');
  if (target.startsWith('word/')) return target;
  const parts = ['word'];
  for (const seg of target.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
}

function unwrapContainerNodes(nodes: XmlNode[]): XmlNode[] {
  const out: XmlNode[] = [];
  for (const node of nodes) {
    const t = localTag(node.tag);
    if (t === 'del') continue;
    if (t === 'sdt') {
      const content = childOf(node, 'sdtContent');
      if (content) out.push(...unwrapContainerNodes(content.children));
      continue;
    }
    if (t === 'ins' || t === 'smartTag' || t === 'customXml') {
      out.push(...unwrapContainerNodes(node.children));
      continue;
    }
    out.push(node);
  }
  return out;
}

interface StyleMeta {
  basedOn?: string | undefined;
  heading?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | undefined;
  quote?: boolean | undefined;
  align?: string | undefined;
  fontFamily?: string | undefined;
  fontSizePt?: number | undefined;
  color?: string | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
}

function parseBoolToggle(node: XmlNode | undefined): boolean | undefined {
  if (!node) return undefined;
  const v = node.attrs['w:val'];
  return v !== '0' && v !== 'false';
}

function extractStyleProps(pPr: XmlNode | undefined, rPr: XmlNode | undefined): Partial<StyleMeta> {
  const jc = childOf(pPr, 'jc')?.attrs['w:val'];
  const align =
    jc === 'both' ? 'justify' : jc === 'center' || jc === 'right' || jc === 'left' ? jc : undefined;
  const sz = Number(childOf(rPr, 'sz')?.attrs['w:val']);
  const rFonts = childOf(rPr, 'rFonts');
  const fontFamily = rFonts?.attrs['w:ascii'] ?? rFonts?.attrs['w:hAnsi'];
  const color = hexOrUndef(childOf(rPr, 'color')?.attrs['w:val']);
  const bold = parseBoolToggle(childOf(rPr, 'b'));
  const italic = parseBoolToggle(childOf(rPr, 'i'));
  return {
    ...(align ? { align } : {}),
    ...(fontFamily ? { fontFamily } : {}),
    ...(Number.isFinite(sz) && sz > 0 ? { fontSizePt: Math.round((sz / 2) * 10) / 10 } : {}),
    ...(color ? { color } : {}),
    ...(bold !== undefined ? { bold } : {}),
    ...(italic !== undefined ? { italic } : {}),
  };
}

export async function parseDocxOoxml(bytes: Uint8Array): Promise<{ html: string; warnings: string[] }> {
  const zip = await JSZip.loadAsync(bytes);
  const zipLookup = new Map<string, string>();
  for (const key of Object.keys(zip.files)) {
    zipLookup.set(key.toLowerCase(), key);
  }
  const getZipEntry = (path: string) => {
    const direct = zip.file(path);
    if (direct) return direct;
    const matched = zipLookup.get(path.toLowerCase());
    return matched ? zip.file(matched) : null;
  };

  const docEntry = getZipEntry('word/document.xml');
  if (!docEntry) {
    throw new Error('Missing word/document.xml');
  }
  const docXml = parseXml(await docEntry.async('string'));
  const body = findFirst(docXml, 'body');
  if (!body) throw new Error('Missing w:body');

  // Parse relationships (images & external hyperlinks)
  const relsMap: Record<string, { type: string; target: string; external: boolean }> = {};
  const relsEntry = getZipEntry('word/_rels/document.xml.rels');
  if (relsEntry) {
    const relsXml = parseXml(await relsEntry.async('string'));
    for (const rel of childrenOf(findFirst(relsXml, 'Relationships') ?? relsXml, 'Relationship')) {
      const id = rel.attrs['Id'];
      const target = rel.attrs['Target'];
      const type = rel.attrs['Type'] ?? '';
      const external = (rel.attrs['TargetMode'] ?? '').toLowerCase() === 'external';
      if (id && target) {
        relsMap[id] = { type, target: external ? target : normalizeZipPath(target), external };
      }
    }
  }

  // Parse numbering.xml (ordered vs bullet list)
  const abstractFormats: Record<string, 'ol' | 'ul'> = {};
  const numToAbstract: Record<string, string> = {};
  const numEntry = getZipEntry('word/numbering.xml');
  if (numEntry) {
    const numXml = parseXml(await numEntry.async('string'));
    const numRoot = findFirst(numXml, 'numbering') ?? numXml;
    for (const abs of childrenOf(numRoot, 'abstractNum')) {
      const absId = abs.attrs['w:abstractNumId'];
      if (!absId) continue;
      const lvl0 =
        childrenOf(abs, 'lvl').find((l) => l.attrs['w:ilvl'] === '0') ?? childOf(abs, 'lvl');
      const fmt = childOf(lvl0, 'numFmt')?.attrs['w:val'] ?? 'bullet';
      abstractFormats[absId] = fmt === 'bullet' || fmt === 'none' ? 'ul' : 'ol';
    }
    for (const num of childrenOf(numRoot, 'num')) {
      const numId = num.attrs['w:numId'];
      const absId = childOf(num, 'abstractNumId')?.attrs['w:val'];
      if (numId && absId) numToAbstract[numId] = absId;
    }
  }

  // Parse styles.xml with docDefaults + basedOn inheritance
  const rawStyles: Record<string, StyleMeta> = {};
  let docDefaults: Partial<StyleMeta> = {};
  const stylesEntry = getZipEntry('word/styles.xml');
  if (stylesEntry) {
    const stXml = parseXml(await stylesEntry.async('string'));
    const stRoot = findFirst(stXml, 'styles') ?? stXml;
    const defaultsNode = childOf(stRoot, 'docDefaults');
    const defRPr = childOf(childOf(defaultsNode, 'rPrDefault'), 'rPr');
    const defPPr = childOf(childOf(defaultsNode, 'pPrDefault'), 'pPr');
    docDefaults = extractStyleProps(defPPr, defRPr);

    for (const st of childrenOf(stRoot, 'style')) {
      const id = st.attrs['w:styleId'];
      if (!id) continue;
      const nameVal = (childOf(st, 'name')?.attrs['w:val'] ?? id).toLowerCase();
      let heading: StyleMeta['heading'];
      if (/heading\s*1|^title$/.test(nameVal)) heading = 'h1';
      else if (/heading\s*2|^subtitle$/.test(nameVal)) heading = 'h2';
      else if (/heading\s*3/.test(nameVal)) heading = 'h3';
      else if (/heading\s*4/.test(nameVal)) heading = 'h4';
      else if (/heading\s*5/.test(nameVal)) heading = 'h5';
      else if (/heading\s*6/.test(nameVal)) heading = 'h6';
      const quote = /quote/.test(nameVal);
      const basedOn = childOf(st, 'basedOn')?.attrs['w:val'];
      const props = extractStyleProps(childOf(st, 'pPr'), childOf(st, 'rPr'));

      rawStyles[id] = {
        basedOn,
        heading,
        quote: quote || undefined,
        ...props,
      };
    }
  }

  const resolvedCache: Record<string, StyleMeta> = {};
  const resolveStyle = (styleId: string | undefined, seen = new Set<string>()): StyleMeta | undefined => {
    if (!styleId || seen.has(styleId)) return undefined;
    if (resolvedCache[styleId]) return resolvedCache[styleId];
    const own = rawStyles[styleId];
    if (!own) return undefined;
    seen.add(styleId);
    const parent = own.basedOn ? resolveStyle(own.basedOn, seen) : undefined;
    const merged: StyleMeta = {
      ...docDefaults,
      ...parent,
      ...Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined)),
    };
    resolvedCache[styleId] = merged;
    return merged;
  };

  const imageCache = new Map<string, string | null>();
  const loadImageUrl = async (rId: string): Promise<string | null> => {
    if (imageCache.has(rId)) return imageCache.get(rId) ?? null;
    const rel = relsMap[rId];
    if (!rel || rel.external) {
      imageCache.set(rId, null);
      return null;
    }
    const mime = mimeFromExt(rel.target);
    const file = getZipEntry(rel.target);
    if (!mime || !file) {
      imageCache.set(rId, null);
      return null;
    }
    const buf = await file.async('nodebuffer');
    const url = `data:${mime};base64,${buf.toString('base64')}`;
    imageCache.set(rId, url);
    return url;
  };

  const renderRun = async (
    runNode: XmlNode,
    paraStyle: StyleMeta | undefined,
  ): Promise<{ html: string; pageBreak: boolean }> => {
    const rPr = childOf(runNode, 'rPr');
    const boldOverride = parseBoolToggle(childOf(rPr, 'b'));
    const italicOverride = parseBoolToggle(childOf(rPr, 'i'));
    const uNode = childOf(rPr, 'u');
    const sNode = childOf(rPr, 'strike') ?? childOf(rPr, 'dstrike');
    const vertAlign = childOf(rPr, 'vertAlign')?.attrs['w:val'];
    const color = hexOrUndef(childOf(rPr, 'color')?.attrs['w:val']) ?? paraStyle?.color;
    const highlightName = childOf(rPr, 'highlight')?.attrs['w:val'];
    const shdFill = hexOrUndef(childOf(rPr, 'shd')?.attrs['w:fill']);
    const bgColor = (highlightName ? HIGHLIGHT_COLORS[highlightName] : undefined) ?? shdFill;
    const szRaw = Number(childOf(rPr, 'sz')?.attrs['w:val']);
    const fontSizePt = Number.isFinite(szRaw) && szRaw > 0 ? Math.round((szRaw / 2) * 10) / 10 : undefined;
    const rFonts = childOf(rPr, 'rFonts');
    const fontFamily = rFonts?.attrs['w:ascii'] ?? rFonts?.attrs['w:hAnsi'];

    const isBold = boldOverride !== undefined ? boldOverride : Boolean(paraStyle?.bold);
    const isItalic = italicOverride !== undefined ? italicOverride : Boolean(paraStyle?.italic);
    const isUnderline = Boolean(uNode && uNode.attrs['w:val'] !== 'none');
    const isStrike = Boolean(sNode && sNode.attrs['w:val'] !== '0' && sNode.attrs['w:val'] !== 'false');

    let pageBreak = false;
    let content = '';
    for (const ch of runNode.children) {
      const t = localTag(ch.tag);
      if (t === 't') {
        content += escapeHtml(ch.text);
      } else if (t === 'tab') {
        content += '&emsp;';
      } else if (t === 'br') {
        if (ch.attrs['w:type'] === 'page') pageBreak = true;
        else content += '<br/>';
      } else if (t === 'drawing') {
        const blip = findFirst(ch, 'blip');
        const embedId = blip?.attrs['r:embed'];
        if (embedId) {
          const url = await loadImageUrl(embedId);
          if (url) {
            const extNode = findFirst(ch, 'extent');
            const cx = Number(extNode?.attrs['cx']);
            const wPx =
              Number.isFinite(cx) && cx > 0
                ? Math.min(720, Math.max(40, Math.round(cx / 9525)))
                : undefined;
            content += `<img src="${url}"${wPx ? ` style="width:${wPx}px;height:auto;"` : ''} alt=""/>`;
          }
        }
      } else if (t === 'pict') {
        const vImg = findFirst(ch, 'imagedata');
        const relId = vImg?.attrs['r:id'] ?? vImg?.attrs['o:relid'];
        const blip = !relId ? findFirst(ch, 'blip') : undefined;
        const embedId = relId ?? blip?.attrs['r:embed'];
        if (embedId) {
          const url = await loadImageUrl(embedId);
          if (url) {
            content += `<img src="${url}" alt=""/>`;
          }
        }
      }
    }

    if (!content) return { html: '', pageBreak };

    const styles: string[] = [];
    if (color && (!paraStyle?.heading || color !== '#000000')) styles.push(`color:${color}`);
    if (fontSizePt && fontSizePt !== paraStyle?.fontSizePt) styles.push(`font-size:${fontSizePt}pt`);
    if (fontFamily && fontFamily !== paraStyle?.fontFamily) {
      styles.push(`font-family:'${escapeHtml(fontFamily)}'`);
    }

    let wrapped = content;
    if (styles.length > 0) wrapped = `<span style="${styles.join(';')}">${wrapped}</span>`;
    if (bgColor) wrapped = `<mark style="background-color:${bgColor}">${wrapped}</mark>`;
    if (isBold && !paraStyle?.heading) wrapped = `<strong>${wrapped}</strong>`;
    if (isItalic) wrapped = `<em>${wrapped}</em>`;
    if (isUnderline) wrapped = `<u>${wrapped}</u>`;
    if (isStrike) wrapped = `<s>${wrapped}</s>`;
    if (vertAlign === 'superscript') wrapped = `<sup>${wrapped}</sup>`;
    if (vertAlign === 'subscript') wrapped = `<sub>${wrapped}</sub>`;
    return { html: wrapped, pageBreak };
  };

  interface ParsedPara {
    tag: string;
    inner: string;
    align?: string | undefined;
    lineHeight?: string | undefined;
    listKind?: 'ul' | 'ol' | undefined;
    listLevel: number;
    indentPx: number;
    pageBreakBefore: boolean;
    hasInlinePageBreak: boolean;
  }

  const parseParagraph = async (pNode: XmlNode): Promise<ParsedPara> => {
    const pPr = childOf(pNode, 'pPr');
    const styleId = childOf(pPr, 'pStyle')?.attrs['w:val'];
    const pStyle = resolveStyle(styleId);

    const jcVal = childOf(pPr, 'jc')?.attrs['w:val'];
    const align =
      jcVal === 'both'
        ? 'justify'
        : jcVal === 'center' || jcVal === 'right' || jcVal === 'left'
          ? jcVal
          : pStyle?.align;

    const spacing = childOf(pPr, 'spacing');
    const lineRaw = Number(spacing?.attrs['w:line']);
    const lineRule = spacing?.attrs['w:lineRule'] ?? 'auto';
    let lineHeight: string | undefined;
    if (Number.isFinite(lineRaw) && lineRaw > 0 && lineRule === 'auto') {
      const mult = Math.max(1, Math.min(2.5, Math.round((lineRaw / 240) * 20) / 20));
      if (Math.abs(mult - 1.15) > 0.05) lineHeight = String(mult);
    }

    const indNode = childOf(pPr, 'ind');
    const leftTwip = Number(indNode?.attrs['w:left']);
    const indentPx =
      Number.isFinite(leftTwip) && leftTwip > 0 && !childOf(pPr, 'numPr')
        ? Math.min(160, Math.round(leftTwip / 15))
        : 0;

    const numPr = childOf(pPr, 'numPr');
    let listKind: 'ul' | 'ol' | undefined;
    let listLevel = 0;
    if (numPr) {
      const numId = childOf(numPr, 'numId')?.attrs['w:val'];
      const ilvl = Number(childOf(numPr, 'ilvl')?.attrs['w:val'] ?? 0);
      listLevel = Number.isFinite(ilvl) ? Math.max(0, Math.min(5, ilvl)) : 0;
      const absId = numId ? numToAbstract[numId] : undefined;
      listKind = absId ? (abstractFormats[absId] ?? 'ul') : 'ul';
    }

    const pageBreakBefore = Boolean(childOf(pPr, 'pageBreakBefore'));
    let hasInlinePageBreak = false;
    let inner = '';

    for (const ch of unwrapContainerNodes(pNode.children)) {
      const t = localTag(ch.tag);
      if (t === 'r') {
        const res = await renderRun(ch, pStyle);
        inner += res.html;
        if (res.pageBreak) hasInlinePageBreak = true;
      } else if (t === 'hyperlink') {
        const rId = ch.attrs['r:id'];
        const rel = rId ? relsMap[rId] : undefined;
        let linkInner = '';
        for (const hr of unwrapContainerNodes(ch.children)) {
          if (localTag(hr.tag) === 'r') {
            linkInner += (await renderRun(hr, pStyle)).html;
          }
        }
        if (rel?.external && /^https?:\/\//i.test(rel.target)) {
          inner += `<a href="${escapeHtml(rel.target)}">${linkInner}</a>`;
        } else {
          inner += linkInner;
        }
      }
    }

    const tag = pStyle?.heading ?? (pStyle?.quote ? 'blockquote' : 'p');
    return {
      tag,
      inner,
      align,
      lineHeight,
      listKind,
      listLevel,
      indentPx,
      pageBreakBefore,
      hasInlinePageBreak,
    };
  };

  const renderBlocks = async (rawNodes: XmlNode[]): Promise<string> => {
    const nodes = unwrapContainerNodes(rawNodes);
    const out: string[] = [];
    const listStack: Array<{ tag: 'ul' | 'ol'; liOpen: boolean }> = [];

    const closeListsTo = (depth: number): void => {
      while (listStack.length > depth) {
        const frame = listStack.pop()!;
        if (frame.liOpen) {
          out.push('</li>');
        }
        out.push(`</${frame.tag}>`);
      }
    };

    for (const node of nodes) {
      const t = localTag(node.tag);
      if (t === 'p') {
        const para = await parseParagraph(node);
        if (para.pageBreakBefore) {
          closeListsTo(0);
          out.push('<hr data-page-break="true"/>');
        }
        if (para.listKind) {
          const targetDepth = para.listLevel + 1;
          if (listStack.length > targetDepth) {
            closeListsTo(targetDepth);
          }
          const curTop = listStack[listStack.length - 1];
          if (listStack.length === targetDepth && curTop && curTop.tag !== para.listKind) {
            if (curTop.liOpen) out.push('</li>');
            out.push(`</${listStack.pop()!.tag}>`);
          }
          while (listStack.length < targetDepth) {
            const parent = listStack[listStack.length - 1];
            if (parent && !parent.liOpen) {
              out.push('<li>');
              parent.liOpen = true;
            }
            out.push(`<${para.listKind}>`);
            listStack.push({ tag: para.listKind, liOpen: false });
          }
          const active = listStack[listStack.length - 1]!;
          if (active.liOpen) out.push('</li>');
          out.push(`<li>${para.inner || ''}`);
          active.liOpen = true;
        } else {
          closeListsTo(0);
          const st: string[] = [];
          if (para.align) st.push(`text-align:${para.align}`);
          if (para.lineHeight) st.push(`line-height:${para.lineHeight}`);
          if (para.indentPx > 0) st.push(`padding-left:${para.indentPx}px`);
          const styleAttr = st.length > 0 ? ` style="${st.join(';')}"` : '';
          if (para.tag === 'blockquote') {
            out.push(`<blockquote><p${styleAttr}>${para.inner}</p></blockquote>`);
          } else {
            out.push(`<${para.tag}${styleAttr}>${para.inner}</${para.tag}>`);
          }
        }
        if (para.hasInlinePageBreak) {
          closeListsTo(0);
          out.push('<hr data-page-break="true"/>');
        }
      } else if (t === 'tbl') {
        closeListsTo(0);
        const trNodes = unwrapContainerNodes(childrenOf(node, 'tr'));

        // Pre-pass to compute exact rowspans for w:vMerge tables
        interface CellMeta {
          tc: XmlNode;
          colIdx: number;
          colspan: number;
          rowspan: number;
          skip: boolean;
        }
        const grid: CellMeta[][] = [];
        const activeVMerge = new Map<number, CellMeta>();

        for (let rIdx = 0; rIdx < trNodes.length; rIdx++) {
          const tr = trNodes[rIdx]!;
          const rowMetas: CellMeta[] = [];
          let colIdx = 0;
          for (const tc of unwrapContainerNodes(childrenOf(tr, 'tc'))) {
            const tcPr = childOf(tc, 'tcPr');
            const gsRaw = Number(childOf(tcPr, 'gridSpan')?.attrs['w:val']);
            const colspan = Number.isFinite(gsRaw) && gsRaw > 1 ? gsRaw : 1;
            const vMergeNode = childOf(tcPr, 'vMerge');
            const vMergeVal = vMergeNode ? (vMergeNode.attrs['w:val'] ?? 'continue') : null;

            if (vMergeVal === 'continue') {
              const owner = activeVMerge.get(colIdx);
              if (owner) {
                owner.rowspan += 1;
                rowMetas.push({ tc, colIdx, colspan, rowspan: 1, skip: true });
                colIdx += colspan;
                continue;
              }
            }

            const meta: CellMeta = { tc, colIdx, colspan, rowspan: 1, skip: false };
            if (vMergeVal === 'restart') {
              activeVMerge.set(colIdx, meta);
            } else {
              for (let k = 0; k < colspan; k++) activeVMerge.delete(colIdx + k);
            }
            rowMetas.push(meta);
            colIdx += colspan;
          }
          grid.push(rowMetas);
        }

        const rowsHtml: string[] = [];
        for (let rIdx = 0; rIdx < trNodes.length; rIdx++) {
          const tr = trNodes[rIdx]!;
          const isHeaderRow = rIdx === 0 && Boolean(childOf(childOf(tr, 'trPr'), 'tblHeader'));
          const cellsHtml: string[] = [];
          for (const meta of grid[rIdx] ?? []) {
            if (meta.skip) continue;
            const tcPr = childOf(meta.tc, 'tcPr');
            const colspanAttr = meta.colspan > 1 ? ` colspan="${meta.colspan}"` : '';
            const rowspanAttr = meta.rowspan > 1 ? ` rowspan="${meta.rowspan}"` : '';
            const bgHex = hexOrUndef(childOf(tcPr, 'shd')?.attrs['w:fill']);
            const bgAttr = bgHex && bgHex !== '#FFFFFF' ? ` style="background-color:${bgHex}"` : '';
            const cellTag = isHeaderRow ? 'th' : 'td';
            const cellBody = await renderBlocks(meta.tc.children);
            cellsHtml.push(
              `<${cellTag}${colspanAttr}${rowspanAttr}${bgAttr}>${cellBody || '<p></p>'}</${cellTag}>`,
            );
          }
          rowsHtml.push(`<tr>${cellsHtml.join('')}</tr>`);
        }
        out.push(`<table><tbody>${rowsHtml.join('')}</tbody></table>`);
      }
    }
    closeListsTo(0);
    return out.join('');
  };

  const html = await renderBlocks(body.children);
  return { html: html.trim() ? html : '<p></p>', warnings: [] };
}
