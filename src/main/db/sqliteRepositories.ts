import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { ExamService } from '../../core/services/examService';
import { ExportService } from '../../core/services/exportService';
import { FocusService } from '../../core/services/focusService';
import { GradeService } from '../../core/services/gradeService';
import { IbCoreService } from '../../core/services/ibCoreService';
import { ProgramService } from '../../core/services/programService';
import { SearchService } from '../../core/services/searchService';
import { SeedService } from '../../core/services/seedService';
import { SettingsService } from '../../core/services/settingsService';
import { SubjectService } from '../../core/services/subjectService';
import { TaskService } from '../../core/services/taskService';
import { TimetableService } from '../../core/services/timetableService';
import { TodayService } from '../../core/services/todayService';
import type { Clock, IdGenerator } from '../../core/types/repositories';
import {
  createExamRepo,
  createGradeRepo,
  createTaskRepo,
  createTimetableRepo,
} from './sqliteCoreRepos';
import { createSubjectRepo } from './sqliteSubjectRepo';
import {
  createFocusRepo,
  createIbCoreRepo,
  createReminderRepo,
  createSearchRepo,
  createSettingsRepo,
} from './sqliteExtraRepos';
import { createExportRepo } from './sqliteExportRepo';
import { createProgramRepo } from './sqliteProgramRepo';

export interface AppServices {
  clock: Clock;
  settings: SettingsService;
  programs: ProgramService;
  subjects: SubjectService;
  timetable: TimetableService;
  tasks: TaskService;
  exams: ExamService;
  grades: GradeService;
  focus: FocusService;
  ibCore: IbCoreService;
  today: TodayService;
  search: SearchService;
  seed: SeedService;
  export: ExportService;
  reminders: ReturnType<typeof createReminderRepo>;
}

export function createSystemClock(): Clock {
  return {
    nowIso: () => new Date().toISOString(),
    todayLocalDate: () => {
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    },
  };
}

export function createAppServices(db: Database.Database, clock = createSystemClock()): AppServices {
  const ids: IdGenerator = { nextId: () => randomUUID() };
  const subjectRepo = createSubjectRepo(db);
  const timetableRepo = createTimetableRepo(db);
  const taskRepo = createTaskRepo(db);
  const examRepo = createExamRepo(db);
  const gradeRepo = createGradeRepo(db);
  const focusRepo = createFocusRepo(db);
  const ibRepo = createIbCoreRepo(db);
  const reminders = createReminderRepo(db);
  const settingsRepo = createSettingsRepo(db);
  const searchRepo = createSearchRepo(db);
  const exportRepo = createExportRepo(db);
  const programRepo = createProgramRepo(db);

  const settings = new SettingsService(settingsRepo, clock);
  const programs = new ProgramService(programRepo, subjectRepo, settings, clock, ids);
  const subjects = new SubjectService(subjectRepo, clock, ids, programRepo, settings);
  const timetable = new TimetableService(timetableRepo, settings, clock, ids);
  const tasks = new TaskService(taskRepo, reminders, settings, clock, ids);
  const exams = new ExamService(examRepo, reminders, settings, clock, ids);
  const grades = new GradeService(gradeRepo, subjectRepo, settings, clock, ids, programRepo);
  const focus = new FocusService(focusRepo, clock, ids);
  const ibCore = new IbCoreService(ibRepo, reminders, settings, clock, ids);
  const today = new TodayService(subjectRepo, timetableRepo, taskRepo, examRepo, ibRepo, settings);
  const search = new SearchService(searchRepo);
  const seed = new SeedService(
    exportRepo,
    subjectRepo,
    timetableRepo,
    taskRepo,
    examRepo,
    gradeRepo,
    ibRepo,
    clock,
    ids,
    programs,
  );
  const exportSvc = new ExportService(exportRepo, clock);

  return {
    clock,
    settings,
    programs,
    subjects,
    timetable,
    tasks,
    exams,
    grades,
    focus,
    ibCore,
    today,
    search,
    seed,
    export: exportSvc,
    reminders,
  };
}
