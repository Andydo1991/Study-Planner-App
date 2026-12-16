import type Database from 'better-sqlite3';
import type {
  ExamRepository,
  GradeRepository,
  SubjectRepository,
  TaskFilter,
  TaskRepository,
  TimetableRepository,
} from '../../core/types/repositories';
import type {
  ExamRevisionItemDto,
  ExamWithChecklistDto,
  GradeDto,
  SubjectDto,
  SubtaskDto,
  TaskWithSubtasksDto,
  TimetableSlotDto,
} from '../../shared/types/dto';

interface SubjectRow {
  id: string;
  name: string;
  short_code: string;
  level: 'SL' | 'HL';
  color_token: string;
  teacher: string | null;
  room: string | null;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapSubject(r: SubjectRow): SubjectDto {
  return {
    id: r.id,
    name: r.name,
    shortCode: r.short_code,
    level: r.level,
    colorToken: r.color_token,
    teacher: r.teacher,
    room: r.room,
    sortOrder: r.sort_order,
    archivedAt: r.archived_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

interface SlotRow {
  id: string;
  subject_id: string;
  week_type: 'A' | 'B' | 'BOTH';
  day_of_week: number;
  period_index: number;
  start_time: string;
  end_time: string;
  room_override: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

function mapSlot(r: SlotRow): TimetableSlotDto {
  return {
    id: r.id,
    subjectId: r.subject_id,
    weekType: r.week_type,
    dayOfWeek: r.day_of_week,
    periodIndex: r.period_index,
    startTime: r.start_time,
    endTime: r.end_time,
    roomOverride: r.room_override,
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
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
        SubjectRow | undefined;
      return row ? mapSubject(row) : null;
    },
    upsert(data) {
      db.prepare(
        `INSERT INTO subjects (id, name, short_code, level, color_token, teacher, room, sort_order, created_at, updated_at)
         VALUES (@id, @name, @shortCode, @level, @colorToken, @teacher, @room, @sortOrder, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           short_code = excluded.short_code,
           level = excluded.level,
           color_token = excluded.color_token,
           teacher = excluded.teacher,
           room = excluded.room,
           sort_order = excluded.sort_order,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        name: data.name,
        shortCode: data.shortCode,
        level: data.level,
        colorToken: data.colorToken,
        teacher: data.teacher ?? null,
        room: data.room ?? null,
        sortOrder: data.sortOrder ?? 0,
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
  };
}

export function createTimetableRepo(db: Database.Database): TimetableRepository {
  return {
    listAll() {
      return (
        db
          .prepare('SELECT * FROM timetable_slots ORDER BY day_of_week ASC, start_time ASC')
          .all() as SlotRow[]
      ).map(mapSlot);
    },
    listForWeekType(weekType) {
      return (
        db
          .prepare(
            "SELECT * FROM timetable_slots WHERE week_type IN (?, 'BOTH') ORDER BY day_of_week ASC, start_time ASC",
          )
          .all(weekType) as SlotRow[]
      ).map(mapSlot);
    },
    findById(id) {
      const row = db.prepare('SELECT * FROM timetable_slots WHERE id = ?').get(id) as
        SlotRow | undefined;
      return row ? mapSlot(row) : null;
    },
    upsert(data) {
      db.prepare(
        `INSERT INTO timetable_slots (id, subject_id, week_type, day_of_week, period_index, start_time, end_time, room_override, notes, created_at, updated_at)
         VALUES (@id, @subjectId, @weekType, @dayOfWeek, @periodIndex, @startTime, @endTime, @roomOverride, @notes, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           subject_id = excluded.subject_id,
           week_type = excluded.week_type,
           day_of_week = excluded.day_of_week,
           period_index = excluded.period_index,
           start_time = excluded.start_time,
           end_time = excluded.end_time,
           room_override = excluded.room_override,
           notes = excluded.notes,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        subjectId: data.subjectId,
        weekType: data.weekType,
        dayOfWeek: data.dayOfWeek,
        periodIndex: data.periodIndex,
        startTime: data.startTime,
        endTime: data.endTime,
        roomOverride: data.roomOverride ?? null,
        notes: data.notes ?? null,
        nowIso: data.nowIso,
      });
      return this.findById(data.id)!;
    },
    delete(id) {
      db.prepare('DELETE FROM timetable_slots WHERE id = ?').run(id);
    },
  };
}

interface TaskRow {
  id: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  due_at: string | null;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
  estimated_minutes: number | null;
  source: 'manual' | 'exam_prep' | 'ib_milestone';
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface SubtaskRow {
  id: string;
  task_id: string;
  title: string;
  is_completed: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function mapSubtask(r: SubtaskRow): SubtaskDto {
  return {
    id: r.id,
    taskId: r.task_id,
    title: r.title,
    isCompleted: r.is_completed === 1,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function hydrateTasks(db: Database.Database, rows: TaskRow[]): TaskWithSubtasksDto[] {
  if (rows.length === 0) return [];
  const subtasks = db
    .prepare('SELECT * FROM subtasks ORDER BY sort_order ASC, created_at ASC')
    .all() as SubtaskRow[];
  const byTask = new Map<string, SubtaskDto[]>();
  for (const s of subtasks) {
    const arr = byTask.get(s.task_id) ?? [];
    arr.push(mapSubtask(s));
    byTask.set(s.task_id, arr);
  }
  return rows.map((r) => ({
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    description: r.description,
    dueAt: r.due_at,
    status: r.status,
    priority: r.priority,
    estimatedMinutes: r.estimated_minutes,
    source: r.source,
    completedAt: r.completed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    subtasks: byTask.get(r.id) ?? [],
  }));
}

export function createTaskRepo(db: Database.Database): TaskRepository {
  return {
    list(filter: TaskFilter) {
      const clauses: string[] = [];
      const params: Record<string, unknown> = {};
      if (filter.status && filter.status !== 'all') {
        clauses.push('status = @status');
        params['status'] = filter.status;
      }
      if (filter.subjectId) {
        clauses.push('subject_id = @subjectId');
        params['subjectId'] = filter.subjectId;
      }
      if (filter.priority) {
        clauses.push('priority = @priority');
        params['priority'] = filter.priority;
      }
      if (filter.dueRange === 'overdue' && filter.nowIso) {
        clauses.push("status = 'pending' AND due_at IS NOT NULL AND due_at < @nowIso");
        params['nowIso'] = filter.nowIso;
      } else if (filter.dueRange === 'today' && filter.nowIso && filter.todayEndIso) {
        clauses.push('due_at IS NOT NULL AND due_at >= @nowIso AND due_at <= @todayEndIso');
        params['nowIso'] = filter.nowIso;
        params['todayEndIso'] = filter.todayEndIso;
      } else if (filter.dueRange === 'this_week' && filter.nowIso && filter.weekEndIso) {
        clauses.push('due_at IS NOT NULL AND due_at >= @nowIso AND due_at <= @weekEndIso');
        params['nowIso'] = filter.nowIso;
        params['weekEndIso'] = filter.weekEndIso;
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(
          `SELECT * FROM tasks ${where} ORDER BY CASE WHEN due_at IS NULL THEN 1 ELSE 0 END, due_at ASC, created_at DESC`,
        )
        .all(params) as TaskRow[];
      return hydrateTasks(db, rows);
    },
    findById(id) {
      const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
      return row ? (hydrateTasks(db, [row])[0] ?? null) : null;
    },
    upsert(data) {
      const existing = this.findById(data.id);
      const status = data.status ?? existing?.status ?? 'pending';
      const completedAt = status === 'completed' ? (existing?.completedAt ?? data.nowIso) : null;
      db.prepare(
        `INSERT INTO tasks (id, subject_id, title, description, due_at, status, priority, estimated_minutes, source, completed_at, created_at, updated_at)
         VALUES (@id, @subjectId, @title, @description, @dueAt, @status, @priority, @estimatedMinutes, @source, @completedAt, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           subject_id = excluded.subject_id,
           title = excluded.title,
           description = excluded.description,
           due_at = excluded.due_at,
           status = excluded.status,
           priority = excluded.priority,
           estimated_minutes = excluded.estimated_minutes,
           completed_at = excluded.completed_at,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        subjectId: data.subjectId ?? null,
        title: data.title,
        description: data.description ?? null,
        dueAt: data.dueAt ?? null,
        status,
        priority: data.priority ?? existing?.priority ?? 'medium',
        estimatedMinutes: data.estimatedMinutes ?? null,
        source: data.source ?? existing?.source ?? 'manual',
        completedAt,
        nowIso: data.nowIso,
      });
      return this.findById(data.id)!;
    },
    toggleStatus(id, status, nowIso) {
      const existing = this.findById(id);
      if (!existing) return null;
      const completedAt = status === 'completed' ? nowIso : null;
      db.prepare('UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?').run(
        status,
        completedAt,
        nowIso,
        id,
      );
      return this.findById(id);
    },
    delete(id) {
      db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    },
    upsertSubtask(data) {
      db.prepare(
        `INSERT INTO subtasks (id, task_id, title, is_completed, sort_order, created_at, updated_at)
         VALUES (@id, @taskId, @title, @isCompleted, @sortOrder, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           is_completed = excluded.is_completed,
           sort_order = excluded.sort_order,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        taskId: data.taskId,
        title: data.title,
        isCompleted: data.isCompleted ? 1 : 0,
        sortOrder: data.sortOrder ?? 0,
        nowIso: data.nowIso,
      });
      const row = db.prepare('SELECT * FROM subtasks WHERE id = ?').get(data.id) as SubtaskRow;
      return mapSubtask(row);
    },
    deleteSubtask(id) {
      db.prepare('DELETE FROM subtasks WHERE id = ?').run(id);
    },
  };
}

interface ExamRow {
  id: string;
  subject_id: string;
  title: string;
  paper_name: string | null;
  exam_at: string;
  duration_minutes: number;
  location: string | null;
  syllabus_notes: string | null;
  status: 'upcoming' | 'completed';
  created_at: string;
  updated_at: string;
}

interface RevisionRow {
  id: string;
  exam_id: string;
  title: string;
  is_completed: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function mapRevision(r: RevisionRow): ExamRevisionItemDto {
  return {
    id: r.id,
    examId: r.exam_id,
    title: r.title,
    isCompleted: r.is_completed === 1,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function hydrateExams(db: Database.Database, rows: ExamRow[]): ExamWithChecklistDto[] {
  if (rows.length === 0) return [];
  const items = db
    .prepare('SELECT * FROM exam_revision_items ORDER BY sort_order ASC, created_at ASC')
    .all() as RevisionRow[];
  const byExam = new Map<string, ExamRevisionItemDto[]>();
  for (const i of items) {
    const arr = byExam.get(i.exam_id) ?? [];
    arr.push(mapRevision(i));
    byExam.set(i.exam_id, arr);
  }
  return rows.map((r) => {
    const rev = byExam.get(r.id) ?? [];
    const done = rev.filter((x) => x.isCompleted).length;
    const readinessPercent = rev.length > 0 ? Math.round((done / rev.length) * 100) : 0;
    return {
      id: r.id,
      subjectId: r.subject_id,
      title: r.title,
      paperName: r.paper_name,
      examAt: r.exam_at,
      durationMinutes: r.duration_minutes,
      location: r.location,
      syllabusNotes: r.syllabus_notes,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      revisionItems: rev,
      readinessPercent,
    };
  });
}

export function createExamRepo(db: Database.Database): ExamRepository {
  return {
    list(includeCompleted) {
      const sql = includeCompleted
        ? 'SELECT * FROM exams ORDER BY exam_at ASC'
        : "SELECT * FROM exams WHERE status = 'upcoming' ORDER BY exam_at ASC";
      return hydrateExams(db, db.prepare(sql).all() as ExamRow[]);
    },
    findById(id) {
      const row = db.prepare('SELECT * FROM exams WHERE id = ?').get(id) as ExamRow | undefined;
      return row ? (hydrateExams(db, [row])[0] ?? null) : null;
    },
    upsert(data) {
      db.prepare(
        `INSERT INTO exams (id, subject_id, title, paper_name, exam_at, duration_minutes, location, syllabus_notes, status, created_at, updated_at)
         VALUES (@id, @subjectId, @title, @paperName, @examAt, @durationMinutes, @location, @syllabusNotes, @status, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           subject_id = excluded.subject_id,
           title = excluded.title,
           paper_name = excluded.paper_name,
           exam_at = excluded.exam_at,
           duration_minutes = excluded.duration_minutes,
           location = excluded.location,
           syllabus_notes = excluded.syllabus_notes,
           status = excluded.status,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        subjectId: data.subjectId,
        title: data.title,
        paperName: data.paperName ?? null,
        examAt: data.examAt,
        durationMinutes: data.durationMinutes ?? 90,
        location: data.location ?? null,
        syllabusNotes: data.syllabusNotes ?? null,
        status: data.status ?? 'upcoming',
        nowIso: data.nowIso,
      });
      return this.findById(data.id)!;
    },
    delete(id) {
      db.prepare('DELETE FROM exams WHERE id = ?').run(id);
    },
    upsertRevisionItem(data) {
      db.prepare(
        `INSERT INTO exam_revision_items (id, exam_id, title, is_completed, sort_order, created_at, updated_at)
         VALUES (@id, @examId, @title, @isCompleted, @sortOrder, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           is_completed = excluded.is_completed,
           sort_order = excluded.sort_order,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        examId: data.examId,
        title: data.title,
        isCompleted: data.isCompleted ? 1 : 0,
        sortOrder: data.sortOrder ?? 0,
        nowIso: data.nowIso,
      });
      const row = db
        .prepare('SELECT * FROM exam_revision_items WHERE id = ?')
        .get(data.id) as RevisionRow;
      return mapRevision(row);
    },
    deleteRevisionItem(id) {
      db.prepare('DELETE FROM exam_revision_items WHERE id = ?').run(id);
    },
  };
}

interface GradeRow {
  id: string;
  subject_id: string;
  title: string;
  assessment_type: 'ia' | 'test' | 'mock' | 'predicted' | 'other';
  score: number | null;
  max_score: number | null;
  ib_grade: number | null;
  weight: number;
  is_predicted: number;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}

function mapGrade(r: GradeRow): GradeDto {
  return {
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    assessmentType: r.assessment_type,
    score: r.score,
    maxScore: r.max_score,
    ibGrade: r.ib_grade,
    weight: r.weight,
    isPredicted: r.is_predicted === 1,
    recordedAt: r.recorded_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createGradeRepo(db: Database.Database): GradeRepository {
  return {
    listAll() {
      return (db.prepare('SELECT * FROM grades ORDER BY recorded_at DESC').all() as GradeRow[]).map(
        mapGrade,
      );
    },
    findById(id) {
      const row = db.prepare('SELECT * FROM grades WHERE id = ?').get(id) as GradeRow | undefined;
      return row ? mapGrade(row) : null;
    },
    upsert(data) {
      db.prepare(
        `INSERT INTO grades (id, subject_id, title, assessment_type, score, max_score, ib_grade, weight, is_predicted, recorded_at, created_at, updated_at)
         VALUES (@id, @subjectId, @title, @assessmentType, @score, @maxScore, @ibGrade, @weight, @isPredicted, @recordedAt, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           subject_id = excluded.subject_id,
           title = excluded.title,
           assessment_type = excluded.assessment_type,
           score = excluded.score,
           max_score = excluded.max_score,
           ib_grade = excluded.ib_grade,
           weight = excluded.weight,
           is_predicted = excluded.is_predicted,
           recorded_at = excluded.recorded_at,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        subjectId: data.subjectId,
        title: data.title,
        assessmentType: data.assessmentType,
        score: data.score ?? null,
        maxScore: data.maxScore ?? null,
        ibGrade: data.ibGrade ?? null,
        weight: data.weight ?? 1.0,
        isPredicted: data.isPredicted ? 1 : 0,
        recordedAt: data.recordedAt ?? data.nowIso,
        nowIso: data.nowIso,
      });
      return this.findById(data.id)!;
    },
    delete(id) {
      db.prepare('DELETE FROM grades WHERE id = ?').run(id);
    },
  };
}
