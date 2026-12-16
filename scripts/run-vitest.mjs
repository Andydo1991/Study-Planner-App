import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const electronBinary = require('electron');
const vitestPkgDir = dirname(require.resolve('vitest/package.json'));
const vitestBin = join(vitestPkgDir, 'vitest.mjs');

const args = process.argv.slice(2);
const result = spawnSync(electronBinary, [vitestBin, ...args], {
  stdio: 'inherit',
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1',
  },
});

process.exit(result.status ?? 1);
