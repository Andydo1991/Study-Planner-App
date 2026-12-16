import type {
  AssessmentType,
  CasStrand,
  ExamStatus,
  FocusMode,
  FocusSessionStatus,
  IbCategory,
  IbGroup,
  IbItemStatus,
  SlotWeekType,
  SubjectLevel,
  TaskPriority,
  TaskSource,
  TaskStatus,
} from './dto';

export interface TaskFilter {
  status?: TaskStatus | 'all' | undefined;
  subjectId?: string | undefined;
  priority?: TaskPriority | undefined;
  dueRange?: 'overdue' | 'today' | 'this_week' | 'all' | undefined;
  nowIso?: string | undefined;
  todayEndIso?: string | undefined;
  weekEndIso?: string | undefined;
}

export interface UpsertSubjectData {
  id?: string | undefined;
  name: string;
  shortName?: string | undefined;
  level?: SubjectLevel | undefined;
  color?: string | undefined;
  ibGroup?: IbGroup | undefined;
  countsTowardTotal?: boolean | undefined;
  teacher?: string | null | undefined;
  room?: string | null | undefined;
  sortOrder?: number | undefined;
  isSample?: boolean | undefined;
  programId?: string | null | undefined;
  scaleOverrideId?: string | null | undefined;
  creditWeight?: number | undefined;
}

export interface UpsertTimetableSlotData {
  id?: string | undefined;
  subjectId: string;
  weekType: SlotWeekType;
  dayOfWeek: number;
  periodIndex: number;
  startTime: string;
  endTime: string;
  roomOverride?: string | null | undefined;
  notes?: string | null | undefined;
}

export interface UpsertTaskData {
  id?: string | undefined;
  subjectId?: string | null | undefined;
  title: string;
  description?: string | null | undefined;
  dueAt?: string | null | undefined;
  status?: TaskStatus | undefined;
  priority?: TaskPriority | undefined;
  estimatedMinutes?: number | null | undefined;
  source?: TaskSource | undefined;
}

export interface UpsertSubtaskData {
  id?: string | undefined;
  taskId: string;
  title: string;
  isCompleted?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface UpsertExamData {
  id?: string | undefined;
  subjectId: string;
  title: string;
  paperName?: string | null | undefined;
  examAt: string;
  durationMinutes?: number | undefined;
  location?: string | null | undefined;
  syllabusNotes?: string | null | undefined;
  status?: ExamStatus | undefined;
}

export interface UpsertRevisionItemData {
  id?: string | undefined;
  examId: string;
  title: string;
  isCompleted?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface UpsertGradeData {
  id?: string | undefined;
  subjectId: string;
  title: string;
  assessmentType: AssessmentType;
  score?: number | null | undefined;
  maxScore?: number | null | undefined;
  ibGrade?: number | null | undefined;
  weight?: number | undefined;
  isPredicted?: boolean | undefined;
  recordedAt?: string | undefined;
  category?: string | null | undefined;
  termId?: string | null | undefined;
  creditWeight?: number | null | undefined;
}

export interface LogFocusSessionData {
  taskId?: string | null | undefined;
  subjectId?: string | null | undefined;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string;
  status: FocusSessionStatus;
}

export interface UpsertIbCoreItemData {
  id?: string | undefined;
  category: IbCategory;
  subjectId?: string | null | undefined;
  title: string;
  description?: string | null | undefined;
  targetDate?: string | null | undefined;
  status?: IbItemStatus | undefined;
}

export interface UpsertIbMilestoneData {
  id?: string | undefined;
  ibCoreItemId: string;
  title: string;
  dueAt?: string | null | undefined;
  isCompleted?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface UpsertCasLogData {
  id?: string | undefined;
  strand: CasStrand;
  title: string;
  activityDate: string;
  hours: number;
  reflection?: string | null | undefined;
  supervisorName?: string | null | undefined;
}
