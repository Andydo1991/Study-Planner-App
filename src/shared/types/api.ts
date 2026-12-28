import type {
  ProgramGradesSummaryDto,
  ProgramPreset,
  ProgramRecordDto,
  ProgramTrackerItemDto,
  ProgramTrackerMilestone,
  TargetDto,
  TermDto,
} from './programs';
import type { Result } from './common';
import type {
  AppScreen,
  AppSettings,
  BackupFileInfo,
  CasLogDto,
  CasSummaryDto,
  ExamRevisionItemDto,
  ExamWithChecklistDto,
  FocusGuardStatusDto,
  FocusMode,
  FocusSessionDto,
  GradeDto,
  GradesSummaryDto,
  IbCategory,
  IbCoreGrade,
  IbCoreItemWithMilestonesDto,
  IbMilestoneDto,
  RunningAppDto,
  SearchResultDto,
  SubjectDto,
  SubjectLinkedCountsDto,
  SubtaskDto,
  SupportedLocale,
  TaskWithSubtasksDto,
  TimetableSlotDto,
  TodayDashboardDto,
  WeekScheduleDto,
  WeekType,
} from './dto';
import type {
  LibraryFileContentDto,
  LibraryFileDto,
  LibraryFolderDto,
  LibraryListingDto,
  LibrarySavePayload,
} from './library';
import type { UpdateStatusDto } from './updates';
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
} from './inputs';

export interface BootstrapState {
  appVersion: string;
  electronVersion: string;
  nodeVersion: string;
  locale: SupportedLocale;
  osPlatform: NodeJS.Platform;
  dbHealth: 'ok' | 'corrupted';
  quarantinedDbPath: string | null;
  hasTray: boolean;
  isFirstRun: boolean;
  settings: AppSettings;
  weekType: WeekType;
  todayIso: string;
  programs?: ProgramRecordDto[] | undefined;
}

export interface OnboardingInput {
  language: SupportedLocale;
  weekAbStartDate: string;
  weekAbStartType: WeekType;
  launchAtLogin: boolean;
  loadSeedData: boolean;
  subjects?: UpsertSubjectData[] | undefined;
  ibCore?: {
    eeEnabled: boolean;
    tokEnabled: boolean;
    casEnabled: boolean;
  } | undefined;
  showIbTotal?: boolean | undefined;
  primaryProgramId?: string | undefined;
  additionalProgramIds?: string[] | undefined;
  stageByProgram?: Record<string, string> | undefined;
  terms?: Array<{ label: string; startDate: string; endDate: string; weight: number }> | undefined;
  useWeekAb?: boolean | undefined;
  enabledModules?: AppScreen[] | undefined;
}

export interface NotificationStatusDto {
  supported: boolean;
  permissionStatus: 'granted' | 'denied' | 'unknown';
  hasTray: boolean;
}

export interface DataPathsDto {
  userDataPath: string;
  dbPath: string;
  backupsDir: string;
  logsDir: string;
  libraryDir: string;
}

export interface StudyPlannerAPI {
  app: {
    getBootstrap(): Promise<Result<BootstrapState>>;
    completeOnboarding(input: OnboardingInput): Promise<Result<void>>;
    loadSeedData(input: { resetExisting: boolean }): Promise<Result<void>>;
    removeSampleData(): Promise<Result<void>>;
    hasSampleData(): Promise<Result<boolean>>;
    recoverDb(input: {
      action: 'restore_backup' | 'reset_empty';
      backupFileName?: string;
    }): Promise<Result<void>>;
  };
  subjects: {
    list(input?: { includeArchived?: boolean }): Promise<Result<SubjectDto[]>>;
    upsert(input: UpsertSubjectData): Promise<Result<SubjectDto>>;
    archive(input: { id: string; archived: boolean }): Promise<Result<void>>;
    reorder(input: { orderedIds: string[] }): Promise<Result<void>>;
    getLinkedCounts(input: { id: string }): Promise<Result<SubjectLinkedCountsDto>>;
    deletePermanent(input: { id: string }): Promise<Result<void>>;
  };
  timetable: {
    getWeek(input: { dateIso: string }): Promise<Result<WeekScheduleDto>>;
    upsertSlot(input: UpsertTimetableSlotData): Promise<Result<TimetableSlotDto>>;
    deleteSlot(input: { id: string }): Promise<Result<void>>;
  };
  tasks: {
    list(input?: TaskFilter): Promise<Result<TaskWithSubtasksDto[]>>;
    upsert(input: UpsertTaskData): Promise<Result<TaskWithSubtasksDto>>;
    toggleStatus(input: {
      id: string;
      status: 'pending' | 'completed';
    }): Promise<Result<TaskWithSubtasksDto>>;
    delete(input: { id: string }): Promise<Result<void>>;
    upsertSubtask(input: UpsertSubtaskData): Promise<Result<SubtaskDto>>;
    deleteSubtask(input: { id: string }): Promise<Result<void>>;
  };
  exams: {
    list(input?: { includeCompleted?: boolean }): Promise<Result<ExamWithChecklistDto[]>>;
    upsert(input: UpsertExamData): Promise<Result<ExamWithChecklistDto>>;
    delete(input: { id: string }): Promise<Result<void>>;
    upsertRevisionItem(input: UpsertRevisionItemData): Promise<Result<ExamRevisionItemDto>>;
    deleteRevisionItem(input: { id: string }): Promise<Result<void>>;
  };
  grades: {
    getSummary(): Promise<Result<GradesSummaryDto>>;
    getMultiSummary(): Promise<Result<ProgramGradesSummaryDto[]>>;
    upsert(input: UpsertGradeData): Promise<Result<GradeDto>>;
    delete(input: { id: string }): Promise<Result<void>>;
    setCoreBonus(input: {
      eeGrade: IbCoreGrade;
      tokGrade: IbCoreGrade;
    }): Promise<Result<GradesSummaryDto>>;
  };
  programs: {
    listPresets(): Promise<Result<ProgramPreset[]>>;
    listInstalled(input?: { enabledOnly?: boolean }): Promise<Result<ProgramRecordDto[]>>;
    enable(input: {
      presetOrProgramId: string;
      stageId?: string;
      makePrimary?: boolean;
    }): Promise<Result<ProgramRecordDto>>;
    disable(input: { id: string }): Promise<Result<void>>;
    setPrimary(input: { id: string }): Promise<Result<ProgramRecordDto>>;
    setStage(input: { programId: string; stageId: string }): Promise<Result<void>>;
    duplicateAsCustom(input: {
      sourceId: string;
      customName: string;
    }): Promise<Result<ProgramRecordDto>>;
    saveCustom(input: {
      programId: string;
      name: string;
      definition: ProgramPreset;
    }): Promise<Result<ProgramRecordDto>>;
    resetToPreset(input: { id: string }): Promise<Result<ProgramRecordDto>>;
    deleteCustom(input: { id: string }): Promise<Result<void>>;
    exportCustomJson(input: { id: string }): Promise<Result<string>>;
    importCustomJson(input: { jsonText: string }): Promise<Result<ProgramRecordDto>>;
    listTerms(input?: { programId?: string }): Promise<Result<TermDto[]>>;
    upsertTerm(input: {
      id?: string;
      programId: string;
      label: string;
      startDate: string;
      endDate: string;
      weight: number;
      sortOrder?: number;
    }): Promise<Result<TermDto>>;
    deleteTerm(input: { id: string }): Promise<Result<void>>;
    listTargets(input?: { subjectId?: string }): Promise<Result<TargetDto[]>>;
    upsertTarget(input: {
      subjectId: string;
      scaleValue: string;
      note?: string | null;
    }): Promise<Result<TargetDto>>;
    deleteTarget(input: { id: string }): Promise<Result<void>>;
    listTrackerItems(input?: { programId?: string }): Promise<Result<ProgramTrackerItemDto[]>>;
    upsertTrackerItem(input: {
      id?: string;
      programId: string;
      templateKey: string;
      subjectId?: string | null;
      title: string;
      targetDate?: string | null;
      status?: 'not_started' | 'in_progress' | 'submitted' | 'completed';
      notes?: string | null;
      milestones?: ProgramTrackerMilestone[];
      isSample?: boolean;
    }): Promise<Result<ProgramTrackerItemDto>>;
    deleteTrackerItem(input: { id: string }): Promise<Result<void>>;
  };
  focus: {
    logSession(input: LogFocusSessionData): Promise<Result<FocusSessionDto>>;
    listHistory(input?: { limit?: number; subjectId?: string }): Promise<Result<FocusSessionDto[]>>;
    notifyComplete(input: { mode: FocusMode }): Promise<Result<void>>;
    startGuard(): Promise<Result<FocusGuardStatusDto>>;
    stopGuard(): Promise<Result<FocusGuardStatusDto>>;
    getGuardStatus(): Promise<Result<FocusGuardStatusDto>>;
    listRunningApps(): Promise<Result<RunningAppDto[]>>;
  };
  ib: {
    listCoreItems(input?: {
      category?: IbCategory;
    }): Promise<Result<IbCoreItemWithMilestonesDto[]>>;
    upsertCoreItem(input: UpsertIbCoreItemData): Promise<Result<IbCoreItemWithMilestonesDto>>;
    upsertMilestone(input: UpsertIbMilestoneData): Promise<Result<IbMilestoneDto>>;
    listCasLogs(): Promise<Result<CasSummaryDto>>;
    upsertCasLog(input: UpsertCasLogData): Promise<Result<CasLogDto>>;
    deleteCasLog(input: { id: string }): Promise<Result<void>>;
  };
  today: {
    getDashboard(input: { dateIso: string }): Promise<Result<TodayDashboardDto>>;
  };
  search: {
    query(input: { query: string; limit?: number }): Promise<Result<SearchResultDto[]>>;
  };
  notifications: {
    sendTest(): Promise<Result<{ delivered: boolean; permissionStatus: string }>>;
    getStatus(): Promise<Result<NotificationStatusDto>>;
  };
  settings: {
    getAll(): Promise<Result<AppSettings>>;
    update(input: Partial<AppSettings>): Promise<Result<AppSettings>>;
  };
  data: {
    exportJson(input?: {
      password?: string | undefined;
    }): Promise<Result<{ canceled: boolean; filePath?: string; passwordProtected?: boolean }>>;
    importJson(input?: {
      password?: string | undefined;
      cancelPending?: boolean | undefined;
    }): Promise<Result<{ canceled: boolean; needsPassword?: boolean; counts?: Record<string, number> }>>;
    listBackups(): Promise<Result<BackupFileInfo[]>>;
    createBackup(): Promise<Result<BackupFileInfo>>;
    restoreBackup(input: { fileName: string }): Promise<Result<void>>;
    resetAll(input?: { reopenWizard?: boolean }): Promise<Result<void>>;
    getPaths(): Promise<Result<DataPathsDto>>;
  };
  log: {
    error(input: { scope: string; message: string }): Promise<Result<void>>;
  };
  library: {
    listContents(input?: {
      folderId?: string | null | undefined;
      search?: string | undefined;
    }): Promise<Result<LibraryListingDto>>;
    createFolder(input: {
      parentId: string | null;
      name: string;
      subjectId?: string | null | undefined;
    }): Promise<Result<LibraryFolderDto>>;
    renameFolder(input: { id: string; name: string }): Promise<Result<LibraryFolderDto>>;
    moveFolder(input: {
      id: string;
      targetParentId: string | null;
    }): Promise<Result<LibraryFolderDto>>;
    deleteFolder(input: { id: string }): Promise<Result<void>>;
    importFiles(input: {
      folderId: string;
      items: Array<{
        filePath?: string | undefined;
        name?: string | undefined;
        bytesBase64?: string | undefined;
      }>;
    }): Promise<Result<LibraryFileDto[]>>;
    pickAndImportFiles(input: { folderId: string }): Promise<Result<LibraryFileDto[]>>;
    createDocument(input: {
      folderId: string;
      name: string;
      kind: 'docx' | 'xlsx' | 'pptx' | 'text';
    }): Promise<Result<LibraryFileDto>>;
    renameFile(input: { id: string; name: string }): Promise<Result<LibraryFileDto>>;
    moveFile(input: { id: string; targetFolderId: string }): Promise<Result<LibraryFileDto>>;
    deleteFile(input: { id: string }): Promise<Result<void>>;
    readFile(input: { id: string }): Promise<Result<LibraryFileContentDto>>;
    saveDocument(input: {
      id: string;
      payload: LibrarySavePayload;
    }): Promise<Result<LibraryFileDto>>;
    openExternal(input: { id: string }): Promise<Result<void>>;
    revealInFolder(input: { id: string }): Promise<Result<void>>;
    openRootFolder(): Promise<Result<void>>;
    changeRootFolder(): Promise<Result<{ canceled: boolean; libraryRootPath?: string }>>;
    getPathForFile(file: File): string;
  };
  updates: {
    getStatus(): Promise<Result<UpdateStatusDto>>;
    check(input?: { manual?: boolean }): Promise<Result<UpdateStatusDto>>;
    download(): Promise<Result<UpdateStatusDto>>;
    cancelDownload(): Promise<Result<UpdateStatusDto>>;
    install(): Promise<Result<void>>;
    openReleasePage(input?: { url?: string }): Promise<Result<void>>;
    revealDownloaded(): Promise<Result<void>>;
  };
  events: {
    onNavigate(cb: (payload: { route: AppScreen; entityId?: string }) => void): () => void;
    onOpenQuickAdd(cb: () => void): () => void;
    onDataChanged(cb: (payload: { scopes: string[] }) => void): () => void;
    onLocaleChanged(cb: (payload: { locale: SupportedLocale }) => void): () => void;
    onFocusGuardStatus(cb: (payload: FocusGuardStatusDto) => void): () => void;
    onUpdateStatus(cb: (payload: UpdateStatusDto) => void): () => void;
  };
}
