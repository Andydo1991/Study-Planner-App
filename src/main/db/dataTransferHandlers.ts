import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { app, dialog, type BrowserWindow } from 'electron';
import {
  decodeSplannerArchive,
  encodeSplannerArchive,
  inspectSplannerHeader,
  isSplannerBuffer,
} from '../../core/backup/splannerCodec';
import { ExportBundleSchema } from '../../shared/schemas/exportSchema';
import { err, ok, type Result } from '../../shared/types/common';
import { createDatabaseBackup, listBackupFiles } from './backup';
import { openDatabase, runQuickCheck } from './connection';
import { runMigrations } from './migrator';
import { restoreFromBackupFile } from './recovery';
import { createAppServices, type AppServices } from './sqliteRepositories';
import type Database from 'better-sqlite3';
import type { RotatingLogger } from '../logger/rotatingLogger';

let pendingImportFilePath: string | null = null;

export async function exportDatabaseToJsonDialog(
  win: BrowserWindow | null,
  services: AppServices,
  password?: string,
): Promise<Result<{ canceled: boolean; filePath?: string; passwordProtected?: boolean }>> {
  const defaultPath = `study-planner-${new Date().toISOString().slice(0, 10)}.splanner`;
  const filters = [{ name: 'Study Planner Archive (*.splanner)', extensions: ['splanner'] }];
  const res = await (win
    ? dialog.showSaveDialog(win, { defaultPath, filters })
    : dialog.showSaveDialog({ defaultPath, filters }));
  if (res.canceled || !res.filePath) {
    return ok({ canceled: true });
  }
  const bundle = services.export.exportBundle(app.getVersion());
  const cleanPwd = password && password.length > 0 ? password : undefined;
  const encoded = encodeSplannerArchive(bundle, cleanPwd);
  writeFileSync(res.filePath, encoded);
  return ok({
    canceled: false,
    filePath: res.filePath,
    passwordProtected: Boolean(cleanPwd),
  });
}

export async function importDatabaseFromJsonDialog(
  win: BrowserWindow | null,
  services: AppServices,
  logger: RotatingLogger,
  input?: { password?: string | undefined; cancelPending?: boolean | undefined },
): Promise<Result<{ canceled: boolean; needsPassword?: boolean; counts?: Record<string, number> }>> {
  if (input?.cancelPending) {
    pendingImportFilePath = null;
    return ok({ canceled: true });
  }

  let selectedPath: string | null = null;
  if (input?.password !== undefined && pendingImportFilePath) {
    selectedPath = pendingImportFilePath;
  } else {
    pendingImportFilePath = null;
    const filters = [
      { name: 'Study Planner Archive (*.splanner)', extensions: ['splanner'] },
      { name: 'Legacy JSON (*.json)', extensions: ['json'] },
    ];
    const res = await (win
      ? dialog.showOpenDialog(win, { properties: ['openFile'], filters })
      : dialog.showOpenDialog({ properties: ['openFile'], filters }));
    if (res.canceled || !res.filePaths[0]) {
      return ok({ canceled: true });
    }
    selectedPath = res.filePaths[0];
  }

  try {
    const fileBuffer = readFileSync(selectedPath);
    let rawData: unknown;

    if (isSplannerBuffer(fileBuffer)) {
      const header = inspectSplannerHeader(fileBuffer);
      if (!header.valid) {
        pendingImportFilePath = null;
        return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
      }
      if (header.passwordProtected && !input?.password) {
        pendingImportFilePath = selectedPath;
        return ok({ canceled: false, needsPassword: true });
      }
      const decoded = decodeSplannerArchive(fileBuffer, input?.password);
      if (!decoded.ok) {
        if (decoded.reason === 'WRONG_PASSWORD') {
          return err('VALIDATION_ERROR', 'errors:data.wrongPassword');
        }
        if (decoded.reason === 'PASSWORD_REQUIRED') {
          pendingImportFilePath = selectedPath;
          return err('VALIDATION_ERROR', 'errors:data.passwordRequired');
        }
        pendingImportFilePath = null;
        if (decoded.reason === 'UNSUPPORTED_VERSION') {
          return err('VALIDATION_ERROR', 'errors:data.unsupportedSchemaVersion');
        }
        return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
      }
      rawData = decoded.data;
    } else {
      pendingImportFilePath = null;
      rawData = JSON.parse(fileBuffer.toString('utf8')) as unknown;
    }

    pendingImportFilePath = null;
    const parsed = ExportBundleSchema.safeParse(rawData);
    if (!parsed.success) {
      return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
    }
    const importRes = services.export.importBundle(parsed.data);
    if (!importRes.ok) return importRes;
    return ok({ canceled: false, counts: importRes.data });
  } catch (error) {
    pendingImportFilePath = null;
    logger.error(
      'import',
      `Import archive failed: ${error instanceof Error ? error.message : String(error)}`,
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
