import { err, ok, type Result } from '../../shared/types/common';
import {
  ProgramPresetSchema,
  type ProgramPreset,
  type ProgramRecordDto,
  type ProgramTrackerItemDto,
  type ProgramTrackerMilestone,
  type TargetDto,
  type TermDto,
} from '../../shared/types/programs';
import {
  getBundledPreset,
  listBundledPresets,
  validateCustomProgramJson,
} from '../programs/programRegistry';
import type {
  Clock,
  IdGenerator,
  ProgramRepository,
  SubjectRepository,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export interface UpsertTermInput {
  id?: string | undefined;
  programId: string;
  label: string;
  startDate: string;
  endDate: string;
  weight: number;
  sortOrder?: number | undefined;
}

export interface UpsertTrackerItemInput {
  id?: string | undefined;
  programId: string;
  templateKey: string;
  subjectId?: string | null | undefined;
  title: string;
  targetDate?: string | null | undefined;
  status?: 'not_started' | 'in_progress' | 'submitted' | 'completed' | undefined;
  notes?: string | null | undefined;
  milestones?: ProgramTrackerMilestone[] | undefined;
  isSample?: boolean | undefined;
}

export class ProgramService {
  constructor(
    private readonly repo: ProgramRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  listPresets(): ProgramPreset[] {
    return listBundledPresets();
  }

  private ensureTermsForProgram(program: ProgramRecordDto): void {
    const existingTerms = this.repo.listTerms(program.id);
    if (existingTerms.length > 0 || program.definition.termStructure.terms.length === 0) return;

    const nowIso = this.clock.nowIso();
    const yearStart = this.settingsService.getAll().profile.academicYearStart;
    const startYear = Number(yearStart.slice(0, 4)) || new Date().getFullYear();
    let years = this.repo.listAcademicYears(program.id);
    if (years.length === 0) {
      const yr = this.repo.upsertAcademicYear({
        id: `${program.id}-ay-${startYear}`,
        programId: program.id,
        label: `${startYear}-${startYear + 1}`,
        startDate: `${startYear}-09-01`,
        endDate: `${startYear + 1}-06-30`,
        isCurrent: true,
        nowIso,
      });
      years = [yr];
    }
    const ayId = years[0]!.id;
    const count = program.definition.termStructure.terms.length;
    program.definition.termStructure.terms.forEach((tmpl, idx) => {
      this.repo.upsertTerm({
        id: `${program.id}-${tmpl.id}`,
        academicYearId: ayId,
        programId: program.id,
        label: tmpl.id.toUpperCase(),
        startDate: idx === 0 ? `${startYear}-09-01` : `${startYear + 1}-01-15`,
        endDate: idx === count - 1 ? `${startYear + 1}-06-30` : `${startYear + 1}-01-14`,
        weight: tmpl.weight,
        sortOrder: idx,
        nowIso,
      });
    });
  }

  ensureInitialized(): ProgramRecordDto[] {
    let installed = this.repo.listPrograms(false);
    const settings = this.settingsService.getAll();
    const hasSubjects = this.subjectRepo.list(true).length > 0;

    if (installed.length === 0 && (hasSubjects || settings.onboardingCompleted)) {
      const fallbackId = settings.profile.primaryProgramId || 'ib-dp';
      const preset = getBundledPreset(fallbackId) ?? getBundledPreset('ib-dp')!;
      const nowIso = this.clock.nowIso();
      const created = this.repo.upsertProgram({
        id: preset.id,
        presetId: preset.id,
        isCustom: false,
        name: preset.shortName,
        definition: preset,
        isEnabled: true,
        stageId: preset.stages[0]?.id ?? null,
        nowIso,
      });
      this.repo.attachOrphanSubjects(created.id, nowIso);
      this.ensureTermsForProgram(created);
      installed = [created];
    }
    return installed;
  }

  listInstalled(enabledOnly = false): ProgramRecordDto[] {
    this.ensureInitialized();
    const all = this.repo.listPrograms(enabledOnly);
    const primaryId = this.settingsService.getAll().profile.primaryProgramId;
    return [...all].sort((a, b) => {
      if (a.id === primaryId) return -1;
      if (b.id === primaryId) return 1;
      return a.definition.order - b.definition.order;
    });
  }

  enableProgram(
    presetOrProgramId: string,
    stageId?: string,
    makePrimary = false,
  ): Result<ProgramRecordDto> {
    const nowIso = this.clock.nowIso();
    let program = this.repo.findProgramById(presetOrProgramId);
    if (!program) {
      const preset = getBundledPreset(presetOrProgramId);
      if (!preset) {
        return err('NOT_FOUND', 'errors:common.notFound');
      }
      program = this.repo.upsertProgram({
        id: preset.id,
        presetId: preset.id,
        isCustom: false,
        name: preset.shortName,
        definition: preset,
        isEnabled: true,
        stageId: stageId ?? preset.stages[0]?.id ?? null,
        nowIso,
      });
    } else {
      this.repo.setProgramEnabled(program.id, true, nowIso);
      if (stageId !== undefined) {
        this.repo.setProgramStage(program.id, stageId, nowIso);
      }
      program = this.repo.findProgramById(program.id)!;
    }

    this.ensureTermsForProgram(program);

    const settings = this.settingsService.getAll();
    const enabledIds = Array.from(
      new Set([...settings.profile.enabledProgramIds, program.id]),
    ).filter((id) => Boolean(this.repo.findProgramById(id)?.isEnabled));
    if (!enabledIds.includes(program.id)) enabledIds.push(program.id);

    const stageByProgram = { ...settings.profile.stageByProgram };
    if (program.stageId) {
      stageByProgram[program.id] = program.stageId;
    }

    this.settingsService.update({
      profile: {
        ...settings.profile,
        primaryProgramId: makePrimary || settings.profile.enabledProgramIds.length === 0
          ? program.id
          : settings.profile.primaryProgramId,
        enabledProgramIds: enabledIds,
        stageByProgram,
      },
    });

    if (makePrimary) {
      this.repo.attachOrphanSubjects(program.id, nowIso);
    }

    return ok(program);
  }

  disableProgram(programId: string): Result<void> {
    const settings = this.settingsService.getAll();
    if (settings.profile.primaryProgramId === programId) {
      return err('VALIDATION_ERROR', 'errors:programs.cannotDisablePrimary');
    }
    const existing = this.repo.findProgramById(programId);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.repo.setProgramEnabled(programId, false, this.clock.nowIso());
    const nextEnabled = settings.profile.enabledProgramIds.filter((id) => id !== programId);
    this.settingsService.update({
      profile: {
        ...settings.profile,
        enabledProgramIds:
          nextEnabled.length > 0 ? nextEnabled : [settings.profile.primaryProgramId],
      },
    });
    return ok(undefined);
  }

  setPrimary(programId: string): Result<ProgramRecordDto> {
    const res = this.enableProgram(programId, undefined, true);
    return res;
  }

  setStage(programId: string, stageId: string): Result<void> {
    const existing = this.repo.findProgramById(programId);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.repo.setProgramStage(programId, stageId, this.clock.nowIso());
    const settings = this.settingsService.getAll();
    this.settingsService.update({
      profile: {
        ...settings.profile,
        stageByProgram: {
          ...settings.profile.stageByProgram,
          [programId]: stageId,
        },
      },
    });
    return ok(undefined);
  }

  duplicateAsCustom(sourceId: string, customName: string): Result<ProgramRecordDto> {
    const cleanName = customName.trim();
    if (!cleanName) {
      return err('VALIDATION_ERROR', 'errors:validation.required');
    }
    const existing = this.repo.findProgramById(sourceId);
    const sourceDef = existing?.definition ?? getBundledPreset(sourceId);
    if (!sourceDef) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const newId = `custom-${this.ids.nextId().slice(0, 8)}`;
    const nowIso = this.clock.nowIso();
    const clonedDef: ProgramPreset = {
      ...structuredClone(sourceDef),
      id: newId,
      kind: 'generic',
      shortName: cleanName.slice(0, 24),
      verified: false,
      lastReviewed: nowIso.slice(0, 10),
    };
    delete clonedDef.extends;

    const created = this.repo.upsertProgram({
      id: newId,
      presetId: existing?.presetId ?? sourceDef.id,
      isCustom: true,
      name: cleanName,
      definition: clonedDef,
      isEnabled: true,
      stageId: clonedDef.stages[0]?.id ?? null,
      nowIso,
    });
    this.ensureTermsForProgram(created);

    const settings = this.settingsService.getAll();
    this.settingsService.update({
      profile: {
        ...settings.profile,
        enabledProgramIds: Array.from(new Set([...settings.profile.enabledProgramIds, newId])),
      },
    });
    return ok(created);
  }

  saveCustomDefinition(
    programId: string,
    name: string,
    definition: ProgramPreset,
  ): Result<ProgramRecordDto> {
    const existing = this.repo.findProgramById(programId);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    if (!existing.isCustom) {
      return err('VALIDATION_ERROR', 'errors:programs.mustDuplicatePreset');
    }
    const cleanName = name.trim();
    if (!cleanName) {
      return err('VALIDATION_ERROR', 'errors:validation.required');
    }
    const parsed = ProgramPresetSchema.safeParse({
      ...definition,
      id: programId,
      shortName: cleanName.slice(0, 24),
    });
    if (!parsed.success) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    if (!parsed.data.gradeScales.some((s) => s.id === parsed.data.defaultScaleId)) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const saved = this.repo.upsertProgram({
      id: programId,
      presetId: existing.presetId,
      isCustom: true,
      name: cleanName,
      definition: parsed.data,
      isEnabled: existing.isEnabled,
      stageId: existing.stageId,
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  resetToPreset(programId: string): Result<ProgramRecordDto> {
    const existing = this.repo.findProgramById(programId);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const sourcePreset = getBundledPreset(existing.presetId ?? existing.id);
    if (!sourcePreset) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    const restoredDef: ProgramPreset = {
      ...structuredClone(sourcePreset),
      id: programId,
      shortName: existing.isCustom ? existing.name.slice(0, 24) : sourcePreset.shortName,
    };
    const saved = this.repo.upsertProgram({
      id: programId,
      presetId: sourcePreset.id,
      isCustom: existing.isCustom,
      name: existing.isCustom ? existing.name : sourcePreset.shortName,
      definition: restoredDef,
      isEnabled: existing.isEnabled,
      stageId: existing.stageId ?? restoredDef.stages[0]?.id ?? null,
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  deleteCustomProgram(programId: string): Result<void> {
    const existing = this.repo.findProgramById(programId);
    if (!existing) return err('NOT_FOUND', 'errors:common.notFound');
    if (!existing.isCustom) return err('VALIDATION_ERROR', 'errors:programs.cannotDeletePreset');
    const settings = this.settingsService.getAll();
    if (settings.profile.primaryProgramId === programId) {
      return err('VALIDATION_ERROR', 'errors:programs.cannotDisablePrimary');
    }
    this.repo.deleteProgram(programId);
    this.settingsService.update({
      profile: {
        ...settings.profile,
        enabledProgramIds: settings.profile.enabledProgramIds.filter((id) => id !== programId),
      },
    });
    return ok(undefined);
  }

  exportCustomProgramJson(programId: string): Result<string> {
    const existing = this.repo.findProgramById(programId);
    if (!existing) return err('NOT_FOUND', 'errors:common.notFound');
    return ok(JSON.stringify({ name: existing.name, definition: existing.definition }, null, 2));
  }

  importCustomProgramJson(jsonText: string): Result<ProgramRecordDto> {
    try {
      const parsedRaw: unknown = JSON.parse(jsonText);
      const obj =
        parsedRaw && typeof parsedRaw === 'object' && 'definition' in parsedRaw
          ? (parsedRaw as { name?: string; definition: unknown })
          : { name: undefined, definition: parsedRaw };
      const validated = validateCustomProgramJson(JSON.stringify(obj.definition));
      if (!validated.ok) return err('VALIDATION_ERROR', validated.error.messageKey);

      const newId = `custom-${this.ids.nextId().slice(0, 8)}`;
      const name = (obj.name && obj.name.trim()) || validated.data.shortName || 'Imported Program';
      const nowIso = this.clock.nowIso();
      const def: ProgramPreset = {
        ...validated.data,
        id: newId,
        shortName: name.slice(0, 24),
      };
      const created = this.repo.upsertProgram({
        id: newId,
        presetId: validated.data.id !== newId ? validated.data.id : null,
        isCustom: true,
        name,
        definition: def,
        isEnabled: true,
        stageId: def.stages[0]?.id ?? null,
        nowIso,
      });
      this.ensureTermsForProgram(created);
      const settings = this.settingsService.getAll();
      this.settingsService.update({
        profile: {
          ...settings.profile,
          enabledProgramIds: Array.from(new Set([...settings.profile.enabledProgramIds, newId])),
        },
      });
      return ok(created);
    } catch {
      return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
    }
  }

  listTerms(programId?: string): TermDto[] {
    this.ensureInitialized();
    return this.repo.listTerms(programId);
  }

  upsertTerm(input: UpsertTermInput): Result<TermDto> {
    const cleanLabel = input.label.trim();
    if (!cleanLabel || input.startDate > input.endDate || !(input.weight > 0)) {
      return err('VALIDATION_ERROR', 'errors:validation.invalidInput');
    }
    const nowIso = this.clock.nowIso();
    let years = this.repo.listAcademicYears(input.programId);
    if (years.length === 0) {
      const startYear = Number(input.startDate.slice(0, 4)) || new Date().getFullYear();
      const yr = this.repo.upsertAcademicYear({
        id: `${input.programId}-ay-${startYear}`,
        programId: input.programId,
        label: `${startYear}-${startYear + 1}`,
        startDate: `${startYear}-09-01`,
        endDate: `${startYear + 1}-06-30`,
        isCurrent: true,
        nowIso,
      });
      years = [yr];
    }
    const existingCount = this.repo.listTerms(input.programId).length;
    const saved = this.repo.upsertTerm({
      id: input.id ?? this.ids.nextId(),
      academicYearId: years[0]!.id,
      programId: input.programId,
      label: cleanLabel,
      startDate: input.startDate,
      endDate: input.endDate,
      weight: input.weight,
      sortOrder: input.sortOrder ?? existingCount,
      nowIso,
    });
    return ok(saved);
  }

  deleteTerm(id: string): Result<void> {
    this.repo.deleteTerm(id);
    return ok(undefined);
  }

  listTargets(subjectId?: string): TargetDto[] {
    return this.repo.listTargets(subjectId);
  }

  upsertTarget(subjectId: string, scaleValue: string, note: string | null = null): Result<TargetDto> {
    const cleanVal = scaleValue.trim();
    if (!cleanVal) {
      return err('VALIDATION_ERROR', 'errors:validation.required');
    }
    const saved = this.repo.upsertTarget({
      id: this.ids.nextId(),
      subjectId,
      scaleValue: cleanVal,
      note: note?.trim() || null,
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  deleteTarget(id: string): Result<void> {
    this.repo.deleteTarget(id);
    return ok(undefined);
  }

  listTrackerItems(programId?: string): ProgramTrackerItemDto[] {
    return this.repo.listTrackerItems(programId);
  }

  upsertTrackerItem(input: UpsertTrackerItemInput): Result<ProgramTrackerItemDto> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      return err('VALIDATION_ERROR', 'errors:validation.required');
    }
    const saved = this.repo.upsertTrackerItem({
      id: input.id ?? this.ids.nextId(),
      programId: input.programId,
      templateKey: input.templateKey,
      subjectId: input.subjectId ?? null,
      title: cleanTitle,
      targetDate: input.targetDate ?? null,
      status: input.status ?? 'in_progress',
      notes: input.notes ?? null,
      milestones: input.milestones ?? [],
      isSample: Boolean(input.isSample),
      nowIso: this.clock.nowIso(),
    });
    return ok(saved);
  }

  deleteTrackerItem(id: string): Result<void> {
    this.repo.deleteTrackerItem(id);
    return ok(undefined);
  }
}
