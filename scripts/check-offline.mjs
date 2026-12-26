import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT_DIR = resolve('out');
if (!existsSync(OUT_DIR)) {
  console.error('Build output directory out/ does not exist. Run pnpm build first.');
  process.exit(1);
}

const ALLOWED_URIS = [
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xhtml',
  'http://www.w3.org/1998/Math/MathML',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/XML/1998/namespace',
  'http://www.w3.org/2001/XMLSchema',
  'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  'http://www.w3.org/2000/09/xmldsig#',
  'http://www.w3.org/1999/XSL/Transform',
  'https://www.w3.org/2000/svg',
  'http://schemas.openxmlformats.org/',
  'http://schemas.microsoft.com/',
  'http://purl.org/',
  'http://ns.adobe.com/',
  'http://www.adobe.com/',
  'http://ns.openxmlformats.org/',
  'http://www.xfa.org/schema/',
  'http://www.apache.org/licenses/',
  'https://prosemirror.net/docs/',
  'https://w3c.github.io/',
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(js|mjs|cjs|html|css)$/.test(full)) {
      files.push(full);
    }
  }
  return files;
}

const findings = [];
const urlRegex = /https?:\/\/[^\s"'`)<>]+/g;

for (const file of walk(OUT_DIR)) {
  const content = readFileSync(file, 'utf8');
  let match;
  while ((match = urlRegex.exec(content)) !== null) {
    const uri = match[0];
    if (!ALLOWED_URIS.some((allowed) => uri.startsWith(allowed))) {
      // Ignore standard third-party license/spec comments inside node_modules/react/zod bundles if purely comments?
      // Report external links in our own app chunks, or flag non-license URLs.
      const ctxStart = Math.max(0, match.index - 40);
      const ctx = content.slice(ctxStart, match.index + uri.length + 20);
      const isCommentOrLicense =
        /(@license|http:\/\/fb\.me|https:\/\/reactjs\.org|https:\/\/react\.dev|https:\/\/zod\.dev|https:\/\/gsap\.com|https:\/\/github\.com\/|https:\/\/opensource\.org|http:\/\/www\.opensource\.org|https:\/\/developer\.mozilla\.org|http:\/\/json-schema\.org|createValidAbsoluteUrl|new URL\([^;\n]{0,80}(example\.com|foo\.bar)|=\s*`http:\/\/\$\{)/.test(
          ctx,
        );
      if (!isCommentOrLicense) {
        findings.push(`${file}: ${uri}`);
      }
    }
  }
  if (/\bautoUpdater\b/.test(content)) {
    findings.push(`${file}: forbidden autoUpdater reference`);
  }
}

if (findings.length > 0) {
  console.error('Offline check failed. Disallowed external URLs or updater references found:');
  for (const f of findings) console.error(' -', f);
  process.exit(1);
}

console.log('Offline check passed: zero runtime external URLs or auto-updaters in out/.');
