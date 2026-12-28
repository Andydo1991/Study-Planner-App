import type { AppSettings, FocusBlockerSettings, IbCoreGrade, TimetablePeriodDef } from '../types/dto';

export const DEFAULT_FOCUS_BLOCKER: FocusBlockerSettings = {
  enabled: false,
  appMode: 'allowlist',
  allowedApps: [],
  blockedApps: ['discord', 'steam', 'spotify'],
  webMode: 'blocklist',
  allowedSites: [],
  blockedSites: [
    'youtube.com',
    'facebook.com',
    'instagram.com',
    'tiktok.com',
    'x.com',
    'reddit.com',
    'twitch.tv',
    'netflix.com',
  ],
  blockDuringPause: true,
  showBlockNotification: true,
};

export const DEFAULT_TIMETABLE_PERIODS: TimetablePeriodDef[] = [
  { id: 'homeroom', periodIndex: 0, label: 'Homeroom', startTime: '08:00', endTime: '08:15', kind: 'homeroom' },
  { id: 'p1', periodIndex: 1, label: '1', startTime: '08:15', endTime: '09:05', kind: 'class' },
  { id: 'p2', periodIndex: 2, label: '2', startTime: '09:05', endTime: '09:55', kind: 'class' },
  { id: 'break1', periodIndex: 0, label: 'Break', startTime: '09:55', endTime: '10:15', kind: 'break' },
  { id: 'p3', periodIndex: 3, label: '3', startTime: '10:15', endTime: '11:05', kind: 'class' },
  { id: 'p4', periodIndex: 4, label: '4', startTime: '11:05', endTime: '11:55', kind: 'class' },
  { id: 'lunch', periodIndex: 0, label: 'Lunch', startTime: '11:55', endTime: '12:45', kind: 'break' },
  { id: 'p5', periodIndex: 5, label: '5', startTime: '12:45', endTime: '13:35', kind: 'class' },
  { id: 'p6', periodIndex: 6, label: '6', startTime: '13:35', endTime: '14:25', kind: 'class' },
];

export const APP_ID = 'com.studyplanner.app';

export const IB_CORE_BONUS_MATRIX: Record<IbCoreGrade, Record<IbCoreGrade, number>> = {
  A: { A: 3, B: 3, C: 2, D: 2, E: 0 },
  B: { A: 3, B: 2, C: 2, D: 1, E: 0 },
  C: { A: 2, B: 2, C: 1, D: 0, E: 0 },
  D: { A: 2, B: 1, C: 0, D: 0, E: 0 },
  E: { A: 0, B: 0, C: 0, D: 0, E: 0 },
};

export const CURRENT_EXPORT_SCHEMA_VERSION = 3;

export function createDefaultSettings(todayMondayIso: string): AppSettings {
  return {
    general: {
      language: 'en',
      theme: 'system',
      firstDayOfWeek: 1,
      timeFormat: '24h',
      dateFormat: 'auto',
      defaultScreen: 'today',
    },
    startup: {
      launchAtLogin: false,
      startMinimized: true,
      closeToTray: true,
    },
    notifications: {
      masterEnabled: true,
      types: {
        tasks: true,
        exams: true,
        classes: true,
        ibMilestones: true,
        dailySummary: true,
        focusEnd: true,
      },
      taskLeadMinutes: [1440, 60],
      examLeadMinutes: [10080, 1440, 120],
      classReminderMinutes: 10,
      dailySummaryTime: '08:00',
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      soundEnabled: true,
      snoozeDurations: [10, 30, 60],
    },
    timetable: {
      weekAbStartDate: todayMondayIso,
      weekAbStartType: 'A',
      useWeekAb: true,
      schoolDays: [1, 2, 3, 4, 5],
      defaultPeriodMinutes: 50,
      periods: DEFAULT_TIMETABLE_PERIODS,
      holidays: [],
    },
    focus: {
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
      autoStartNext: false,
      blocker: structuredClone(DEFAULT_FOCUS_BLOCKER),
    },
    grades: {
      eeGrade: 'B',
      tokGrade: 'B',
      targetTotal: 38,
      gradingScale: 'ib_1_7',
      customMaxGrade: 100,
      showIbTotal: true,
    },
    ibCore: {
      eeEnabled: true,
      tokEnabled: true,
      casEnabled: true,
    },
    data: {
      autoBackupEnabled: true,
      backupRetentionCount: 7,
      casTargetHoursPerStrand: 50,
      libraryRootPath: null,
    },
    shortcuts: {
      globalQuickAdd: null,
    },
    profile: {
      primaryProgramId: 'ib-dp',
      enabledProgramIds: ['ib-dp'],
      stageByProgram: {},
      academicYearStart: `${todayMondayIso.slice(0, 4)}-09-01`,
    },
    features: {
      enabledModules: [
        'today',
        'timetable',
        'calendar',
        'homework',
        'exams',
        'grades',
        'focus',
        'ib-tracker',
        'library',
      ],
    },
    updates: {
      autoCheckEnabled: true,
      includePrereleases: false,
      dismissedVersion: null,
      lastCheckedAt: null,
    },
    onboardingCompleted: false,
  };
}
