import type Database from 'better-sqlite3';
import type { SubjectRepository } from '../../core/types/repositories';
import type { IbGroup, SubjectDto, SubjectLevel, SubjectLinkedCountsDto } from '../../shared/types/dto';

interface SubjectRow {
  id: string;
  name: string;
  short_code: string;
  level: SubjectLevel;
  color: string;
  ib_group: IbGroup;
  counts_toward_total: number;
  teacher: string | null;
  room: string | null;
  sort_order: number;
  is_sample: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  program_id: string | null;
  scale_override_id: string | null;
  credit_weight: number;
}

function mapSubject(r: SubjectRow): SubjectDto {
  return {
    id: r.id,
    name: r.name,
    shortName: r.short_code,
    level: r.level,
    color: r.color,
    ibGroup: r.ib_group,
    countsTowardTotal: r.counts_toward_total === 1,
    teacher: r.teacher,
    room: r.room,
    sortOrder: r.sort_order,
    isSample: r.is_sample === 1,
    archivedAt: r.archived_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    programId: r.program_id,
    scaleOverrideId: r.scale_override_id,
    creditWeight: r.credit_weight ?? 1,
  };
}

function countBySubject(db: Database.Database, table: string, id: string): number {
  const row = db
    .prepare(`SELECT COUNT(*) AS cnt FROM ${table} WHERE subject_id = ?`)
    .get(id) as { cnt: number };
  return row.cnt;
}

export function createSubjectRepo(db: Database.Database): SubjectRepository {
  return {
    list(includeArchived) {
      const sql = includeArchived
        ? 'SELECT * FROM subjects ORDER BY sort_order ASC, name ASC'
        : 'SELECT * FROM subjects WHERE archived_at IS NULL ORDER BY sort_order ASC, name ASC';
      return (db.prepare(sql).all() as SubjectRow[]).map(mapSubject);
    },
    findById(id) {
      const row = db.prepare('SELECT * FROM subjects WHERE id = ?').get(id) as
        | SubjectRow
        | undefined;
      return row ? mapSubject(row) : null;
    },
    upsert(data) {
      db.prepare(
        `INSERT INTO subjects (
           id, name, short_code, level, color, ib_group, counts_toward_total,
           teacher, room, sort_order, is_sample, program_id, scale_override_id, credit_weight,
           created_at, updated_at
         )
         VALUES (
           @id, @name, @shortName, @level, @color, @ibGroup, @countsTowardTotal,
           @teacher, @room, @sortOrder, @isSample, @programId, @scaleOverrideId, @creditWeight,
           @nowIso, @nowIso
         )
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           short_code = excluded.short_code,
           level = excluded.level,
           color = excluded.color,
           ib_group = excluded.ib_group,
           counts_toward_total = excluded.counts_toward_total,
           teacher = excluded.teacher,
           room = excluded.room,
           sort_order = excluded.sort_order,
           program_id = excluded.program_id,
           scale_override_id = excluded.scale_override_id,
           credit_weight = excluded.credit_weight,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        name: data.name,
        shortName: data.shortName ?? '',
        level: data.level ?? 'NONE',
        color: data.color ?? '#2563eb',
        ibGroup: data.ibGroup ?? 'NONE',
        countsTowardTotal: data.countsTowardTotal === false ? 0 : 1,
        teacher: data.teacher ?? null,
        room: data.room ?? null,
        sortOrder: data.sortOrder ?? 0,
        isSample: data.isSample ? 1 : 0,
        programId: data.programId ?? null,
        scaleOverrideId: data.scaleOverrideId ?? null,
        creditWeight: data.creditWeight ?? 1,
        nowIso: data.nowIso,
      });
      return this.findById(data.id)!;
    },
    setArchived(id, archivedAt, nowIso) {
      db.prepare('UPDATE subjects SET archived_at = ?, updated_at = ? WHERE id = ?').run(
        archivedAt,
        nowIso,
        id,
      );
    },
    reorder(orderedIds, nowIso) {
      const stmt = db.prepare('UPDATE subjects SET sort_order = ?, updated_at = ? WHERE id = ?');
      db.transaction(() => {
        orderedIds.forEach((id, idx) => {
          stmt.run(idx, nowIso, id);
        });
      })();
    },
    getLinkedCounts(id): SubjectLinkedCountsDto {
      const tasks = countBySubject(db, 'tasks', id);
      const exams = countBySubject(db, 'exams', id);
      const grades = countBySubject(db, 'grades', id);
      const timetableSlots = countBySubject(db, 'timetable_slots', id);
      const ibCoreItems = countBySubject(db, 'ib_core_items', id);
      const focusSessions = countBySubject(db, 'focus_sessions', id);
      return {
        tasks,
        exams,
        grades,
        timetableSlots,
        ibCoreItems,
        focusSessions,
        total: tasks + exams + grades + timetableSlots + ibCoreItems + focusSessions,
      };
    },
    deletePermanent(id) {
      // Explicitly clear tasks/ib_core_items/focus_sessions and delete cascades so nothing is orphaned
      db.transaction(() => {
        db.prepare('DELETE FROM tasks WHERE subject_id = ?').run(id);
        db.prepare('DELETE FROM ib_core_items WHERE subject_id = ?').run(id);
        db.prepare('UPDATE focus_sessions SET subject_id = NULL WHERE subject_id = ?').run(id);
        db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
      })();
    },
  };
}
