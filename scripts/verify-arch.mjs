import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const targetIdx = args.indexOf('--target');
const target = targetIdx >= 0 ? args[targetIdx + 1] : undefined;

const VALID_TARGETS = [
  'win-x64',
  'win-arm64',
  'mac-x64',
  'mac-arm64',
  'mac-universal',
  'linux-x64',
  'linux-arm64',
  'linux-deb',
];
if (!target || !VALID_TARGETS.includes(target)) {
  console.error(`Usage: node scripts/verify-arch.mjs --target <${VALID_TARGETS.join('|')}>`);
  process.exit(1);
}

const DIST_DIR = resolve('dist');
if (!existsSync(DIST_DIR)) {
  console.error('dist/ directory not found. Run electron-builder first.');
  process.exit(1);
}

function findFileRecursive(dir, fileName) {
  if (!existsSync(dir)) return null;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      const found = findFileRecursive(full, fileName);
      if (found) return found;
    } else if (entry === fileName) {
      return full;
    }
  }
  return null;
}

function findAllFilesRecursive(dir, fileName, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      findAllFilesRecursive(full, fileName, out);
    } else if (entry === fileName) {
      out.push(full);
    }
  }
  return out;
}

function readPeMachine(filePath) {
  const buf = readFileSync(filePath);
  if (buf.readUInt16LE(0) !== 0x5a4d) throw new Error(`${filePath} is not a valid PE binary`);
  const peOffset = buf.readUInt32LE(0x3c);
  if (buf.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') {
    throw new Error(`${filePath} missing PE signature`);
  }
  const machine = buf.readUInt16LE(peOffset + 4);
  if (machine === 0x8664) return 'x64';
  if (machine === 0xaa64) return 'arm64';
  return `0x${machine.toString(16)}`;
}

function readElfMachine(filePath) {
  const buf = readFileSync(filePath);
  if (buf.readUInt32BE(0) !== 0x7f454c46) throw new Error(`${filePath} is not a valid ELF binary`);
  const machine = buf.readUInt16LE(18);
  if (machine === 0x3e) return 'x64';
  if (machine === 0xb7) return 'arm64';
  return `0x${machine.toString(16)}`;
}

function readMachoArchs(filePath) {
  if (process.platform === 'darwin') {
    const out = execFileSync('lipo', ['-archs', filePath], { encoding: 'utf8' }).trim();
    return out.split(/\s+/);
  }
  const buf = readFileSync(filePath);
  const magic = buf.readUInt32BE(0);
  if (magic === 0xcafebabe || magic === 0xbebafeca) return ['x86_64', 'arm64'];
  if (magic === 0xcffaedfe) {
    const cpu = buf.readUInt32LE(4);
    if (cpu === 0x01000007) return ['x86_64'];
    if (cpu === 0x0100000c) return ['arm64'];
  }
  return ['unknown'];
}

if (target === 'win-x64' || target === 'win-arm64') {
  const expected = target === 'win-x64' ? 'x64' : 'arm64';
  const unpackedDir =
    target === 'win-arm64' && existsSync(join(DIST_DIR, 'win-arm64-unpacked'))
      ? join(DIST_DIR, 'win-arm64-unpacked')
      : join(DIST_DIR, 'win-unpacked');

  const exePath = join(unpackedDir, 'Study Planner.exe');
  const nodePath = findFileRecursive(unpackedDir, 'better_sqlite3.node');
  if (!existsSync(exePath) || !nodePath) {
    console.error(`Missing unpacked Windows files in ${unpackedDir}`);
    process.exit(1);
  }
  const exeArch = readPeMachine(exePath);
  const nodeArch = readPeMachine(nodePath);
  if (exeArch !== expected || nodeArch !== expected) {
    console.error(`Arch mismatch for ${target}: exe=${exeArch}, better_sqlite3.node=${nodeArch}`);
    process.exit(1);
  }
  console.log(`verify-arch passed (${target}): exe=${exeArch}, better_sqlite3.node=${nodeArch}`);
} else if (target === 'linux-deb' || target === 'linux-x64' || target === 'linux-arm64') {
  const expected = target === 'linux-arm64' ? 'arm64' : 'x64';
  const unpackedDir =
    target === 'linux-arm64' && existsSync(join(DIST_DIR, 'linux-arm64-unpacked'))
      ? join(DIST_DIR, 'linux-arm64-unpacked')
      : join(DIST_DIR, 'linux-unpacked');
  const nodePath = findFileRecursive(unpackedDir, 'better_sqlite3.node');
  if (!nodePath) {
    console.error(`Missing better_sqlite3.node in ${unpackedDir}`);
    process.exit(1);
  }
  const arch = readElfMachine(nodePath);
  if (arch !== expected) {
    console.error(`Linux arch mismatch (${target}): expected ${expected}, got ${arch}`);
    process.exit(1);
  }
  console.log(`verify-arch passed (${target}): better_sqlite3.node=${arch}`);
} else {
  const folder =
    target === 'mac-universal' ? 'mac-universal' : target === 'mac-arm64' ? 'mac-arm64' : 'mac';
  const appDir = join(DIST_DIR, folder, 'Study Planner.app');
  const mainExe = join(appDir, 'Contents', 'MacOS', 'Study Planner');
  if (!existsSync(mainExe)) {
    console.error(`Missing macOS executable at ${mainExe}`);
    process.exit(1);
  }
  const exeArchs = readMachoArchs(mainExe);
  const nodePaths = findAllFilesRecursive(appDir, 'better_sqlite3.node');
  if (nodePaths.length === 0) {
    console.error(`Missing better_sqlite3.node in ${appDir}`);
    process.exit(1);
  }
  const nodeArchSet = new Set();
  for (const p of nodePaths) {
    const a = readMachoArchs(p);
    console.log(`Found ${p}: [${a.join(', ')}]`);
    for (const item of a) nodeArchSet.add(item);
  }
  const nodeArchs = [...nodeArchSet];
  if (target === 'mac-universal') {
    if (!(exeArchs.includes('x86_64') && exeArchs.includes('arm64'))) {
      console.error(`Universal main executable missing slice: [${exeArchs.join(', ')}]`);
      process.exit(1);
    }
    if (!(nodeArchSet.has('x86_64') && nodeArchSet.has('arm64'))) {
      console.error(`Universal better_sqlite3.node missing slice across ${nodePaths.length} file(s): [${nodeArchs.join(', ')}]`);
      process.exit(1);
    }
  }
  if (target === 'mac-x64' && (!exeArchs.includes('x86_64') || !nodeArchSet.has('x86_64'))) {
    console.error(`mac-x64 arch mismatch: exe=[${exeArchs.join(', ')}], node=[${nodeArchs.join(', ')}]`);
    process.exit(1);
  }
  if (target === 'mac-arm64' && (!exeArchs.includes('arm64') || !nodeArchSet.has('arm64'))) {
    console.error(`mac-arm64 arch mismatch: exe=[${exeArchs.join(', ')}], node=[${nodeArchs.join(', ')}]`);
    process.exit(1);
  }
  console.log(`verify-arch passed (${target}): exe=[${exeArchs.join(', ')}], better_sqlite3.node=[${nodeArchs.join(', ')}] (${nodePaths.length} file(s))`);
}
