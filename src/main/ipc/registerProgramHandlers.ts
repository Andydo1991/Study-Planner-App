import { IPC_CHANNELS } from '../../shared/constants/ipcChannels';
import {
  DuplicateProgramSchema,
  EnableProgramSchema,
  IdParamSchema,
  ImportCustomProgramJsonSchema,
  ProgramIdOptionalSchema,
  ProgramsListInstalledSchema,
  SaveCustomProgramSchema,
  SetStageSchema,
  SubjectIdOptionalSchema,
  UpsertTargetSchema,
  UpsertTermSchema,
  UpsertTrackerItemSchema,
  VoidInputSchema,
} from '../../shared/schemas/ipcSchemas';
import { ok } from '../../shared/types/common';
import type { AppServices } from '../db/sqliteRepositories';
import type { RotatingLogger } from '../logger/rotatingLogger';
import { registerValidatedHandler } from './ipcHelpers';

export function registerProgramHandlers(services: AppServices, logger: RotatingLogger): void {
  registerValidatedHandler(IPC_CHANNELS.GRADES_GET_MULTI_SUMMARY, VoidInputSchema, logger, () =>
    ok(services.grades.getMultiSummary()),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_LIST_PRESETS, VoidInputSchema, logger, () =>
    ok(services.programs.listPresets()),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_LIST_INSTALLED,
    ProgramsListInstalledSchema,
    logger,
    (input) => ok(services.programs.listInstalled(input?.enabledOnly ?? false)),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_ENABLE, EnableProgramSchema, logger, (input) =>
    services.programs.enableProgram(
      input.presetOrProgramId,
      input.stageId,
      input.makePrimary ?? false,
    ),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_DISABLE, IdParamSchema, logger, (input) =>
    services.programs.disableProgram(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_SET_PRIMARY, IdParamSchema, logger, (input) =>
    services.programs.setPrimary(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_SET_STAGE, SetStageSchema, logger, (input) => {
    const res = services.programs.setStage(input.programId, input.stageId);
    return res;
  });

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_DUPLICATE_AS_CUSTOM,
    DuplicateProgramSchema,
    logger,
    (input) => services.programs.duplicateAsCustom(input.sourceId, input.customName),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_SAVE_CUSTOM,
    SaveCustomProgramSchema,
    logger,
    (input) => services.programs.saveCustomDefinition(input.programId, input.name, input.definition),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_RESET_TO_PRESET, IdParamSchema, logger, (input) =>
    services.programs.resetToPreset(input.id),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_DELETE_CUSTOM, IdParamSchema, logger, (input) =>
    services.programs.deleteCustomProgram(input.id),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_EXPORT_CUSTOM_JSON,
    IdParamSchema,
    logger,
    (input) => services.programs.exportCustomProgramJson(input.id),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_IMPORT_CUSTOM_JSON,
    ImportCustomProgramJsonSchema,
    logger,
    (input) => services.programs.importCustomProgramJson(input.jsonText),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_LIST_TERMS,
    ProgramIdOptionalSchema,
    logger,
    (input) => ok(services.programs.listTerms(input?.programId)),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_UPSERT_TERM, UpsertTermSchema, logger, (input) =>
    services.programs.upsertTerm(input),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_DELETE_TERM, IdParamSchema, logger, (input) =>
    services.programs.deleteTerm(input.id),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_LIST_TARGETS,
    SubjectIdOptionalSchema,
    logger,
    (input) => ok(services.programs.listTargets(input?.subjectId)),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_UPSERT_TARGET,
    UpsertTargetSchema,
    logger,
    (input) => services.programs.upsertTarget(input.subjectId, input.scaleValue, input.note ?? null),
  );

  registerValidatedHandler(IPC_CHANNELS.PROGRAMS_DELETE_TARGET, IdParamSchema, logger, (input) =>
    services.programs.deleteTarget(input.id),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_LIST_TRACKER_ITEMS,
    ProgramIdOptionalSchema,
    logger,
    (input) => ok(services.programs.listTrackerItems(input?.programId)),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_UPSERT_TRACKER_ITEM,
    UpsertTrackerItemSchema,
    logger,
    (input) => services.programs.upsertTrackerItem(input),
  );

  registerValidatedHandler(
    IPC_CHANNELS.PROGRAMS_DELETE_TRACKER_ITEM,
    IdParamSchema,
    logger,
    (input) => services.programs.deleteTrackerItem(input.id),
  );
}
