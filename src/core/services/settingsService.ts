import { createDefaultSettings } from '../../shared/constants/defaults';
import type { AppSettings, IbCoreGrade } from '../../shared/types/dto';
import { getStartOfWeekDateStr } from '../timetable/weekAbCalculator';
import type { Clock, SettingsRepository } from '../types/repositories';

function deepMergeSettings(base: AppSettings, partial: Record<string, unknown>): AppSettings {
  const result = structuredClone(base);
  for (const [sectionKey, sectionVal] of Object.entries(partial)) {
    if (sectionKey === 'onboardingCompleted' && typeof sectionVal === 'boolean') {
      result.onboardingCompleted = sectionVal;
      continue;
    }
    const targetSection = (result as unknown as Record<string, unknown>)[sectionKey];
    if (
      targetSection &&
      typeof targetSection === 'object' &&
      sectionVal &&
      typeof sectionVal === 'object' &&
      !Array.isArray(sectionVal)
    ) {
      for (const [k, v] of Object.entries(sectionVal as Record<string, unknown>)) {
        if (
          (k === 'types' || k === 'blocker') &&
          typeof v === 'object' &&
          v !== null &&
          typeof (targetSection as Record<string, unknown>)[k] === 'object'
        ) {
          Object.assign(
            (targetSection as Record<string, unknown>)[k] as Record<string, unknown>,
            v,
          );
        } else {
          (targetSection as Record<string, unknown>)[k] = v;
        }
      }
    }
  }
  return result;
}

export class SettingsService {
  constructor(
    private readonly repo: SettingsRepository,
    private readonly clock: Clock,
  ) {}

  getAll(): AppSettings {
    const todayMonday = getStartOfWeekDateStr(this.clock.todayLocalDate(), 1);
    const defaults = createDefaultSettings(todayMonday);
    const rows = this.repo.getAllRaw();
    const stored: Record<string, unknown> = {};
    for (const row of rows) {
      try {
        stored[row.key] = JSON.parse(row.valueJson) as unknown;
      } catch {
        // Ignore malformed setting entry and fall back to default
      }
    }
    return deepMergeSettings(defaults, stored);
  }

  update(partial: Partial<AppSettings>): AppSettings {
    const nowIso = this.clock.nowIso();
    const current = this.getAll();
    const merged = deepMergeSettings(current, partial as Record<string, unknown>);
    for (const [key, val] of Object.entries(merged)) {
      this.repo.setRaw(key, JSON.stringify(val), nowIso);
    }
    return merged;
  }

  setCoreBonusGrades(eeGrade: IbCoreGrade, tokGrade: IbCoreGrade): AppSettings {
    const current = this.getAll();
    return this.update({
      grades: {
        ...current.grades,
        eeGrade,
        tokGrade,
      },
    });
  }
}
