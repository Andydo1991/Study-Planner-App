import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app, type BrowserWindow } from 'electron';
import { APP_ID } from '../shared/constants/defaults';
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

  registerIpcHandlers({
    services,
    logger,
    dbHealth,
    quarantinedDbPath: null,
    hasTray: false,
    paths: { userDataPath, dbPath, backupsDir, logsDir },
    getLocale: () => services?.settings.getAll().general.language ?? 'en',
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
