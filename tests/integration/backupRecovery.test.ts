import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodeSplannerArchive, encodeSplannerArchive } from '../../src/core/backup/splannerCodec';
import { listBackupFiles, runAutoBackupIfDue } from '../../src/main/db/backup';
import { openDatabase, runQuickCheck } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { quarantineCorruptDb, restoreFromBackupFile } from '../../src/main/db/recovery';
import { createAppServices } from '../../src/main/db/sqliteRepositories';
import { ExportBundleSchema } from '../../src/shared/schemas/exportSchema';

describe('JSON export/import, auto-backup & corrupted-DB recovery', () => {
  it('round-trips full database through ExportBundleSchema and importBundle', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db, {
      nowIso: () => '2026-12-16T10:00:00.000Z',
      todayLocalDate: () => '2026-12-16',
    });

    services.seed.seedSampleData('en', false);
    const bundle = services.export.exportBundle('1.0.0-rc.1');
    const validated = ExportBundleSchema.safeParse(bundle);
    expect(validated.success).toBe(true);
    if (!validated.success) return;

    // Wipe and re-import
    db.exec('DELETE FROM subjects; DELETE FROM tasks; DELETE FROM exams;');
    expect(services.subjects.list()).toHaveLength(0);

    const impRes = services.export.importBundle(validated.data);
    expect(impRes.ok).toBe(true);
    expect(services.subjects.list()).toHaveLength(3);
    expect(services.tasks.list({ status: 'all' })).toHaveLength(3);
    db.close();
  });

  it('creates automatic rolling backups, quarantines corrupt DB, and restores cleanly', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sp-rec-'));
    const dbPath = join(dir, 'study-planner.db');
    const backupsDir = join(dir, 'backups');

    try {
      const db = openDatabase(dbPath);
      await runMigrations(db, resolve('migrations'), backupsDir);
      const services = createAppServices(db);
      services.subjects.upsert({
        name: 'Economics',
        shortName: 'ECON',
        level: 'HL',
        color: '#16a34a',
      });

      const created = await runAutoBackupIfDue(db, backupsDir, 2);
      expect(created).not.toBeNull();
      expect(listBackupFiles(backupsDir)).toHaveLength(1);

      // Calling again within 24h skips creating a duplicate auto-backup
      const skipped = await runAutoBackupIfDue(db, backupsDir, 2);
      expect(skipped).toBeNull();
      db.close();

      // Corrupt the primary DB file intentionally
      writeFileSync(dbPath, 'NOT_A_VALID_SQLITE_HEADER_CORRUPTED', 'utf8');
      let isOk = true;
      try {
        const corruptDb = openDatabase(dbPath);
        isOk = runQuickCheck(corruptDb);
        corruptDb.close();
      } catch {
        isOk = false;
      }
      expect(isOk).toBe(false);

      const quarantined = quarantineCorruptDb(dbPath);
      expect(quarantined).not.toBeNull();
      expect(readFileSync(quarantined!, 'utf8')).toBe('NOT_A_VALID_SQLITE_HEADER_CORRUPTED');

      const latestBackup = listBackupFiles(backupsDir)[0]!;
      const restored = restoreFromBackupFile(latestBackup.filePath, dbPath);
      expect(restored.ok).toBe(true);

      const reopened = openDatabase(dbPath);
      try {
        expect(runQuickCheck(reopened)).toBe(true);
        const recoveredSubjects = createAppServices(reopened).subjects.list();
        expect(recoveredSubjects).toHaveLength(1);
        expect(recoveredSubjects[0]?.shortName).toBe('ECON');
      } finally {
        reopened.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  });

  it('imports a legacy v1 export bundle and maps colorToken and shortCode cleanly', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db);

    const legacyV1Bundle = {
      schemaVersion: 1,
      exportedAt: '2026-09-01T10:00:00.000Z',
      appVersion: '1.0.0-rc.1',
      data: {
        settings: [],
        subjects: [
          {
            id: 'legacy-sub-1',
            name: 'Legacy Visual Arts',
            shortCode: 'ART',
            level: 'SL',
            colorToken: 'subject-rose',
            teacher: 'Ms. Chen',
            room: 'Studio 2',
            sortOrder: 0,
            archivedAt: null,
            createdAt: '2026-09-01T10:00:00.000Z',
            updatedAt: '2026-09-01T10:00:00.000Z',
          },
        ],
        timetableSlots: [],
        tasks: [
          {
            id: 'legacy-task-1',
            subjectId: 'legacy-sub-1',
            title: 'Portfolio Sketch',
            description: null,
            dueAt: null,
            status: 'pending',
            priority: 'medium',
            estimatedMinutes: 45,
            source: 'manual',
            completedAt: null,
            createdAt: '2026-09-01T10:00:00.000Z',
            updatedAt: '2026-09-01T10:00:00.000Z',
          },
        ],
        subtasks: [],
        exams: [],
        examRevisionItems: [],
        grades: [],
        focusSessions: [],
        ibCoreItems: [],
        ibMilestones: [],
        casLogs: [],
        reminders: [],
      },
    };

    const parsed = ExportBundleSchema.safeParse(legacyV1Bundle);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const impRes = services.export.importBundle(parsed.data);
    expect(impRes.ok).toBe(true);
    const importedPrograms = services.programs.listInstalled(true);
    expect(importedPrograms.some((p) => p.id === 'ib-dp')).toBe(true);
    const importedSubjects = services.subjects.list();
    expect(importedSubjects).toHaveLength(1);
    expect(importedSubjects[0]).toMatchObject({
      name: 'Legacy Visual Arts',
      shortName: 'ART',
      color: '#e11d48',
      countsTowardTotal: true,
      programId: 'ib-dp',
    });
    expect(services.tasks.list({ status: 'all' })).toHaveLength(1);
    db.close();
  });

  it('round-trips v3 multi-program bundles and preserves data when switching primary program', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db, {
      nowIso: () => '2026-12-16T10:00:00.000Z',
      todayLocalDate: () => '2026-12-16',
    });

    const vn = services.programs.enableProgram('vn-thpt', 'grade-12', true);
    const ig = services.programs.enableProgram('cambridge-igcse', 'igcse-2', false);
    expect(vn.ok && ig.ok).toBe(true);

    const customCopy = services.programs.duplicateAsCustom('vn-thpt', 'My VN Copy');
    expect(customCopy.ok).toBe(true);

    const s1 = services.subjects.upsert({ name: 'Toán', programId: 'vn-thpt', color: '#2563eb' });
    const s2 = services.subjects.upsert({
      name: 'Physics (0625)',
      programId: 'cambridge-igcse',
      color: '#16a34a',
    });
    expect(s1.ok && s2.ok).toBe(true);
    if (!s1.ok || !s2.ok) return;

    services.grades.upsert({
      subjectId: s1.data.id,
      title: 'Thi GK1',
      assessmentType: 'test',
      category: 'midterm',
      termId: 'vn-thpt-hk1',
      score: 9,
      maxScore: 10,
    });
    services.programs.upsertTarget(s1.data.id, '8.5', 'Goal');

    // Switching primary program preserves existing subjects and grades cleanly
    services.programs.setPrimary('cambridge-igcse');
    expect(services.grades.getMultiSummary().find((p) => p.programId === 'vn-thpt')?.subjects[0]?.yearAverage).toBe(9);

    const bundle = services.export.exportBundle('1.0.0-rc.1');
    expect(bundle.schemaVersion).toBe(3);
    const parsed = ExportBundleSchema.safeParse(bundle);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    db.exec('DELETE FROM targets; DELETE FROM grades; DELETE FROM subjects; DELETE FROM terms; DELETE FROM academic_years; DELETE FROM programs;');
    const reimp = services.export.importBundle(parsed.data);
    expect(reimp.ok).toBe(true);
    expect(services.programs.listInstalled(false).length).toBeGreaterThanOrEqual(3);
    expect(services.programs.listTargets(s1.data.id)[0]?.scaleValue).toBe('8.5');
    expect(services.grades.getMultiSummary().find((p) => p.programId === 'vn-thpt')?.subjects[0]?.yearAverage).toBe(9);
    db.close();
  });

  it('resets all user data to an empty workspace while preserving language/theme and supporting reopenWizard', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db, {
      nowIso: () => '2026-12-17T02:00:00.000Z',
      todayLocalDate: () => '2026-12-17',
    });

    services.programs.enableProgram('vn-thpt', 'grade-12', true);
    const currentSettings = services.settings.getAll();
    services.settings.update({
      general: { ...currentSettings.general, language: 'vi', theme: 'dark' },
      timetable: {
        ...currentSettings.timetable,
        holidays: [{ id: 'hol-1', startDate: '2026-12-24', endDate: '2026-12-25', title: 'Break' }],
      },
      onboardingCompleted: true,
    });

    const sub = services.subjects.upsert({ name: 'Toán', programId: 'vn-thpt', color: '#2563eb' });
    expect(sub.ok).toBe(true);
    if (!sub.ok) return;
    services.tasks.upsert({ subjectId: sub.data.id, title: 'Homework 1', priority: 'high' });
    services.timetable.upsertSlot({
      subjectId: sub.data.id,
      weekType: 'A',
      dayOfWeek: 1,
      periodIndex: 1,
      startTime: '08:00',
      endTime: '08:45',
    });

    // 1. Reset to empty workspace keeping onboardingCompleted = true and active preset
    services.export.resetAllData(services.settings, services.programs, { reopenWizard: false });
    expect(services.subjects.list(true)).toHaveLength(0);
    expect(services.tasks.list({ status: 'all' })).toHaveLength(0);
    expect(services.timetable.getWeek('2026-12-17').slots).toHaveLength(0);
    const afterEmptySettings = services.settings.getAll();
    expect(afterEmptySettings.onboardingCompleted).toBe(true);
    expect(afterEmptySettings.general.language).toBe('vi');
    expect(afterEmptySettings.general.theme).toBe('dark');
    expect(afterEmptySettings.timetable.holidays).toHaveLength(0);
    expect(services.programs.listInstalled(true).some((p) => p.presetId === 'vn-thpt')).toBe(true);

    // 2. Re-populate and reset with reopenWizard: true
    services.subjects.upsert({ name: 'Lý', programId: 'vn-thpt', color: '#16a34a' });
    services.export.resetAllData(services.settings, services.programs, { reopenWizard: true });
    expect(services.subjects.list(true)).toHaveLength(0);
    expect(services.programs.listInstalled(false)).toHaveLength(0);
    const afterWizardSettings = services.settings.getAll();
    expect(afterWizardSettings.onboardingCompleted).toBe(false);
    expect(afterWizardSettings.general.language).toBe('vi');
    expect(afterWizardSettings.general.theme).toBe('dark');
    db.close();
  });

  it('round-trips a full database through encrypted .splanner archive with password', async () => {
    const db = openDatabase(':memory:');
    await runMigrations(db, resolve('migrations'));
    const services = createAppServices(db, {
      nowIso: () => '2026-12-17T02:00:00.000Z',
      todayLocalDate: () => '2026-12-17',
    });

    services.seed.seedSampleData('vi', false);
    const bundle = services.export.exportBundle('1.0.0-rc.1');
    const archiveBuf = encodeSplannerArchive(bundle, 'StudyPass#2026');

    db.exec('DELETE FROM tasks; DELETE FROM exams; DELETE FROM subjects;');
    expect(services.subjects.list()).toHaveLength(0);

    const decoded = decodeSplannerArchive(archiveBuf, 'StudyPass#2026');
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    const validated = ExportBundleSchema.safeParse(decoded.data);
    expect(validated.success).toBe(true);
    if (!validated.success) return;

    const impRes = services.export.importBundle(validated.data);
    expect(impRes.ok).toBe(true);
    expect(services.subjects.list()).toHaveLength(3);
    expect(services.tasks.list({ status: 'all' })).toHaveLength(3);
    db.close();
  });
});
