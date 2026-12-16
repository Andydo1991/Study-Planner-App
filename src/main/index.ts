import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app, type BrowserWindow } from 'electron';
import { APP_ID } from '../shared/constants/defaults';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';
import { createMainI18n } from '../shared/i18n/initI18next';
import { normalizeOsLocale } from '../shared/i18n/locales';
import type { SupportedLocale } from '../shared/types/dto';
import { acquireSingleInstanceLock } from './app/singleInstance';
import { installSecurityPolicies } from './app/csp';
import { createMainWindow } from './app/window';
import { openDatabase, runQuickCheck } from './db/connection';
import { runMigrations } from './db/migrator';
import { createAppServices, type AppServices } from './db/sqliteRepositories';
import { registerIpcHandlers } from './ipc/registerIpcHandlers';
import { RotatingLogger } from './logger/rotatingLogger';

let mainWindow: BrowserWindow | null = null;

function resolveMigrationsDir(): string {
  const packagedPath = join(process.resourcesPath, 'migrations');
  if (app.isPackaged && existsSync(packagedPath)) {
    return packagedPath;
  }
  return join(app.getAppPath(), 'migrations');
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
  }
  const mainI18n = await createMainI18n(initialLocale);

  registerIpcHandlers({
    services,
    logger,
    dbHealth,
    quarantinedDbPath: null,
    hasTray: false,
    paths: { userDataPath, dbPath, backupsDir, logsDir },
    getLocale: () => (mainI18n.language as SupportedLocale) ?? 'en',
    onSettingsUpdated: (updated) => {
      if (updated.general.language !== mainI18n.language) {
        void mainI18n.changeLanguage(updated.general.language);
        mainWindow?.webContents.send(IPC_CHANNELS.EVENT_LOCALE_CHANGED, {
          locale: updated.general.language,
        });
      }
    },
  });

  mainWindow = createMainWindow({
    userDataPath,
    startMinimized: false,
    onCloseAttempt: () => {
      // M5 will wire close-to-tray here
    },
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (acquireSingleInstanceLock(() => mainWindow)) {
  void app.whenReady().then(bootstrapMain);

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
