import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import type { BackupFileInfo } from '../../shared/types/dto';
import { runQuickCheck } from './connection';

export function listBackupFiles(backupsDir: string): BackupFileInfo[] {
  if (!existsSync(backupsDir)) return [];
  return readdirSync(backupsDir)
    .filter((f) => f.endsWith('.db'))
    .map((fileName) => {
      const filePath = join(backupsDir, fileName);
      const st = statSync(filePath);
      return {
        fileName,
        filePath,
        sizeBytes: st.size,
        createdAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createDatabaseBackup(
  db: Database.Database,
  backupsDir: string,
  prefix = 'study-planner',
): Promise<BackupFileInfo> {
  mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const fileName = `${prefix}-${stamp}.db`;
  const filePath = join(backupsDir, fileName);
  await db.backup(filePath);
  const st = statSync(filePath);
  return {
    fileName,
    filePath,
    sizeBytes: st.size,
    createdAt: st.mtime.toISOString(),
  };
}

export function pruneBackups(backupsDir: string, retentionCount: number): void {
  const autoFiles = listBackupFiles(backupsDir).filter((b) =>
    b.fileName.startsWith('study-planner-'),
  );
  if (autoFiles.length <= retentionCount) return;
  for (const old of autoFiles.slice(retentionCount)) {
    try {
      unlinkSync(old.filePath);
    } catch {
      // Ignore locked backup file during cleanup
    }
  }
}

export async function runAutoBackupIfDue(
  db: Database.Database,
  backupsDir: string,
  retentionCount: number,
  nowMs = Date.now(),
): Promise<BackupFileInfo | null> {
  const existing = listBackupFiles(backupsDir).filter((b) =>
    b.fileName.startsWith('study-planner-'),
  );
  const latest = existing[0];
  if (latest) {
    const ageMs = nowMs - Date.parse(latest.createdAt);
    if (ageMs < 24 * 60 * 60 * 1000) {
      return null;
    }
  }
  const created = await createDatabaseBackup(db, backupsDir, 'study-planner');
  pruneBackups(backupsDir, retentionCount);
  return created;
}

export function verifyBackupFile(backupPath: string): boolean {
  if (!existsSync(backupPath)) return false;
  try {
    const testDb = new Database(backupPath, { readonly: true });
    const healthy = runQuickCheck(testDb);
    testDb.close();
    return healthy;
  } catch {
    return false;
  }
}
