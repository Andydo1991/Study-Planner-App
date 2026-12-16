import { z } from 'zod';
import type { GradeDto } from './dto';

export const ProgramKindSchema = z.enum(['national', 'international', 'exam-board', 'generic']);
export type ProgramKind = z.infer<typeof ProgramKindSchema>;

export const EducationLevelSchema = z.enum(['primary', 'middle', 'high', 'all']);
export type EducationLevel = z.infer<typeof EducationLevelSchema>;

export const RecommendedModuleSchema = z.enum([
  'timetable',
  'calendar',
  'homework',
  'exams',
  'grades',
  'focus',
  'ib-tracker',
]);
export type RecommendedModule = z.infer<typeof RecommendedModuleSchema>;

export const ProgramRegionSchema = z.enum([
  'vn',
  'cn',
  'uk',
  'us',
  'intl',
  'fr',
  'de',
  'sg',
  'hk',
  'au',
  'ca',
  'custom',
]);
export type ProgramRegion = z.infer<typeof ProgramRegionSchema>;

export const ScaleTypeSchema = z.enum([
  'numeric_range',
  'letter_bands',
  'ordinal',
  'points_table',
]);
export type ScaleType = z.infer<typeof ScaleTypeSchema>;

export const RoundingModeSchema = z.enum(['half_up', 'nearest', 'floor', 'none']);
export type RoundingMode = z.infer<typeof RoundingModeSchema>;

export const ColorRoleSchema = z.enum([
  'success',
  'info',
  'warning',
  'danger',
  'accent',
  'neutral',
]);
export type ScaleColorRole = z.infer<typeof ColorRoleSchema>;

export const ScaleBandSchema = z.object({
  label: z.string().min(1),
  labelKey: z.string().optional(),
  minPercent: z.number(),
  minScore: z.number().optional(),
  points: z.number().nullable(),
  colorRole: ColorRoleSchema.default('neutral'),
  passed: z.boolean().optional(),
});
export type ScaleBandDef = z.infer<typeof ScaleBandSchema>;

export const GradeScaleDefSchema = z.object({
  id: z.string().min(1),
  nameKey: z.string().min(1),
  type: ScaleTypeSchema,
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  decimals: z.number().int().min(0).max(4),
  rounding: RoundingModeSchema.default('half_up'),
  passMark: z.number(),
  higherIsBetter: z.boolean().default(true),
  bands: z.array(ScaleBandSchema).default([]),
});
export type GradeScaleDef = z.infer<typeof GradeScaleDefSchema>;

export const AssessmentCategoryDefSchema = z.object({
  id: z.string().min(1),
  nameKey: z.string().min(1),
  defaultWeight: z.number().positive(),
  maxPerTerm: z.number().int().positive().nullable().optional(),
});
export type AssessmentCategoryDef = z.infer<typeof AssessmentCategoryDefSchema>;

export const TermTemplateDefSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  weight: z.number().positive(),
});
export type TermTemplateDef = z.infer<typeof TermTemplateDefSchema>;

export const TermStructureSchema = z.object({
  kind: z.enum(['semesters', 'terms', 'quarters', 'none']),
  terms: z.array(TermTemplateDefSchema),
  yearRollup: z.enum(['weighted_terms', 'simple_average', 'latest']).default('weighted_terms'),
});
export type TermStructureDef = z.infer<typeof TermStructureSchema>;

export const CalculatorTypeSchema = z.enum([
  'weighted_average',
  'gpa_points',
  'ordinal_points_total',
  'subject_total_estimator',
  'target_gap',
]);
export type CalculatorType = z.infer<typeof CalculatorTypeSchema>;

export const CalculatorConfigSchema = z.object({
  id: z.string().min(1),
  type: CalculatorTypeSchema,
  enabledByDefault: z.boolean().default(true),
  params: z
    .object({
      decimals: z.number().int().min(0).max(4).optional(),
      rounding: RoundingModeSchema.optional(),
      showClassification: z.boolean().optional(),
      honorsBonus: z.number().min(0).max(2).optional(),
      apBonus: z.number().min(0).max(2).optional(),
      maxGpa: z.number().positive().optional(),
      maxTotal: z.number().positive().optional(),
      bestN: z.number().int().positive().nullable().optional(),
      includeEeTokBonus: z.boolean().optional(),
      expectedCount: z.number().int().positive().nullable().optional(),
      pointTable: z.record(z.string(), z.number()).optional(),
      defaultSubjectCount: z.number().int().positive().optional(),
      defaultSubjectMax: z.number().positive().optional(),
      combinationSize: z.number().int().positive().optional(),
    })
    .default({}),
});
export type CalculatorConfig = z.infer<typeof CalculatorConfigSchema>;

export const ProgramStageDefSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
});
export type ProgramStageDef = z.infer<typeof ProgramStageDefSchema>;

export const ProgramTerminologySchema = z.object({
  subjectKey: z.string().min(1),
  assessmentKey: z.string().min(1),
  trackerTitleKey: z.string().min(1),
  trackerIcon: z.string().min(1),
  termLabelKey: z.string().min(1),
});
export type ProgramTerminology = z.infer<typeof ProgramTerminologySchema>;

export const TrackerTemplateDefSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  descriptionKey: z.string().min(1),
  defaultMilestones: z.array(z.string()).default([]),
});
export type TrackerTemplateDef = z.infer<typeof TrackerTemplateDefSchema>;

export const SubjectSuggestionGroupSchema = z.object({
  groupKey: z.string().min(1),
  items: z.array(z.string()),
});
export type SubjectSuggestionGroup = z.infer<typeof SubjectSuggestionGroupSchema>;

export const DeadlineTemplateDefSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  monthDay: z.string().regex(/^\d{2}-\d{2}$/),
});
export type DeadlineTemplateDef = z.infer<typeof DeadlineTemplateDefSchema>;

export const ProgramPresetSchema = z.object({
  id: z.string().min(1).max(64),
  extends: z.string().optional(),
  kind: ProgramKindSchema,
  region: ProgramRegionSchema,
  educationLevel: EducationLevelSchema.default('high'),
  order: z.number().default(100),
  recommendedModules: z.array(RecommendedModuleSchema).optional(),
  useWeekAbDefault: z.boolean().optional(),
  nameKey: z.string().min(1),
  shortName: z.string().min(1).max(24),
  descriptionKey: z.string().min(1),
  verified: z.boolean(),
  lastReviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string(),
  stages: z.array(ProgramStageDefSchema),
  terminology: ProgramTerminologySchema,
  gradeScales: z.array(GradeScaleDefSchema).min(1),
  defaultScaleId: z.string().min(1),
  assessmentCategories: z.array(AssessmentCategoryDefSchema).min(1),
  termStructure: TermStructureSchema,
  calculators: z.array(CalculatorConfigSchema),
  trackerTemplates: z.array(TrackerTemplateDefSchema).default([]),
  subjectSuggestions: z.array(SubjectSuggestionGroupSchema).default([]),
  deadlineTemplates: z.array(DeadlineTemplateDefSchema).optional(),
});
export type ProgramPreset = z.infer<typeof ProgramPresetSchema>;

/** Partial schema used when a preset declares `"extends": "<parentId>"` */
export const PartialProgramPresetOverlaySchema = ProgramPresetSchema.partial().extend({
  id: z.string().min(1).max(64),
  extends: z.string().min(1),
});
export type RawProgramPresetJson = z.infer<typeof ProgramPresetSchema> | z.infer<typeof PartialProgramPresetOverlaySchema>;

// Runtime database / IPC DTOs for installed programs, terms, targets, tracker items & summaries

export interface ProgramRecordDto {
  id: string;
  presetId: string | null;
  isCustom: boolean;
  name: string;
  definition: ProgramPreset;
  isEnabled: boolean;
  stageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicYearDto {
  id: string;
  programId: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TermDto {
  id: string;
  academicYearId: string;
  programId: string;
  label: string;
  startDate: string;
  endDate: string;
  weight: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TargetDto {
  id: string;
  subjectId: string;
  scaleValue: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProgramTrackerMilestone {
  id: string;
  title: string;
  dueAt: string | null;
  isCompleted: boolean;
}

export interface ProgramTrackerItemDto {
  id: string;
  programId: string;
  templateKey: string;
  subjectId: string | null;
  title: string;
  targetDate: string | null;
  status: 'not_started' | 'in_progress' | 'submitted' | 'completed';
  notes: string | null;
  milestones: ProgramTrackerMilestone[];
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DerivedGradeValue {
  numericValue: number | null;
  label: string;
  points: number | null;
  passed: boolean | null;
  colorRole: ScaleColorRole;
}

export interface TermSubjectAverage {
  termId: string;
  termLabel: string;
  weight: number;
  average: number | null;
  formatted: string;
  bandLabel: string;
  colorRole: ScaleColorRole;
  entryCount: number;
}

export interface ProgramSubjectSummary {
  subjectId: string;
  subjectName: string;
  shortName: string;
  color: string;
  level: 'SL' | 'HL' | 'NONE';
  countsTowardTotal: boolean;
  creditWeight: number;
  scale: GradeScaleDef;
  termAverages: TermSubjectAverage[];
  yearAverage: number | null;
  yearFormatted: string;
  yearBandLabel: string;
  yearColorRole: ScaleColorRole;
  points: number | null;
  target: TargetDto | null;
  targetGap: number | null;
  entryCount: number;
  entries: GradeDto[];
}

export interface ProgramAggregateMetric {
  id: string;
  calculatorType: CalculatorType;
  label: string;
  valueText: string;
  numericValue: number | null;
  maxValue: number | null;
  subLabel?: string | undefined;
  bandLabel?: string | undefined;
  colorRole: ScaleColorRole;
}

export interface ProgramGradesSummaryDto {
  programId: string;
  presetId: string | null;
  programName: string;
  shortName: string;
  isCustom: boolean;
  verified: boolean;
  lastReviewed: string;
  definition: ProgramPreset;
  subjects: ProgramSubjectSummary[];
  metrics: ProgramAggregateMetric[];
  warnings: string[];
}
