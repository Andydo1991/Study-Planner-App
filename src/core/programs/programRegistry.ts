import auAtarRaw from './presets/au-atar.json';
import caHighschoolRaw from './presets/ca-highschool.json';
import cambridgeIalRaw from './presets/cambridge-ial.json';
import cambridgeIgcseRaw from './presets/cambridge-igcse.json';
import cnGaokaoRaw from './presets/cn-gaokao.json';
import cnMiddleRaw from './presets/cn-middle.json';
import cnPrimaryRaw from './presets/cn-primary.json';
import customRaw from './presets/custom.json';
import deAbiturRaw from './presets/de-abitur.json';
import edexcelIalRaw from './presets/edexcel-ial.json';
import edexcelIgcseRaw from './presets/edexcel-igcse.json';
import frBacRaw from './presets/fr-bac.json';
import hkDseRaw from './presets/hk-dse.json';
import ibDpRaw from './presets/ib-dp.json';
import ibPypMypRaw from './presets/ib-pyp-myp.json';
import sgAlevelRaw from './presets/sg-alevel.json';
import ukAlevelRaw from './presets/uk-alevel.json';
import ukAqaOcrRaw from './presets/uk-aqa-ocr.json';
import ukGcseRaw from './presets/uk-gcse.json';
import ukKs3Raw from './presets/uk-ks3.json';
import ukPrimaryRaw from './presets/uk-primary.json';
import usElementaryRaw from './presets/us-elementary.json';
import usHighschoolRaw from './presets/us-highschool.json';
import usMiddleRaw from './presets/us-middle.json';
import vnPrimaryRaw from './presets/vn-primary.json';
import vnThcsRaw from './presets/vn-thcs.json';
import vnThptRaw from './presets/vn-thpt.json';
import { err, ok, type Result } from '../../shared/types/common';
import {
  PartialProgramPresetOverlaySchema,
  ProgramPresetSchema,
  type ProgramPreset,
} from '../../shared/types/programs';

const RAW_BUNDLED: unknown[] = [
  vnPrimaryRaw,
  vnThcsRaw,
  vnThptRaw,
  cnPrimaryRaw,
  cnMiddleRaw,
  cnGaokaoRaw,
  ibPypMypRaw,
  ibDpRaw,
  ukPrimaryRaw,
  ukKs3Raw,
  ukGcseRaw,
  ukAlevelRaw,
  cambridgeIgcseRaw,
  cambridgeIalRaw,
  edexcelIgcseRaw,
  edexcelIalRaw,
  ukAqaOcrRaw,
  usElementaryRaw,
  usMiddleRaw,
  usHighschoolRaw,
  customRaw,
  frBacRaw,
  deAbiturRaw,
  sgAlevelRaw,
  hkDseRaw,
  auAtarRaw,
  caHighschoolRaw,
];

function mergePresetWithParent(
  parent: ProgramPreset,
  overlay: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...parent, ...overlay };
  if (
    overlay['terminology'] &&
    typeof overlay['terminology'] === 'object' &&
    !Array.isArray(overlay['terminology'])
  ) {
    merged['terminology'] = {
      ...parent.terminology,
      ...(overlay['terminology'] as Record<string, unknown>),
    };
  }
  if (
    overlay['termStructure'] &&
    typeof overlay['termStructure'] === 'object' &&
    !Array.isArray(overlay['termStructure'])
  ) {
    merged['termStructure'] = {
      ...parent.termStructure,
      ...(overlay['termStructure'] as Record<string, unknown>),
    };
  }
  return merged;
}

export function resolveProgramPreset(
  raw: unknown,
  rawById: Map<string, unknown>,
  visiting: Set<string> = new Set(),
): ProgramPreset {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Program preset must be an object');
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj['id'] === 'string' ? obj['id'] : '';
  if (!id) {
    throw new Error('Program preset is missing id');
  }
  if (visiting.has(id)) {
    throw new Error(`Circular preset inheritance detected for "${id}"`);
  }

  const extendsId = typeof obj['extends'] === 'string' ? obj['extends'] : null;
  if (!extendsId) {
    const parsed = ProgramPresetSchema.parse(obj);
    assertDefaultScaleExists(parsed);
    return parsed;
  }

  const overlay = PartialProgramPresetOverlaySchema.parse(obj);
  const parentRaw = rawById.get(extendsId);
  if (!parentRaw) {
    throw new Error(`Parent preset "${extendsId}" not found for "${id}"`);
  }

  const nextVisiting = new Set(visiting);
  nextVisiting.add(id);
  const resolvedParent = resolveProgramPreset(parentRaw, rawById, nextVisiting);
  const merged = mergePresetWithParent(resolvedParent, overlay as Record<string, unknown>);
  const parsed = ProgramPresetSchema.parse(merged);
  assertDefaultScaleExists(parsed);
  return parsed;
}

function assertDefaultScaleExists(preset: ProgramPreset): void {
  const hasScale = preset.gradeScales.some((s) => s.id === preset.defaultScaleId);
  if (!hasScale) {
    throw new Error(
      `Preset "${preset.id}" references missing defaultScaleId "${preset.defaultScaleId}"`,
    );
  }
}

function buildRegistry(): { list: ProgramPreset[]; map: Map<string, ProgramPreset>; rawMap: Map<string, unknown> } {
  const rawMap = new Map<string, unknown>();
  for (const item of RAW_BUNDLED) {
    if (item && typeof item === 'object' && 'id' in item && typeof item.id === 'string') {
      rawMap.set(item.id, item);
    }
  }
  const resolvedMap = new Map<string, ProgramPreset>();
  for (const id of rawMap.keys()) {
    const resolved = resolveProgramPreset(rawMap.get(id), rawMap);
    resolvedMap.set(id, resolved);
  }
  const list = Array.from(resolvedMap.values()).sort((a, b) => a.order - b.order);
  return { list, map: resolvedMap, rawMap };
}

const REGISTRY = buildRegistry();

export function listBundledPresets(): ProgramPreset[] {
  return REGISTRY.list;
}

export function getBundledPreset(id: string): ProgramPreset | null {
  return REGISTRY.map.get(id) ?? null;
}

export function validateCustomProgramDefinition(raw: unknown): Result<ProgramPreset> {
  try {
    const rawMap = new Map<string, unknown>(REGISTRY.rawMap);
    const resolved = resolveProgramPreset(raw, rawMap);
    return ok(resolved);
  } catch (e) {
    return err(
      'VALIDATION_ERROR',
      e instanceof Error ? e.message : 'errors:validation.invalidInput',
    );
  }
}

export function validateCustomProgramJson(jsonText: string): Result<ProgramPreset> {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateCustomProgramDefinition(parsed);
  } catch {
    return err('VALIDATION_ERROR', 'errors:data.invalidImportFile');
  }
}
