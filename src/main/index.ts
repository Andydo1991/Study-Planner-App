import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app, globalShortcut, nativeTheme, type BrowserWindow } from 'electron';
import { APP_ID } from '../shared/constants/defaults';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';
import { createMainI18n } from '../shared/i18n/initI18next';
import { normalizeOsLocale } from '../shared/i18n/locales';
import type { AppScreen, AppSettings, SupportedLocale } from '../shared/types/dto';
import { applyAutostartSetting } from './autostart/autostartManager';
import { acquireSingleInstanceLock } from './app/singleInstance';
import { installSecurityPolicies } from './app/csp';
import { createMainWindow } from './app/window';
import { openDatabase, runQuickCheck } from './db/connection';
import { runMigrations } from './db/migrator';
import { createAppServices, type AppServices } from './db/sqliteRepositories';
import { registerIpcHandlers } from './ipc/registerIpcHandlers';
import { RotatingLogger } from './logger/rotatingLogger';
import { NativeNotifier, resolveIconPath } from './notifications/nativeNotifier';
import { SchedulerRunner } from './scheduler/schedulerRunner';
import { TrayManager } from './tray/trayManager';

let mainWindow: BrowserWindow | null = null;
let isQuitting = false;
let schedulerRunner: SchedulerRunner | null = null;
let trayManager: TrayManager | null = null;

function resolveMigrationsDir(): string {
  const packagedPath = join(process.resourcesPath, 'migrations');
  if (app.isPackaged && existsSync(packagedPath)) {
    return packagedPath;
  }
  return join(app.getAppPath(), 'migrations');
}

function registerGlobalQuickAdd(
  accelerator: string | null,
  onTrigger: () => void,
  logger: RotatingLogger,
): void {
  globalShortcut.unregisterAll();
  if (!accelerator || !accelerator.trim()) return;
  try {
    const ok = globalShortcut.register(accelerator.trim(), onTrigger);
    if (!ok) {
      logger.warn('shortcuts', `Failed to register global shortcut: ${accelerator}`);
    }
  } catch (error) {
    logger.warn(
      'shortcuts',
      `Invalid global shortcut ${accelerator}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

async function bootstrapMain(): Promise<void> {
  if (process.platform === 'win32') {
    app.setAppUserModelId(APP_ID);
  }

  const userDataPath = app.getPath('userData');
  const logsDir = join(userDataPath, 'logs');
  const backupsDir = join(userDataPath, 'backups');
  const dbPath = join(userDataPath, 'study-planner.db');

  const logger = new RotatingLogger(logsDir);
  installSecurityPolicies();

  let dbHealth: 'ok' | 'corrupted' = 'ok';
  let services: AppServices | null = null;

  try {
    const db = openDatabase(dbPath);
    if (!runQuickCheck(db)) {
      db.close();
      dbHealth = 'corrupted';
      logger.error('db', 'SQLite quick_check failed on startup');
    } else {
      await runMigrations(db, resolveMigrationsDir(), backupsDir);
      services = createAppServices(db);
    }
  } catch (error) {
    dbHealth = 'corrupted';
    logger.error(
      'db',
      `Failed to open DB: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const detectedLocale = normalizeOsLocale(app.getLocale());
  let initialLocale: SupportedLocale = detectedLocale;
  if (services) {
    const rawSettings = services.settings.getAll();
    if (rawSettings.onboardingCompleted) {
      initialLocale = rawSettings.general.language;
    } else {
      services.settings.update({ general: { ...rawSettings.general, language: detectedLocale } });
    }
    nativeTheme.themeSource = rawSettings.general.theme;
  }
  const mainI18n = await createMainI18n(initialLocale);

  const ensureWindowShown = (navigateTo?: AppScreen, entityId?: string, quickAdd = false): void => {
    if (!mainWindow) {
      mainWindow = createWindowInstance();
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    if (navigateTo) {
      mainWindow.webContents.send(IPC_CHANNELS.EVENT_NAVIGATE, { route: navigateTo, entityId });
    }
    if (quickAdd) {
      mainWindow.webContents.send(IPC_CHANNELS.EVENT_OPEN_QUICK_ADD);
    }
  };

  trayManager = new TrayManager({
    i18n: mainI18n,
    logger,
    onOpenApp: () => ensureWindowShown(),
    onQuickAdd: () => ensureWindowShown(undefined, undefined, true),
    onOpenToday: () => ensureWindowShown('today'),
    onQuit: () => {
      isQuitting = true;
      app.quit();
    },
  });
  const hasTray = trayManager.init();

  const notifier = new NativeNotifier({
    i18n: mainI18n,
    logger,
    getSoundEnabled: () => services?.settings.getAll().notifications.soundEnabled ?? true,
    getSnoozeMinutes: () => services?.settings.getAll().notifications.snoozeDurations[0] ?? 10,
    onNavigate: (route, entityId) => ensureWindowShown(route, entityId),
    onMarkDone: (reminderId, entityId) => {
      if (!services) return;
      if (entityId) {
        services.tasks.toggleStatus(entityId, 'completed');
      }
      services.reminders.updateStatus(reminderId, 'dismissed', null, new Date().toISOString());
      services.reminders.updateLogAction(reminderId, 'marked_done');
      mainWindow?.webContents.send(IPC_CHANNELS.EVENT_DATA_CHANGED, { scopes: ['tasks'] });
    },
    onSnooze: (reminderId, minutes) => {
      if (!services) return;
      const nowIso = new Date().toISOString();
      const until = new Date(Date.now() + minutes * 60_000).toISOString();
      services.reminders.updateStatus(reminderId, 'snoozed', until, nowIso);
      services.reminders.updateLogAction(reminderId, 'snoozed');
    },
  });

  const applySideEffects = (updated: AppSettings): void => {
    nativeTheme.themeSource = updated.general.theme;
    if (updated.general.language !== mainI18n.language) {
      void mainI18n.changeLanguage(updated.general.language).then(() => {
        trayManager?.rebuildMenu();
      });
      mainWindow?.webContents.send(IPC_CHANNELS.EVENT_LOCALE_CHANGED, {
        locale: updated.general.language,
      });
    }
    applyAutostartSetting(updated.startup.launchAtLogin, updated.startup.startMinimized);
    registerGlobalQuickAdd(
      updated.shortcuts.globalQuickAdd,
      () => ensureWindowShown(undefined, undefined, true),
      logger,
    );
    schedulerRunner?.tick();
  };

  registerIpcHandlers(
    {
      services,
      logger,
      dbHealth,
      quarantinedDbPath: null,
      hasTray,
      paths: { userDataPath, dbPath, backupsDir, logsDir },
      getLocale: () => (mainI18n.language as SupportedLocale) ?? 'en',
      onSettingsUpdated: applySideEffects,
      onSendTestNotification: async () => notifier.sendTest(hasTray),
      onGetNotificationStatus: () => notifier.getStatus(hasTray),
    },
    {
      onFocusComplete: (mode) => {
        if (services?.settings.getAll().notifications.types.focusEnd) {
          notifier.showFocusComplete(mode);
        }
      },
    },
  );

  const createWindowInstance = (): BrowserWindow => {
    const startMin =
      process.argv.includes('--minimized') &&
      hasTray &&
      (services?.settings.getAll().startup.startMinimized ?? true);
    const win = createMainWindow({
      userDataPath,
      startMinimized: startMin,
      iconPath: resolveIconPath('icon.png'),
      onCloseAttempt: (event, targetWin) => {
        const closeToTray = services?.settings.getAll().startup.closeToTray ?? true;
        if (!isQuitting && hasTray && closeToTray) {
          event.preventDefault();
          targetWin.hide();
        }
      },
    });
    win.on('closed', () => {
      mainWindow = null;
    });
    return win;
  };

  mainWindow = createWindowInstance();

  if (services) {
    const s = services.settings.getAll();
    registerGlobalQuickAdd(
      s.shortcuts.globalQuickAdd,
      () => ensureWindowShown(undefined, undefined, true),
      logger,
    );
    schedulerRunner = new SchedulerRunner(services, notifier, logger);
    schedulerRunner.start();
  }
}

if (acquireSingleInstanceLock(() => mainWindow)) {
  void app.whenReady().then(bootstrapMain);

  app.on('before-quit', () => {
    isQuitting = true;
    schedulerRunner?.stop();
    globalShortcut.unregisterAll();
    trayManager?.destroy();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && (!trayManager?.hasTray || isQuitting)) {
      app.quit();
    }
  });
}
