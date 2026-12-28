import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type Database from 'better-sqlite3';
import { app, globalShortcut, Menu, nativeTheme, type BrowserWindow } from 'electron';
import { APP_ID, DEFAULT_FOCUS_BLOCKER } from '../shared/constants/defaults';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';
import { createMainI18n } from '../shared/i18n/initI18next';
import { normalizeOsLocale } from '../shared/i18n/locales';
import { err, ok } from '../shared/types/common';
import type { AppScreen, AppSettings, SupportedLocale } from '../shared/types/dto';
import { applyAutostartSetting } from './autostart/autostartManager';
import { acquireSingleInstanceLock } from './app/singleInstance';
import { installSecurityPolicies } from './app/csp';
import { applyWindowTitleBarTheme, createMainWindow } from './app/window';
import { listBackupFiles, runAutoBackupIfDue } from './db/backup';
import { openDatabase, runQuickCheck } from './db/connection';
import {
  createManualBackup,
  exportDatabaseToJsonDialog,
  importDatabaseFromJsonDialog,
  recoverDatabaseAction,
  restoreDatabaseFromBackupName,
} from './db/dataTransferHandlers';
import { runMigrations } from './db/migrator';
import { quarantineCorruptDb } from './db/recovery';
import { createAppServices, type AppServices } from './db/sqliteRepositories';
import { createLibraryRepo } from './db/sqliteLibraryRepo';
import { registerIpcHandlers } from './ipc/registerIpcHandlers';
import { FocusGuardManager } from './focus/focusGuard';
import { LibraryStorage } from './library/libraryStorage';
import { RotatingLogger } from './logger/rotatingLogger';
import { NativeNotifier, resolveIconPath } from './notifications/nativeNotifier';
import { SchedulerRunner } from './scheduler/schedulerRunner';
import { TrayManager } from './tray/trayManager';
import { UpdateManager } from './updater/updateManager';

let mainWindow: BrowserWindow | null = null;
let isQuitting = false;
let schedulerRunner: SchedulerRunner | null = null;
let trayManager: TrayManager | null = null;
let focusGuard: FocusGuardManager | null = null;
let updateManager: UpdateManager | null = null;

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
    if (!globalShortcut.register(accelerator.trim(), onTrigger)) {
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
    app.setAppUserModelId(app.isPackaged ? APP_ID : `${APP_ID}.dev`);
  }
  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
  }

  const userDataPath = process.env['STUDY_PLANNER_DATA_DIR'] || app.getPath('userData');
  const logsDir = join(userDataPath, 'logs');
  const backupsDir = join(userDataPath, 'backups');
  const defaultLibraryDir = join(userDataPath, 'library');
  const dbPath = join(userDataPath, 'study-planner.db');
  const migrationsDir = resolveMigrationsDir();

  const logger = new RotatingLogger(logsDir);
  installSecurityPolicies();

  let dbHealth: 'ok' | 'corrupted' = 'ok';
  let quarantinedDbPath: string | null = null;
  let dbInstance: Database.Database | null = null;
  let services: AppServices | null = null;

  try {
    const db = openDatabase(dbPath);
    if (!runQuickCheck(db)) {
      db.close();
      dbHealth = 'corrupted';
      quarantinedDbPath = quarantineCorruptDb(dbPath);
      logger.error('db', `SQLite quick_check failed; quarantined at ${quarantinedDbPath}`);
    } else {
      await runMigrations(db, migrationsDir, backupsDir);
      dbInstance = db;
      services = createAppServices(db);
      const s = services.settings.getAll();
      if (s.data.autoBackupEnabled) {
        await runAutoBackupIfDue(db, backupsDir, s.data.backupRetentionCount);
      }
    }
  } catch (error) {
    dbHealth = 'corrupted';
    const errCode = (error as { code?: string } | null)?.code;
    const errMsg = error instanceof Error ? error.message : String(error);
    const isNativeLoadError =
      errCode === 'ERR_DLOPEN_FAILED' ||
      errCode === 'MODULE_NOT_FOUND' ||
      /not a valid Win32 application/i.test(errMsg);
    if (!isNativeLoadError) {
      quarantinedDbPath = quarantineCorruptDb(dbPath);
    }
    logger.error('db', `Failed to open DB: ${errMsg}`);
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

  nativeTheme.on('updated', () => {
    const currentTheme = services?.settings.getAll().general.theme ?? 'system';
    applyWindowTitleBarTheme(mainWindow, currentTheme);
  });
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
      if (entityId) services.tasks.toggleStatus(entityId, 'completed');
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

  focusGuard = new FocusGuardManager({
    getConfig: () => services?.settings.getAll().focus.blocker ?? DEFAULT_FOCUS_BLOCKER,
    getMainWindow: () => mainWindow,
    onBlockedNotify: (ev) => notifier.showFocusBlocked(ev),
    onStatusChanged: (status) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC_CHANNELS.EVENT_FOCUS_GUARD_STATUS, status);
      }
    },
    logger,
  });

  const safeCloseDb = (): void => {
    if (!dbInstance) return;
    try {
      dbInstance.close();
    } catch {
      // Ignore close error if already closed
    }
    dbInstance = null;
  };

  updateManager = new UpdateManager({
    getSettings: () =>
      services?.settings.getAll().updates ?? {
        autoCheckEnabled: false,
        includePrereleases: false,
        dismissedVersion: null,
        lastCheckedAt: null,
      },
    updateSettings: (patch) => {
      if (!services) return;
      const current = services.settings.getAll().updates;
      services.settings.update({ updates: { ...current, ...patch } });
    },
    logger,
    onStatusChanged: (status) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(IPC_CHANNELS.EVENT_UPDATE_STATUS, status);
      }
    },
    onUpdateAvailableNotify: (release) => {
      if (services?.settings.getAll().notifications.masterEnabled !== false) {
        notifier.showUpdateAvailable(release.version, () => ensureWindowShown());
      }
    },
    onRequestQuit: () => {
      isQuitting = true;
      focusGuard?.stop(true);
      schedulerRunner?.stop();
      updateManager?.stop();
      safeCloseDb();
      app.quit();
    },
  });

  const applySideEffects = (updated: AppSettings): void => {
    nativeTheme.themeSource = updated.general.theme;
    applyWindowTitleBarTheme(mainWindow, updated.general.theme);
    if (updated.general.language !== mainI18n.language) {
      void mainI18n.changeLanguage(updated.general.language).then(() => trayManager?.rebuildMenu());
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
    focusGuard?.updateConfig();
    updateManager?.onSettingsChanged(updated.updates);
    schedulerRunner?.tick();
  };

  const libraryStorage = new LibraryStorage(
    () => services?.settings.getAll().data.libraryRootPath || defaultLibraryDir,
  );

  const wireIpc = (): void => {
    registerIpcHandlers(
      {
        services,
        logger,
        dbHealth,
        quarantinedDbPath,
        hasTray,
        paths: { userDataPath, dbPath, backupsDir, logsDir, libraryDir: libraryStorage.getRootPath() },
        getLocale: () => (mainI18n.language as SupportedLocale) ?? 'en',
        onSettingsUpdated: applySideEffects,
        onSendTestNotification: async () => notifier.sendTest(hasTray),
        onGetNotificationStatus: () => notifier.getStatus(hasTray),
        onExportJson: async (input) =>
          services
            ? exportDatabaseToJsonDialog(mainWindow, services, input?.password)
            : ok({ canceled: true }),
        onImportJson: async (input) => {
          if (!services) return ok({ canceled: true });
          const res = await importDatabaseFromJsonDialog(mainWindow, services, logger, input);
          if (res.ok && !res.data.canceled && !res.data.needsPassword) {
            applySideEffects(services.settings.getAll());
            mainWindow?.webContents.send(IPC_CHANNELS.EVENT_DATA_CHANGED, { scopes: ['all'] });
          }
          return res;
        },
        onListBackups: () => listBackupFiles(backupsDir),
        onCreateBackup: async () => {
          if (!dbInstance) throw new Error('Database not open');
          return createManualBackup(dbInstance, backupsDir);
        },
        onRestoreBackup: async (fileName) => {
          const res = await restoreDatabaseFromBackupName(
            fileName,
            backupsDir,
            dbPath,
            migrationsDir,
            () => dbInstance,
            (nextDb, nextSvc) => {
              dbInstance = nextDb;
              services = nextSvc;
            },
          );
          if (res.ok && services) {
            dbHealth = 'ok';
            quarantinedDbPath = null;
            wireIpc();
            applySideEffects(services.settings.getAll());
            mainWindow?.webContents.send(IPC_CHANNELS.EVENT_DATA_CHANGED, { scopes: ['all'] });
          }
          return res;
        },
        onResetAllData: async (reopenWizard) => {
          if (!services) return err('DB_CORRUPTED', 'errors:db.corrupted');
          services.export.resetAllData(services.settings, services.programs, { reopenWizard });
          libraryStorage.clearAllBlobs();
          applySideEffects(services.settings.getAll());
          mainWindow?.webContents.send(IPC_CHANNELS.EVENT_DATA_CHANGED, { scopes: ['all'] });
          return ok(undefined);
        },
        onRecoverDb: async (action, backupFileName) => {
          const res = await recoverDatabaseAction(
            action,
            backupFileName,
            backupsDir,
            dbPath,
            migrationsDir,
            () => dbInstance,
            (nextDb, nextSvc) => {
              dbInstance = nextDb;
              services = nextSvc;
            },
          );
          if (res.ok && services) {
            dbHealth = 'ok';
            quarantinedDbPath = null;
            wireIpc();
            schedulerRunner?.stop();
            schedulerRunner = new SchedulerRunner(services, notifier, logger);
            schedulerRunner.start();
          }
          return res;
        },
      },
      {
        onFocusComplete: (mode) => {
          if (services?.settings.getAll().notifications.types.focusEnd) {
            notifier.showFocusComplete(mode);
          }
        },
        onStartFocusGuard: () =>
          focusGuard?.start() ?? {
            active: false,
            supported: false,
            platform: process.platform,
            blockedCount: 0,
            lastBlocked: null,
          },
        onStopFocusGuard: () =>
          focusGuard?.stop() ?? {
            active: false,
            supported: false,
            platform: process.platform,
            blockedCount: 0,
            lastBlocked: null,
          },
        onGetFocusGuardStatus: () =>
          focusGuard?.getStatus() ?? {
            active: false,
            supported: false,
            platform: process.platform,
            blockedCount: 0,
            lastBlocked: null,
          },
        onListRunningApps: async () => (await focusGuard?.listRunningApps()) ?? [],
      },
      services && dbInstance
        ? {
            services,
            libraryRepo: createLibraryRepo(dbInstance),
            storage: libraryStorage,
            logger,
            getGeneralFolderName: () => String(mainI18n.t('modules:library.generalFolder')),
            getParentWindow: () => mainWindow,
          }
        : undefined,
      updateManager ? { updateManager, logger } : undefined,
    );
  };

  wireIpc();

  const createWindowInstance = (): BrowserWindow => {
    const rawSettings = services?.settings.getAll();
    const theme = rawSettings?.general.theme ?? 'system';
    const isDark = theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors);
    const backgroundColor = isDark ? '#12101b' : '#faf8f3';
    const hiddenFlag = process.argv.includes('--hidden') || process.argv.includes('--minimized');
    const startMin = hiddenFlag && hasTray && (rawSettings?.startup.startMinimized ?? true);
    const bootSplash = startMin ? '0' : '1';
    const win = createMainWindow({
      userDataPath,
      startMinimized: startMin,
      backgroundColor,
      isDark,
      additionalArguments: [
        `--boot-theme=${theme}`,
        `--boot-lang=${initialLocale}`,
        `--boot-splash=${bootSplash}`,
        `--boot-version=${app.getVersion()}`,
      ],
      iconPath: resolveIconPath(process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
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

  nativeTheme.on('updated', () => {
    const currentTheme = services?.settings.getAll().general.theme ?? 'system';
    applyWindowTitleBarTheme(mainWindow, currentTheme);
  });

  if (services) {
    const s = services.settings.getAll();
    registerGlobalQuickAdd(
      s.shortcuts.globalQuickAdd,
      () => ensureWindowShown(undefined, undefined, true),
      logger,
    );
    schedulerRunner = new SchedulerRunner(services, notifier, logger);
    schedulerRunner.start();
    updateManager?.start();
  }
}

if (acquireSingleInstanceLock(() => mainWindow)) {
  void app.whenReady().then(bootstrapMain);

  app.on('before-quit', () => {
    isQuitting = true;
    focusGuard?.stop(true);
    schedulerRunner?.stop();
    updateManager?.stop();
    globalShortcut.unregisterAll();
    trayManager?.destroy();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && (!trayManager?.hasTray || isQuitting)) {
      app.quit();
    }
  });
}
