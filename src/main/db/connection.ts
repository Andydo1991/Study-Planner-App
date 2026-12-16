import Database from 'better-sqlite3';

export function openDatabase(dbPath: string): Database.Database {
  const db = new Database(dbPath);
  try {
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');
    db.pragma('synchronous = NORMAL');
    return db;
  } catch (error) {
    try {
      db.close();
    } catch {
      // Ensure native file handle is released if pragma fails on corrupt DB
    }
    throw error;
  }
}

export function runQuickCheck(db: Database.Database): boolean {
  try {
    const row = db.pragma('quick_check', { simple: true }) as unknown;
    return row === 'ok';
  } catch {
    return false;
  }
}
