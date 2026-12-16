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

function trayTemplatePixel(x, y, w, h) {
  const nx = x / w;
  const ny = y / h;
  const inRing = nx >= 0.15 && nx <= 0.85 && ny >= 0.15 && ny <= 0.85;
  const isInner = nx >= 0.3 && nx <= 0.7 && ny >= 0.3 && ny <= 0.7;
  if (inRing && !isInner) return [0, 0, 0, 255];
  return [0, 0, 0, 0];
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

const outDir = resolve('build/icons');
mkdirSync(outDir, { recursive: true });

const png256 = makePng(256, 256, appIconPixel);
const png32 = makePng(32, 32, appIconPixel);
const trayPng = makePng(32, 32, appIconPixel);
const trayTemplate = makePng(32, 32, trayTemplatePixel);
const ico = makeIcoFromPngs([
  { size: 256, buf: png256 },
  { size: 32, buf: png32 },
]);

writeFileSync(join(outDir, 'icon.png'), png256);
writeFileSync(join(outDir, 'icon.ico'), ico);
writeFileSync(join(outDir, 'tray.png'), trayPng);
writeFileSync(join(outDir, 'tray-Template.png'), trayTemplate);

console.log('Generated local offline icons in build/icons/.');
