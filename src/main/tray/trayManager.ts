import { existsSync } from 'node:fs';
import { Menu, Tray, nativeImage } from 'electron';
import type { i18n as I18nInstance } from 'i18next';
import type { RotatingLogger } from '../logger/rotatingLogger';
import { resolveIconPath } from '../notifications/nativeNotifier';

export interface TrayManagerDeps {
  i18n: I18nInstance;
  logger: RotatingLogger;
  onOpenApp: () => void;
  onQuickAdd: () => void;
  onOpenToday: () => void;
  onQuit: () => void;
}

function detectLinuxTrayAvailable(): boolean {
  if (process.platform !== 'linux') return true;
  if (!process.env['DBUS_SESSION_BUS_ADDRESS']) return false;
  const desktop = (process.env['XDG_CURRENT_DESKTOP'] ?? '').toLowerCase();
  // Stock GNOME ships without an AppIndicator/StatusNotifier host by default
  if (desktop.includes('gnome') && !process.env['STUDY_PLANNER_FORCE_TRAY']) {
    return false;
  }
  return true;
}

export class TrayManager {
  private tray: Tray | null = null;
  public hasTray = false;

  constructor(private readonly deps: TrayManagerDeps) {}

  init(): boolean {
    if (!detectLinuxTrayAvailable()) {
      this.deps.logger.info(
        'tray',
        'Linux desktop has no tray host; enabling no-tray safe fallback',
      );
      this.hasTray = false;
      return false;
    }

    try {
      const iconName = process.platform === 'darwin' ? 'tray-Template.png' : 'tray.png';
      const iconPath = resolveIconPath(iconName);
      const img = existsSync(iconPath)
        ? nativeImage.createFromPath(iconPath)
        : nativeImage.createEmpty();

      if (process.platform === 'darwin') {
        img.setTemplateImage(true);
      }

      this.tray = new Tray(img);
      this.tray.setToolTip(this.deps.i18n.t('common:app.name'));
      this.tray.on('click', () => this.deps.onOpenApp());
      this.rebuildMenu();
      this.hasTray = true;
      return true;
    } catch (error) {
      this.deps.logger.warn(
        'tray',
        `Tray creation failed; falling back to no-tray quit: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.hasTray = false;
      return false;
    }
  }

  rebuildMenu(): void {
    if (!this.tray) return;
    const { t } = this.deps.i18n;
    const menu = Menu.buildFromTemplate([
      { label: t('notifications:tray.openApp'), click: () => this.deps.onOpenApp() },
      { label: t('notifications:tray.quickAdd'), click: () => this.deps.onQuickAdd() },
      { label: t('notifications:tray.today'), click: () => this.deps.onOpenToday() },
      { type: 'separator' },
      { label: t('notifications:tray.quit'), click: () => this.deps.onQuit() },
    ]);
    this.tray.setToolTip(t('common:app.name'));
    this.tray.setContextMenu(menu);
  }

  destroy(): void {
    this.tray?.destroy();
    this.tray = null;
  }
}
