import { IPC_CHANNELS } from '../../shared/constants/ipcChannels';
import {
  ArchiveSubjectSchema,
  ExamsListSchema,
  GetWeekSchema,
  IdParamSchema,
  ListFocusHistorySchema,
  ListIbCoreSchema,
  LogFocusSessionSchema,
  NotifyFocusCompleteSchema,
  ReorderSubjectsSchema,
  SearchQuerySchema,
  SetCoreBonusSchema,
  SubjectsListSchema,
  TaskFilterSchema,
  ToggleTaskStatusSchema,
  UpsertCasLogSchema,
  UpsertExamSchema,
  UpsertGradeSchema,
  UpsertIbCoreItemSchema,
  UpsertIbMilestoneSchema,
  UpsertRevisionItemSchema,
  UpsertSubjectSchema,
  UpsertSubtaskSchema,
  UpsertTaskSchema,
  UpsertTimetableSlotSchema,
  VoidInputSchema,
} from '../../shared/schemas/ipcSchemas';
import { ok } from '../../shared/types/common';
import type { FocusGuardStatusDto, RunningAppDto } from '../../shared/types/dto';
import type { AppServices } from '../db/sqliteRepositories';
import type { RotatingLogger } from '../logger/rotatingLogger';
import { registerValidatedHandler } from './ipcHelpers';
import { registerProgramHandlers } from './registerProgramHandlers';

export interface CoreHandlerHooks {
  onFocusComplete?: (mode: 'work' | 'short_break' | 'long_break') => void;
  onStartFocusGuard?: () => FocusGuardStatusDto;
  onStopFocusGuard?: () => FocusGuardStatusDto;
  onGetFocusGuardStatus?: () => FocusGuardStatusDto;
  onListRunningApps?: () => Promise<RunningAppDto[]>;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export function registerCoreHandlers(
  services: AppServices,
  logger: RotatingLogger,
  hooks: CoreHandlerHooks = {},
): void {
  registerValidatedHandler(IPC_CHANNELS.SUBJECTS_LIST, SubjectsListSchema, logger, (input) =>
    ok(services.subjects.list(input?.includeArchived ?? false)),
  );
  registerValidatedHandler(IPC_CHANNELS.SUBJECTS_UPSERT, UpsertSubjectSchema, logger, (input) =>
    services.subjects.upsert(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.SUBJECTS_ARCHIVE, ArchiveSubjectSchema, logger, (input) =>
    services.subjects.setArchived(input.id, input.archived),
  );
  registerValidatedHandler(IPC_CHANNELS.SUBJECTS_REORDER, ReorderSubjectsSchema, logger, (input) =>
    services.subjects.reorder(input.orderedIds),
  );
  registerValidatedHandler(
    IPC_CHANNELS.SUBJECTS_GET_LINKED_COUNTS,
    IdParamSchema,
    logger,
    (input) => services.subjects.getLinkedCounts(input.id),
  );
  registerValidatedHandler(
    IPC_CHANNELS.SUBJECTS_DELETE_PERMANENT,
    IdParamSchema,
    logger,
    (input) => services.subjects.deletePermanent(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.TIMETABLE_GET_WEEK, GetWeekSchema, logger, (input) =>
    ok(services.timetable.getWeek(input.dateIso)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.TIMETABLE_UPSERT_SLOT,
    UpsertTimetableSlotSchema,
    logger,
    (input) => services.timetable.upsertSlot(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.TIMETABLE_DELETE_SLOT, IdParamSchema, logger, (input) =>
    services.timetable.deleteSlot(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.TASKS_LIST, TaskFilterSchema, logger, (input) =>
    ok(services.tasks.list(input ? stripUndefined(input) : {})),
  );
  registerValidatedHandler(IPC_CHANNELS.TASKS_UPSERT, UpsertTaskSchema, logger, (input) =>
    services.tasks.upsert(stripUndefined(input)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.TASKS_TOGGLE_STATUS,
    ToggleTaskStatusSchema,
    logger,
    (input) => services.tasks.toggleStatus(input.id, input.status),
  );
  registerValidatedHandler(IPC_CHANNELS.TASKS_DELETE, IdParamSchema, logger, (input) =>
    services.tasks.delete(input.id),
  );
  registerValidatedHandler(
    IPC_CHANNELS.TASKS_UPSERT_SUBTASK,
    UpsertSubtaskSchema,
    logger,
    (input) => services.tasks.upsertSubtask(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.TASKS_DELETE_SUBTASK, IdParamSchema, logger, (input) => {
    services.tasks.deleteSubtask(input.id);
    return ok(undefined);
  });

  registerValidatedHandler(IPC_CHANNELS.EXAMS_LIST, ExamsListSchema, logger, (input) =>
    ok(services.exams.list(input?.includeCompleted ?? true)),
  );
  registerValidatedHandler(IPC_CHANNELS.EXAMS_UPSERT, UpsertExamSchema, logger, (input) =>
    services.exams.upsert(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.EXAMS_DELETE, IdParamSchema, logger, (input) =>
    services.exams.delete(input.id),
  );
  registerValidatedHandler(
    IPC_CHANNELS.EXAMS_UPSERT_REVISION_ITEM,
    UpsertRevisionItemSchema,
    logger,
    (input) => services.exams.upsertRevisionItem(stripUndefined(input)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.EXAMS_DELETE_REVISION_ITEM,
    IdParamSchema,
    logger,
    (input) => {
      services.exams.deleteRevisionItem(input.id);
      return ok(undefined);
    },
  );

  registerValidatedHandler(IPC_CHANNELS.GRADES_GET_SUMMARY, VoidInputSchema, logger, () =>
    ok(services.grades.getSummary()),
  );
  registerValidatedHandler(IPC_CHANNELS.GRADES_UPSERT, UpsertGradeSchema, logger, (input) =>
    services.grades.upsert(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.GRADES_DELETE, IdParamSchema, logger, (input) =>
    services.grades.delete(input.id),
  );
  registerValidatedHandler(
    IPC_CHANNELS.GRADES_SET_CORE_BONUS,
    SetCoreBonusSchema,
    logger,
    (input) => ok(services.grades.setCoreBonus(input.eeGrade, input.tokGrade)),
  );

  registerValidatedHandler(IPC_CHANNELS.FOCUS_LOG_SESSION, LogFocusSessionSchema, logger, (input) =>
    services.focus.logSession(stripUndefined(input)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.FOCUS_LIST_HISTORY,
    ListFocusHistorySchema,
    logger,
    (input) => ok(services.focus.listHistory(input?.limit ?? 30, input?.subjectId)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.FOCUS_NOTIFY_COMPLETE,
    NotifyFocusCompleteSchema,
    logger,
    (input) => {
      hooks.onFocusComplete?.(input.mode);
      return ok(undefined);
    },
  );
  registerValidatedHandler(IPC_CHANNELS.FOCUS_START_GUARD, VoidInputSchema, logger, () =>
    ok(
      hooks.onStartFocusGuard?.() ?? {
        active: false,
        supported: false,
        platform: process.platform,
        blockedCount: 0,
        lastBlocked: null,
      },
    ),
  );
  registerValidatedHandler(IPC_CHANNELS.FOCUS_STOP_GUARD, VoidInputSchema, logger, () =>
    ok(
      hooks.onStopFocusGuard?.() ?? {
        active: false,
        supported: false,
        platform: process.platform,
        blockedCount: 0,
        lastBlocked: null,
      },
    ),
  );
  registerValidatedHandler(IPC_CHANNELS.FOCUS_GET_GUARD_STATUS, VoidInputSchema, logger, () =>
    ok(
      hooks.onGetFocusGuardStatus?.() ?? {
        active: false,
        supported: false,
        platform: process.platform,
        blockedCount: 0,
        lastBlocked: null,
      },
    ),
  );
  registerValidatedHandler(
    IPC_CHANNELS.FOCUS_LIST_RUNNING_APPS,
    VoidInputSchema,
    logger,
    async () => ok((await hooks.onListRunningApps?.()) ?? []),
  );

  registerValidatedHandler(IPC_CHANNELS.IB_LIST_CORE_ITEMS, ListIbCoreSchema, logger, (input) =>
    ok(services.ibCore.listCoreItems(input?.category)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.IB_UPSERT_CORE_ITEM,
    UpsertIbCoreItemSchema,
    logger,
    (input) => services.ibCore.upsertCoreItem(stripUndefined(input)),
  );
  registerValidatedHandler(
    IPC_CHANNELS.IB_UPSERT_MILESTONE,
    UpsertIbMilestoneSchema,
    logger,
    (input) => services.ibCore.upsertMilestone(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.IB_LIST_CAS_LOGS, VoidInputSchema, logger, () =>
    ok(services.ibCore.listCasLogs()),
  );
  registerValidatedHandler(IPC_CHANNELS.IB_UPSERT_CAS_LOG, UpsertCasLogSchema, logger, (input) =>
    services.ibCore.upsertCasLog(stripUndefined(input)),
  );
  registerValidatedHandler(IPC_CHANNELS.IB_DELETE_CAS_LOG, IdParamSchema, logger, (input) =>
    services.ibCore.deleteCasLog(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.TODAY_GET_DASHBOARD, GetWeekSchema, logger, (input) =>
    ok(services.today.getDashboard(input.dateIso)),
  );
  registerValidatedHandler(IPC_CHANNELS.SEARCH_QUERY, SearchQuerySchema, logger, (input) =>
    ok(services.search.query(input.query, input.limit ?? 20)),
  );

  registerProgramHandlers(services, logger);
}
