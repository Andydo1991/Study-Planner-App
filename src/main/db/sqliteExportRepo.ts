import type Database from 'better-sqlite3';
import { getBundledPreset } from '../../core/programs/programRegistry';
import type { ExportBundleData, ExportRepository } from '../../core/types/repositories';
import {
  createExamRepo,
  createGradeRepo,
  createTaskRepo,
  createTimetableRepo,
} from './sqliteCoreRepos';
import { createFocusRepo, createIbCoreRepo, createSettingsRepo } from './sqliteExtraRepos';
import { createProgramRepo } from './sqliteProgramRepo';
import { createSubjectRepo } from './sqliteSubjectRepo';

const SAMPLE_TABLES = [
  'program_tracker_items',
  'cas_logs',
  'ib_core_items',
  'grades',
  'exams',
  'tasks',
  'timetable_slots',
  'subjects',
] as const;

export function createExportRepo(db: Database.Database): ExportRepository {
  const subjectsRepo = createSubjectRepo(db);
  const timetableRepo = createTimetableRepo(db);
  const taskRepo = createTaskRepo(db);
  const examRepo = createExamRepo(db);
  const gradeRepo = createGradeRepo(db);
  const focusRepo = createFocusRepo(db);
  const ibRepo = createIbCoreRepo(db);
  const settingsRepo = createSettingsRepo(db);
  const programRepo = createProgramRepo(db);

  return {
    exportAll(): ExportBundleData {
      const tasksFull = taskRepo.list({ status: 'all' });
      const tasks = tasksFull.map(({ subtasks: _s, ...rest }) => rest);
      const subtasks = tasksFull.flatMap((t) => t.subtasks);

      const examsFull = examRepo.list(true);
      const exams = examsFull.map(
        ({ revisionItems: _r, readinessPercent: _p, ...rest }) => rest,
      );
      const examRevisionItems = examsFull.flatMap((e) => e.revisionItems);

      const ibFull = ibRepo.listCoreItems();
      const ibCoreItems = ibFull.map(({ milestones: _m, ...rest }) => rest);
      const ibMilestones = ibFull.flatMap((i) => i.milestones);

      return {
        settings: settingsRepo.getAllRaw(),
        subjects: subjectsRepo.list(true),
        timetableSlots: timetableRepo.listAll(),
        tasks,
        subtasks,
        exams,
        examRevisionItems,
        grades: gradeRepo.listAll(),
        ibCoreItems,
        ibMilestones,
        casLogs: ibRepo.listCasLogs(),
        focusSessions: focusRepo.list(10_000),
        programs: programRepo.listPrograms(false),
        academicYears: programRepo.listAcademicYears(),
        terms: programRepo.listTerms(),
        targets: programRepo.listTargets(),
        programTrackerItems: programRepo.listTrackerItems(),
      };
    },
    hasSampleData(): boolean {
      for (const table of SAMPLE_TABLES) {
        const row = db
          .prepare(`SELECT 1 AS found FROM ${table} WHERE is_sample = 1 LIMIT 1`)
          .get() as { found: number } | undefined;
        if (row) return true;
      }
      return false;
    },
    removeSampleData(): void {
      db.transaction(() => {
        for (const table of SAMPLE_TABLES) {
          db.prepare(`DELETE FROM ${table} WHERE is_sample = 1`).run();
        }
      })();
    },
    clearAllData(includeSettings = false) {
      db.transaction(() => {
        db.exec(`
          DELETE FROM library_files;
          DELETE FROM library_folders;
          DELETE FROM notification_log;
          DELETE FROM reminders;
          DELETE FROM focus_sessions;
          DELETE FROM program_tracker_items;
          DELETE FROM targets;
          DELETE FROM terms;
          DELETE FROM academic_years;
          DELETE FROM cas_logs;
          DELETE FROM ib_milestones;
          DELETE FROM ib_core_items;
          DELETE FROM grades;
          DELETE FROM exam_revision_items;
          DELETE FROM exams;
          DELETE FROM subtasks;
          DELETE FROM tasks;
          DELETE FROM timetable_slots;
          DELETE FROM subjects;
          DELETE FROM programs;
        `);
        if (includeSettings) {
          db.exec('DELETE FROM settings;');
        }
      })();
    },
    replaceAllInTransaction(bundle) {
      return db.transaction(() => {
        db.exec(`
          DELETE FROM library_files;
          DELETE FROM library_folders;
          DELETE FROM notification_log;
          DELETE FROM reminders;
          DELETE FROM focus_sessions;
          DELETE FROM program_tracker_items;
          DELETE FROM targets;
          DELETE FROM terms;
          DELETE FROM academic_years;
          DELETE FROM cas_logs;
          DELETE FROM ib_milestones;
          DELETE FROM ib_core_items;
          DELETE FROM grades;
          DELETE FROM exam_revision_items;
          DELETE FROM exams;
          DELETE FROM subtasks;
          DELETE FROM tasks;
          DELETE FROM timetable_slots;
          DELETE FROM subjects;
          DELETE FROM programs;
          DELETE FROM settings;
        `);

        const insSet = db.prepare('INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)');
        for (const s of bundle.settings) insSet.run(s.key, s.valueJson, s.updatedAt);

        const nowIso = new Date().toISOString();
        const incomingPrograms = bundle.programs ?? [];
        const insProg = db.prepare(
          `INSERT INTO programs (id, preset_id, is_custom, name, json_definition, is_enabled, stage_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        if (incomingPrograms.length > 0) {
          for (const p of incomingPrograms) {
            insProg.run(
              p.id,
              p.presetId,
              p.isCustom ? 1 : 0,
              p.name,
              JSON.stringify(p.definition),
              p.isEnabled ? 1 : 0,
              p.stageId,
              p.createdAt,
              p.updatedAt,
            );
          }
        } else if (bundle.subjects.length > 0 || bundle.grades.length > 0 || bundle.ibCoreItems.length > 0) {
          // Legacy v1/v2 IB-only bundle: auto-create default IB program.
          const ib = getBundledPreset('ib-dp')!;
          insProg.run('ib-dp', 'ib-dp', 0, 'IB Diploma Programme', JSON.stringify(ib), 1, 'dp1', nowIso, nowIso);
        }

        const insYear = db.prepare(
          `INSERT INTO academic_years (id, program_id, label, start_date, end_date, is_current, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const y of bundle.academicYears ?? []) {
          insYear.run(y.id, y.programId, y.label, y.startDate, y.endDate, y.isCurrent ? 1 : 0, y.createdAt, y.updatedAt);
        }

        const insTerm = db.prepare(
          `INSERT INTO terms (id, academic_year_id, program_id, label, start_date, end_date, weight, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const tm of bundle.terms ?? []) {
          insTerm.run(tm.id, tm.academicYearId, tm.programId, tm.label, tm.startDate, tm.endDate, tm.weight, tm.sortOrder, tm.createdAt, tm.updatedAt);
        }

        const knownProgIds = new Set(
          (db.prepare('SELECT id FROM programs').all() as Array<{ id: string }>).map((r) => r.id),
        );
        const fallbackProgId = knownProgIds.has('ib-dp') ? 'ib-dp' : (Array.from(knownProgIds)[0] ?? null);

        const insSub = db.prepare(
          `INSERT INTO subjects (id, name, short_code, level, color, ib_group, counts_toward_total, teacher, room, sort_order, is_sample, program_id, scale_override_id, credit_weight, archived_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const s of bundle.subjects) {
          const resolvedProg =
            s.programId && knownProgIds.has(s.programId) ? s.programId : fallbackProgId;
          insSub.run(
            s.id,
            s.name,
            s.shortName,
            s.level,
            s.color,
            s.ibGroup,
            s.countsTowardTotal ? 1 : 0,
            s.teacher,
            s.room,
            s.sortOrder,
            s.isSample ? 1 : 0,
            resolvedProg,
            s.scaleOverrideId ?? null,
            s.creditWeight ?? 1,
            s.archivedAt,
            s.createdAt,
            s.updatedAt,
          );
        }

        const insSlot = db.prepare(
          `INSERT INTO timetable_slots (id, subject_id, week_type, day_of_week, period_index, start_time, end_time, room_override, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const sl of bundle.timetableSlots) {
          insSlot.run(sl.id, sl.subjectId, sl.weekType, sl.dayOfWeek, sl.periodIndex, sl.startTime, sl.endTime, sl.roomOverride, sl.notes, sl.createdAt, sl.updatedAt);
        }

        const insTask = db.prepare(
          `INSERT INTO tasks (id, subject_id, title, description, due_at, status, priority, estimated_minutes, source, completed_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const t of bundle.tasks) {
          insTask.run(t.id, t.subjectId, t.title, t.description, t.dueAt, t.status, t.priority, t.estimatedMinutes, t.source, t.completedAt, t.createdAt, t.updatedAt);
        }

        const insSubtask = db.prepare(
          `INSERT INTO subtasks (id, task_id, title, is_completed, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const st of bundle.subtasks) {
          insSubtask.run(st.id, st.taskId, st.title, st.isCompleted ? 1 : 0, st.sortOrder, st.createdAt, st.updatedAt);
        }

        const insExam = db.prepare(
          `INSERT INTO exams (id, subject_id, title, paper_name, exam_at, duration_minutes, location, syllabus_notes, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const e of bundle.exams) {
          insExam.run(e.id, e.subjectId, e.title, e.paperName, e.examAt, e.durationMinutes, e.location, e.syllabusNotes, e.status, e.createdAt, e.updatedAt);
        }

        const insRev = db.prepare(
          `INSERT INTO exam_revision_items (id, exam_id, title, is_completed, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const r of bundle.examRevisionItems) {
          insRev.run(r.id, r.examId, r.title, r.isCompleted ? 1 : 0, r.sortOrder, r.createdAt, r.updatedAt);
        }

        const knownTermIds = new Set(
          (db.prepare('SELECT id FROM terms').all() as Array<{ id: string }>).map((r) => r.id),
        );
        const insGrade = db.prepare(
          `INSERT INTO grades (id, subject_id, title, assessment_type, score, max_score, ib_grade, weight, is_predicted, recorded_at, category, term_id, credit_weight, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const g of bundle.grades) {
          const validTerm = g.termId && knownTermIds.has(g.termId) ? g.termId : null;
          insGrade.run(
            g.id,
            g.subjectId,
            g.title,
            g.assessmentType,
            g.score,
            g.maxScore,
            g.ibGrade,
            g.weight,
            g.isPredicted ? 1 : 0,
            g.recordedAt,
            g.category ?? null,
            validTerm,
            g.creditWeight ?? null,
            g.createdAt,
            g.updatedAt,
          );
        }

        const insTarget = db.prepare(
          `INSERT INTO targets (id, subject_id, scale_value, note, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        );
        for (const tg of bundle.targets ?? []) {
          insTarget.run(tg.id, tg.subjectId, tg.scaleValue, tg.note, tg.createdAt, tg.updatedAt);
        }

        const insTracker = db.prepare(
          `INSERT INTO program_tracker_items (id, program_id, template_key, subject_id, title, target_date, status, notes, milestones_json, is_sample, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const tr of bundle.programTrackerItems ?? []) {
          insTracker.run(
            tr.id,
            tr.programId,
            tr.templateKey,
            tr.subjectId,
            tr.title,
            tr.targetDate,
            tr.status,
            tr.notes,
            JSON.stringify(tr.milestones),
            tr.isSample ? 1 : 0,
            tr.createdAt,
            tr.updatedAt,
          );
        }

        const insIb = db.prepare(
          `INSERT INTO ib_core_items (id, category, subject_id, title, description, target_date, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const item of bundle.ibCoreItems) {
          insIb.run(item.id, item.category, item.subjectId, item.title, item.description, item.targetDate, item.status, item.createdAt, item.updatedAt);
        }

        const insMs = db.prepare(
          `INSERT INTO ib_milestones (id, ib_core_item_id, title, due_at, is_completed, completed_at, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const m of bundle.ibMilestones) {
          insMs.run(m.id, m.ibCoreItemId, m.title, m.dueAt, m.isCompleted ? 1 : 0, m.completedAt, m.sortOrder, m.createdAt, m.updatedAt);
        }

        const insCas = db.prepare(
          `INSERT INTO cas_logs (id, strand, title, activity_date, hours, reflection, supervisor_name, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const c of bundle.casLogs) {
          insCas.run(c.id, c.strand, c.title, c.activityDate, c.hours, c.reflection, c.supervisorName, c.createdAt, c.updatedAt);
        }

        const insFocus = db.prepare(
          `INSERT INTO focus_sessions (id, task_id, subject_id, mode, planned_minutes, actual_minutes, started_at, ended_at, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const f of bundle.focusSessions) {
          insFocus.run(f.id, f.taskId, f.subjectId, f.mode, f.plannedMinutes, f.actualMinutes, f.startedAt, f.endedAt, f.status, f.createdAt);
        }

        return {
          subjects: bundle.subjects.length,
          tasks: bundle.tasks.length,
          exams: bundle.exams.length,
          grades: bundle.grades.length,
          casLogs: bundle.casLogs.length,
        };
      })();
    },
  };
}
