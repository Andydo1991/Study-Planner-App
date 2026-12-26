import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makePng(width, height, pixelFn) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      const off = rowStart + 1 + x * 4;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
      raw[off + 3] = a;
    }
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function appIconPixel(x, y, w, h) {
  const pad = Math.floor(w * 0.08);
  const inBox = x >= pad && x < w - pad && y >= pad && y < h - pad;
  if (!inBox) return [0, 0, 0, 0];
  // White "S" / open-book motif inside #2563EB rounded badge
  const nx = x / w;
  const ny = y / h;
  const inBook =
    nx >= 0.28 &&
    nx <= 0.72 &&
    ny >= 0.28 &&
    ny <= 0.72 &&
    (Math.abs(nx - 0.5) > 0.03 || ny < 0.34 || ny > 0.66);
  if (inBook) return [248, 250, 252, 255];
  return [37, 99, 235, 255];
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by, r) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}

// Three refined Apple-HIG macOS menu bar template styles on a 22x22 pt logical canvas.
// All straight edges and binding pins snap to exact integer pixels on 2x (44x44 px) Retina.
const MAC_TRAY_STYLES = {
  // Style 1: Solid filled header band + protruding pins + crisp outline body + checkmark
  'filled-header': (lx, ly) => {
    const outer = sdRoundedBox(lx, ly, 11.0, 11.75, 8.0, 7.25, 2.8);
    // Flat-top, rounded-bottom inner cutout starting cleanly at y = 8.5 (17 px @2x)
    const innerRaw = sdRoundedBox(lx, ly, 11.0, 11.6, 6.5, 5.9, 1.4);
    const inner = Math.max(innerRaw, 8.5 - ly);
    const body = Math.max(outer, -inner);

    // Pins span [6.5, 8.0] & [14.0, 15.5] pt -> exact 3 px wide [13..16] & [28..31] @2x, symmetric around 11.0
    const pinLeft = sdSegment(lx, ly, 7.25, 3.25, 7.25, 4.75, 0.75);
    const pinRight = sdSegment(lx, ly, 14.75, 3.25, 14.75, 4.75, 0.75);

    const checkA = sdSegment(lx, ly, 7.7, 13.1, 10.0, 15.3, 0.75);
    const checkB = sdSegment(lx, ly, 10.0, 15.3, 14.5, 10.6, 0.75);
    const check = Math.min(checkA, checkB);

    return Math.min(body, pinLeft, pinRight, check);
  },

  // Style 2: Solid filled header + transparent gap + solid filled body with cutout checkmark
  'solid-cutout': (lx, ly) => {
    const headerRaw = sdRoundedBox(lx, ly, 11.0, 10.0, 8.0, 5.5, 2.8);
    const header = Math.max(headerRaw, ly - 7.5);

    const pinLeft = sdSegment(lx, ly, 7.25, 3.25, 7.25, 4.25, 0.75);
    const pinRight = sdSegment(lx, ly, 14.75, 3.25, 14.75, 4.25, 0.75);

    const lowerRaw = sdRoundedBox(lx, ly, 11.0, 12.0, 8.0, 7.0, 2.8);
    const lowerBase = Math.max(lowerRaw, 8.5 - ly);

    const checkA = sdSegment(lx, ly, 7.5, 13.7, 10.0, 16.0, 0.85);
    const checkB = sdSegment(lx, ly, 10.0, 16.0, 14.7, 11.2, 0.85);
    const checkCut = Math.min(checkA, checkB);

    const lower = Math.max(lowerBase, -checkCut);
    return Math.min(header, pinLeft, pinRight, lower);
  },

  // Style 3: Sleek SF-Symbols-inspired outline with integer-aligned 1.5pt strokes & notched pins
  'minimal-outline': (lx, ly) => {
    const stroke = 1.5;
    const outer = sdRoundedBox(lx, ly, 11.0, 11.75, 8.0, 7.25, 2.8);
    const inner = sdRoundedBox(lx, ly, 11.0, 11.75, 8.0 - stroke, 7.25 - stroke, 2.8 - stroke);
    const rawFrame = Math.max(outer, -inner);

    // Header divider y ∈ [7.5, 9.0] pt -> exact 3 px [15..18] @2x, crisp horizontal band clipped inside outer
    const divider = Math.max(outer, sdSegment(lx, ly, 3.6, 8.25, 18.4, 8.25, 0.75));

    // Exact 3 px wide pins [13..16] & [28..31] @2x with clean 0.75 pt notched gap on top border
    const pinLeft = sdSegment(lx, ly, 7.25, 3.25, 7.25, 4.75, 0.75);
    const pinRight = sdSegment(lx, ly, 14.75, 3.25, 14.75, 4.75, 0.75);
    const gapLeft = sdSegment(lx, ly, 7.25, 3.25, 7.25, 4.75, 1.4);
    const gapRight = sdSegment(lx, ly, 14.75, 3.25, 14.75, 4.75, 1.4);
    const frame = Math.max(rawFrame, -Math.min(gapLeft, gapRight));

    const checkA = sdSegment(lx, ly, 7.8, 13.8, 10.0, 15.8, 0.75);
    const checkB = sdSegment(lx, ly, 10.0, 15.8, 14.4, 11.3, 0.75);
    const check = Math.min(checkA, checkB);

    return Math.min(frame, divider, pinLeft, pinRight, check);
  },
};

function makeTrayTemplatePixelFn(styleName) {
  const sdf = MAC_TRAY_STYLES[styleName];
  if (!sdf) {
    throw new Error(
      `Unknown tray style "${styleName}". Valid: ${Object.keys(MAC_TRAY_STYLES).join(', ')}`,
    );
  }
  const sub = 16;
  const logicalSize = 22;
  return (x, y, w, h) => {
    let covered = 0;
    for (let sy = 0; sy < sub; sy++) {
      const ly = ((y + (sy + 0.5) / sub) / h) * logicalSize;
      for (let sx = 0; sx < sub; sx++) {
        const lx = ((x + (sx + 0.5) / sub) / w) * logicalSize;
        if (sdf(lx, ly) <= 0) covered++;
      }
    }
    const alpha = Math.round((covered / (sub * sub)) * 255);
    return [0, 0, 0, alpha];
  };
}

function writeMacTraySet(targetDir, prefix, styleName) {
  const pixelFn = makeTrayTemplatePixelFn(styleName);
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(join(targetDir, `${prefix}.png`), makePng(22, 22, pixelFn));
  writeFileSync(join(targetDir, `${prefix}@2x.png`), makePng(44, 44, pixelFn));
  writeFileSync(join(targetDir, `${prefix}@3x.png`), makePng(66, 66, pixelFn));
}

function makeIcoFromPngs(pngBuffers) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;
  for (const { size, buf } of pngBuffers) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e[2] = 0;
    e[3] = 0;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    entries.push(e);
    offset += buf.length;
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.buf)]);
}

const args = process.argv.slice(2);
const styleArg = args.find((a) => a.startsWith('--style='))?.slice('--style='.length);
const previewDirArg = args
  .find((a) => a.startsWith('--preview-dir='))
  ?.slice('--preview-dir='.length);
const selectedStyle = styleArg || 'filled-header';

if (previewDirArg) {
  const previewDir = resolve(previewDirArg);
  for (const styleName of Object.keys(MAC_TRAY_STYLES)) {
    writeMacTraySet(previewDir, styleName, styleName);
  }
  console.log(`Generated tray preview styles in ${previewDir}.`);
}

const outDir = resolve('build/icons');
mkdirSync(outDir, { recursive: true });

const macTrayOnly = args.includes('--mac-tray');
const onlyPreview = Boolean(previewDirArg) && !macTrayOnly && !styleArg;

if (!onlyPreview) {
  writeMacTraySet(outDir, 'tray-Template', selectedStyle);

  if (macTrayOnly) {
    console.log(
      `Generated macOS tray template icons (${selectedStyle}: 22x22, 44x44, 66x66) in build/icons/.`,
    );
  } else {
    const png256 = makePng(256, 256, appIconPixel);
    const png32 = makePng(32, 32, appIconPixel);
    const trayPng = makePng(32, 32, appIconPixel);
    const ico = makeIcoFromPngs([
      { size: 256, buf: png256 },
      { size: 32, buf: png32 },
    ]);

    writeFileSync(join(outDir, 'icon.png'), png256);
    writeFileSync(join(outDir, 'icon.ico'), ico);
    writeFileSync(join(outDir, 'tray.png'), trayPng);

    console.log('Generated local offline icons in build/icons/.');
  }
}
