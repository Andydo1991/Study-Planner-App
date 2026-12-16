import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const LOCALES_DIR = resolve('src/locales');
const BASE_LOCALE = 'en';

function collectLeaves(obj, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      collectLeaves(v, key, out);
    } else {
      const vars = [...String(v).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
      out.set(key, vars.join(','));
    }
  }
  return out;
}

const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const baseFiles = readdirSync(join(LOCALES_DIR, BASE_LOCALE))
  .filter((f) => f.endsWith('.json'))
  .sort();

const errors = [];

for (const file of baseFiles) {
  const baseJson = JSON.parse(readFileSync(join(LOCALES_DIR, BASE_LOCALE, file), 'utf8'));
  const baseLeaves = collectLeaves(baseJson);

  for (const locale of locales) {
    if (locale === BASE_LOCALE) continue;
    const targetPath = join(LOCALES_DIR, locale, file);
    let targetJson;
    try {
      targetJson = JSON.parse(readFileSync(targetPath, 'utf8'));
    } catch {
      errors.push(`Missing locale file: ${locale}/${file}`);
      continue;
    }
    const targetLeaves = collectLeaves(targetJson);

    for (const [key, vars] of baseLeaves.entries()) {
      if (!targetLeaves.has(key)) {
        errors.push(`Missing key in ${locale}/${file}: ${key}`);
      } else if (targetLeaves.get(key) !== vars) {
        errors.push(
          `Placeholder mismatch in ${locale}/${file} (${key}): expected [${vars}], got [${targetLeaves.get(key)}]`,
        );
      }
    }

    for (const key of targetLeaves.keys()) {
      if (!baseLeaves.has(key)) {
        errors.push(`Extra key in ${locale}/${file}: ${key}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error('i18n parity check failed:');
  for (const err of errors) console.error(' -', err);
  process.exit(1);
}

console.log(
  `i18n parity check passed: ${locales.join(', ')} match 100% across ${baseFiles.length} namespaces.`,
);
