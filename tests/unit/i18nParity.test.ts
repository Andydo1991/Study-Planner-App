import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeOsLocale } from '../../src/shared/i18n/locales';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe('i18n key parity & OS locale normalization', () => {
  it('normalizes OS locale tags cleanly', () => {
    expect(normalizeOsLocale('vi-VN')).toBe('vi');
    expect(normalizeOsLocale('zh-Hans-CN')).toBe('zh-CN');
    expect(normalizeOsLocale('zh-CN')).toBe('zh-CN');
    expect(normalizeOsLocale('zh-Hant-TW')).toBe('zh-TW');
    expect(normalizeOsLocale('zh-TW')).toBe('zh-TW');
    expect(normalizeOsLocale('fr-FR')).toBe('fr');
    expect(normalizeOsLocale('de-DE')).toBe('de');
    expect(normalizeOsLocale('es-ES')).toBe('es');
    expect(normalizeOsLocale('ja-JP')).toBe('en');
    expect(normalizeOsLocale(undefined)).toBe('en');
  });

  it('has 100% key parity across all 7 locales for all 5 namespaces', () => {
    const baseDir = resolve('src/locales');
    const namespaces = readdirSync(join(baseDir, 'en')).filter((f) => f.endsWith('.json'));
    expect(namespaces.length).toBe(5);

    for (const ns of namespaces) {
      const enKeys = collectKeys(
        JSON.parse(readFileSync(join(baseDir, 'en', ns), 'utf8')) as Record<string, unknown>,
      );
      for (const locale of ['vi', 'zh-CN', 'zh-TW', 'fr', 'de', 'es']) {
        const targetKeys = collectKeys(
          JSON.parse(readFileSync(join(baseDir, locale, ns), 'utf8')) as Record<string, unknown>,
        );
        expect(targetKeys, `Mismatch in ${locale}/${ns}`).toEqual(enKeys);
      }
    }
  });
});
