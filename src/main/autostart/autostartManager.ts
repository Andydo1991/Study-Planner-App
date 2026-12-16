import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { app } from 'electron';

export function buildLinuxDesktopEntry(execPath: string, startMinimized: boolean): string {
  const args = startMinimized ? ' --minimized' : '';
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Version=1.0',
    'Name=Study Planner',
    'Comment=Offline IB Diploma Study Planner',
    `Exec="${execPath}"${args}`,
    'Terminal=false',
    'Categories=Education;',
    'X-GNOME-Autostart-enabled=true',
    '',
  ].join('\n');
}

export function applyAutostartSetting(
  launchAtLogin: boolean,
  startMinimized: boolean,
  platform: NodeJS.Platform = process.platform,
  linuxAutostartDir: string = join(homedir(), '.config', 'autostart'),
): void {
  if (platform === 'linux') {
    const desktopPath = join(linuxAutostartDir, 'study-planner.desktop');
    if (launchAtLogin) {
      mkdirSync(linuxAutostartDir, { recursive: true });
      writeFileSync(desktopPath, buildLinuxDesktopEntry(process.execPath, startMinimized), 'utf8');
    } else if (existsSync(desktopPath)) {
      unlinkSync(desktopPath);
    }
    return;
  }

  app.setLoginItemSettings({
    openAtLogin: launchAtLogin,
    openAsHidden: startMinimized,
    args: startMinimized ? ['--minimized'] : [],
  });
}
