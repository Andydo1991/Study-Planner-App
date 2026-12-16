import type Database from 'better-sqlite3';
import type {
  FocusRepository,
  IbCoreRepository,
  ReminderRepository,
  SearchRepository,
  SettingsRepository,
} from '../../core/types/repositories';
import type {
  CasLogDto,
  FocusSessionDto,
  IbCoreItemWithMilestonesDto,
  IbMilestoneDto,
  ReminderRecord,
  SearchResultDto,
} from '../../shared/types/dto';

export function createFocusRepo(db: Database.Database): FocusRepository {
  return {
    insert(data) {
      db.prepare(
        `INSERT INTO focus_sessions (id, task_id, subject_id, mode, planned_minutes, actual_minutes, started_at, ended_at, status, created_at)
         VALUES (@id, @taskId, @subjectId, @mode, @plannedMinutes, @actualMinutes, @startedAt, @endedAt, @status, @nowIso)`,
      ).run({
        id: data.id,
        taskId: data.taskId ?? null,
        subjectId: data.subjectId ?? null,
        mode: data.mode,
        plannedMinutes: data.plannedMinutes,
        actualMinutes: data.actualMinutes,
        startedAt: data.startedAt,
        endedAt: data.endedAt,
        status: data.status,
        nowIso: data.nowIso,
      });
      return {
        id: data.id,
        taskId: data.taskId ?? null,
        subjectId: data.subjectId ?? null,
        mode: data.mode,
        plannedMinutes: data.plannedMinutes,
        actualMinutes: data.actualMinutes,
        startedAt: data.startedAt,
        endedAt: data.endedAt,
        status: data.status,
        createdAt: data.nowIso,
      };
    },
    list(limit, subjectId) {
      const sql = subjectId
        ? 'SELECT * FROM focus_sessions WHERE subject_id = ? ORDER BY ended_at DESC LIMIT ?'
        : 'SELECT * FROM focus_sessions ORDER BY ended_at DESC LIMIT ?';
      const rows = (
        subjectId ? db.prepare(sql).all(subjectId, limit) : db.prepare(sql).all(limit)
      ) as Array<{
        id: string;
        task_id: string | null;
        subject_id: string | null;
        mode: FocusSessionDto['mode'];
        planned_minutes: number;
        actual_minutes: number;
        started_at: string;
        ended_at: string;
        status: FocusSessionDto['status'];
        created_at: string;
      }>;
      return rows.map((r) => ({
        id: r.id,
        taskId: r.task_id,
        subjectId: r.subject_id,
        mode: r.mode,
        plannedMinutes: r.planned_minutes,
        actualMinutes: r.actual_minutes,
        startedAt: r.started_at,
        endedAt: r.ended_at,
        status: r.status,
        createdAt: r.created_at,
      }));
    },
  };
}

interface IbCoreRow {
  id: string;
  category: IbCoreItemWithMilestonesDto['category'];
  subject_id: string | null;
  title: string;
  description: string | null;
  target_date: string | null;
  status: IbCoreItemWithMilestonesDto['status'];
  created_at: string;
  updated_at: string;
}

interface IbMilestoneRow {
  id: string;
  ib_core_item_id: string;
  title: string;
  due_at: string | null;
  is_completed: number;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface CasRow {
  id: string;
  strand: CasLogDto['strand'];
  title: string;
  activity_date: string;
  hours: number;
  reflection: string | null;
  supervisor_name: string | null;
  created_at: string;
  updated_at: string;
}

function mapMilestone(r: IbMilestoneRow): IbMilestoneDto {
  return {
    id: r.id,
    ibCoreItemId: r.ib_core_item_id,
    title: r.title,
    dueAt: r.due_at,
    isCompleted: r.is_completed === 1,
    completedAt: r.completed_at,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapCas(r: CasRow): CasLogDto {
  return {
    id: r.id,
    strand: r.strand,
    title: r.title,
    activityDate: r.activity_date,
    hours: r.hours,
    reflection: r.reflection,
    supervisorName: r.supervisor_name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createIbCoreRepo(db: Database.Database): IbCoreRepository {
  const hydrate = (rows: IbCoreRow[]): IbCoreItemWithMilestonesDto[] => {
    if (rows.length === 0) return [];
    const msRows = db
      .prepare('SELECT * FROM ib_milestones ORDER BY sort_order ASC, created_at ASC')
      .all() as IbMilestoneRow[];
    const byItem = new Map<string, IbMilestoneDto[]>();
    for (const m of msRows) {
      const arr = byItem.get(m.ib_core_item_id) ?? [];
      arr.push(mapMilestone(m));
      byItem.set(m.ib_core_item_id, arr);
    }
    return rows.map((r) => ({
      id: r.id,
      category: r.category,
      subjectId: r.subject_id,
      title: r.title,
      description: r.description,
      targetDate: r.target_date,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      milestones: byItem.get(r.id) ?? [],
    }));
  };

  return {
    listCoreItems(category) {
      const sql = category
        ? 'SELECT * FROM ib_core_items WHERE category = ? ORDER BY created_at ASC'
        : 'SELECT * FROM ib_core_items ORDER BY category ASC, created_at ASC';
      const rows = (
        category ? db.prepare(sql).all(category) : db.prepare(sql).all()
      ) as IbCoreRow[];
      return hydrate(rows);
    },
    findCoreItemById(id) {
      const row = db.prepare('SELECT * FROM ib_core_items WHERE id = ?').get(id) as
        IbCoreRow | undefined;
      return row ? (hydrate([row])[0] ?? null) : null;
    },
    upsertCoreItem(data) {
      db.prepare(
        `INSERT INTO ib_core_items (id, category, subject_id, title, description, target_date, status, is_sample, created_at, updated_at)
         VALUES (@id, @category, @subjectId, @title, @description, @targetDate, @status, @isSample, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           category = excluded.category,
           subject_id = excluded.subject_id,
           title = excluded.title,
           description = excluded.description,
           target_date = excluded.target_date,
           status = excluded.status,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        category: data.category,
        subjectId: data.subjectId ?? null,
        title: data.title,
        description: data.description ?? null,
        targetDate: data.targetDate ?? null,
        status: data.status ?? 'not_started',
        isSample: data.isSample ? 1 : 0,
        nowIso: data.nowIso,
      });
      return this.findCoreItemById(data.id)!;
    },
    findMilestoneById(id) {
      const row = db.prepare('SELECT * FROM ib_milestones WHERE id = ?').get(id) as
        IbMilestoneRow | undefined;
      return row ? mapMilestone(row) : null;
    },
    upsertMilestone(data) {
      const existing = this.findMilestoneById(data.id);
      const isCompleted = data.isCompleted ?? existing?.isCompleted ?? false;
      const completedAt = isCompleted ? (existing?.completedAt ?? data.nowIso) : null;
      db.prepare(
        `INSERT INTO ib_milestones (id, ib_core_item_id, title, due_at, is_completed, completed_at, sort_order, created_at, updated_at)
         VALUES (@id, @ibCoreItemId, @title, @dueAt, @isCompleted, @completedAt, @sortOrder, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           due_at = excluded.due_at,
           is_completed = excluded.is_completed,
           completed_at = excluded.completed_at,
           sort_order = excluded.sort_order,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        ibCoreItemId: data.ibCoreItemId,
        title: data.title,
        dueAt: data.dueAt ?? null,
        isCompleted: isCompleted ? 1 : 0,
        completedAt,
        sortOrder: data.sortOrder ?? existing?.sortOrder ?? 0,
        nowIso: data.nowIso,
      });
      return this.findMilestoneById(data.id)!;
    },
    listCasLogs() {
      return (
        db.prepare('SELECT * FROM cas_logs ORDER BY activity_date DESC').all() as CasRow[]
      ).map(mapCas);
    },
    findCasLogById(id) {
      const row = db.prepare('SELECT * FROM cas_logs WHERE id = ?').get(id) as CasRow | undefined;
      return row ? mapCas(row) : null;
    },
    upsertCasLog(data) {
      db.prepare(
        `INSERT INTO cas_logs (id, strand, title, activity_date, hours, reflection, supervisor_name, is_sample, created_at, updated_at)
         VALUES (@id, @strand, @title, @activityDate, @hours, @reflection, @supervisorName, @isSample, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           strand = excluded.strand,
           title = excluded.title,
           activity_date = excluded.activity_date,
           hours = excluded.hours,
           reflection = excluded.reflection,
           supervisor_name = excluded.supervisor_name,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        strand: data.strand,
        title: data.title,
        activityDate: data.activityDate,
        hours: data.hours,
        reflection: data.reflection ?? null,
        supervisorName: data.supervisorName ?? null,
        isSample: data.isSample ? 1 : 0,
        nowIso: data.nowIso,
      });
      return this.findCasLogById(data.id)!;
    },
    deleteCasLog(id) {
      db.prepare('DELETE FROM cas_logs WHERE id = ?').run(id);
    },
  };
}

export function createReminderRepo(db: Database.Database): ReminderRepository {
  return {
    listPendingAndSnoozed() {
      const rows = db
        .prepare("SELECT * FROM reminders WHERE status IN ('pending', 'snoozed')")
        .all() as Array<{
        id: string;
        entity_type: ReminderRecord['entityType'];
        entity_id: string;
        trigger_at: string;
        title_key: string;
        body_params_json: string;
        status: ReminderRecord['status'];
        snoozed_until: string | null;
        created_at: string;
        updated_at: string;
      }>;
      return rows.map((r) => ({
        id: r.id,
        entityType: r.entity_type,
        entityId: r.entity_id,
        triggerAt: r.trigger_at,
        titleKey: r.title_key,
        bodyParamsJson: r.body_params_json,
        status: r.status,
        snoozedUntil: r.snoozed_until,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    },
    listSentDedupeKeys() {
      const rows = db
        .prepare("SELECT dedupe_key FROM notification_log WHERE delivery_status = 'sent'")
        .all() as Array<{ dedupe_key: string }>;
      return new Set(rows.map((r) => r.dedupe_key));
    },
    replaceForEntity(entityType, entityId, items, nowIso) {
      const tx = db.transaction(() => {
        db.prepare(
          "UPDATE reminders SET status = 'cancelled', updated_at = ? WHERE entity_type = ? AND entity_id = ? AND status IN ('pending', 'snoozed')",
        ).run(nowIso, entityType, entityId);
        const ins = db.prepare(
          `INSERT INTO reminders (id, entity_type, entity_id, trigger_at, title_key, body_params_json, status, snoozed_until, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'pending', NULL, ?, ?)`,
        );
        for (const item of items) {
          ins.run(
            item.id,
            entityType,
            entityId,
            item.triggerAt,
            item.titleKey,
            item.bodyParamsJson,
            nowIso,
            nowIso,
          );
        }
      });
      tx();
    },
    cancelForEntity(entityType, entityId, nowIso) {
      db.prepare(
        "UPDATE reminders SET status = 'cancelled', updated_at = ? WHERE entity_type = ? AND entity_id = ? AND status IN ('pending', 'snoozed')",
      ).run(nowIso, entityType, entityId);
    },
    updateStatus(id, status, snoozedUntil, nowIso) {
      db.prepare(
        'UPDATE reminders SET status = ?, snoozed_until = ?, updated_at = ? WHERE id = ?',
      ).run(status, snoozedUntil, nowIso, id);
    },
    insertLog(entry) {
      db.prepare(
        `INSERT OR IGNORE INTO notification_log (id, reminder_id, dedupe_key, notification_type, sent_at, delivery_status, action_taken)
         VALUES (@id, @reminderId, @dedupeKey, @notificationType, @sentAt, @deliveryStatus, @actionTaken)`,
      ).run({
        id: entry.id,
        reminderId: entry.reminderId,
        dedupeKey: entry.dedupeKey,
        notificationType: entry.notificationType,
        sentAt: entry.sentAt,
        deliveryStatus: entry.deliveryStatus,
        actionTaken: entry.actionTaken,
      });
    },
    updateLogAction(reminderId, actionTaken) {
      db.prepare('UPDATE notification_log SET action_taken = ? WHERE reminder_id = ?').run(
        actionTaken,
        reminderId,
      );
    },
  };
}

export function createSettingsRepo(db: Database.Database): SettingsRepository {
  return {
    getAllRaw() {
      const rows = db.prepare('SELECT key, value_json, updated_at FROM settings').all() as Array<{
        key: string;
        value_json: string;
        updated_at: string;
      }>;
      return rows.map((r) => ({
        key: r.key,
        valueJson: r.value_json,
        updatedAt: r.updated_at,
      }));
    },
    setRaw(key, valueJson, nowIso) {
      db.prepare(
        `INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
      ).run(key, valueJson, nowIso);
    },
  };
}

export function createSearchRepo(db: Database.Database): SearchRepository {
  return {
    search(query, limit) {
      const like = `%${query}%`;
      const results: SearchResultDto[] = [];

      const tasks = db
        .prepare('SELECT id, title, status FROM tasks WHERE title LIKE ? LIMIT ?')
        .all(like, limit) as Array<{ id: string; title: string; status: string }>;
      for (const t of tasks) {
        results.push({
          type: 'task',
          id: t.id,
          title: t.title,
          subtitle: t.status,
          route: 'homework',
        });
      }

      const exams = db
        .prepare('SELECT id, title, exam_at FROM exams WHERE title LIKE ? LIMIT ?')
        .all(like, limit) as Array<{ id: string; title: string; exam_at: string }>;
      for (const e of exams) {
        results.push({
          type: 'exam',
          id: e.id,
          title: e.title,
          subtitle: e.exam_at.slice(0, 10),
          route: 'exams',
        });
      }

      const subjects = db
        .prepare(
          'SELECT id, name, short_code, level FROM subjects WHERE archived_at IS NULL AND (name LIKE ? OR short_code LIKE ?) LIMIT ?',
        )
        .all(like, like, limit) as Array<{
        id: string;
        name: string;
        short_code: string;
        level: string;
      }>;
      for (const s of subjects) {
        const parts = [s.short_code.trim(), s.level !== 'NONE' ? s.level : ''].filter(Boolean);
        results.push({
          type: 'subject',
          id: s.id,
          title: s.name,
          subtitle: parts.join(' \u00b7 '),
          route: 'timetable',
        });
      }

      const ib = db
        .prepare('SELECT id, title, category FROM ib_core_items WHERE title LIKE ? LIMIT ?')
        .all(like, limit) as Array<{ id: string; title: string; category: string }>;
      for (const item of ib) {
        results.push({
          type: 'ib_item',
          id: item.id,
          title: item.title,
          subtitle: item.category,
          route: 'ib-tracker',
        });
      }

      return results.slice(0, limit);
    },
  };
}
