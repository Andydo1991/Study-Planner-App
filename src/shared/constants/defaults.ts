import type { AppSettings, IbCoreGrade } from '../types/dto';

export const APP_ID = 'com.studyplanner.app';

export const IB_CORE_BONUS_MATRIX: Record<IbCoreGrade, Record<IbCoreGrade, number>> = {
  A: { A: 3, B: 3, C: 2, D: 2, E: 0 },
  B: { A: 3, B: 2, C: 2, D: 1, E: 0 },
  C: { A: 2, B: 2, C: 1, D: 0, E: 0 },
  D: { A: 2, B: 1, C: 0, D: 0, E: 0 },
  E: { A: 0, B: 0, C: 0, D: 0, E: 0 },
};

export const CURRENT_EXPORT_SCHEMA_VERSION = 2;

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
      schoolDays: [1, 2, 3, 4, 5],
      defaultPeriodMinutes: 50,
    },
    focus: {
      workMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      longBreakInterval: 4,
      autoStartNext: false,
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
    },
    shortcuts: {
      globalQuickAdd: null,
    },
    onboardingCompleted: false,
  };
}
