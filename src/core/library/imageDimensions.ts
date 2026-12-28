export interface ImageDimensions {
  width: number;
  height: number;
}

function readU16BE(bytes: Uint8Array, off: number): number {
  return ((bytes[off] ?? 0) << 8) | (bytes[off + 1] ?? 0);
}

function readU32BE(bytes: Uint8Array, off: number): number {
  return (
    (((bytes[off] ?? 0) << 24) >>> 0) +
    ((bytes[off + 1] ?? 0) << 16) +
    ((bytes[off + 2] ?? 0) << 8) +
    (bytes[off + 3] ?? 0)
  );
}

function readU16LE(bytes: Uint8Array, off: number): number {
  return (bytes[off] ?? 0) | ((bytes[off + 1] ?? 0) << 8);
}

function readI32LE(bytes: Uint8Array, off: number): number {
  return (
    (bytes[off] ?? 0) |
    ((bytes[off + 1] ?? 0) << 8) |
    ((bytes[off + 2] ?? 0) << 16) |
    ((bytes[off + 3] ?? 0) << 24)
  );
}

function validDims(width: number, height: number): ImageDimensions | null {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  if (width <= 0 || height <= 0 || width > 32768 || height > 32768) return null;
  return { width, height };
}

/**
 * Extracts pixel width and height directly from binary headers so DOCX exports
 * keep exact image aspect ratios without distorting photos or diagrams.
 */
export function readImageDimensions(
  bytes: Uint8Array,
  type: 'png' | 'jpg' | 'gif' | 'bmp',
): ImageDimensions | null {
  if (type === 'png' && bytes.length >= 24) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return validDims(readU32BE(bytes, 16), readU32BE(bytes, 20));
    }
    return null;
  }

  if (type === 'gif' && bytes.length >= 10) {
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
      return validDims(readU16LE(bytes, 6), readU16LE(bytes, 8));
    }
    return null;
  }

  if (type === 'bmp' && bytes.length >= 26) {
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
      const w = Math.abs(readI32LE(bytes, 18));
      const h = Math.abs(readI32LE(bytes, 22));
      return validDims(w, h);
    }
    return null;
  }

  if (type === 'jpg' && bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let i = 2;
    while (i + 3 < bytes.length) {
      if (bytes[i] !== 0xff) {
        i++;
        continue;
      }
      while (i < bytes.length && bytes[i] === 0xff) i++;
      if (i >= bytes.length) break;
      const marker = bytes[i++] ?? 0;
      if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (i + 1 >= bytes.length) break;
      const segLen = readU16BE(bytes, i);
      if (segLen < 2) break;
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && i + 6 < bytes.length) {
        return validDims(readU16BE(bytes, i + 5), readU16BE(bytes, i + 3));
      }
      i += segLen;
    }
  }
  return null;
}
