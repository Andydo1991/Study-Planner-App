import { z } from 'zod';
import { ProgramPresetSchema } from '../types/programs';

const idStr = z.string().min(1).max(128);
const hhMmStr = z.string().regex(/^\d{2}:\d{2}$/);
const dateOnlyStr = z.string().regex(/^\d{4}-\d{2}-\d{2}/);

export const VoidInputSchema = z.undefined().optional();
export const IdParamSchema = z.object({ id: idStr });

export const LocaleSchema = z.enum(['en', 'vi', 'zh-CN', 'zh-TW', 'fr', 'de', 'es']);
export const WeekTypeSchema = z.enum(['A', 'B']);
export const AppScreenSchema = z.enum([
  'today',
  'timetable',
  'calendar',
  'homework',
  'exams',
  'grades',
  'focus',
  'ib-tracker',
  'library',
]);

export const UpsertSubjectSchema = z.object({
  id: idStr.optional(),
  name: z.string().trim().min(1).max(120),
  shortName: z.string().trim().max(6).optional(),
  level: z.enum(['SL', 'HL', 'NONE']).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  ibGroup: z.enum(['1', '2', '3', '4', '5', '6', 'OTHER', 'NONE']).optional(),
  countsTowardTotal: z.boolean().optional(),
  teacher: z.string().max(120).nullable().optional(),
  room: z.string().max(60).nullable().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  isSample: z.boolean().optional(),
  programId: idStr.nullable().optional(),
  scaleOverrideId: idStr.nullable().optional(),
  creditWeight: z.number().min(0.1).max(20).optional(),
});

export const ReorderSubjectsSchema = z.object({
  orderedIds: z.array(idStr).min(1),
});

export const OnboardingTermInputSchema = z.object({
  label: z.string().trim().min(1).max(60),
  startDate: dateOnlyStr,
  endDate: dateOnlyStr,
  weight: z.number().positive().max(20),
});

export const OnboardingInputSchema = z.object({
  language: LocaleSchema,
  weekAbStartDate: dateOnlyStr,
  weekAbStartType: WeekTypeSchema,
  launchAtLogin: z.boolean(),
  loadSeedData: z.boolean(),
  subjects: z.array(UpsertSubjectSchema).optional(),
  ibCore: z
    .object({
      eeEnabled: z.boolean(),
      tokEnabled: z.boolean(),
      casEnabled: z.boolean(),
    })
    .optional(),
  showIbTotal: z.boolean().optional(),
  primaryProgramId: idStr.optional(),
  additionalProgramIds: z.array(idStr).max(5).optional(),
  stageByProgram: z.record(z.string(), z.string()).optional(),
  terms: z.array(OnboardingTermInputSchema).max(12).optional(),
  useWeekAb: z.boolean().optional(),
  enabledModules: z.array(AppScreenSchema).optional(),
});

export const LoadSeedSchema = z.object({ resetExisting: z.boolean() });
export const RecoverDbSchema = z.object({
  action: z.enum(['restore_backup', 'reset_empty']),
  backupFileName: z.string().min(1).optional(),
});

export const SubjectsListSchema = z.object({ includeArchived: z.boolean().optional() }).optional();

export const ArchiveSubjectSchema = z.object({ id: idStr, archived: z.boolean() });

export const GetWeekSchema = z.object({ dateIso: dateOnlyStr });

export const UpsertTimetableSlotSchema = z.object({
  id: idStr.optional(),
  subjectId: idStr,
  weekType: z.enum(['A', 'B', 'BOTH']),
  dayOfWeek: z.number().int().min(1).max(7),
  periodIndex: z.number().int().min(1).max(20),
  startTime: hhMmStr,
  endTime: hhMmStr,
  roomOverride: z.string().max(60).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const TaskFilterSchema = z
  .object({
    status: z.enum(['pending', 'completed', 'all']).optional(),
    subjectId: idStr.optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueRange: z.enum(['overdue', 'today', 'this_week', 'all']).optional(),
    nowIso: z.string().optional(),
    todayEndIso: z.string().optional(),
    weekEndIso: z.string().optional(),
  })
  .optional();

export const UpsertTaskSchema = z.object({
  id: idStr.optional(),
  subjectId: idStr.nullable().optional(),
  title: z.string().trim().min(1).max(240),
  description: z.string().max(4000).nullable().optional(),
  dueAt: z.string().nullable().optional(),
  status: z.enum(['pending', 'completed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  estimatedMinutes: z.number().int().positive().max(1440).nullable().optional(),
  source: z.enum(['manual', 'exam_prep', 'ib_milestone']).optional(),
});

export const ToggleTaskStatusSchema = z.object({
  id: idStr,
  status: z.enum(['pending', 'completed']),
});

export const UpsertSubtaskSchema = z.object({
  id: idStr.optional(),
  taskId: idStr,
  title: z.string().trim().min(1).max(240),
  isCompleted: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const ExamsListSchema = z.object({ includeCompleted: z.boolean().optional() }).optional();

export const UpsertExamSchema = z.object({
  id: idStr.optional(),
  subjectId: idStr,
  title: z.string().trim().min(1).max(200),
  paperName: z.string().max(120).nullable().optional(),
  examAt: z.string().min(10),
  durationMinutes: z.number().int().min(1).max(600).optional(),
  location: z.string().max(120).nullable().optional(),
  syllabusNotes: z.string().max(4000).nullable().optional(),
  status: z.enum(['upcoming', 'completed']).optional(),
});

export const UpsertRevisionItemSchema = z.object({
  id: idStr.optional(),
  examId: idStr,
  title: z.string().trim().min(1).max(240),
  isCompleted: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const UpsertGradeSchema = z.object({
  id: idStr.optional(),
  subjectId: idStr,
  title: z.string().trim().min(1).max(200),
  assessmentType: z.enum(['ia', 'test', 'mock', 'predicted', 'other']),
  score: z.number().min(0).nullable().optional(),
  maxScore: z.number().positive().nullable().optional(),
  ibGrade: z.number().int().min(1).max(7).nullable().optional(),
  weight: z.number().min(0).max(100).optional(),
  isPredicted: z.boolean().optional(),
  recordedAt: z.string().optional(),
  category: z.string().max(64).nullable().optional(),
  termId: idStr.nullable().optional(),
  creditWeight: z.number().min(0.1).max(20).nullable().optional(),
});

export const SetCoreBonusSchema = z.object({
  eeGrade: z.enum(['A', 'B', 'C', 'D', 'E']),
  tokGrade: z.enum(['A', 'B', 'C', 'D', 'E']),
});

export const LogFocusSessionSchema = z.object({
  taskId: idStr.nullable().optional(),
  subjectId: idStr.nullable().optional(),
  mode: z.enum(['work', 'short_break', 'long_break']),
  plannedMinutes: z.number().int().positive().max(240),
  actualMinutes: z.number().int().min(0).max(240),
  startedAt: z.string().min(10),
  endedAt: z.string().min(10),
  status: z.enum(['completed', 'cancelled']),
});

export const ListFocusHistorySchema = z
  .object({ limit: z.number().int().min(1).max(500).optional(), subjectId: idStr.optional() })
  .optional();

export const NotifyFocusCompleteSchema = z.object({
  mode: z.enum(['work', 'short_break', 'long_break']),
});

export const ListIbCoreSchema = z
  .object({ category: z.enum(['IA', 'EE', 'TOK', 'CAS']).optional() })
  .optional();

export const UpsertIbCoreItemSchema = z.object({
  id: idStr.optional(),
  category: z.enum(['IA', 'EE', 'TOK', 'CAS']),
  subjectId: idStr.nullable().optional(),
  title: z.string().trim().min(1).max(240),
  description: z.string().max(4000).nullable().optional(),
  targetDate: dateOnlyStr.nullable().optional(),
  status: z.enum(['not_started', 'in_progress', 'submitted', 'completed']).optional(),
});

export const UpsertIbMilestoneSchema = z.object({
  id: idStr.optional(),
  ibCoreItemId: idStr,
  title: z.string().trim().min(1).max(240),
  dueAt: z.string().nullable().optional(),
  isCompleted: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const UpsertCasLogSchema = z.object({
  id: idStr.optional(),
  strand: z.enum(['creativity', 'activity', 'service']),
  title: z.string().trim().min(1).max(240),
  activityDate: dateOnlyStr,
  hours: z.number().positive().max(24),
  reflection: z.string().max(4000).nullable().optional(),
  supervisorName: z.string().max(120).nullable().optional(),
});

export const SearchQuerySchema = z.object({
  query: z.string().max(200),
  limit: z.number().int().min(1).max(100).optional(),
});

const TimetablePeriodSchema = z.object({
  id: idStr,
  periodIndex: z.number().int().min(0).max(30),
  label: z.string().trim().min(1).max(60),
  startTime: hhMmStr,
  endTime: hhMmStr,
  kind: z.enum(['class', 'break', 'homeroom', 'activity']),
});

const TimetableHolidaySchema = z.object({
  id: idStr,
  title: z.string().trim().min(1).max(120),
  startDate: dateOnlyStr,
  endDate: dateOnlyStr,
});

export const PartialSettingsSchema = z
  .object({
    general: z
      .object({
        language: LocaleSchema.optional(),
        theme: z.enum(['light', 'dark', 'system']).optional(),
        firstDayOfWeek: z.union([z.literal(1), z.literal(7)]).optional(),
        timeFormat: z.enum(['12h', '24h']).optional(),
        dateFormat: z.enum(['auto', 'YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']).optional(),
        defaultScreen: AppScreenSchema.optional(),
      })
      .optional(),
    startup: z
      .object({
        launchAtLogin: z.boolean().optional(),
        startMinimized: z.boolean().optional(),
        closeToTray: z.boolean().optional(),
      })
      .optional(),
    notifications: z
      .object({
        masterEnabled: z.boolean().optional(),
        types: z
          .object({
            tasks: z.boolean().optional(),
            exams: z.boolean().optional(),
            classes: z.boolean().optional(),
            ibMilestones: z.boolean().optional(),
            dailySummary: z.boolean().optional(),
            focusEnd: z.boolean().optional(),
          })
          .optional(),
        taskLeadMinutes: z.array(z.number().int().positive()).optional(),
        examLeadMinutes: z.array(z.number().int().positive()).optional(),
        classReminderMinutes: z.number().int().min(0).max(60).optional(),
        dailySummaryTime: hhMmStr.optional(),
        quietHoursEnabled: z.boolean().optional(),
        quietHoursStart: hhMmStr.optional(),
        quietHoursEnd: hhMmStr.optional(),
        soundEnabled: z.boolean().optional(),
        snoozeDurations: z.array(z.number().int().positive()).optional(),
      })
      .optional(),
    timetable: z
      .object({
        weekAbStartDate: dateOnlyStr.optional(),
        weekAbStartType: WeekTypeSchema.optional(),
        useWeekAb: z.boolean().optional(),
        schoolDays: z.array(z.number().int().min(1).max(7)).min(1).optional(),
        defaultPeriodMinutes: z.number().int().min(15).max(180).optional(),
        periods: z.array(TimetablePeriodSchema).max(30).optional(),
        holidays: z.array(TimetableHolidaySchema).max(200).optional(),
      })
      .optional(),
    focus: z
      .object({
        workMinutes: z.number().int().min(5).max(120).optional(),
        shortBreakMinutes: z.number().int().min(1).max(30).optional(),
        longBreakMinutes: z.number().int().min(5).max(60).optional(),
        longBreakInterval: z.number().int().min(2).max(8).optional(),
        autoStartNext: z.boolean().optional(),
        blocker: z
          .object({
            enabled: z.boolean().optional(),
            appMode: z.enum(['allowlist', 'blocklist', 'off']).optional(),
            allowedApps: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
            blockedApps: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
            webMode: z.enum(['allowlist', 'blocklist', 'off']).optional(),
            allowedSites: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
            blockedSites: z.array(z.string().trim().min(1).max(200)).max(200).optional(),
            blockDuringPause: z.boolean().optional(),
            showBlockNotification: z.boolean().optional(),
          })
          .optional(),
      })
      .optional(),
    grades: z
      .object({
        eeGrade: z.enum(['A', 'B', 'C', 'D', 'E']).optional(),
        tokGrade: z.enum(['A', 'B', 'C', 'D', 'E']).optional(),
        targetTotal: z.number().int().min(24).max(45).optional(),
        gradingScale: z.enum(['ib_1_7', 'percentage', 'custom_max']).optional(),
        customMaxGrade: z.number().min(1).max(1000).optional(),
        showIbTotal: z.boolean().optional(),
      })
      .optional(),
    ibCore: z
      .object({
        eeEnabled: z.boolean().optional(),
        tokEnabled: z.boolean().optional(),
        casEnabled: z.boolean().optional(),
      })
      .optional(),
    data: z
      .object({
        autoBackupEnabled: z.boolean().optional(),
        backupRetentionCount: z.number().int().min(1).max(30).optional(),
        casTargetHoursPerStrand: z.number().int().min(1).max(500).optional(),
        libraryRootPath: z.string().max(500).nullable().optional(),
      })
      .optional(),
    shortcuts: z
      .object({
        globalQuickAdd: z.string().max(64).nullable().optional(),
      })
      .optional(),
    profile: z
      .object({
        primaryProgramId: idStr.optional(),
        enabledProgramIds: z.array(idStr).min(1).optional(),
        stageByProgram: z.record(z.string(), z.string()).optional(),
        academicYearStart: dateOnlyStr.optional(),
      })
      .optional(),
    features: z
      .object({
        enabledModules: z.array(AppScreenSchema).optional(),
      })
      .optional(),
    updates: z
      .object({
        autoCheckEnabled: z.boolean().optional(),
        includePrereleases: z.boolean().optional(),
        dismissedVersion: z.string().max(64).nullable().optional(),
        lastCheckedAt: z.string().max(64).nullable().optional(),
      })
      .optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict();

export const RestoreBackupSchema = z.object({ fileName: z.string().min(1).max(255) });
export const ResetAllDataSchema = z
  .object({ reopenWizard: z.boolean().optional() })
  .optional();
export const ExportDataSchema = z.object({ password: z.string().max(256).optional() }).optional();
export const ImportDataSchema = z
  .object({
    password: z.string().max(256).optional(),
    cancelPending: z.boolean().optional(),
  })
  .optional();
export const LogErrorSchema = z.object({
  scope: z.string().min(1).max(64),
  message: z.string().min(1).max(2000),
});

export const CheckUpdatesSchema = z
  .object({
    manual: z.boolean().optional(),
  })
  .optional();

export const OpenReleasePageSchema = z
  .object({
    url: z.string().url().max(500).optional(),
  })
  .optional();

export const ProgramsListInstalledSchema = z
  .object({ enabledOnly: z.boolean().optional() })
  .optional();
export const EnableProgramSchema = z.object({
  presetOrProgramId: idStr,
  stageId: z.string().max(64).optional(),
  makePrimary: z.boolean().optional(),
});
export const SetStageSchema = z.object({
  programId: idStr,
  stageId: z.string().min(1).max(64),
});
export const DuplicateProgramSchema = z.object({
  sourceId: idStr,
  customName: z.string().trim().min(1).max(120),
});
export const SaveCustomProgramSchema = z.object({
  programId: idStr,
  name: z.string().trim().min(1).max(120),
  definition: ProgramPresetSchema,
});
export const ImportCustomProgramJsonSchema = z.object({
  jsonText: z.string().min(2).max(500_000),
});
export const ProgramIdOptionalSchema = z.object({ programId: idStr.optional() }).optional();
export const UpsertTermSchema = z.object({
  id: idStr.optional(),
  programId: idStr,
  label: z.string().trim().min(1).max(60),
  startDate: dateOnlyStr,
  endDate: dateOnlyStr,
  weight: z.number().positive().max(20),
  sortOrder: z.number().int().min(0).max(20).optional(),
});
export const SubjectIdOptionalSchema = z.object({ subjectId: idStr.optional() }).optional();
export const UpsertTargetSchema = z.object({
  subjectId: idStr,
  scaleValue: z.string().trim().min(1).max(32),
  note: z.string().max(500).nullable().optional(),
});
export const UpsertTrackerItemSchema = z.object({
  id: idStr.optional(),
  programId: idStr,
  templateKey: z.string().min(1).max(64),
  subjectId: idStr.nullable().optional(),
  title: z.string().trim().min(1).max(240),
  targetDate: dateOnlyStr.nullable().optional(),
  status: z.enum(['not_started', 'in_progress', 'submitted', 'completed']).optional(),
  notes: z.string().max(4000).nullable().optional(),
  milestones: z
    .array(
      z.object({
        id: idStr,
        title: z.string().trim().min(1).max(240),
        dueAt: z.string().nullable(),
        isCompleted: z.boolean(),
      }),
    )
    .max(50)
    .optional(),
  isSample: z.boolean().optional(),
});

export const LibraryListContentsSchema = z
  .object({
    folderId: idStr.nullable().optional(),
    search: z.string().max(200).optional(),
  })
  .optional();

export const LibraryCreateFolderSchema = z.object({
  parentId: idStr.nullable(),
  name: z.string().trim().min(1).max(160),
  subjectId: idStr.nullable().optional(),
});

export const LibraryRenameSchema = z.object({
  id: idStr,
  name: z.string().trim().min(1).max(160),
});

export const LibraryMoveFolderSchema = z.object({
  id: idStr,
  targetParentId: idStr.nullable(),
});

export const LibraryMoveFileSchema = z.object({
  id: idStr,
  targetFolderId: idStr,
});

export const LibraryPickImportSchema = z.object({
  folderId: idStr,
});

export const LibraryImportFilesSchema = z.object({
  folderId: idStr,
  items: z
    .array(
      z.object({
        filePath: z.string().max(1000).optional(),
        name: z.string().max(255).optional(),
        bytesBase64: z.string().max(75_000_000).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const LibraryCreateDocumentSchema = z.object({
  folderId: idStr,
  name: z.string().trim().min(1).max(160),
  kind: z.enum(['docx', 'xlsx', 'pptx', 'text']),
});

const SpreadsheetCellSchema = z.object({
  raw: z.string().max(10_000),
  cachedResult: z.string().max(10_000).optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  strike: z.boolean().optional(),
  fontSize: z.number().min(6).max(72).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  valign: z.enum(['top', 'middle', 'bottom']).optional(),
  wrap: z.boolean().optional(),
  border: z.enum(['none', 'all', 'bottom']).optional(),
  numFmt: z.enum(['general', 'number', 'currency', 'percent', 'integer']).optional(),
  bg: z.string().max(32).optional(),
  color: z.string().max(32).optional(),
});

const SpreadsheetSheetSchema = z.object({
  id: idStr,
  name: z.string().min(1).max(60),
  rowCount: z.number().int().min(1).max(500),
  colCount: z.number().int().min(1).max(78),
  cells: z.record(z.string(), SpreadsheetCellSchema),
  colWidths: z.record(z.string(), z.number().min(30).max(600)).optional(),
  rowHeights: z.record(z.string(), z.number().min(16).max(300)).optional(),
  merges: z.array(z.string().max(32)).max(500).optional(),
  frozenRows: z.number().int().min(0).max(10).optional(),
  frozenCols: z.number().int().min(0).max(10).optional(),
});

const SlideTextRunSchema = z.object({
  text: z.string().max(20_000),
  fontSize: z.number().min(4).max(240).optional(),
  fontFamily: z.string().max(120).optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  color: z.string().max(32).optional(),
});

const SlideParagraphSchema = z.object({
  runs: z.array(SlideTextRunSchema).max(200),
  align: z.enum(['left', 'center', 'right']).optional(),
  bullet: z.string().max(16).optional(),
  level: z.number().int().min(0).max(8).optional(),
});

const SlideTableDataSchema = z.object({
  rows: z.array(z.array(z.string().max(5000)).max(30)).max(100),
  headerRow: z.boolean().optional(),
  borderColor: z.string().max(32).optional(),
  headerBg: z.string().max(32).optional(),
  cellBgs: z.record(z.string(), z.string().max(32)).optional(),
});

const SlideElementSchema = z.object({
  id: idStr,
  type: z.enum(['text', 'rect', 'roundRect', 'circle', 'triangle', 'line', 'image', 'table']),
  x: z.number().min(-100).max(200),
  y: z.number().min(-100).max(200),
  w: z.number().min(0.05).max(200),
  h: z.number().min(0.05).max(200),
  text: z.string().max(20_000).optional(),
  fontSize: z.number().min(4).max(240).optional(),
  fontFamily: z.string().max(120).optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  color: z.string().max(32).optional(),
  bg: z.string().max(32).optional(),
  bgGradient: z.string().max(300).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  valign: z.enum(['top', 'middle', 'bottom']).optional(),
  padX: z.number().min(0).max(60).optional(),
  padY: z.number().min(0).max(60).optional(),
  lineHeight: z.number().min(0.8).max(3).optional(),
  fontScale: z.number().min(0.2).max(2).optional(),
  flipH: z.boolean().optional(),
  flipV: z.boolean().optional(),
  borderColor: z.string().max(32).optional(),
  borderWidth: z.number().min(0).max(20).optional(),
  opacity: z.number().min(0).max(1).optional(),
  rotation: z.number().min(-360).max(360).optional(),
  imageDataUrl: z.string().max(15_000_000).optional(),
  paragraphs: z.array(SlideParagraphSchema).max(200).optional(),
  tableData: SlideTableDataSchema.optional(),
});

const SlideModelSchema = z.object({
  id: idStr,
  background: z.string().max(32),
  backgroundImageDataUrl: z.string().max(15_000_000).optional(),
  notes: z.string().max(20_000).optional(),
  elements: z.array(SlideElementSchema).max(300),
});

export const LibrarySaveDocumentSchema = z.object({
  id: idStr,
  payload: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('docx'),
      doc: z.object({
        html: z.string().max(20_000_000),
        warnings: z.array(z.string()),
      }),
    }),
    z.object({
      kind: z.literal('xlsx'),
      workbook: z.object({
        sheets: z.array(SpreadsheetSheetSchema).min(1).max(30),
        activeSheetId: idStr,
      }),
    }),
    z.object({
      kind: z.literal('pptx'),
      deck: z.object({
        slides: z.array(SlideModelSchema).min(1).max(300),
        slideWidth: z.number().min(200).max(4000).optional(),
        slideHeight: z.number().min(200).max(4000).optional(),
      }),
    }),
    z.object({
      kind: z.literal('text'),
      text: z.string().max(5_000_000),
    }),
  ]),
});
