import type Database from 'better-sqlite3';
import type { ExportBundleData, ExportRepository } from '../../core/types/repositories';
import {
  createExamRepo,
  createGradeRepo,
  createSubjectRepo,
  createTaskRepo,
  createTimetableRepo,
} from './sqliteCoreRepos';
import { createFocusRepo, createIbCoreRepo, createSettingsRepo } from './sqliteExtraRepos';

export function createExportRepo(db: Database.Database): ExportRepository {
  const subjectsRepo = createSubjectRepo(db);
  const timetableRepo = createTimetableRepo(db);
  const taskRepo = createTaskRepo(db);
  const examRepo = createExamRepo(db);
  const gradeRepo = createGradeRepo(db);
  const focusRepo = createFocusRepo(db);
  const ibRepo = createIbCoreRepo(db);
  const settingsRepo = createSettingsRepo(db);

  return {
    exportAll(): ExportBundleData {
      const tasksFull = taskRepo.list({ status: 'all' });
      const tasks = tasksFull.map(({ subtasks: _s, ...rest }) => rest);
      const subtasks = tasksFull.flatMap((t) => t.subtasks);

      const examsFull = examRepo.list(true);
      const exams = examsFull.map(({ revisionItems: _r, readinessPercent: _p, ...rest }) => rest);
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
      };
    },
    clearAllData() {
      db.transaction(() => {
        db.exec(`
          DELETE FROM notification_log;
          DELETE FROM reminders;
          DELETE FROM focus_sessions;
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
        `);
      })();
    },
    replaceAllInTransaction(bundle) {
      return db.transaction(() => {
        db.exec(`
          DELETE FROM notification_log;
          DELETE FROM reminders;
          DELETE FROM focus_sessions;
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
          DELETE FROM settings;
        `);

        const insSet = db.prepare(
          'INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)',
        );
        for (const s of bundle.settings) insSet.run(s.key, s.valueJson, s.updatedAt);

        const insSub = db.prepare(
          `INSERT INTO subjects (id, name, short_code, level, color_token, teacher, room, sort_order, archived_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const s of bundle.subjects) {
          insSub.run(
            s.id,
            s.name,
            s.shortCode,
            s.level,
            s.colorToken,
            s.teacher,
            s.room,
            s.sortOrder,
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
          insSlot.run(
            sl.id,
            sl.subjectId,
            sl.weekType,
            sl.dayOfWeek,
            sl.periodIndex,
            sl.startTime,
            sl.endTime,
            sl.roomOverride,
            sl.notes,
            sl.createdAt,
            sl.updatedAt,
          );
        }

        const insTask = db.prepare(
          `INSERT INTO tasks (id, subject_id, title, description, due_at, status, priority, estimated_minutes, source, completed_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const t of bundle.tasks) {
          insTask.run(
            t.id,
            t.subjectId,
            t.title,
            t.description,
            t.dueAt,
            t.status,
            t.priority,
            t.estimatedMinutes,
            t.source,
            t.completedAt,
            t.createdAt,
            t.updatedAt,
          );
        }

        const insSubtask = db.prepare(
          `INSERT INTO subtasks (id, task_id, title, is_completed, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const st of bundle.subtasks) {
          insSubtask.run(
            st.id,
            st.taskId,
            st.title,
            st.isCompleted ? 1 : 0,
            st.sortOrder,
            st.createdAt,
            st.updatedAt,
          );
        }

        const insExam = db.prepare(
          `INSERT INTO exams (id, subject_id, title, paper_name, exam_at, duration_minutes, location, syllabus_notes, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const e of bundle.exams) {
          insExam.run(
            e.id,
            e.subjectId,
            e.title,
            e.paperName,
            e.examAt,
            e.durationMinutes,
            e.location,
            e.syllabusNotes,
            e.status,
            e.createdAt,
            e.updatedAt,
          );
        }

        const insRev = db.prepare(
          `INSERT INTO exam_revision_items (id, exam_id, title, is_completed, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const r of bundle.examRevisionItems) {
          insRev.run(
            r.id,
            r.examId,
            r.title,
            r.isCompleted ? 1 : 0,
            r.sortOrder,
            r.createdAt,
            r.updatedAt,
          );
        }

        const insGrade = db.prepare(
          `INSERT INTO grades (id, subject_id, title, assessment_type, score, max_score, ib_grade, weight, is_predicted, recorded_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const g of bundle.grades) {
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
            g.createdAt,
            g.updatedAt,
          );
        }

        const insIb = db.prepare(
          `INSERT INTO ib_core_items (id, category, subject_id, title, description, target_date, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const item of bundle.ibCoreItems) {
          insIb.run(
            item.id,
            item.category,
            item.subjectId,
            item.title,
            item.description,
            item.targetDate,
            item.status,
            item.createdAt,
            item.updatedAt,
          );
        }

        const insMs = db.prepare(
          `INSERT INTO ib_milestones (id, ib_core_item_id, title, due_at, is_completed, completed_at, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const m of bundle.ibMilestones) {
          insMs.run(
            m.id,
            m.ibCoreItemId,
            m.title,
            m.dueAt,
            m.isCompleted ? 1 : 0,
            m.completedAt,
            m.sortOrder,
            m.createdAt,
            m.updatedAt,
          );
        }

        const insCas = db.prepare(
          `INSERT INTO cas_logs (id, strand, title, activity_date, hours, reflection, supervisor_name, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const c of bundle.casLogs) {
          insCas.run(
            c.id,
            c.strand,
            c.title,
            c.activityDate,
            c.hours,
            c.reflection,
            c.supervisorName,
            c.createdAt,
            c.updatedAt,
          );
        }

        const insFocus = db.prepare(
          `INSERT INTO focus_sessions (id, task_id, subject_id, mode, planned_minutes, actual_minutes, started_at, ended_at, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const f of bundle.focusSessions) {
          insFocus.run(
            f.id,
            f.taskId,
            f.subjectId,
            f.mode,
            f.plannedMinutes,
            f.actualMinutes,
            f.startedAt,
            f.endedAt,
            f.status,
            f.createdAt,
          );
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
