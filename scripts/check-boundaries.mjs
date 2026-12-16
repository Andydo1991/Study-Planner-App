import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CORE_DIR = resolve('src/core');
const FORBIDDEN_PATTERNS = [
  /from\s+['"](electron|react|react-dom|better-sqlite3|node:http|node:https|http|https|net)['"]/,
  /from\s+['"](@main|@renderer|\.\.\/main|\.\.\/renderer)/,
  /require\(\s*['"](electron|react|react-dom|better-sqlite3)['"]\s*\)/,
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (full.endsWith('.ts') || full.endsWith('.tsx')) {
      files.push(full);
    }
  }
  return files;
}

const violations = [];
for (const file of walk(CORE_DIR)) {
  const content = readFileSync(file, 'utf8');
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(content)) {
      violations.push(`${file}: matched forbidden import ${pattern}`);
    }
  }
}

if (violations.length > 0) {
  console.error('Architecture boundary violation(s) found:');
  for (const v of violations) console.error(' -', v);
  process.exit(1);
}

console.log('Boundary check passed: src/core/ is pure and isolated.');
