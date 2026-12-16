import { copyFileSync, existsSync, renameSync, unlinkSync } from 'node:fs';
import { err, ok, type Result } from '../../shared/types/common';
import { verifyBackupFile } from './backup';

export function quarantineCorruptDb(dbPath: string): string | null {
  if (!existsSync(dbPath)) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const quarantinedPath = `${dbPath}.corrupt-${stamp}`;
  renameSync(dbPath, quarantinedPath);
  for (const suffix of ['-wal', '-shm']) {
    const sidecar = `${dbPath}${suffix}`;
    if (existsSync(sidecar)) {
      try {
        renameSync(sidecar, `${quarantinedPath}${suffix}`);
      } catch {
        // Best-effort sidecar move
      }
    }
  }
  return quarantinedPath;
}

export function restoreFromBackupFile(backupPath: string, targetDbPath: string): Result<void> {
  if (!verifyBackupFile(backupPath)) {
    return err('DB_CORRUPTED', 'errors:db.corrupted');
  }
  for (const suffix of ['-wal', '-shm']) {
    const sidecar = `${targetDbPath}${suffix}`;
    if (existsSync(sidecar)) {
      unlinkSync(sidecar);
    }
  }
  copyFileSync(backupPath, targetDbPath);
  return ok(undefined);
}
