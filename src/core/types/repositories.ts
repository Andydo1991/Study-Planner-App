import type {
  AcademicYearDto,
  ProgramPreset,
  ProgramRecordDto,
  ProgramTrackerItemDto,
  TargetDto,
  TermDto,
} from '../../shared/types/programs';
import type {
  CasLogDto,
  ExamRevisionItemDto,
  ExamWithChecklistDto,
  FocusSessionDto,
  GradeDto,
  IbCategory,
  IbCoreItemWithMilestonesDto,
  IbMilestoneDto,
  NotificationActionTaken,
  NotificationLogRecord,
  ReminderEntityType,
  ReminderRecord,
  ReminderStatus,
  SearchResultDto,
  SubjectDto,
  SubjectLinkedCountsDto,
  SubtaskDto,
  TaskStatus,
  TaskWithSubtasksDto,
  TimetableSlotDto,
} from '../../shared/types/dto';
import type {
  LogFocusSessionData,
  TaskFilter,
  UpsertCasLogData,
  UpsertExamData,
  UpsertGradeData,
  UpsertIbCoreItemData,
  UpsertIbMilestoneData,
  UpsertRevisionItemData,
  UpsertSubjectData,
  UpsertSubtaskData,
  UpsertTaskData,
  UpsertTimetableSlotData,
} from '../../shared/types/inputs';

export type {
  LogFocusSessionData,
  TaskFilter,
  UpsertCasLogData,
  UpsertExamData,
  UpsertGradeData,
  UpsertIbCoreItemData,
  UpsertIbMilestoneData,
  UpsertRevisionItemData,
  UpsertSubjectData,
  UpsertSubtaskData,
  UpsertTaskData,
  UpsertTimetableSlotData,
};

export interface Clock {
  nowIso(): string;
  todayLocalDate(): string;
}

export interface IdGenerator {
  nextId(): string;
}

export interface ExportBundleData {
  settings: Array<{ key: string; valueJson: string; updatedAt: string }>;
  subjects: SubjectDto[];
  timetableSlots: TimetableSlotDto[];
  tasks: Array<Omit<TaskWithSubtasksDto, 'subtasks'>>;
  subtasks: SubtaskDto[];
  exams: Array<Omit<ExamWithChecklistDto, 'revisionItems' | 'readinessPercent'>>;
  examRevisionItems: ExamRevisionItemDto[];
  grades: GradeDto[];
  ibCoreItems: Array<Omit<IbCoreItemWithMilestonesDto, 'milestones'>>;
  ibMilestones: IbMilestoneDto[];
  casLogs: CasLogDto[];
  focusSessions: FocusSessionDto[];
  programs: ProgramRecordDto[];
  academicYears: AcademicYearDto[];
  terms: TermDto[];
  targets: TargetDto[];
  programTrackerItems: ProgramTrackerItemDto[];
}

export interface SubjectRepository {
  list(includeArchived: boolean): SubjectDto[];
  findById(id: string): SubjectDto | null;
  upsert(data: UpsertSubjectData & { id: string; nowIso: string }): SubjectDto;
  setArchived(id: string, archivedAt: string | null, nowIso: string): void;
  reorder(orderedIds: string[], nowIso: string): void;
  getLinkedCounts(id: string): SubjectLinkedCountsDto;
  deletePermanent(id: string): void;
}

export interface TimetableRepository {
  listAll(): TimetableSlotDto[];
  listForWeekType(weekType: 'A' | 'B'): TimetableSlotDto[];
  findById(id: string): TimetableSlotDto | null;
  upsert(
    data: UpsertTimetableSlotData & { id: string; nowIso: string; isSample?: boolean },
  ): TimetableSlotDto;
  delete(id: string): void;
}

export interface TaskRepository {
  list(filter: TaskFilter): TaskWithSubtasksDto[];
  findById(id: string): TaskWithSubtasksDto | null;
  upsert(data: UpsertTaskData & { id: string; nowIso: string; isSample?: boolean }): TaskWithSubtasksDto;
  toggleStatus(id: string, status: TaskStatus, nowIso: string): TaskWithSubtasksDto | null;
  delete(id: string): void;
  upsertSubtask(data: UpsertSubtaskData & { id: string; nowIso: string }): SubtaskDto;
  deleteSubtask(id: string): void;
}

export interface ExamRepository {
  list(includeCompleted: boolean): ExamWithChecklistDto[];
  findById(id: string): ExamWithChecklistDto | null;
  upsert(data: UpsertExamData & { id: string; nowIso: string; isSample?: boolean }): ExamWithChecklistDto;
  delete(id: string): void;
  upsertRevisionItem(
    data: UpsertRevisionItemData & { id: string; nowIso: string },
  ): ExamRevisionItemDto;
  deleteRevisionItem(id: string): void;
}

export interface GradeRepository {
  listAll(): GradeDto[];
  findById(id: string): GradeDto | null;
  upsert(data: UpsertGradeData & { id: string; nowIso: string; isSample?: boolean }): GradeDto;
  delete(id: string): void;
}

export interface FocusRepository {
  insert(data: LogFocusSessionData & { id: string; nowIso: string }): FocusSessionDto;
  list(limit: number, subjectId?: string): FocusSessionDto[];
}

export interface IbCoreRepository {
  listCoreItems(category?: IbCategory): IbCoreItemWithMilestonesDto[];
  findCoreItemById(id: string): IbCoreItemWithMilestonesDto | null;
  upsertCoreItem(
    data: UpsertIbCoreItemData & { id: string; nowIso: string; isSample?: boolean },
  ): IbCoreItemWithMilestonesDto;
  findMilestoneById(id: string): IbMilestoneDto | null;
  upsertMilestone(data: UpsertIbMilestoneData & { id: string; nowIso: string }): IbMilestoneDto;
  listCasLogs(): CasLogDto[];
  findCasLogById(id: string): CasLogDto | null;
  upsertCasLog(
    data: UpsertCasLogData & { id: string; nowIso: string; isSample?: boolean },
  ): CasLogDto;
  deleteCasLog(id: string): void;
}

export interface ReminderRepository {
  listPendingAndSnoozed(): ReminderRecord[];
  listSentDedupeKeys(): Set<string>;
  replaceForEntity(
    entityType: ReminderEntityType,
    entityId: string,
    items: Array<{
      id: string;
      triggerAt: string;
      titleKey: string;
      bodyParamsJson: string;
    }>,
    nowIso: string,
  ): void;
  cancelForEntity(entityType: ReminderEntityType, entityId: string, nowIso: string): void;
  updateStatus(
    id: string,
    status: ReminderStatus,
    snoozedUntil: string | null,
    nowIso: string,
  ): void;
  insertLog(entry: NotificationLogRecord): void;
  updateLogAction(reminderId: string, actionTaken: NotificationActionTaken): void;
}

export interface SettingsRepository {
  getAllRaw(): Array<{ key: string; valueJson: string; updatedAt: string }>;
  setRaw(key: string, valueJson: string, nowIso: string): void;
}

export interface SearchRepository {
  search(query: string, limit: number): SearchResultDto[];
}

export interface ProgramRepository {
  listPrograms(enabledOnly?: boolean): ProgramRecordDto[];
  findProgramById(id: string): ProgramRecordDto | null;
  upsertProgram(data: {
    id: string;
    presetId: string | null;
    isCustom: boolean;
    name: string;
    definition: ProgramPreset;
    isEnabled: boolean;
    stageId: string | null;
    nowIso: string;
  }): ProgramRecordDto;
  setProgramEnabled(id: string, isEnabled: boolean, nowIso: string): void;
  setProgramStage(id: string, stageId: string | null, nowIso: string): void;
  deleteProgram(id: string): void;
  attachOrphanSubjects(programId: string, nowIso: string): void;
  listAcademicYears(programId?: string): AcademicYearDto[];
  upsertAcademicYear(data: Omit<AcademicYearDto, 'createdAt' | 'updatedAt'> & { nowIso: string }): AcademicYearDto;
  listTerms(programId?: string): TermDto[];
  findTermById(id: string): TermDto | null;
  upsertTerm(data: Omit<TermDto, 'createdAt' | 'updatedAt'> & { nowIso: string }): TermDto;
  deleteTerm(id: string): void;
  listTargets(subjectId?: string): TargetDto[];
  upsertTarget(data: {
    id: string;
    subjectId: string;
    scaleValue: string;
    note: string | null;
    nowIso: string;
  }): TargetDto;
  deleteTarget(id: string): void;
  listTrackerItems(programId?: string): ProgramTrackerItemDto[];
  findTrackerItemById(id: string): ProgramTrackerItemDto | null;
  upsertTrackerItem(
    data: Omit<ProgramTrackerItemDto, 'createdAt' | 'updatedAt'> & { nowIso: string },
  ): ProgramTrackerItemDto;
  deleteTrackerItem(id: string): void;
}

export interface ExportRepository {
  exportAll(): ExportBundleData;
  replaceAllInTransaction(bundle: ExportBundleData): Record<string, number>;
  clearAllData(includeSettings?: boolean): void;
  removeSampleData(): void;
  hasSampleData(): boolean;
}
