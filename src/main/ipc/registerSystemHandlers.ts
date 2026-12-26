import { app } from 'electron';
import { computeWeekType } from '../../core/timetable/weekAbCalculator';
import { IPC_CHANNELS } from '../../shared/constants/ipcChannels';
import {
  ExportDataSchema,
  ImportDataSchema,
  LoadSeedSchema,
  LogErrorSchema,
  OnboardingInputSchema,
  PartialSettingsSchema,
  RecoverDbSchema,
  ResetAllDataSchema,
  RestoreBackupSchema,
  VoidInputSchema,
} from '../../shared/schemas/ipcSchemas';
import { err, ok, type Result } from '../../shared/types/common';
import type { AppSettings, BackupFileInfo, SupportedLocale } from '../../shared/types/dto';
import type { BootstrapState, DataPathsDto, NotificationStatusDto } from '../../shared/types/api';
import type { AppServices } from '../db/sqliteRepositories';
import type { RotatingLogger } from '../logger/rotatingLogger';
import { registerValidatedHandler } from './ipcHelpers';

export interface SystemHandlerDeps {
  services: AppServices | null;
  logger: RotatingLogger;
  dbHealth: 'ok' | 'corrupted';
  quarantinedDbPath: string | null;
  hasTray: boolean;
  paths: DataPathsDto;
  getLocale: () => SupportedLocale;
  onSettingsUpdated?: (updated: AppSettings) => void;
  onSendTestNotification?: () => Promise<{ delivered: boolean; permissionStatus: string }>;
  onGetNotificationStatus?: () => NotificationStatusDto;
  onExportJson?: (input?: {
    password?: string | undefined;
  }) => Promise<Result<{ canceled: boolean; filePath?: string; passwordProtected?: boolean }>>;
  onImportJson?: (input?: {
    password?: string | undefined;
    cancelPending?: boolean | undefined;
  }) => Promise<Result<{ canceled: boolean; needsPassword?: boolean; counts?: Record<string, number> }>>;
  onListBackups?: () => BackupFileInfo[];
  onCreateBackup?: () => Promise<BackupFileInfo>;
  onRestoreBackup?: (fileName: string) => Promise<Result<void>>;
  onResetAllData?: (reopenWizard: boolean) => Promise<Result<void>>;
  onRecoverDb?: (
    action: 'restore_backup' | 'reset_empty',
    backupFileName?: string,
  ) => Promise<Result<void>>;
}

export function registerSystemHandlers(deps: SystemHandlerDeps): void {
  const { logger } = deps;

  registerValidatedHandler(IPC_CHANNELS.APP_GET_BOOTSTRAP, VoidInputSchema, logger, () => {
    const todayIso = deps.services
      ? deps.services.clock.todayLocalDate()
      : new Date().toISOString().slice(0, 10);
    const settings = deps.services ? deps.services.settings.getAll() : ({} as AppSettings);
    const weekType = deps.services
      ? computeWeekType(
        todayIso,
        settings.timetable.weekAbStartDate,
        settings.timetable.weekAbStartType,
      )
      : 'A';

    const programs = deps.services ? deps.services.programs.listInstalled(true) : [];

    const state: BootstrapState = {
      appVersion: app.getVersion(),
      electronVersion: process.versions.electron ?? 'unknown',
      nodeVersion: process.versions.node,
      locale: deps.getLocale(),
      osPlatform: process.platform,
      dbHealth: deps.dbHealth,
      quarantinedDbPath: deps.quarantinedDbPath,
      hasTray: deps.hasTray,
      isFirstRun: deps.services ? !settings.onboardingCompleted : false,
      settings,
      weekType,
      todayIso,
      programs,
    };
    return ok(state);
  });

  registerValidatedHandler(
    IPC_CHANNELS.APP_COMPLETE_ONBOARDING,
    OnboardingInputSchema,
    logger,
    (input) => {
      if (!deps.services) return err('DB_CORRUPTED', 'errors:db.corrupted');
      const current = deps.services.settings.getAll();
      const primaryProgId = input.primaryProgramId ?? current.profile.primaryProgramId ?? 'ib-dp';
      deps.services.programs.enableProgram(
        primaryProgId,
        input.stageByProgram?.[primaryProgId],
        true,
      );
      for (const extraId of input.additionalProgramIds ?? []) {
        if (extraId !== primaryProgId) {
          deps.services.programs.enableProgram(extraId, input.stageByProgram?.[extraId], false);
        }
      }
      if (input.terms && input.terms.length > 0) {
        const existingTerms = deps.services.programs.listTerms(primaryProgId);
        for (const oldTerm of existingTerms) {
          deps.services.programs.deleteTerm(oldTerm.id);
        }
        input.terms.forEach((tm, idx) => {
          deps.services!.programs.upsertTerm({
            programId: primaryProgId,
            label: tm.label,
            startDate: tm.startDate,
            endDate: tm.endDate,
            weight: tm.weight,
            sortOrder: idx,
          });
        });
      }

      const freshSettings = deps.services.settings.getAll();
      const nextModules = input.enabledModules
        ? Array.from(new Set(['today' as const, ...input.enabledModules]))
        : undefined;
      const updated = deps.services.settings.update({
        general: { ...freshSettings.general, language: input.language },
        timetable: {
          ...freshSettings.timetable,
          weekAbStartDate: input.weekAbStartDate,
          weekAbStartType: input.weekAbStartType,
          ...(input.useWeekAb !== undefined ? { useWeekAb: input.useWeekAb } : {}),
        },
        startup: { ...freshSettings.startup, launchAtLogin: input.launchAtLogin },
        grades: {
          ...freshSettings.grades,
          ...(input.showIbTotal !== undefined ? { showIbTotal: input.showIbTotal } : {}),
        },
        ibCore: input.ibCore ? { ...freshSettings.ibCore, ...input.ibCore } : freshSettings.ibCore,
        ...(nextModules ? { features: { enabledModules: nextModules } } : {}),
        onboardingCompleted: true,
      });
      if (input.subjects && input.subjects.length > 0) {
        input.subjects.forEach((subj, idx) => {
          const clean = {
            name: subj.name,
            ...(subj.shortName !== undefined ? { shortName: subj.shortName } : {}),
            ...(subj.level !== undefined ? { level: subj.level } : {}),
            ...(subj.color !== undefined ? { color: subj.color } : {}),
            ...(subj.ibGroup !== undefined ? { ibGroup: subj.ibGroup } : {}),
            ...(subj.countsTowardTotal !== undefined
              ? { countsTowardTotal: subj.countsTowardTotal }
              : {}),
            ...(subj.teacher !== undefined ? { teacher: subj.teacher } : {}),
            ...(subj.room !== undefined ? { room: subj.room } : {}),
            ...(subj.programId !== undefined
              ? { programId: subj.programId }
              : { programId: primaryProgId }),
            ...(subj.scaleOverrideId !== undefined
              ? { scaleOverrideId: subj.scaleOverrideId }
              : {}),
            ...(subj.creditWeight !== undefined ? { creditWeight: subj.creditWeight } : {}),
            sortOrder: subj.sortOrder ?? idx,
          };
          deps.services!.subjects.upsert(clean);
        });
      }
      if (input.loadSeedData) {
        deps.services.seed.seedSampleData(input.language, false);
      }
      deps.onSettingsUpdated?.(updated);
      return ok(undefined);
    },
  );

  registerValidatedHandler(IPC_CHANNELS.APP_LOAD_SEED_DATA, LoadSeedSchema, logger, (input) => {
    if (!deps.services) return err('DB_CORRUPTED', 'errors:db.corrupted');
    deps.services.seed.seedSampleData(deps.getLocale(), input.resetExisting);
    return ok(undefined);
  });

  registerValidatedHandler(IPC_CHANNELS.APP_REMOVE_SAMPLE_DATA, VoidInputSchema, logger, () => {
    if (!deps.services) return err('DB_CORRUPTED', 'errors:db.corrupted');
    deps.services.seed.removeSampleData();
    return ok(undefined);
  });

  registerValidatedHandler(IPC_CHANNELS.APP_HAS_SAMPLE_DATA, VoidInputSchema, logger, () => {
    if (!deps.services) return ok(false);
    return ok(deps.services.seed.hasSampleData());
  });

  registerValidatedHandler(IPC_CHANNELS.APP_RECOVER_DB, RecoverDbSchema, logger, async (input) => {
    if (!deps.onRecoverDb) {
      return err('INTERNAL_ERROR', 'errors:common.internalError');
    }
    return deps.onRecoverDb(input.action, input.backupFileName);
  });

  registerValidatedHandler(IPC_CHANNELS.SETTINGS_GET_ALL, VoidInputSchema, logger, () => {
    if (!deps.services) return err('DB_CORRUPTED', 'errors:db.corrupted');
    return ok(deps.services.settings.getAll());
  });

  registerValidatedHandler(IPC_CHANNELS.SETTINGS_UPDATE, PartialSettingsSchema, logger, (input) => {
    if (!deps.services) return err('DB_CORRUPTED', 'errors:db.corrupted');
    const updated = deps.services.settings.update(input as Partial<AppSettings>);
    deps.onSettingsUpdated?.(updated);
    return ok(updated);
  });

  registerValidatedHandler(
    IPC_CHANNELS.NOTIFICATIONS_SEND_TEST,
    VoidInputSchema,
    logger,
    async () => {
      if (!deps.onSendTestNotification) {
        return ok({ delivered: false, permissionStatus: 'unknown' });
      }
      return ok(await deps.onSendTestNotification());
    },
  );

  registerValidatedHandler(IPC_CHANNELS.NOTIFICATIONS_GET_STATUS, VoidInputSchema, logger, () => {
    if (!deps.onGetNotificationStatus) {
      return ok({ supported: false, permissionStatus: 'unknown', hasTray: deps.hasTray });
    }
    return ok(deps.onGetNotificationStatus());
  });

  registerValidatedHandler(IPC_CHANNELS.DATA_EXPORT_JSON, ExportDataSchema, logger, async (input) => {
    if (!deps.onExportJson) return ok({ canceled: true });
    return deps.onExportJson(input);
  });

  registerValidatedHandler(IPC_CHANNELS.DATA_IMPORT_JSON, ImportDataSchema, logger, async (input) => {
    if (!deps.onImportJson) return ok({ canceled: true });
    return deps.onImportJson(input);
  });

  registerValidatedHandler(IPC_CHANNELS.DATA_LIST_BACKUPS, VoidInputSchema, logger, () => {
    return ok(deps.onListBackups ? deps.onListBackups() : []);
  });

  registerValidatedHandler(IPC_CHANNELS.DATA_CREATE_BACKUP, VoidInputSchema, logger, async () => {
    if (!deps.onCreateBackup) return err('INTERNAL_ERROR', 'errors:common.internalError');
    return ok(await deps.onCreateBackup());
  });

  registerValidatedHandler(
    IPC_CHANNELS.DATA_RESTORE_BACKUP,
    RestoreBackupSchema,
    logger,
    async (input) => {
      if (!deps.onRestoreBackup) return err('INTERNAL_ERROR', 'errors:common.internalError');
      return deps.onRestoreBackup(input.fileName);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.DATA_RESET_ALL,
    ResetAllDataSchema,
    logger,
    async (input) => {
      if (!deps.onResetAllData) return err('INTERNAL_ERROR', 'errors:common.internalError');
      return deps.onResetAllData(Boolean(input?.reopenWizard));
    },
  );

  registerValidatedHandler(IPC_CHANNELS.DATA_GET_PATHS, VoidInputSchema, logger, () => {
    const customLibraryDir = deps.services?.settings.getAll().data.libraryRootPath;
    return ok({
      ...deps.paths,
      libraryDir: customLibraryDir || deps.paths.libraryDir,
    });
  });

  registerValidatedHandler(IPC_CHANNELS.LOG_ERROR, LogErrorSchema, logger, (input) => {
    logger.error(`renderer:${input.scope}`, input.message);
    return ok(undefined);
  });
}
