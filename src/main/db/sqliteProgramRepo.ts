import type Database from 'better-sqlite3';
import { getBundledPreset, resolveProgramPreset } from '../../core/programs/programRegistry';
import type { ProgramRepository } from '../../core/types/repositories';
import { ProgramPresetSchema } from '../../shared/types/programs';
import type {
  AcademicYearDto,
  ProgramPreset,
  ProgramRecordDto,
  ProgramTrackerItemDto,
  ProgramTrackerMilestone,
  TargetDto,
  TermDto,
} from '../../shared/types/programs';

interface ProgramRow {
  id: string;
  preset_id: string | null;
  is_custom: number;
  name: string;
  json_definition: string;
  is_enabled: number;
  stage_id: string | null;
  created_at: string;
  updated_at: string;
}

interface AcademicYearRow {
  id: string;
  program_id: string;
  label: string;
  start_date: string;
  end_date: string;
  is_current: number;
  created_at: string;
  updated_at: string;
}

interface TermRow {
  id: string;
  academic_year_id: string;
  program_id: string;
  label: string;
  start_date: string;
  end_date: string;
  weight: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface TargetRow {
  id: string;
  subject_id: string;
  scale_value: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

interface TrackerRow {
  id: string;
  program_id: string;
  template_key: string;
  subject_id: string | null;
  title: string;
  target_date: string | null;
  status: 'not_started' | 'in_progress' | 'submitted' | 'completed';
  notes: string | null;
  milestones_json: string;
  is_sample: number;
  created_at: string;
  updated_at: string;
}

function parseProgramDefinition(row: ProgramRow): ProgramPreset {
  if (row.json_definition.trim()) {
    try {
      const parsed: unknown = JSON.parse(row.json_definition);
      if (parsed && typeof parsed === 'object' && 'extends' in parsed && parsed.extends) {
        return resolveProgramPreset(parsed, new Map());
      }
      return ProgramPresetSchema.parse(parsed);
    } catch {
      // Fallback to preset if stored JSON was empty/partial
    }
  }
  const preset =
    (row.preset_id ? getBundledPreset(row.preset_id) : null) ??
    getBundledPreset(row.id) ??
    getBundledPreset('custom')!;
  return preset;
}

function mapProgram(row: ProgramRow): ProgramRecordDto {
  return {
    id: row.id,
    presetId: row.preset_id,
    isCustom: row.is_custom === 1,
    name: row.name,
    definition: parseProgramDefinition(row),
    isEnabled: row.is_enabled === 1,
    stageId: row.stage_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAcademicYear(r: AcademicYearRow): AcademicYearDto {
  return {
    id: r.id,
    programId: r.program_id,
    label: r.label,
    startDate: r.start_date,
    endDate: r.end_date,
    isCurrent: r.is_current === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapTerm(r: TermRow): TermDto {
  return {
    id: r.id,
    academicYearId: r.academic_year_id,
    programId: r.program_id,
    label: r.label,
    startDate: r.start_date,
    endDate: r.end_date,
    weight: r.weight,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapTarget(r: TargetRow): TargetDto {
  return {
    id: r.id,
    subjectId: r.subject_id,
    scaleValue: r.scale_value,
    note: r.note,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapTracker(r: TrackerRow): ProgramTrackerItemDto {
  let milestones: ProgramTrackerMilestone[] = [];
  try {
    const parsed: unknown = JSON.parse(r.milestones_json);
    if (Array.isArray(parsed)) milestones = parsed as ProgramTrackerMilestone[];
  } catch {
    milestones = [];
  }
  return {
    id: r.id,
    programId: r.program_id,
    templateKey: r.template_key,
    subjectId: r.subject_id,
    title: r.title,
    targetDate: r.target_date,
    status: r.status,
    notes: r.notes,
    milestones,
    isSample: r.is_sample === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createProgramRepo(db: Database.Database): ProgramRepository {
  return {
    listPrograms(enabledOnly = false) {
      const sql = enabledOnly
        ? 'SELECT * FROM programs WHERE is_enabled = 1 ORDER BY is_custom ASC, created_at ASC'
        : 'SELECT * FROM programs ORDER BY is_custom ASC, created_at ASC';
      return (db.prepare(sql).all() as ProgramRow[]).map(mapProgram);
    },
    findProgramById(id) {
      const row = db.prepare('SELECT * FROM programs WHERE id = ?').get(id) as
        | ProgramRow
        | undefined;
      return row ? mapProgram(row) : null;
    },
    upsertProgram(data) {
      db.prepare(
        `INSERT INTO programs (id, preset_id, is_custom, name, json_definition, is_enabled, stage_id, created_at, updated_at)
         VALUES (@id, @presetId, @isCustom, @name, @jsonDef, @isEnabled, @stageId, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           preset_id = excluded.preset_id,
           is_custom = excluded.is_custom,
           name = excluded.name,
           json_definition = excluded.json_definition,
           is_enabled = excluded.is_enabled,
           stage_id = excluded.stage_id,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        presetId: data.presetId,
        isCustom: data.isCustom ? 1 : 0,
        name: data.name,
        jsonDef: JSON.stringify(data.definition),
        isEnabled: data.isEnabled ? 1 : 0,
        stageId: data.stageId,
        nowIso: data.nowIso,
      });
      return this.findProgramById(data.id)!;
    },
    setProgramEnabled(id, isEnabled, nowIso) {
      db.prepare('UPDATE programs SET is_enabled = ?, updated_at = ? WHERE id = ?').run(
        isEnabled ? 1 : 0,
        nowIso,
        id,
      );
    },
    setProgramStage(id, stageId, nowIso) {
      db.prepare('UPDATE programs SET stage_id = ?, updated_at = ? WHERE id = ?').run(
        stageId,
        nowIso,
        id,
      );
    },
    deleteProgram(id) {
      db.prepare('DELETE FROM programs WHERE id = ?').run(id);
    },
    attachOrphanSubjects(programId, nowIso) {
      db.prepare(
        'UPDATE subjects SET program_id = ?, updated_at = ? WHERE program_id IS NULL',
      ).run(programId, nowIso);
    },
    listAcademicYears(programId) {
      const rows = programId
        ? (db
            .prepare('SELECT * FROM academic_years WHERE program_id = ? ORDER BY start_date DESC')
            .all(programId) as AcademicYearRow[])
        : (db
            .prepare('SELECT * FROM academic_years ORDER BY start_date DESC')
            .all() as AcademicYearRow[]);
      return rows.map(mapAcademicYear);
    },
    upsertAcademicYear(data) {
      db.prepare(
        `INSERT INTO academic_years (id, program_id, label, start_date, end_date, is_current, created_at, updated_at)
         VALUES (@id, @programId, @label, @startDate, @endDate, @isCurrent, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           label = excluded.label,
           start_date = excluded.start_date,
           end_date = excluded.end_date,
           is_current = excluded.is_current,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        programId: data.programId,
        label: data.label,
        startDate: data.startDate,
        endDate: data.endDate,
        isCurrent: data.isCurrent ? 1 : 0,
        nowIso: data.nowIso,
      });
      const row = db
        .prepare('SELECT * FROM academic_years WHERE id = ?')
        .get(data.id) as AcademicYearRow;
      return mapAcademicYear(row);
    },
    listTerms(programId) {
      const rows = programId
        ? (db
            .prepare('SELECT * FROM terms WHERE program_id = ? ORDER BY sort_order ASC, start_date ASC')
            .all(programId) as TermRow[])
        : (db
            .prepare('SELECT * FROM terms ORDER BY sort_order ASC, start_date ASC')
            .all() as TermRow[]);
      return rows.map(mapTerm);
    },
    findTermById(id) {
      const row = db.prepare('SELECT * FROM terms WHERE id = ?').get(id) as TermRow | undefined;
      return row ? mapTerm(row) : null;
    },
    upsertTerm(data) {
      db.prepare(
        `INSERT INTO terms (id, academic_year_id, program_id, label, start_date, end_date, weight, sort_order, created_at, updated_at)
         VALUES (@id, @academicYearId, @programId, @label, @startDate, @endDate, @weight, @sortOrder, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           label = excluded.label,
           start_date = excluded.start_date,
           end_date = excluded.end_date,
           weight = excluded.weight,
           sort_order = excluded.sort_order,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        academicYearId: data.academicYearId,
        programId: data.programId,
        label: data.label,
        startDate: data.startDate,
        endDate: data.endDate,
        weight: data.weight,
        sortOrder: data.sortOrder,
        nowIso: data.nowIso,
      });
      return this.findTermById(data.id)!;
    },
    deleteTerm(id) {
      db.prepare('DELETE FROM terms WHERE id = ?').run(id);
    },
    listTargets(subjectId) {
      const rows = subjectId
        ? (db.prepare('SELECT * FROM targets WHERE subject_id = ?').all(subjectId) as TargetRow[])
        : (db.prepare('SELECT * FROM targets').all() as TargetRow[]);
      return rows.map(mapTarget);
    },
    upsertTarget(data) {
      db.prepare(
        `INSERT INTO targets (id, subject_id, scale_value, note, created_at, updated_at)
         VALUES (@id, @subjectId, @scaleValue, @note, @nowIso, @nowIso)
         ON CONFLICT(subject_id) DO UPDATE SET
           scale_value = excluded.scale_value,
           note = excluded.note,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        subjectId: data.subjectId,
        scaleValue: data.scaleValue,
        note: data.note,
        nowIso: data.nowIso,
      });
      const row = db
        .prepare('SELECT * FROM targets WHERE subject_id = ?')
        .get(data.subjectId) as TargetRow;
      return mapTarget(row);
    },
    deleteTarget(id) {
      db.prepare('DELETE FROM targets WHERE id = ? OR subject_id = ?').run(id, id);
    },
    listTrackerItems(programId) {
      const rows = programId
        ? (db
            .prepare('SELECT * FROM program_tracker_items WHERE program_id = ? ORDER BY created_at DESC')
            .all(programId) as TrackerRow[])
        : (db
            .prepare('SELECT * FROM program_tracker_items ORDER BY created_at DESC')
            .all() as TrackerRow[]);
      return rows.map(mapTracker);
    },
    findTrackerItemById(id) {
      const row = db
        .prepare('SELECT * FROM program_tracker_items WHERE id = ?')
        .get(id) as TrackerRow | undefined;
      return row ? mapTracker(row) : null;
    },
    upsertTrackerItem(data) {
      db.prepare(
        `INSERT INTO program_tracker_items (id, program_id, template_key, subject_id, title, target_date, status, notes, milestones_json, is_sample, created_at, updated_at)
         VALUES (@id, @programId, @templateKey, @subjectId, @title, @targetDate, @status, @notes, @milestonesJson, @isSample, @nowIso, @nowIso)
         ON CONFLICT(id) DO UPDATE SET
           template_key = excluded.template_key,
           subject_id = excluded.subject_id,
           title = excluded.title,
           target_date = excluded.target_date,
           status = excluded.status,
           notes = excluded.notes,
           milestones_json = excluded.milestones_json,
           updated_at = excluded.updated_at`,
      ).run({
        id: data.id,
        programId: data.programId,
        templateKey: data.templateKey,
        subjectId: data.subjectId,
        title: data.title,
        targetDate: data.targetDate,
        status: data.status,
        notes: data.notes,
        milestonesJson: JSON.stringify(data.milestones),
        isSample: data.isSample ? 1 : 0,
        nowIso: data.nowIso,
      });
      return this.findTrackerItemById(data.id)!;
    },
    deleteTrackerItem(id) {
      db.prepare('DELETE FROM program_tracker_items WHERE id = ?').run(id);
    },
  };
}
