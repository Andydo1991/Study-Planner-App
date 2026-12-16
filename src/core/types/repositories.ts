import type {
  AssessmentType,
  CasLogDto,
  CasStrand,
  ExamRevisionItemDto,
  ExamStatus,
  ExamWithChecklistDto,
  FocusMode,
  FocusSessionDto,
  FocusSessionStatus,
  GradeDto,
  IbCategory,
  IbCoreItemWithMilestonesDto,
  IbItemStatus,
  IbMilestoneDto,
  NotificationActionTaken,
  NotificationLogRecord,
  ReminderEntityType,
  ReminderRecord,
  ReminderStatus,
  SearchResultDto,
  SlotWeekType,
  SubjectDto,
  SubjectLevel,
  SubtaskDto,
  TaskPriority,
  TaskSource,
  TaskStatus,
  TaskWithSubtasksDto,
  TimetableSlotDto,
} from '../../shared/types/dto';

export interface Clock {
  nowIso(): string;
  todayLocalDate(): string;
}

export interface IdGenerator {
  nextId(): string;
}

export interface TaskFilter {
  status?: TaskStatus | 'all';
  subjectId?: string;
  priority?: TaskPriority;
  dueRange?: 'overdue' | 'today' | 'this_week' | 'all';
  nowIso?: string;
  todayEndIso?: string;
  weekEndIso?: string;
}

export interface UpsertSubjectData {
  id?: string;
  name: string;
  shortCode: string;
  level: SubjectLevel;
  colorToken: string;
  teacher?: string | null;
  room?: string | null;
  sortOrder?: number;
}

export interface UpsertTimetableSlotData {
  id?: string;
  subjectId: string;
  weekType: SlotWeekType;
  dayOfWeek: number;
  periodIndex: number;
  startTime: string;
  endTime: string;
  roomOverride?: string | null;
  notes?: string | null;
}

export interface UpsertTaskData {
  id?: string;
  subjectId?: string | null;
  title: string;
  description?: string | null;
  dueAt?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  estimatedMinutes?: number | null;
  source?: TaskSource;
}

export interface UpsertSubtaskData {
  id?: string;
  taskId: string;
  title: string;
  isCompleted?: boolean;
  sortOrder?: number;
}

export interface UpsertExamData {
  id?: string;
  subjectId: string;
  title: string;
  paperName?: string | null;
  examAt: string;
  durationMinutes?: number;
  location?: string | null;
  syllabusNotes?: string | null;
  status?: ExamStatus;
}

export interface UpsertRevisionItemData {
  id?: string;
  examId: string;
  title: string;
  isCompleted?: boolean;
  sortOrder?: number;
}

export interface UpsertGradeData {
  id?: string;
  subjectId: string;
  title: string;
  assessmentType: AssessmentType;
  score?: number | null;
  maxScore?: number | null;
  ibGrade?: number | null;
  weight?: number;
  isPredicted?: boolean;
  recordedAt?: string;
}

export interface LogFocusSessionData {
  taskId?: string | null;
  subjectId?: string | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string;
  status: FocusSessionStatus;
}

export interface UpsertIbCoreItemData {
  id?: string;
  category: IbCategory;
  subjectId?: string | null;
  title: string;
  description?: string | null;
  targetDate?: string | null;
  status?: IbItemStatus;
}

export interface UpsertIbMilestoneData {
  id?: string;
  ibCoreItemId: string;
  title: string;
  dueAt?: string | null;
  isCompleted?: boolean;
  sortOrder?: number;
}

export interface UpsertCasLogData {
  id?: string;
  strand: CasStrand;
  title: string;
  activityDate: string;
  hours: number;
  reflection?: string | null;
  supervisorName?: string | null;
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
}

export interface SubjectRepository {
  list(includeArchived: boolean): SubjectDto[];
  findById(id: string): SubjectDto | null;
  upsert(data: UpsertSubjectData & { id: string; nowIso: string }): SubjectDto;
  setArchived(id: string, archivedAt: string | null, nowIso: string): void;
}

export interface TimetableRepository {
  listAll(): TimetableSlotDto[];
  listForWeekType(weekType: 'A' | 'B'): TimetableSlotDto[];
  findById(id: string): TimetableSlotDto | null;
  upsert(data: UpsertTimetableSlotData & { id: string; nowIso: string }): TimetableSlotDto;
  delete(id: string): void;
}

export interface TaskRepository {
  list(filter: TaskFilter): TaskWithSubtasksDto[];
  findById(id: string): TaskWithSubtasksDto | null;
  upsert(data: UpsertTaskData & { id: string; nowIso: string }): TaskWithSubtasksDto;
  toggleStatus(id: string, status: TaskStatus, nowIso: string): TaskWithSubtasksDto | null;
  delete(id: string): void;
  upsertSubtask(data: UpsertSubtaskData & { id: string; nowIso: string }): SubtaskDto;
  deleteSubtask(id: string): void;
}

export interface ExamRepository {
  list(includeCompleted: boolean): ExamWithChecklistDto[];
  findById(id: string): ExamWithChecklistDto | null;
  upsert(data: UpsertExamData & { id: string; nowIso: string }): ExamWithChecklistDto;
  delete(id: string): void;
  upsertRevisionItem(
    data: UpsertRevisionItemData & { id: string; nowIso: string },
  ): ExamRevisionItemDto;
  deleteRevisionItem(id: string): void;
}

export interface GradeRepository {
  listAll(): GradeDto[];
  findById(id: string): GradeDto | null;
  upsert(data: UpsertGradeData & { id: string; nowIso: string }): GradeDto;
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
    data: UpsertIbCoreItemData & { id: string; nowIso: string },
  ): IbCoreItemWithMilestonesDto;
  findMilestoneById(id: string): IbMilestoneDto | null;
  upsertMilestone(data: UpsertIbMilestoneData & { id: string; nowIso: string }): IbMilestoneDto;
  listCasLogs(): CasLogDto[];
  findCasLogById(id: string): CasLogDto | null;
  upsertCasLog(data: UpsertCasLogData & { id: string; nowIso: string }): CasLogDto;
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

export interface ExportRepository {
  exportAll(): ExportBundleData;
  replaceAllInTransaction(bundle: ExportBundleData): Record<string, number>;
  clearAllData(): void;
}
