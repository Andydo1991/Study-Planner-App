import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type Database from 'better-sqlite3';

interface MigrationFile {
  version: number;
  name: string;
  sql: string;
}

function loadMigrationFiles(migrationsDir: string): MigrationFile[] {
  if (!existsSync(migrationsDir)) {
    return [];
  }
  const files = readdirSync(migrationsDir)
    .filter((f) => /^\d+_.*\.sql$/.test(f))
    .sort((a, b) => a.localeCompare(b));

  return files.map((file) => {
    const versionPart = file.split('_')[0] ?? '0';
    return {
      version: Number(versionPart),
      name: file,
      sql: readFileSync(join(migrationsDir, file), 'utf8'),
    };
  });
}

export async function runMigrations(
  db: Database.Database,
  migrationsDir: string,
  backupDir?: string,
): Promise<number[]> {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare('SELECT version FROM schema_migrations').all() as Array<{
    version: number;
  }>;
  const applied = new Set(appliedRows.map((r) => r.version));

  const allMigrations = loadMigrationFiles(migrationsDir);
  const pending = allMigrations.filter((m) => !applied.has(m.version));
  if (pending.length === 0) {
    return [];
  }

  // Create a safety snapshot before altering an existing database
  if (applied.size > 0 && backupDir && !db.memory) {
    mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const firstVer = pending[0]?.version ?? 0;
    await db.backup(join(backupDir, `pre-migration-v${firstVer}-${stamp}.db`));
  }

  const appliedNow: number[] = [];
  const insertRecord = db.prepare(
    'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
  );

  for (const migration of pending) {
    const disableFk = migration.sql.includes('-- pragma:disable-fk');
    if (disableFk) {
      db.pragma('foreign_keys = OFF');
    }
    try {
      const applyOne = db.transaction(() => {
        db.exec(migration.sql);
        insertRecord.run(migration.version, migration.name, new Date().toISOString());
      });
      applyOne();
    } finally {
      if (disableFk) {
        db.pragma('foreign_keys = ON');
      }
    }
    if (disableFk) {
      const fkViolations = db.pragma('foreign_key_check') as unknown[];
      if (fkViolations.length > 0) {
        throw new Error(
          `Foreign key integrity check failed after ${migration.name}: ${JSON.stringify(fkViolations)}`,
        );
      }
    }
    appliedNow.push(migration.version);
  }

  return appliedNow;
}
