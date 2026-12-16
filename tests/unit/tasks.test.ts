import { describe, expect, it } from 'vitest';
import { openDatabase } from '../../src/main/db/connection';
import { runMigrations } from '../../src/main/db/migrator';
import { createAppServices } from '../../src/main/db/sqliteRepositories';
import { resolve } from 'node:path';

async function makeServices() {
  const db = openDatabase(':memory:');
  await runMigrations(db, resolve('migrations'));
  const fixedClock = {
    nowIso: () => '2026-12-16T10:00:00.000Z',
    todayLocalDate: () => '2026-12-16',
  };
  return { db, services: createAppServices(db, fixedClock) };
}

describe('TaskService & SQLite TaskRepository', () => {
  it('creates tasks with subtasks, toggles status, and filters accurately', async () => {
    const { db, services } = await makeServices();
    const subj = services.subjects.upsert({
      name: 'Physics',
      shortCode: 'PHYS',
      level: 'HL',
      colorToken: 'subject-purple',
    });
    expect(subj.ok).toBe(true);
    if (!subj.ok) return;

    const overdue = services.tasks.upsert({
      subjectId: subj.data.id,
      title: 'Overdue Lab',
      dueAt: '2026-12-15T10:00:00.000Z',
      priority: 'high',
    });
    const upcoming = services.tasks.upsert({
      subjectId: subj.data.id,
      title: 'Future Essay',
      dueAt: '2026-12-18T10:00:00.000Z',
      priority: 'low',
    });
    expect(overdue.ok && upcoming.ok).toBe(true);
    if (!overdue.ok || !upcoming.ok) return;

    services.tasks.upsertSubtask({ taskId: overdue.data.id, title: 'Step 1', isCompleted: true });
    services.tasks.upsertSubtask({ taskId: overdue.data.id, title: 'Step 2', isCompleted: false });

    const fetched = services.tasks.list({
      dueRange: 'overdue',
      nowIso: '2026-12-16T10:00:00.000Z',
    });
    expect(fetched).toHaveLength(1);
    expect(fetched[0]?.subtasks).toHaveLength(2);
    expect(fetched[0]?.subtasks.filter((s) => s.isCompleted)).toHaveLength(1);

    const toggled = services.tasks.toggleStatus(overdue.data.id, 'completed');
    expect(toggled.ok).toBe(true);
    if (toggled.ok) {
      expect(toggled.data.status).toBe('completed');
      expect(toggled.data.completedAt).toBe('2026-12-16T10:00:00.000Z');
    }

    const highOnly = services.tasks.list({ priority: 'high', status: 'all' });
    expect(highOnly).toHaveLength(1);
    db.close();
  });

  it('sets subject_id to NULL on task when subject is deleted in DB', async () => {
    const { db, services } = await makeServices();
    const subj = services.subjects.upsert({
      name: 'Chemistry',
      shortCode: 'CHEM',
      level: 'SL',
      colorToken: 'subject-teal',
    });
    if (!subj.ok) return;
    const t = services.tasks.upsert({ subjectId: subj.data.id, title: 'Lab Report' });
    if (!t.ok) return;

    db.prepare('DELETE FROM subjects WHERE id = ?').run(subj.data.id);
    const list = services.tasks.list({ status: 'all' });
    expect(list[0]?.subjectId).toBeNull();
    db.close();
  });
});
