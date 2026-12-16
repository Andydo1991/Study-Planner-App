import { CURRENT_EXPORT_SCHEMA_VERSION } from '../../shared/constants/defaults';
import { err, ok, type Result } from '../../shared/types/common';
import type { Clock, ExportBundleData, ExportRepository } from '../types/repositories';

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
}
