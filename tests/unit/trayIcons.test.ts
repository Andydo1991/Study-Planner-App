import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

interface DecodedPng {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  rgba: Uint8Array;
}

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodeRgbaPng(filePath: string): DecodedPng {
  const buf = readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(PNG_SIG), `${filePath} must be a PNG`).toBe(true);

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks: Buffer[] = [];

  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? 0;
      colorType = data[9] ?? 0;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  expect(bitDepth).toBe(8);
  expect(colorType).toBe(6);

  const raw = inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const rgba = new Uint8Array(stride * height);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)] ?? 0;
    const rowInStart = y * (stride + 1) + 1;
    const rowOutStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowInStart + x] ?? 0;
      const a = x >= bpp ? (rgba[rowOutStart + x - bpp] ?? 0) : 0;
      const b = y > 0 ? (rgba[rowOutStart - stride + x] ?? 0) : 0;
      const c = y > 0 && x >= bpp ? (rgba[rowOutStart - stride + x - bpp] ?? 0) : 0;
      let decoded = val;
      if (filter === 1) decoded = (val + a) & 0xff;
      else if (filter === 2) decoded = (val + b) & 0xff;
      else if (filter === 3) decoded = (val + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) decoded = (val + paethPredictor(a, b, c)) & 0xff;
      rgba[rowOutStart + x] = decoded;
    }
  }

  return { width, height, bitDepth, colorType, rgba };
}

function assertValidMacTemplate(png: DecodedPng, label: string): void {
  const { width, height, rgba } = png;
  let opaqueCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const off = (y * width + x) * 4;
      const r = rgba[off] ?? 0;
      const g = rgba[off + 1] ?? 0;
      const b = rgba[off + 2] ?? 0;
      const a = rgba[off + 3] ?? 0;

      if (a > 0) {
        opaqueCount++;
        expect(
          r === 0 && g === 0 && b === 0,
          `${label} pixel (${x},${y}) must be monochrome black for macOS template tinting, got rgba(${r},${g},${b},${a})`,
        ).toBe(true);
      }

      if (y === 0 || y === height - 1) {
        expect(a, `${label} outer top/bottom row (${x},${y}) must be clear to prevent clipping`).toBe(
          0,
        );
      }
    }
  }

  expect(opaqueCount, `${label} must not be empty`).toBeGreaterThan(0);
}

describe('macOS tray template icons', () => {
  it('provides properly sized 1x, 2x, and 3x template PNGs with clear margins and monochrome black RGB', () => {
    const icon1x = decodeRgbaPng(resolve('build/icons/tray-Template.png'));
    const icon2x = decodeRgbaPng(resolve('build/icons/tray-Template@2x.png'));
    const icon3x = decodeRgbaPng(resolve('build/icons/tray-Template@3x.png'));

    expect(icon1x.width).toBe(22);
    expect(icon1x.height).toBe(22);
    expect(icon1x.height).toBeLessThanOrEqual(22);

    expect(icon2x.width).toBe(44);
    expect(icon2x.height).toBe(44);
    expect(icon2x.width).toBe(icon1x.width * 2);
    expect(icon2x.height).toBe(icon1x.height * 2);

    expect(icon3x.width).toBe(66);
    expect(icon3x.height).toBe(66);
    expect(icon3x.width).toBe(icon1x.width * 3);
    expect(icon3x.height).toBe(icon1x.height * 3);

    assertValidMacTemplate(icon1x, 'tray-Template.png');
    assertValidMacTemplate(icon2x, 'tray-Template@2x.png');
    assertValidMacTemplate(icon3x, 'tray-Template@3x.png');
  });
});
