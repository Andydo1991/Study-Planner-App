import {
  IB_GROUP_PRESETS,
  SUBJECT_COLOR_PALETTE,
} from '../../../shared/constants/subjectColors';
import type { IbGroup, SubjectLevel } from '../../../shared/types/dto';

export type WizardStartMode = 'ib_preset' | 'blank';

export interface WizardSubjectDraft {
  tempId: string;
  name: string;
  shortName: string;
  color: string;
  level: SubjectLevel;
  ibGroup: IbGroup;
  countsTowardTotal: boolean;
  teacher: string;
  room: string;
  programId?: string;
}

export function createInitialIbGroupDrafts(): WizardSubjectDraft[] {
  return IB_GROUP_PRESETS.map((preset, idx) => ({
    tempId: `ib-g${preset.group}`,
    name: '',
    shortName: '',
    color: SUBJECT_COLOR_PALETTE[idx % SUBJECT_COLOR_PALETTE.length] ?? '#2563eb',
    level: idx < 3 ? 'HL' : 'SL',
    ibGroup: preset.group,
    countsTowardTotal: true,
    teacher: '',
    room: '',
  }));
}

export function deriveShortNameLocal(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase()
      .slice(0, 6);
  }
  return name.trim().slice(0, 6).toUpperCase();
}
