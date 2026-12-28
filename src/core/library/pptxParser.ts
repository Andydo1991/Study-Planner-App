import type JSZip from 'jszip';
import type {
  CellAlign,
  SlideElement,
  SlideModel,
  SlideParagraph,
  SlidesDeckModel,
  SlideTextRun,
} from '../../shared/types/library';

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

interface EmuBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface GroupTransform {
  // Maps child coordinate c -> parentOffset + (c - chOffset) * scale
  offsetX: number;
  offsetY: number;
  chOffsetX: number;
  chOffsetY: number;
  scaleX: number;
  scaleY: number;
}

interface PlaceholderStyle {
  box?: EmuBox | undefined;
  fontSize?: number | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  color?: string | undefined;
  align?: CellAlign | undefined;
  valign?: 'top' | 'middle' | 'bottom' | undefined;
  bg?: string | undefined;
  bgGradient?: string | undefined;
  borderColor?: string | undefined;
  borderWidth?: number | undefined;
  levels?: Record<number, Partial<PlaceholderStyle>> | undefined;
}

interface PartContext {
  path: string;
  rels: Record<string, { type: string; target: string }>;
}

const DEFAULT_EMU_W = 12192000; // 13.333 in (16:9 widescreen, 960pt)
const DEFAULT_EMU_H = 6858000; // 7.5 in (540pt)
const EMU_PER_PT = 12700;
const DEFAULT_INSET_X_EMU = 91440; // OOXML default lIns/rIns (0.1 in ≈ 7.2pt)
const DEFAULT_INSET_Y_EMU = 45720; // OOXML default tIns/bIns (0.05 in ≈ 3.6pt)

function buildZipLookup(zip: JSZip): Map<string, string> {
  const map = new Map<string, string>();
  for (const key of Object.keys(zip.files)) {
    map.set(key.toLowerCase(), key);
  }
  return map;
}

function getZipFile(zip: JSZip, path: string, lookup?: Map<string, string>) {
  const direct = zip.file(path);
  if (direct) return direct;
  const resolved = lookup?.get(path.toLowerCase());
  return resolved ? zip.file(resolved) : null;
}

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

    const node: XmlNode = {
      tag,
      attrs: parseAttributes(attrStr),
      children: [],
      text: '',
    };
    top.children.push(node);
    if (!isSelfClosing) {
      stack.push(node);
    }
  }
  return root;
}

function localTag(tag: string): string {
  const idx = tag.indexOf(':');
  return idx >= 0 ? tag.slice(idx + 1) : tag;
}

function tagMatches(nodeTag: string, target: string): boolean {
  if (nodeTag === target) return true;
  if (!target.includes(':')) return localTag(nodeTag) === target;
  return localTag(nodeTag) === localTag(target);
}

function childOf(node: XmlNode | undefined, tag: string): XmlNode | undefined {
  if (!node) return undefined;
  return node.children.find((c) => tagMatches(c.tag, tag));
}

function childrenOf(node: XmlNode | undefined, tag: string): XmlNode[] {
  if (!node) return [];
  return node.children.filter((c) => tagMatches(c.tag, tag));
}

function findFirst(node: XmlNode | undefined, tag: string): XmlNode | undefined {
  if (!node) return undefined;
  for (const child of node.children) {
    if (tagMatches(child.tag, tag)) return child;
    const nested = findFirst(child, tag);
    if (nested) return nested;
  }
  return undefined;
}

function findAll(node: XmlNode | undefined, tag: string, out: XmlNode[] = []): XmlNode[] {
  if (!node) return out;
  for (const child of node.children) {
    if (tagMatches(child.tag, tag)) out.push(child);
    findAll(child, tag, out);
  }
  return out;
}

function normalizeZipPath(baseDir: string, target: string): string {
  if (target.startsWith('/')) {
    return target.replace(/^\/+/, '');
  }
  const parts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const seg of target.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      parts.pop();
    } else {
      parts.push(seg);
    }
  }
  return parts.join('/');
}

function relsPathFor(partPath: string): string {
  const slash = partPath.lastIndexOf('/');
  if (slash < 0) return `_rels/${partPath}.rels`;
  const dir = partPath.slice(0, slash);
  const file = partPath.slice(slash + 1);
  return `${dir}/_rels/${file}.rels`;
}

async function readXml(zip: JSZip, path: string, lookup?: Map<string, string>): Promise<XmlNode | null> {
  const entry = getZipFile(zip, path, lookup);
  if (!entry) return null;
  const text = await entry.async('string');
  return parseXml(text);
}

async function readRels(
  zip: JSZip,
  partPath: string,
  lookup?: Map<string, string>,
): Promise<Record<string, { type: string; target: string }>> {
  const relsXml = await readXml(zip, relsPathFor(partPath), lookup);
  const map: Record<string, { type: string; target: string }> = {};
  if (!relsXml) return map;
  const slash = partPath.lastIndexOf('/');
  const baseDir = slash >= 0 ? partPath.slice(0, slash) : '';

  for (const rel of findAll(relsXml, 'Relationship')) {
    const id = rel.attrs['Id'];
    const target = rel.attrs['Target'];
    const type = rel.attrs['Type'] ?? '';
    const targetMode = rel.attrs['TargetMode'] ?? '';
    if (!id || !target || targetMode.toLowerCase() === 'external') continue;
    map[id] = {
      type,
      target: normalizeZipPath(baseDir, target),
    };
  }
  return map;
}

/* ============================ COLOR HELPERS ============================ */

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, '');
  return [
    Number.parseInt(clean.slice(0, 2), 16) || 0,
    Number.parseInt(clean.slice(2, 4), 16) || 0,
    Number.parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = clampByte(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    clampByte(hue2rgb(p, q, h + 1 / 3) * 255),
    clampByte(hue2rgb(p, q, h) * 255),
    clampByte(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function applyColorModifiers(baseHex: string, colorNode: XmlNode): string | undefined {
  const alphaNode = childOf(colorNode, 'a:alpha');
  if (alphaNode) {
    const alphaVal = Number(alphaNode.attrs['val']);
    if (Number.isFinite(alphaVal) && alphaVal <= 5000) {
      return undefined; // essentially transparent
    }
  }

  let [r, g, b] = hexToRgb(baseHex);
  const lumMod = childOf(colorNode, 'a:lumMod');
  const lumOff = childOf(colorNode, 'a:lumOff');
  if (lumMod || lumOff) {
    const [h, s, l] = rgbToHsl(r, g, b);
    const mod = lumMod ? Number(lumMod.attrs['val']) / 100000 : 1;
    const off = lumOff ? Number(lumOff.attrs['val']) / 100000 : 0;
    const nextL = Math.max(0, Math.min(1, l * (Number.isFinite(mod) ? mod : 1) + (Number.isFinite(off) ? off : 0)));
    [r, g, b] = hslToRgb(h, s, nextL);
  }

  const tint = childOf(colorNode, 'a:tint');
  if (tint) {
    const f = Number(tint.attrs['val']) / 100000;
    if (Number.isFinite(f)) {
      r = r * f + 255 * (1 - f);
      g = g * f + 255 * (1 - f);
      b = b * f + 255 * (1 - f);
    }
  }

  const shade = childOf(colorNode, 'a:shade');
  if (shade) {
    const f = Number(shade.attrs['val']) / 100000;
    if (Number.isFinite(f)) {
      r = r * f;
      g = g * f;
      b = b * f;
    }
  }

  return rgbToHex(r, g, b);
}

function resolveColorNode(
  container: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): string | undefined {
  if (!container) return undefined;
  const srgb = childOf(container, 'a:srgbClr') ?? (tagMatches(container.tag, 'a:srgbClr') ? container : undefined);
  if (srgb && /^[0-9A-Fa-f]{6}$/.test(srgb.attrs['val'] ?? '')) {
    return applyColorModifiers(`#${srgb.attrs['val']!.toUpperCase()}`, srgb);
  }

  const sysClr = childOf(container, 'a:sysClr') ?? (tagMatches(container.tag, 'a:sysClr') ? container : undefined);
  if (sysClr) {
    const last = sysClr.attrs['lastClr'];
    const val = sysClr.attrs['val'];
    const raw = /^[0-9A-Fa-f]{6}$/.test(last ?? '')
      ? `#${last!.toUpperCase()}`
      : val === 'window'
        ? '#FFFFFF'
        : '#1E1B16';
    return applyColorModifiers(raw, sysClr);
  }

  const scheme = childOf(container, 'a:schemeClr') ?? (tagMatches(container.tag, 'a:schemeClr') ? container : undefined);
  if (scheme) {
    const rawName = scheme.attrs['val'] ?? '';
    const mappedName = clrMap[rawName] ?? rawName;
    const base = themeColors[mappedName] ?? themeColors[rawName];
    if (base) {
      return applyColorModifiers(base, scheme);
    }
  }
  return undefined;
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.45;
}

/* ============================ GEOMETRY & PARSING ============================ */

function parseXfrmBox(spPr: XmlNode | undefined): EmuBox | undefined {
  const xfrm = childOf(spPr, 'a:xfrm') ?? childOf(spPr, 'p:xfrm');
  if (!xfrm) return undefined;
  const off = childOf(xfrm, 'a:off');
  const ext = childOf(xfrm, 'a:ext');
  if (!off || !ext) return undefined;
  const x = Number(off.attrs['x']);
  const y = Number(off.attrs['y']);
  const w = Number(ext.attrs['cx']);
  const h = Number(ext.attrs['cy']);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return undefined;
  return { x, y, w, h };
}

function composeGroupTransform(parent: GroupTransform, grpXfrm: XmlNode | undefined): GroupTransform {
  if (!grpXfrm) return parent;
  const off = childOf(grpXfrm, 'a:off');
  const ext = childOf(grpXfrm, 'a:ext');
  const chOff = childOf(grpXfrm, 'a:chOff');
  const chExt = childOf(grpXfrm, 'a:chExt');
  if (!off || !ext || !chOff || !chExt) return parent;

  const ox = Number(off.attrs['x']);
  const oy = Number(off.attrs['y']);
  const cx = Number(ext.attrs['cx']);
  const cy = Number(ext.attrs['cy']);
  const cox = Number(chOff.attrs['x']);
  const coy = Number(chOff.attrs['y']);
  const ccx = Number(chExt.attrs['cx']);
  const ccy = Number(chExt.attrs['cy']);
  if (![ox, oy, cx, cy, cox, coy, ccx, ccy].every(Number.isFinite) || ccx <= 0 || ccy <= 0) {
    return parent;
  }

  const localScaleX = cx / ccx;
  const localScaleY = cy / ccy;
  const mappedOffX = parent.offsetX + (ox - parent.chOffsetX) * parent.scaleX;
  const mappedOffY = parent.offsetY + (oy - parent.chOffsetY) * parent.scaleY;

  return {
    offsetX: mappedOffX,
    offsetY: mappedOffY,
    chOffsetX: cox,
    chOffsetY: coy,
    scaleX: parent.scaleX * localScaleX,
    scaleY: parent.scaleY * localScaleY,
  };
}

function applyGroupToBox(box: EmuBox, gt: GroupTransform): EmuBox {
  return {
    x: gt.offsetX + (box.x - gt.chOffsetX) * gt.scaleX,
    y: gt.offsetY + (box.y - gt.chOffsetY) * gt.scaleY,
    w: box.w * gt.scaleX,
    h: box.h * gt.scaleY,
  };
}

function emuBoxToPct(box: EmuBox, slideW: number, slideH: number): { x: number; y: number; w: number; h: number } {
  const x = Math.max(-50, Math.min(145, Math.round((box.x / slideW) * 1000) / 10));
  const y = Math.max(-50, Math.min(145, Math.round((box.y / slideH) * 1000) / 10));
  const w = Math.max(0.5, Math.min(150, Math.round((box.w / slideW) * 1000) / 10));
  const h = Math.max(0.5, Math.min(150, Math.round((box.h / slideH) * 1000) / 10));
  return { x, y, w, h };
}

function mapAlign(algn: string | undefined): CellAlign | undefined {
  if (algn === 'ctr') return 'center';
  if (algn === 'r') return 'right';
  if (algn === 'l' || algn === 'just') return 'left';
  return undefined;
}

function mapAnchor(anchor: string | undefined): 'top' | 'middle' | 'bottom' | undefined {
  if (anchor === 't') return 'top';
  if (anchor === 'ctr') return 'middle';
  if (anchor === 'b') return 'bottom';
  return undefined;
}

function extractSingleParaStyle(
  pPr: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): Partial<PlaceholderStyle> {
  if (!pPr) return {};
  const defRPr = childOf(pPr, 'a:defRPr');
  const sz = defRPr ? Number(defRPr.attrs['sz']) : NaN;
  const color = resolveColorNode(childOf(defRPr, 'a:solidFill'), themeColors, clrMap);
  const align = mapAlign(pPr.attrs['algn']);
  return {
    ...(Number.isFinite(sz) && sz > 0 ? { fontSize: Math.round(sz / 100) } : {}),
    ...(defRPr?.attrs['b'] === '1' ? { bold: true } : defRPr?.attrs['b'] === '0' ? { bold: false } : {}),
    ...(defRPr?.attrs['i'] === '1' ? { italic: true } : defRPr?.attrs['i'] === '0' ? { italic: false } : {}),
    ...(color ? { color } : {}),
    ...(align ? { align } : {}),
  };
}

function extractLevelStylesMap(
  lstStyle: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): Record<number, Partial<PlaceholderStyle>> {
  const levels: Record<number, Partial<PlaceholderStyle>> = {};
  if (!lstStyle) return levels;
  const def = extractSingleParaStyle(childOf(lstStyle, 'a:defPPr'), themeColors, clrMap);
  for (let i = 1; i <= 9; i++) {
    const lvlNode = childOf(lstStyle, `a:lvl${i}pPr`);
    if (lvlNode) {
      levels[i - 1] = { ...def, ...extractSingleParaStyle(lvlNode, themeColors, clrMap) };
    } else if (Object.keys(def).length > 0 && i === 1) {
      levels[0] = def;
    }
  }
  if (!levels[0] && Object.keys(def).length > 0) levels[0] = def;
  return levels;
}

function extractLevelStyle(
  lstStyle: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): Partial<PlaceholderStyle> {
  if (!lstStyle) return {};
  const map = extractLevelStylesMap(lstStyle, themeColors, clrMap);
  return map[0] ?? {};
}

function extractGradientCss(
  gradNode: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): { firstColor?: string | undefined; css?: string | undefined } {
  if (!gradNode) return {};
  const gsLst = childOf(gradNode, 'a:gsLst');
  const stops: Array<{ pos: number; color: string }> = [];
  for (const gs of childrenOf(gsLst, 'a:gs')) {
    const col = resolveColorNode(gs, themeColors, clrMap);
    if (!col) continue;
    const rawPos = Number(gs.attrs['pos'] ?? 0);
    const pos = Number.isFinite(rawPos) ? Math.max(0, Math.min(100, Math.round(rawPos / 1000))) : 0;
    stops.push({ pos, color: col });
  }
  if (stops.length === 0) return {};
  stops.sort((a, b) => a.pos - b.pos);
  const firstColor = stops[0]!.color;
  if (stops.length < 2) return { firstColor };
  const lin = childOf(gradNode, 'a:lin');
  const rawAng = Number(lin?.attrs['ang'] ?? 0);
  // OOXML linear gradient angle is clockwise from left-to-right (0 = 90deg CSS)
  const cssDeg = Number.isFinite(rawAng) ? Math.round((rawAng / 60000 + 90) % 360) : 180;
  const stopsCss = stops.map((s) => `${s.color} ${s.pos}%`).join(', ');
  return { firstColor, css: `linear-gradient(${cssDeg}deg, ${stopsCss})` };
}

function extractFillAndBorder(
  spPr: XmlNode | undefined,
  styleNode: XmlNode | undefined,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): {
  bg?: string | undefined;
  bgGradient?: string | undefined;
  borderColor?: string | undefined;
  borderWidth?: number | undefined;
} {
  let bg: string | undefined;
  let bgGradient: string | undefined;
  const hasNoFill = Boolean(childOf(spPr, 'a:noFill'));
  if (!hasNoFill) {
    const solid = childOf(spPr, 'a:solidFill');
    if (solid) {
      bg = resolveColorNode(solid, themeColors, clrMap);
    } else {
      const grad = childOf(spPr, 'a:gradFill');
      if (grad) {
        const gRes = extractGradientCss(grad, themeColors, clrMap);
        bg = gRes.firstColor;
        bgGradient = gRes.css;
      } else {
        const fillRef = childOf(styleNode, 'a:fillRef');
        if (fillRef && Number(fillRef.attrs['idx']) > 0) {
          bg = resolveColorNode(fillRef, themeColors, clrMap);
        }
      }
    }
  }

  let borderColor: string | undefined;
  let borderWidth: number | undefined;
  const ln = childOf(spPr, 'a:ln');
  if (ln && !childOf(ln, 'a:noFill')) {
    borderColor = resolveColorNode(childOf(ln, 'a:solidFill'), themeColors, clrMap);
    const wEmu = Number(ln.attrs['w']);
    if (borderColor) {
      borderWidth = Number.isFinite(wEmu) && wEmu > 0 ? Math.max(1, Math.min(6, Math.round(wEmu / EMU_PER_PT))) : 1;
    }
  }
  return {
    ...(bg ? { bg } : {}),
    ...(bgGradient ? { bgGradient } : {}),
    ...(borderColor ? { borderColor, ...(borderWidth !== undefined ? { borderWidth } : {}) } : {}),
  };
}

function collectPlaceholderMap(
  rootXml: XmlNode | null,
  themeColors: Record<string, string>,
  clrMap: Record<string, string>,
): Record<string, PlaceholderStyle> {
  const out: Record<string, PlaceholderStyle> = {};
  if (!rootXml) return out;
  const spTree = findFirst(rootXml, 'p:spTree');
  for (const sp of childrenOf(spTree, 'p:sp')) {
    const nvPr = findFirst(childOf(sp, 'p:nvSpPr'), 'p:nvPr');
    const ph = childOf(nvPr, 'p:ph');
    if (!ph) continue;
    const phType = ph.attrs['type'] ?? '';
    const phIdx = ph.attrs['idx'] ?? '';
    const spPr = childOf(sp, 'p:spPr');
    const txBody = childOf(sp, 'p:txBody');
    const bodyPr = childOf(txBody, 'a:bodyPr');
    const lstStyle = childOf(txBody, 'a:lstStyle');
    const levels = extractLevelStylesMap(lstStyle, themeColors, clrMap);
    const lvlStyle = levels[0] ?? {};
    const fillBorder = extractFillAndBorder(spPr, childOf(sp, 'p:style'), themeColors, clrMap);

    const style: PlaceholderStyle = {
      box: parseXfrmBox(spPr),
      ...lvlStyle,
      ...(Object.keys(levels).length > 0 ? { levels } : {}),
      ...(mapAnchor(bodyPr?.attrs['anchor']) ? { valign: mapAnchor(bodyPr?.attrs['anchor']) } : {}),
      ...fillBorder,
    };

    if (phType && phIdx) out[`${phType}:${phIdx}`] = style;
    if (phType && !out[`type:${phType}`]) out[`type:${phType}`] = style;
    if (phIdx && !out[`idx:${phIdx}`]) out[`idx:${phIdx}`] = style;
  }
  return out;
}

function lookupPlaceholder(
  map: Record<string, PlaceholderStyle>,
  phType: string,
  phIdx: string,
): PlaceholderStyle | undefined {
  if (phType && phIdx && map[`${phType}:${phIdx}`]) return map[`${phType}:${phIdx}`];
  if (phType && map[`type:${phType}`]) return map[`type:${phType}`];
  if (phIdx && map[`idx:${phIdx}`]) return map[`idx:${phIdx}`];
  return undefined;
}

function defaultPlaceholderProps(phType: string): Partial<PlaceholderStyle> {
  if (phType === 'ctrTitle' || phType === 'title') {
    return { fontSize: 32, bold: true, align: phType === 'ctrTitle' ? 'center' : 'left' };
  }
  if (phType === 'subTitle') {
    return { fontSize: 20, align: 'center' };
  }
  if (phType === 'dt' || phType === 'ftr' || phType === 'sldNum') {
    return { fontSize: 11 };
  }
  return { fontSize: 18 };
}

async function resolveThemeColors(
  zip: JSZip,
  themePath: string | undefined,
  lookup?: Map<string, string>,
): Promise<Record<string, string>> {
  const defaults: Record<string, string> = {
    dk1: '#1E1B16',
    lt1: '#FFFFFF',
    dk2: '#3B3630',
    lt2: '#F5F2EB',
    accent1: '#4F46E5',
    accent2: '#059669',
    accent3: '#D97706',
    accent4: '#DC2626',
    accent5: '#0284C7',
    accent6: '#7C3AED',
    hlink: '#2563EB',
    folHlink: '#7C3AED',
  };
  const candidates = themePath
    ? [themePath]
    : Object.keys(zip.files).filter((p) => /^ppt\/theme\/theme\d*\.xml$/i.test(p)).sort();
  if (candidates.length === 0) return defaults;

  const xml = await readXml(zip, candidates[0]!, lookup);
  const clrScheme = findFirst(xml ?? undefined, 'a:clrScheme');
  if (!clrScheme) return defaults;

  for (const child of clrScheme.children) {
    const name = localTag(child.tag);
    const srgb = childOf(child, 'a:srgbClr');
    const sys = childOf(child, 'a:sysClr');
    if (srgb && /^[0-9A-Fa-f]{6}$/.test(srgb.attrs['val'] ?? '')) {
      defaults[name] = `#${srgb.attrs['val']!.toUpperCase()}`;
    } else if (sys && /^[0-9A-Fa-f]{6}$/.test(sys.attrs['lastClr'] ?? '')) {
      defaults[name] = `#${sys.attrs['lastClr']!.toUpperCase()}`;
    }
  }
  return defaults;
}

function parseClrMap(masterXml: XmlNode | null): Record<string, string> {
  const map: Record<string, string> = {
    bg1: 'lt1',
    tx1: 'dk1',
    bg2: 'lt2',
    tx2: 'dk2',
  };
  const clrMapNode = findFirst(masterXml ?? undefined, 'p:clrMap');
  if (!clrMapNode) return map;
  for (const [k, v] of Object.entries(clrMapNode.attrs)) {
    map[k] = v;
  }
  return map;
}

function mimeForImagePath(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg' || ext === 'jfif') return 'image/jpeg';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  if (ext === 'svg') return 'image/svg+xml';
  return null;
}

function normalizeBulletChar(raw: string): string {
  if (!raw) return '•';
  const cp = raw.codePointAt(0) ?? 0;
  // Private Use Area glyphs from Symbol/Wingdings fonts don't exist in system sans fonts
  if (cp >= 0xe000 && cp <= 0xf8ff) return '•';
  if (cp < 0x20 || raw.trim() === '') return '•';
  return raw;
}

export async function parseExternalPptx(zip: JSZip): Promise<SlidesDeckModel> {
  const zipLookup = buildZipLookup(zip);
  const imageCache = new Map<string, string | null>();
  const loadImageDataUrl = async (mediaPath: string): Promise<string | null> => {
    const cacheKey = mediaPath.toLowerCase();
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey) ?? null;
    const mime = mimeForImagePath(mediaPath);
    const file = getZipFile(zip, mediaPath, zipLookup);
    if (!mime || !file) {
      imageCache.set(cacheKey, null);
      return null;
    }
    const buf = await file.async('nodebuffer');
    const url = `data:${mime};base64,${buf.toString('base64')}`;
    imageCache.set(cacheKey, url);
    return url;
  };

  // 1. Read presentation.xml for true slide dimensions & ordered slide list
  const presPath = 'ppt/presentation.xml';
  const presXml = await readXml(zip, presPath, zipLookup);
  const presRels = await readRels(zip, presPath, zipLookup);
  const presDefaultTextStyleNode = findFirst(presXml ?? undefined, 'p:defaultTextStyle');

  const sldSz = findFirst(presXml ?? undefined, 'p:sldSz');
  const cxRaw = Number(sldSz?.attrs['cx']);
  const cyRaw = Number(sldSz?.attrs['cy']);
  const emuW = Number.isFinite(cxRaw) && cxRaw > 0 ? cxRaw : DEFAULT_EMU_W;
  const emuH = Number.isFinite(cyRaw) && cyRaw > 0 ? cyRaw : DEFAULT_EMU_H;
  const slideWidth = Math.round((emuW / EMU_PER_PT) * 10) / 10;
  const slideHeight = Math.round((emuH / EMU_PER_PT) * 10) / 10;

  const orderedSlidePaths: string[] = [];
  const sldIdLst = findFirst(presXml ?? undefined, 'p:sldIdLst');
  for (const sldId of childrenOf(sldIdLst, 'p:sldId')) {
    const rId = sldId.attrs['r:id'] ?? sldId.attrs['id'];
    const rel = rId ? presRels[rId] : undefined;
    if (rel?.target && getZipFile(zip, rel.target, zipLookup)) {
      orderedSlidePaths.push(rel.target);
    }
  }
  if (orderedSlidePaths.length === 0) {
    const fallback = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = Number(/slide(\d+)\.xml/i.exec(a)?.[1] ?? 0);
        const nb = Number(/slide(\d+)\.xml/i.exec(b)?.[1] ?? 0);
        return na - nb;
      });
    orderedSlidePaths.push(...fallback);
  }

  // Caches for layouts, masters, themes
  const layoutCache = new Map<
    string,
    {
      xml: XmlNode | null;
      rels: Record<string, { type: string; target: string }>;
      masterPath?: string;
    }
  >();
  const masterCache = new Map<
    string,
    {
      xml: XmlNode | null;
      rels: Record<string, { type: string; target: string }>;
      clrMap: Record<string, string>;
      themeColors: Record<string, string>;
      placeholders: Record<string, PlaceholderStyle>;
      txStyles: {
        title: Partial<PlaceholderStyle>;
        body: Partial<PlaceholderStyle>;
        other: Partial<PlaceholderStyle>;
      };
    }
  >();
  const layoutPlaceholdersCache = new Map<string, Record<string, PlaceholderStyle>>();

  const getMaster = async (masterPath: string) => {
    if (masterCache.has(masterPath)) return masterCache.get(masterPath)!;
    const xml = await readXml(zip, masterPath, zipLookup);
    const rels = await readRels(zip, masterPath, zipLookup);
    const themeRel = Object.values(rels).find((r) => r.type.endsWith('/theme'));
    const themeColors = await resolveThemeColors(zip, themeRel?.target, zipLookup);
    const clrMap = parseClrMap(xml);
    const placeholders = collectPlaceholderMap(xml, themeColors, clrMap);
    const txStylesNode = findFirst(xml ?? undefined, 'p:txStyles');
    const txStyles = {
      title: extractLevelStyle(childOf(txStylesNode, 'p:titleStyle'), themeColors, clrMap),
      body: extractLevelStyle(childOf(txStylesNode, 'p:bodyStyle'), themeColors, clrMap),
      other: extractLevelStyle(childOf(txStylesNode, 'p:otherStyle'), themeColors, clrMap),
    };
    const entry = { xml, rels, clrMap, themeColors, placeholders, txStyles };
    masterCache.set(masterPath, entry);
    return entry;
  };

  const getLayout = async (layoutPath: string) => {
    if (layoutCache.has(layoutPath)) return layoutCache.get(layoutPath)!;
    const xml = await readXml(zip, layoutPath, zipLookup);
    const rels = await readRels(zip, layoutPath, zipLookup);
    const masterRel = Object.values(rels).find((r) => r.type.endsWith('/slideMaster'));
    const entry = {
      xml,
      rels,
      ...(masterRel?.target ? { masterPath: masterRel.target } : {}),
    };
    layoutCache.set(layoutPath, entry);
    return entry;
  };

  const resolveBackgroundFromNode = async (
    cSld: XmlNode | undefined,
    part: PartContext,
    themeColors: Record<string, string>,
    clrMap: Record<string, string>,
  ): Promise<{ bg?: string; bgImage?: string } | null> => {
    const bgNode = childOf(cSld, 'p:bg');
    if (!bgNode) return null;
    const bgPr = childOf(bgNode, 'p:bgPr');
    if (bgPr) {
      const blipFill = childOf(bgPr, 'a:blipFill');
      const blip = childOf(blipFill, 'a:blip');
      const embed = blip?.attrs['r:embed'];
      if (embed && part.rels[embed]) {
        const bgImage = await loadImageDataUrl(part.rels[embed]!.target);
        if (bgImage) return { bg: '#FFFFFF', bgImage };
      }
      const solid = childOf(bgPr, 'a:solidFill');
      if (solid) {
        const hex = resolveColorNode(solid, themeColors, clrMap);
        if (hex) return { bg: hex };
      }
      const grad = childOf(bgPr, 'a:gradFill');
      const gs = findFirst(grad, 'a:gs');
      if (gs) {
        const hex = resolveColorNode(gs, themeColors, clrMap);
        if (hex) return { bg: hex };
      }
    }
    const bgRef = childOf(bgNode, 'p:bgRef');
    if (bgRef) {
      const hex = resolveColorNode(bgRef, themeColors, clrMap);
      if (hex) return { bg: hex };
    }
    return null;
  };

  const identityGroup: GroupTransform = {
    offsetX: 0,
    offsetY: 0,
    chOffsetX: 0,
    chOffsetY: 0,
    scaleX: 1,
    scaleY: 1,
  };

  const slides: SlideModel[] = [];

  for (let idx = 0; idx < orderedSlidePaths.length; idx++) {
    const slidePath = orderedSlidePaths[idx]!;
    const slideXml = await readXml(zip, slidePath, zipLookup);
    if (!slideXml) continue;
    const slideRels = await readRels(zip, slidePath, zipLookup);
    const layoutRel = Object.values(slideRels).find((r) => r.type.endsWith('/slideLayout'));
    const layout = layoutRel ? await getLayout(layoutRel.target) : null;
    const master = layout?.masterPath
      ? await getMaster(layout.masterPath)
      : await getMaster('ppt/slideMasters/slideMaster1.xml');

    const themeColors = master.themeColors;
    const clrMap = master.clrMap;
    const presDefaultLevels = extractLevelStylesMap(presDefaultTextStyleNode, themeColors, clrMap);

    let layoutPlaceholders: Record<string, PlaceholderStyle> = {};
    if (layoutRel && layout) {
      if (!layoutPlaceholdersCache.has(layoutRel.target)) {
        layoutPlaceholdersCache.set(
          layoutRel.target,
          collectPlaceholderMap(layout.xml, themeColors, clrMap),
        );
      }
      layoutPlaceholders = layoutPlaceholdersCache.get(layoutRel.target)!;
    }

    const slideCSld = findFirst(slideXml, 'p:cSld');
    const layoutCSld = findFirst(layout?.xml ?? undefined, 'p:cSld');
    const masterCSld = findFirst(master.xml ?? undefined, 'p:cSld');

    const bgResolved =
      (await resolveBackgroundFromNode(
        slideCSld,
        { path: slidePath, rels: slideRels },
        themeColors,
        clrMap,
      )) ??
      (layout && layoutRel
        ? await resolveBackgroundFromNode(
            layoutCSld,
            { path: layoutRel.target, rels: layout.rels },
            themeColors,
            clrMap,
          )
        : null) ??
      (master.xml && layout?.masterPath
        ? await resolveBackgroundFromNode(
            masterCSld,
            { path: layout.masterPath, rels: master.rels },
            themeColors,
            clrMap,
          )
        : null);

    const slideBg = bgResolved?.bg ?? '#FFFFFF';
    const backgroundImageDataUrl = bgResolved?.bgImage;
    const elements: SlideElement[] = [];
    let elSeq = 0;
    let fallbackMaxBottom = 8;

    const recordElement = (el: SlideElement): void => {
      elements.push(el);
      const bottom = el.y + el.h;
      if (bottom > fallbackMaxBottom && bottom <= 98) {
        fallbackMaxBottom = bottom;
      }
    };

    const walkShapeTree = async (
      container: XmlNode | undefined,
      gt: GroupTransform,
      options?: { partRels?: Record<string, { type: string; target: string }>; skipPlaceholders?: boolean },
    ): Promise<void> => {
      if (!container) return;
      const activeRels = options?.partRels ?? slideRels;
      const skipPlaceholders = Boolean(options?.skipPlaceholders);
      for (const child of container.children) {
        const tag = localTag(child.tag);

        if (tag === 'AlternateContent') {
          const branch = childOf(child, 'mc:Fallback') ?? childOf(child, 'mc:Choice');
          if (branch) await walkShapeTree(branch, gt, options);
          continue;
        }

        if (tag === 'grpSp') {
          const grpSpPr = childOf(child, 'p:grpSpPr');
          const nextGt = composeGroupTransform(gt, childOf(grpSpPr, 'a:xfrm'));
          await walkShapeTree(child, nextGt, options);
          continue;
        }

        if (tag === 'pic') {
          const spPr = childOf(child, 'p:spPr');
          const rawBox = parseXfrmBox(spPr);
          if (!rawBox) continue;
          const blipFill = childOf(child, 'p:blipFill');
          const blip = childOf(blipFill, 'a:blip');
          const embedId = blip?.attrs['r:embed'];
          const rel = embedId ? activeRels[embedId] : undefined;
          if (!rel) continue;
          const dataUrl = await loadImageDataUrl(rel.target);
          if (!dataUrl) continue;
          const mapped = emuBoxToPct(applyGroupToBox(rawBox, gt), emuW, emuH);
          const xfrmNode = childOf(spPr, 'a:xfrm');
          const xfrmRot = Number(xfrmNode?.attrs['rot']);
          const rotation = Number.isFinite(xfrmRot) && xfrmRot !== 0 ? Math.round(xfrmRot / 60000) : undefined;
          const flipH = xfrmNode?.attrs['flipH'] === '1';
          const flipV = xfrmNode?.attrs['flipV'] === '1';
          recordElement({
            id: `el-${idx + 1}-${elSeq++}`,
            type: 'image',
            ...mapped,
            ...(rotation ? { rotation } : {}),
            ...(flipH ? { flipH: true } : {}),
            ...(flipV ? { flipV: true } : {}),
            imageDataUrl: dataUrl,
          });
          continue;
        }

        if (tag === 'cxnSp') {
          const spPr = childOf(child, 'p:spPr');
          const rawBox = parseXfrmBox(spPr);
          if (!rawBox) continue;
          const ln = childOf(spPr, 'a:ln');
          const stroke = resolveColorNode(childOf(ln, 'a:solidFill'), themeColors, clrMap) ?? '#64748B';
          const wEmu = Number(ln?.attrs['w']);
          const borderWidth = Number.isFinite(wEmu) && wEmu > 0 ? Math.max(1, Math.min(6, Math.round(wEmu / EMU_PER_PT))) : 2;
          const mapped = emuBoxToPct(applyGroupToBox(rawBox, gt), emuW, emuH);
          recordElement({
            id: `el-${idx + 1}-${elSeq++}`,
            type: 'line',
            ...mapped,
            h: Math.max(0.4, mapped.h),
            borderColor: stroke,
            borderWidth,
          });
          continue;
        }

        if (tag === 'graphicFrame') {
          if (skipPlaceholders) continue;
          const rawBox = parseXfrmBox(child);
          const tbl = findFirst(child, 'a:tbl');
          if (!rawBox || !tbl) continue;
          const tableRows: string[][] = [];
          const cellBgs: Record<string, string> = {};
          const trNodes = childrenOf(tbl, 'a:tr');
          for (let rIdx = 0; rIdx < trNodes.length; rIdx++) {
            const tr = trNodes[rIdx]!;
            const cellsText: string[] = [];
            const tcNodes = childrenOf(tr, 'a:tc');
            for (let cIdx = 0; cIdx < tcNodes.length; cIdx++) {
              const tc = tcNodes[cIdx]!;
              const tcPr = childOf(tc, 'a:tcPr');
              const tcBg = resolveColorNode(childOf(tcPr, 'a:solidFill'), themeColors, clrMap);
              if (tcBg) cellBgs[`${rIdx}:${cIdx}`] = tcBg;
              const pList = childrenOf(childOf(tc, 'a:txBody'), 'a:p');
              const cellText = pList.length > 0
                ? pList.map((p) => findAll(p, 'a:t').map((t) => t.text).join('')).join('\n').trim()
                : findAll(tc, 'a:t').map((t) => t.text).join('').trim();
              cellsText.push(cellText);
            }
            if (cellsText.length > 0) tableRows.push(cellsText);
          }
          if (tableRows.length === 0) continue;
          const mapped = emuBoxToPct(applyGroupToBox(rawBox, gt), emuW, emuH);
          recordElement({
            id: `el-${idx + 1}-${elSeq++}`,
            type: 'table',
            ...mapped,
            fontSize: 12,
            color: isDarkHex(slideBg) ? '#F6F4EF' : '#1E1B16',
            tableData: {
              rows: tableRows,
              headerRow: true,
              borderColor: '#C9C2B6',
              headerBg: isDarkHex(slideBg) ? '#312E42' : '#EEF2FF',
              ...(Object.keys(cellBgs).length > 0 ? { cellBgs } : {}),
            },
          });
          continue;
        }

        if (tag !== 'sp') continue;

        const nvSpPr = childOf(child, 'p:nvSpPr');
        const cNvPr = childOf(nvSpPr, 'p:cNvPr');
        if (cNvPr?.attrs['hidden'] === '1') continue;

        const nvPr = childOf(nvSpPr, 'p:nvPr');
        const ph = childOf(nvPr, 'p:ph');
        if (skipPlaceholders && ph) continue;
        const phType = ph?.attrs['type'] ?? '';
        const phIdx = ph?.attrs['idx'] ?? '';

        const lPh = ph ? lookupPlaceholder(layoutPlaceholders, phType, phIdx) : undefined;
        const mPh = ph ? lookupPlaceholder(master.placeholders, phType, phIdx) : undefined;
        const basePh = defaultPlaceholderProps(phType);
        const masterTx =
          phType === 'ctrTitle' || phType === 'title'
            ? master.txStyles.title
            : ph
              ? master.txStyles.body
              : master.txStyles.other;

        const spPr = childOf(child, 'p:spPr');
        const styleNode = childOf(child, 'p:style');
        const txBody = childOf(child, 'p:txBody');
        const bodyPr = childOf(txBody, 'a:bodyPr');
        const lstStyle = childOf(txBody, 'a:lstStyle');
        const ownLvlStyles = extractLevelStylesMap(lstStyle, themeColors, clrMap);
        const ownLvlStyle = ownLvlStyles[0] ?? {};

        // Parse normAutofit & bodyPr insets
        const normAutofit = childOf(bodyPr, 'a:normAutofit');
        const rawFontScale = Number(normAutofit?.attrs['fontScale']);
        const fontScale =
          Number.isFinite(rawFontScale) && rawFontScale > 0
            ? Math.max(0.4, Math.min(1, rawFontScale / 100000))
            : 1;
        const rawLnRed = Number(normAutofit?.attrs['lnSpcReduction']);
        const lineHeight =
          Number.isFinite(rawLnRed) && rawLnRed > 0
            ? Math.max(1.0, Math.min(1.5, Math.round((1.2 - rawLnRed / 100000) * 100) / 100))
            : undefined;

        const lInsRaw = bodyPr?.attrs['lIns'];
        const rInsRaw = bodyPr?.attrs['rIns'];
        const tInsRaw = bodyPr?.attrs['tIns'];
        const bInsRaw = bodyPr?.attrs['bIns'];
        const lIns = lInsRaw !== undefined && Number.isFinite(Number(lInsRaw)) ? Number(lInsRaw) : DEFAULT_INSET_X_EMU;
        const rIns = rInsRaw !== undefined && Number.isFinite(Number(rInsRaw)) ? Number(rInsRaw) : DEFAULT_INSET_X_EMU;
        const tIns = tInsRaw !== undefined && Number.isFinite(Number(tInsRaw)) ? Number(tInsRaw) : DEFAULT_INSET_Y_EMU;
        const bIns = bInsRaw !== undefined && Number.isFinite(Number(bInsRaw)) ? Number(bInsRaw) : DEFAULT_INSET_Y_EMU;
        const padX = Math.max(0, Math.min(48, Math.round((((lIns + rIns) / 2) / EMU_PER_PT) * 10) / 10));
        const padY = Math.max(0, Math.min(48, Math.round((((tIns + bIns) / 2) / EMU_PER_PT) * 10) / 10));

        // Image fill inside a shape (<p:sp><p:spPr><a:blipFill>)
        const spBlip = childOf(childOf(spPr, 'a:blipFill'), 'a:blip');
        const spEmbed = spBlip?.attrs['r:embed'];
        const spImageDataUrl =
          spEmbed && activeRels[spEmbed] ? await loadImageDataUrl(activeRels[spEmbed]!.target) : null;

        // Extract rich paragraphs + runs alongside plain-text summary
        const paraNodes = childrenOf(txBody, 'a:p');
        const paraTexts: string[] = [];
        const richParagraphs: SlideParagraph[] = [];
        let firstAlign: CellAlign | undefined;
        const sizeWeights = new Map<number, number>();
        let totalChars = 0;
        let boldChars = 0;
        let italicChars = 0;
        let underlineChars = 0;
        let firstExplicitColor: string | undefined;
        let autoNumCounter = 1;

        for (const p of paraNodes) {
          const pPr = childOf(p, 'a:pPr');
          const lvl = Math.max(0, Math.min(8, Number(pPr?.attrs['lvl'] ?? 0) || 0));
          const lvlFallback = {
            ...presDefaultLevels[lvl],
            ...masterTx,
            ...mPh?.levels?.[lvl],
            ...lPh?.levels?.[lvl],
            ...ownLvlStyles[lvl],
            ...extractSingleParaStyle(pPr, themeColors, clrMap),
          };
          const pAlign = mapAlign(pPr?.attrs['algn']) ?? lvlFallback.align;
          if (!firstAlign && pAlign) firstAlign = pAlign;
          const hasBuNone = Boolean(childOf(pPr, 'a:buNone'));
          const buChar = childOf(pPr, 'a:buChar');
          const buAuto = childOf(pPr, 'a:buAutoNum');
          const indent = lvl > 0 ? '  '.repeat(Math.min(3, lvl)) : '';

          let bulletStr: string | undefined;
          let bulletPrefix = '';
          if (!hasBuNone) {
            if (buChar?.attrs['char']) {
              bulletStr = normalizeBulletChar(buChar.attrs['char']);
              bulletPrefix = `${indent}${bulletStr} `;
            } else if (buAuto) {
              bulletStr = `${autoNumCounter}.`;
              bulletPrefix = `${indent}${autoNumCounter++}. `;
            }
          }

          let pText = '';
          const pRuns: SlideTextRun[] = [];
          for (const pChild of p.children) {
            const pTag = localTag(pChild.tag);
            if (pTag === 'br') {
              pText += '\n';
              pRuns.push({ text: '\n' });
              continue;
            }
            if (pTag === 'r' || pTag === 'fld') {
              const rPr = childOf(pChild, 'a:rPr');
              const tNode = childOf(pChild, 'a:t');
              const seg = tNode?.text ?? '';
              if (!seg) continue;
              pText += seg;
              const len = seg.trim().length || seg.length;
              totalChars += len;
              const isBold =
                rPr?.attrs['b'] === '1'
                  ? true
                  : rPr?.attrs['b'] === '0'
                    ? false
                    : Boolean(lvlFallback.bold);
              const isItalic =
                rPr?.attrs['i'] === '1'
                  ? true
                  : rPr?.attrs['i'] === '0'
                    ? false
                    : Boolean(lvlFallback.italic);
              const isUnder = Boolean(rPr?.attrs['u'] && rPr.attrs['u'] !== 'none');
              if (isBold) boldChars += len;
              if (isItalic) italicChars += len;
              if (isUnder) underlineChars += len;
              const sz = Number(rPr?.attrs['sz']);
              const rawRunPt =
                Number.isFinite(sz) && sz > 0
                  ? sz / 100
                  : lvlFallback.fontSize;
              const runPt = rawRunPt
                ? Math.max(6, Math.min(200, Math.round(rawRunPt * fontScale * 10) / 10))
                : undefined;
              if (runPt) {
                sizeWeights.set(runPt, (sizeWeights.get(runPt) ?? 0) + len);
              }
              const runColor = resolveColorNode(childOf(rPr, 'a:solidFill'), themeColors, clrMap) ?? lvlFallback.color;
              if (!firstExplicitColor && runColor) firstExplicitColor = runColor;
              const latinFont = childOf(rPr, 'a:latin')?.attrs['typeface'];
              pRuns.push({
                text: seg,
                ...(runPt ? { fontSize: runPt } : {}),
                ...(latinFont && !latinFont.startsWith('+') ? { fontFamily: latinFont } : {}),
                ...(isBold ? { bold: true } : {}),
                ...(isItalic ? { italic: true } : {}),
                ...(isUnder ? { underline: true } : {}),
                ...(runColor ? { color: runColor } : {}),
              });
            }
          }

          const trimmedPara = pText.replace(/\r/g, '');
          if (trimmedPara.trim().length > 0) {
            paraTexts.push(`${bulletPrefix}${trimmedPara}`);
            richParagraphs.push({
              runs: pRuns,
              ...(pAlign ? { align: pAlign } : {}),
              ...(bulletStr ? { bullet: bulletStr } : {}),
              ...(lvl > 0 ? { level: lvl } : {}),
            });
          } else if (paraTexts.length > 0) {
            paraTexts.push('');
            richParagraphs.push({ runs: [{ text: '' }] });
          }
        }

        while (paraTexts.length > 0 && paraTexts[paraTexts.length - 1] === '') {
          paraTexts.pop();
          richParagraphs.pop();
        }
        const joinedText = paraTexts.join('\n').trim();

        const ownFB = extractFillAndBorder(spPr, styleNode, themeColors, clrMap);
        const bg = ownFB.bg ?? lPh?.bg ?? mPh?.bg;
        const bgGradient = ownFB.bgGradient ?? lPh?.bgGradient ?? mPh?.bgGradient;
        const borderColor = ownFB.borderColor ?? lPh?.borderColor ?? mPh?.borderColor;
        const borderWidth = ownFB.borderWidth ?? lPh?.borderWidth ?? mPh?.borderWidth;

        // Skip empty invisible placeholders or empty decorative boxes
        if (!joinedText && !bg && !bgGradient && !borderColor && !spImageDataUrl) continue;
        // Skip empty/auto footer/date/slide-number clutter when they hold just slide indices
        if ((phType === 'sldNum' || phType === 'dt' || phType === 'ftr') && !joinedText) continue;

        let resolvedBox = parseXfrmBox(spPr);
        if (!resolvedBox) resolvedBox = lPh?.box ?? mPh?.box;

        let pctBox: { x: number; y: number; w: number; h: number };
        if (resolvedBox) {
          pctBox = emuBoxToPct(applyGroupToBox(resolvedBox, gt), emuW, emuH);
        } else if (phType === 'ctrTitle' || phType === 'title') {
          pctBox = { x: 6, y: 6, w: 88, h: 16 };
        } else if (phType === 'subTitle') {
          pctBox = { x: 10, y: 24, w: 80, h: 14 };
        } else {
          const yPos = Math.min(82, Math.max(8, Math.round(fallbackMaxBottom + 3)));
          pctBox = { x: 6, y: yPos, w: 88, h: Math.min(28, Math.max(12, 92 - yPos)) };
        }

        let dominantFontSize: number | undefined;
        let maxWeight = -1;
        for (const [pt, w] of sizeWeights.entries()) {
          if (w > maxWeight) {
            maxWeight = w;
            dominantFontSize = pt;
          }
        }
        const fallbackBaseSize =
          ownLvlStyle.fontSize ??
          lPh?.fontSize ??
          mPh?.fontSize ??
          masterTx.fontSize ??
          presDefaultLevels[0]?.fontSize ??
          basePh.fontSize ??
          18;
        const fontSize = Math.max(
          6,
          Math.min(200, Math.round((dominantFontSize ?? fallbackBaseSize * fontScale) * 10) / 10),
        );

        const bold =
          totalChars > 0
            ? boldChars > totalChars * 0.5
            : Boolean(ownLvlStyle.bold ?? lPh?.bold ?? mPh?.bold ?? masterTx.bold ?? basePh.bold);
        const italic = totalChars > 0 ? italicChars > totalChars * 0.5 : Boolean(ownLvlStyle.italic);
        const underline = totalChars > 0 ? underlineChars > totalChars * 0.5 : false;

        const prstGeom = childOf(spPr, 'a:prstGeom');
        const prst = prstGeom?.attrs['prst'] ?? '';
        const elType: SlideElement['type'] =
          prst === 'ellipse' || prst === 'oval'
            ? 'circle'
            : prst === 'triangle' || prst === 'rtTriangle'
              ? 'triangle'
              : prst === 'roundRect'
                ? 'roundRect'
                : bg || bgGradient || borderColor || spImageDataUrl
                  ? 'rect'
                  : 'text';

        const align: CellAlign =
          firstAlign ?? ownLvlStyle.align ?? lPh?.align ?? mPh?.align ?? masterTx.align ?? basePh.align ?? 'left';
        // OOXML default anchor is 'top'; only center single-line geometric callouts (circle/triangle)
        const valign =
          mapAnchor(bodyPr?.attrs['anchor']) ??
          lPh?.valign ??
          mPh?.valign ??
          (elType === 'circle' || elType === 'triangle' ? 'middle' : 'top');

        const effectiveSurface = bg ?? slideBg;
        const fallbackInk = isDarkHex(effectiveSurface) ? '#F6F4EF' : '#1E1B16';
        const color =
          firstExplicitColor ?? ownLvlStyle.color ?? lPh?.color ?? mPh?.color ?? masterTx.color ?? fallbackInk;

        const xfrmNode = childOf(spPr, 'a:xfrm');
        const xfrmRot = Number(xfrmNode?.attrs['rot']);
        const rotation = Number.isFinite(xfrmRot) && xfrmRot !== 0 ? Math.round(xfrmRot / 60000) : undefined;
        const flipH = xfrmNode?.attrs['flipH'] === '1';
        const flipV = xfrmNode?.attrs['flipV'] === '1';

        recordElement({
          id: `el-${idx + 1}-${elSeq++}`,
          type: elType,
          ...pctBox,
          ...(joinedText ? { text: joinedText } : {}),
          ...(richParagraphs.length > 0 && !skipPlaceholders ? { paragraphs: richParagraphs } : {}),
          fontSize,
          bold,
          italic,
          ...(underline ? { underline: true } : {}),
          color,
          ...(bg ? { bg } : {}),
          ...(bgGradient ? { bgGradient } : {}),
          ...(spImageDataUrl ? { imageDataUrl: spImageDataUrl } : {}),
          ...(borderColor ? { borderColor, ...(borderWidth !== undefined ? { borderWidth } : {}) } : {}),
          ...(rotation ? { rotation } : {}),
          ...(flipH ? { flipH: true } : {}),
          ...(flipV ? { flipV: true } : {}),
          ...(fontScale < 1 ? { fontScale } : {}),
          ...(lineHeight !== undefined ? { lineHeight } : {}),
          padX,
          padY,
          align,
          valign,
        });
      }
    };

    const slideRoot = findFirst(slideXml, 'p:sld');
    const showMasterSp = slideRoot?.attrs['showMasterSp'] !== '0';
    if (showMasterSp) {
      await walkShapeTree(findFirst(masterCSld, 'p:spTree'), identityGroup, {
        partRels: master.rels,
        skipPlaceholders: true,
      });
      await walkShapeTree(findFirst(layoutCSld, 'p:spTree'), identityGroup, {
        partRels: layout?.rels ?? {},
        skipPlaceholders: true,
      });
    }

    const spTree = findFirst(slideCSld, 'p:spTree');
    await walkShapeTree(spTree, identityGroup, { partRels: slideRels, skipPlaceholders: false });

    // Extract speaker notes if linked via notesSlide relationship
    let notes: string | undefined;
    const notesRel = Object.values(slideRels).find((r) => r.type.endsWith('/notesSlide'));
    if (notesRel) {
      const notesXml = await readXml(zip, notesRel.target, zipLookup);
      if (notesXml) {
        const noteLines: string[] = [];
        for (const sp of findAll(notesXml, 'p:sp')) {
          const ph = findFirst(sp, 'p:ph');
          if (ph?.attrs['type'] === 'sldImg' || ph?.attrs['type'] === 'sldNum') continue;
          const texts = findAll(sp, 'a:t').map((t) => t.text).join('').trim();
          if (texts) noteLines.push(texts);
        }
        if (noteLines.length > 0) notes = noteLines.join('\n');
      }
    }

    slides.push({
      id: `slide-${idx + 1}`,
      background: slideBg,
      ...(backgroundImageDataUrl ? { backgroundImageDataUrl } : {}),
      ...(notes ? { notes } : {}),
      elements,
    });
  }

  if (slides.length === 0) {
    slides.push({
      id: 'slide-1',
      background: '#FFFFFF',
      elements: [
        {
          id: 'el-1',
          type: 'text',
          x: 8,
          y: 22,
          w: 84,
          h: 22,
          text: 'Untitled Slide',
          fontSize: 32,
          bold: true,
          color: '#1E1B16',
          align: 'center',
          valign: 'middle',
        },
      ],
    });
  }

  return {
    slides,
    slideWidth,
    slideHeight,
  };
}
