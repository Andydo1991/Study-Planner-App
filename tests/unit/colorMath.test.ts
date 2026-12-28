import { describe, expect, it } from 'vitest';
import {
  clampChannel,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  hsvToRgb,
  isLightColor,
  normalizeHex,
  rgbToHex,
  rgbToHsv,
} from '../../src/shared/utils/colorMath';

describe('colorMath', () => {
  it('normalizes 3-digit and 6-digit hex strings with or without #', () => {
    expect(normalizeHex('#fff')).toBe('#ffffff');
    expect(normalizeHex('0AF')).toBe('#00aaff');
    expect(normalizeHex('#4F46E5')).toBe('#4f46e5');
    expect(normalizeHex('  1e1b16  ')).toBe('#1e1b16');
    expect(normalizeHex('not-a-color')).toBeNull();
    expect(normalizeHex('#12345')).toBeNull();
  });

  it('clamps channel values safely', () => {
    expect(clampChannel(-10, 0, 255)).toBe(0);
    expect(clampChannel(300, 0, 255)).toBe(255);
    expect(clampChannel(128, 0, 255)).toBe(128);
    expect(clampChannel(Number.NaN, 0, 100)).toBe(0);
  });

  it('round-trips hex <-> rgb <-> hsv accurately for key colors', () => {
    const samples = [
      '#ff0000',
      '#00ff00',
      '#0000ff',
      '#ffffff',
      '#000000',
      '#808080',
      '#4f46e5',
      '#1e1b16',
    ];
    for (const hex of samples) {
      const rgb = hexToRgb(hex);
      expect(rgbToHex(rgb)).toBe(hex);
      const hsv = rgbToHsv(rgb);
      const backRgb = hsvToRgb(hsv);
      expect(Math.abs(backRgb.r - rgb.r)).toBeLessThanOrEqual(3);
      expect(Math.abs(backRgb.g - rgb.g)).toBeLessThanOrEqual(3);
      expect(Math.abs(backRgb.b - rgb.b)).toBeLessThanOrEqual(3);
      const backHex = hsvToHex(hexToHsv(hex));
      const backFromHex = hexToRgb(backHex);
      expect(Math.abs(backFromHex.r - rgb.r)).toBeLessThanOrEqual(3);
      expect(Math.abs(backFromHex.g - rgb.g)).toBeLessThanOrEqual(3);
      expect(Math.abs(backFromHex.b - rgb.b)).toBeLessThanOrEqual(3);
    }
  });

  it('handles out-of-range HSV and RGB values', () => {
    expect(rgbToHex({ r: -20, g: 300, b: 15.6 })).toBe('#00ff10');
    expect(hsvToRgb({ h: 360, s: 120, v: 120 })).toEqual({ r: 255, g: 0, b: 0 });
    expect(hsvToRgb({ h: -60, s: 100, v: 100 })).toEqual({ r: 255, g: 0, b: 255 });
  });

  it('detects light vs dark colors for swatch contrast', () => {
    expect(isLightColor('#ffffff')).toBe(true);
    expect(isLightColor('#fef08a')).toBe(true);
    expect(isLightColor('#e0e7ff')).toBe(true);
    expect(isLightColor('#1e1b16')).toBe(false);
    expect(isLightColor('#4f46e5')).toBe(false);
    expect(isLightColor('#dc2626')).toBe(false);
  });
});
