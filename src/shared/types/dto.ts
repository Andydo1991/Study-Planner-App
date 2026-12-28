import type { UpdateSettings } from './updates';

export type {
  ReleaseAssetInfo,
  UpdatePhase,
  UpdateReleaseInfo,
  UpdateSettings,
  UpdateStatusDto,
} from './updates';

export type SupportedLocale = 'en' | 'vi' | 'zh-CN' | 'zh-TW' | 'fr' | 'de' | 'es';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TimeFormat = '12h' | '24h';
export type DateFormat = 'auto' | 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
export type AppScreen =
  | 'today'
  | 'timetable'
  | 'calendar'
  | 'homework'
  | 'exams'
  | 'grades'
  | 'focus'
  | 'ib-tracker'
  | 'library';
export type WeekType = 'A' | 'B';
export type SlotWeekType = 'A' | 'B' | 'BOTH';
export type SubjectLevel = 'SL' | 'HL' | 'NONE';
export type IbGroup = '1' | '2' | '3' | '4' | '5' | '6' | 'OTHER' | 'NONE';
export type GradingScale = 'ib_1_7' | 'percentage' | 'custom_max';
export type TaskStatus = 'pending' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskSource = 'manual' | 'exam_prep' | 'ib_milestone';
export type ExamStatus = 'upcoming' | 'completed';
export type AssessmentType = 'ia' | 'test' | 'mock' | 'predicted' | 'other';
export type IbCoreGrade = 'A' | 'B' | 'C' | 'D' | 'E';
export type IbCategory = 'IA' | 'EE' | 'TOK' | 'CAS';
export type IbItemStatus = 'not_started' | 'in_progress' | 'submitted' | 'completed';
export type CasStrand = 'creativity' | 'activity' | 'service';
export type TimetablePeriodKind = 'class' | 'break' | 'homeroom' | 'activity';

export interface TimetablePeriodDef {
  id: string;
  periodIndex: number;
  label: string;
  startTime: string;
  endTime: string;
  kind: TimetablePeriodKind;
}

export interface TimetableHoliday {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
}

export type FocusMode = 'work' | 'short_break' | 'long_break';
export type FocusSessionStatus = 'completed' | 'cancelled';
export type FocusFilterMode = 'allowlist' | 'blocklist' | 'off';

export interface FocusBlockerSettings {
  enabled: boolean;
  appMode: FocusFilterMode;
  allowedApps: string[];
  blockedApps: string[];
  webMode: FocusFilterMode;
  allowedSites: string[];
  blockedSites: string[];
  blockDuringPause: boolean;
  showBlockNotification: boolean;
}

export interface RunningAppDto {
  processName: string;
  displayName: string;
  windowTitle: string;
  isBrowser: boolean;
}

export interface FocusBlockedEventDto {
  kind: 'app' | 'website';
  target: string;
  processName: string;
  url: string | null;
  title: string;
  atIso: string;
}

export interface FocusGuardStatusDto {
  active: boolean;
  supported: boolean;
  platform: string;
  blockedCount: number;
  lastBlocked: FocusBlockedEventDto | null;
  permissionWarning?: 'macos_automation' | null | undefined;
}
export type ReminderEntityType =
  'task' | 'exam' | 'timetable_slot' | 'ib_milestone' | 'daily_summary' | 'focus_session';
export type ReminderStatus = 'pending' | 'sent' | 'snoozed' | 'dismissed' | 'cancelled';
export type DeliveryStatus = 'sent' | 'suppressed_quiet_hours' | 'failed';
export type NotificationActionTaken = 'none' | 'clicked' | 'snoozed' | 'marked_done';

export interface AppSettings {
  general: {
    language: SupportedLocale;
    theme: ThemeMode;
    firstDayOfWeek: 1 | 7;
    timeFormat: TimeFormat;
    dateFormat: DateFormat;
    defaultScreen: AppScreen;
  };
  startup: {
    launchAtLogin: boolean;
    startMinimized: boolean;
    closeToTray: boolean;
  };
  notifications: {
    masterEnabled: boolean;
    types: {
      tasks: boolean;
      exams: boolean;
      classes: boolean;
      ibMilestones: boolean;
      dailySummary: boolean;
      focusEnd: boolean;
    };
    taskLeadMinutes: number[];
    examLeadMinutes: number[];
    classReminderMinutes: number;
    dailySummaryTime: string;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    soundEnabled: boolean;
    snoozeDurations: number[];
  };
  timetable: {
    weekAbStartDate: string;
    weekAbStartType: WeekType;
    useWeekAb?: boolean | undefined;
    schoolDays: number[];
    defaultPeriodMinutes: number;
    periods?: TimetablePeriodDef[];
    holidays?: TimetableHoliday[];
  };
  focus: {
    workMinutes: number;
    shortBreakMinutes: number;
    longBreakMinutes: number;
    longBreakInterval: number;
    autoStartNext: boolean;
    blocker: FocusBlockerSettings;
  };
  grades: {
    eeGrade: IbCoreGrade;
    tokGrade: IbCoreGrade;
    targetTotal: number;
    gradingScale: GradingScale;
    customMaxGrade: number;
    showIbTotal: boolean;
  };
  ibCore: {
    eeEnabled: boolean;
    tokEnabled: boolean;
    casEnabled: boolean;
  };
  data: {
    autoBackupEnabled: boolean;
    backupRetentionCount: number;
    casTargetHoursPerStrand: number;
    libraryRootPath?: string | null | undefined;
  };
  shortcuts: {
    globalQuickAdd: string | null;
  };
  profile: {
    primaryProgramId: string;
    enabledProgramIds: string[];
    stageByProgram: Record<string, string>;
    academicYearStart: string;
  };
  features?: {
    enabledModules: AppScreen[];
  } | undefined;
  updates: UpdateSettings;
  onboardingCompleted: boolean;
}

export interface SubjectDto {
  id: string;
  name: string;
  shortName: string;
  level: SubjectLevel;
  color: string;
  ibGroup: IbGroup;
  countsTowardTotal: boolean;
  teacher: string | null;
  room: string | null;
  sortOrder: number;
  isSample: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  programId?: string | null | undefined;
  scaleOverrideId?: string | null | undefined;
  creditWeight?: number | undefined;
}

export interface SubjectLinkedCountsDto {
  tasks: number;
  exams: number;
  grades: number;
  timetableSlots: number;
  ibCoreItems: number;
  focusSessions: number;
  total: number;
}

export interface TimetableSlotDto {
  id: string;
  subjectId: string;
  weekType: SlotWeekType;
  dayOfWeek: number;
  periodIndex: number;
  startTime: string;
  endTime: string;
  roomOverride: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WeekScheduleDto {
  dateIso: string;
  weekType: WeekType;
  weekDates: string[];
  slots: TimetableSlotDto[];
}

export interface SubtaskDto {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskWithSubtasksDto {
  id: string;
  subjectId: string | null;
  title: string;
  description: string | null;
  dueAt: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedMinutes: number | null;
  source: TaskSource;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  subtasks: SubtaskDto[];
}

export interface ExamRevisionItemDto {
  id: string;
  examId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExamWithChecklistDto {
  id: string;
  subjectId: string;
  title: string;
  paperName: string | null;
  examAt: string;
  durationMinutes: number;
  location: string | null;
  syllabusNotes: string | null;
  status: ExamStatus;
  createdAt: string;
  updatedAt: string;
  revisionItems: ExamRevisionItemDto[];
  readinessPercent: number;
}

export interface GradeDto {
  id: string;
  subjectId: string;
  title: string;
  assessmentType: AssessmentType;
  score: number | null;
  maxScore: number | null;
  ibGrade: number | null;
  weight: number;
  isPredicted: boolean;
  recordedAt: string;
  createdAt: string;
  updatedAt: string;
  category?: string | null | undefined;
  termId?: string | null | undefined;
  creditWeight?: number | null | undefined;
}

export interface SubjectGradeSummaryDto {
  subject: SubjectDto;
  entries: GradeDto[];
  averagePercentage: number | null;
  predictedIbGrade: number | null;
  convertedGrade: number | null;
}

export interface GradesSummaryDto {
  subjects: SubjectGradeSummaryDto[];
  subjectPointsTotal: number;
  enteredSubjectsCount: number;
  countedSubjectsCount: number;
  countedSubjectsWarning: boolean;
  eeGrade: IbCoreGrade;
  tokGrade: IbCoreGrade;
  coreBonusPoints: number;
  isCoreFailingCondition: boolean;
  predictedTotal: number;
  targetTotal: number;
  gradingScale: GradingScale;
  customMaxGrade: number;
  showIbTotal: boolean;
}

export interface FocusSessionDto {
  id: string;
  taskId: string | null;
  subjectId: string | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt: string;
  status: FocusSessionStatus;
  createdAt: string;
}

export interface IbMilestoneDto {
  id: string;
  ibCoreItemId: string;
  title: string;
  dueAt: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface IbCoreItemWithMilestonesDto {
  id: string;
  category: IbCategory;
  subjectId: string | null;
  title: string;
  description: string | null;
  targetDate: string | null;
  status: IbItemStatus;
  createdAt: string;
  updatedAt: string;
  milestones: IbMilestoneDto[];
}

export interface CasLogDto {
  id: string;
  strand: CasStrand;
  title: string;
  activityDate: string;
  hours: number;
  reflection: string | null;
  supervisorName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CasSummaryDto {
  logs: CasLogDto[];
  totalsByStrand: Record<CasStrand, number>;
  totalHours: number;
}

export interface ReminderRecord {
  id: string;
  entityType: ReminderEntityType;
  entityId: string;
  triggerAt: string;
  titleKey: string;
  bodyParamsJson: string;
  status: ReminderStatus;
  snoozedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLogRecord {
  id: string;
  reminderId: string | null;
  dedupeKey: string;
  notificationType: string;
  sentAt: string;
  deliveryStatus: DeliveryStatus;
  actionTaken: NotificationActionTaken;
}

export interface TodayDashboardDto {
  dateIso: string;
  weekType: WeekType;
  todayClasses: Array<{ slot: TimetableSlotDto; subject: SubjectDto }>;
  overdueTasks: TaskWithSubtasksDto[];
  dueTodayTasks: TaskWithSubtasksDto[];
  upcomingExams: ExamWithChecklistDto[];
  nearestMilestones: Array<{ item: IbCoreItemWithMilestonesDto; milestone: IbMilestoneDto }>;
}

export interface SearchResultDto {
  type: 'task' | 'exam' | 'subject' | 'ib_item';
  id: string;
  title: string;
  subtitle: string | null;
  route: AppScreen;
}

export interface BackupFileInfo {
  fileName: string;
  filePath: string;
  sizeBytes: number;
  createdAt: string;
}
