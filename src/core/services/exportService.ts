import { CURRENT_EXPORT_SCHEMA_VERSION } from '../../shared/constants/defaults';
import { err, ok, type Result } from '../../shared/types/common';
import type { Clock, ExportBundleData, ExportRepository } from '../types/repositories';
import type { ProgramService } from './programService';
import type { SettingsService } from './settingsService';

export interface ExportBundleEnvelope {
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: ExportBundleData;
}

export class ExportService {
  constructor(
    private readonly repo: ExportRepository,
    private readonly clock: Clock,
  ) {}

  exportBundle(appVersion: string): ExportBundleEnvelope {
    return {
      schemaVersion: CURRENT_EXPORT_SCHEMA_VERSION,
      exportedAt: this.clock.nowIso(),
      appVersion,
      data: this.repo.exportAll(),
    };
  }

  importBundle(bundle: ExportBundleEnvelope): Result<Record<string, number>> {
    if (bundle.schemaVersion > CURRENT_EXPORT_SCHEMA_VERSION) {
      return err('VALIDATION_ERROR', 'errors:data.unsupportedSchemaVersion');
    }
    const counts = this.repo.replaceAllInTransaction(bundle.data);
    return ok(counts);
  }

  resetAllData(
    settingsService: SettingsService,
    programService: ProgramService,
    options?: { reopenWizard?: boolean },
  ): void {
    const settings = settingsService.getAll();
    const installed = programService.listInstalled(true);
    const primaryProg =
      installed.find((p) => p.id === settings.profile.primaryProgramId) ?? installed[0] ?? null;

    this.repo.clearAllData(true);

    const fresh = settingsService.getAll();
    if (options?.reopenWizard) {
      settingsService.update({
        general: {
          ...fresh.general,
          language: settings.general.language,
          theme: settings.general.theme,
        },
        onboardingCompleted: false,
      });
      return;
    }

    const preservedModules =
      settings.features?.enabledModules ?? fresh.features?.enabledModules;
    settingsService.update({
      general: {
        ...fresh.general,
        language: settings.general.language,
        theme: settings.general.theme,
      },
      timetable: {
        ...fresh.timetable,
        useWeekAb: settings.timetable.useWeekAb,
      },
      ...(preservedModules ? { features: { enabledModules: preservedModules } } : {}),
      onboardingCompleted: true,
    });

    if (primaryProg?.presetId) {
      programService.enableProgram(primaryProg.presetId, primaryProg.stageId ?? undefined, true);
    }
  }
}
