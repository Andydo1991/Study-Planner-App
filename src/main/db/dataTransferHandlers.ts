import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { app, dialog, type BrowserWindow } from 'electron';
import { ExportBundleSchema } from '../../shared/schemas/exportSchema';
import { err, ok, type Result } from '../../shared/types/common';
import { createDatabaseBackup, listBackupFiles } from './backup';
import { openDatabase, runQuickCheck } from './connection';
import { runMigrations } from './migrator';
import { restoreFromBackupFile } from './recovery';
import { createAppServices, type AppServices } from './sqliteRepositories';
import type Database from 'better-sqlite3';
import type { RotatingLogger } from '../logger/rotatingLogger';

export async function exportDatabaseToJsonDialog(
  win: BrowserWindow | null,
  services: AppServices,
): Promise<Result<{ canceled: boolean; filePath?: string }>> {
  const res = await (win
    ? dialog.showSaveDialog(win, {
        defaultPath: `study-planner-export-${new Date().toISOString().slice(0, 10)}.json`,
        filters: [{ name: 'JSON', extensions: ['json'] }],
      })
    : dialog.showSaveDialog({
        defaultPath: `study-planner-export-${new Date().toISOString().slice(0, 10)}.json`,
        filters: [{ name: 'JSON', extensions: ['json'] }],
      }));
  if (res.canceled || !res.filePath) {
    return ok({ canceled: true });
  }
  const bundle = services.export.exportBundle(app.getVersion());
  writeFileSync(res.filePath, JSON.stringify(bundle, null, 2), 'utf8');
  return ok({ canceled: false, filePath: res.filePath });
}

export async function importDatabaseFromJsonDialog(
  win: BrowserWindow | null,
  services: AppServices,
  logger: RotatingLogger,
): Promise<Result<{ canceled: boolean; counts?: Record<string, number> }>> {
  const res = await (win
    ? dialog.showOpenDialog(win, {
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }],
      })
    : dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'JSON', extensions: ['json'] }],
      }));
  if (res.canceled || !res.filePaths[0]) {
    return ok({ canceled: true });
  }
  try {
    const raw = JSON.parse(readFileSync(res.filePaths[0], 'utf8')) as unknown;
    const parsed = ExportBundleSchema.safeParse(raw);
    if (!parsed.success) {
      return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
    }
    const importRes = services.export.importBundle(parsed.data);
    if (!importRes.ok) return importRes;
    return ok({ canceled: false, counts: importRes.data });
  } catch (error) {
    logger.error(
      'import',
      `Import JSON failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
  }
}

export async function restoreDatabaseFromBackupName(
  fileName: string,
  backupsDir: string,
  dbPath: string,
  migrationsDir: string,
  getDb: () => Database.Database | null,
  setDb: (nextDb: Database.Database | null, nextServices: AppServices | null) => void,
): Promise<Result<void>> {
  const targetBackup = listBackupFiles(backupsDir).find((b) => b.fileName === fileName);
  if (!targetBackup) {
    return err('NOT_FOUND', 'errors:common.notFound');
  }

  const currentDb = getDb();
  if (currentDb) {
    currentDb.close();
    setDb(null, null);
  }

  const res = restoreFromBackupFile(targetBackup.filePath, dbPath);
  if (!res.ok) return res;

  const reopened = openDatabase(dbPath);
  if (!runQuickCheck(reopened)) {
    reopened.close();
    return err('DB_CORRUPTED', 'errors:db.corrupted');
  }
  await runMigrations(reopened, migrationsDir, backupsDir);
  setDb(reopened, createAppServices(reopened));
  return ok(undefined);
}

export async function recoverDatabaseAction(
  action: 'restore_backup' | 'reset_empty',
  backupFileName: string | undefined,
  backupsDir: string,
  dbPath: string,
  migrationsDir: string,
  getDb: () => Database.Database | null,
  setDb: (nextDb: Database.Database | null, nextServices: AppServices | null) => void,
): Promise<Result<void>> {
  if (action === 'restore_backup') {
    const chosen = backupFileName ?? listBackupFiles(backupsDir)[0]?.fileName;
    if (!chosen) return err('NOT_FOUND', 'errors:common.notFound');
    return restoreDatabaseFromBackupName(chosen, backupsDir, dbPath, migrationsDir, getDb, setDb);
  }

  const currentDb = getDb();
  if (currentDb) {
    currentDb.close();
  }
  const fresh = openDatabase(dbPath);
  await runMigrations(fresh, migrationsDir, backupsDir);
  setDb(fresh, createAppServices(fresh));
  return ok(undefined);
}

export async function createManualBackup(
  db: Database.Database,
  backupsDir: string,
): Promise<ReturnType<typeof createDatabaseBackup>> {
  return createDatabaseBackup(db, backupsDir, 'manual');
}

export function resolveBackupPath(backupsDir: string, fileName: string): string {
  return join(backupsDir, fileName);
}
