import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyAutostartSetting,
  buildLinuxDesktopEntry,
} from '../../src/main/autostart/autostartManager';

describe('autostartManager (Linux .desktop)', () => {
  it('writes and removes ~/.config/autostart/study-planner.desktop cleanly', () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp-auto-'));
    try {
      const desktopFile = join(dir, 'study-planner.desktop');
      applyAutostartSetting(true, true, 'linux', dir);
      expect(existsSync(desktopFile)).toBe(true);
      const content = readFileSync(desktopFile, 'utf8');
      expect(content).toContain('--minimized');
      expect(content).toContain('X-GNOME-Autostart-enabled=true');

      applyAutostartSetting(false, true, 'linux', dir);
      expect(existsSync(desktopFile)).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('omits --minimized when startMinimized is false', () => {
    const content = buildLinuxDesktopEntry('/opt/Study Planner/study-planner', false);
    expect(content).not.toContain('--minimized');
  });
});
