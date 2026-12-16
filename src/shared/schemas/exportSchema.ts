import { z } from 'zod';
import { normalizeSubjectColor } from '../constants/subjectColors';
import { ProgramPresetSchema } from '../types/programs';

const SubjectExportSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    shortName: z.string().optional(),
    shortCode: z.string().optional(),
    level: z.enum(['SL', 'HL', 'NONE']).default('NONE'),
    color: z.string().optional(),
    colorToken: z.string().optional(),
    ibGroup: z.enum(['1', '2', '3', '4', '5', '6', 'OTHER', 'NONE']).default('NONE'),
    countsTowardTotal: z.boolean().default(true),
    teacher: z.string().nullable(),
    room: z.string().nullable(),
    sortOrder: z.number(),
    isSample: z.boolean().default(false),
    archivedAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
    programId: z.string().nullable().optional(),
    scaleOverrideId: z.string().nullable().optional(),
    creditWeight: z.number().optional(),
  })
  .transform((s) => ({
    id: s.id,
    name: s.name,
    shortName: (s.shortName ?? s.shortCode ?? '').slice(0, 6),
    level: s.level,
    color: normalizeSubjectColor(s.color ?? s.colorToken),
    ibGroup: s.ibGroup,
    countsTowardTotal: s.countsTowardTotal,
    teacher: s.teacher,
    room: s.room,
    sortOrder: s.sortOrder,
    isSample: s.isSample,
    archivedAt: s.archivedAt,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    programId: s.programId ?? null,
    scaleOverrideId: s.scaleOverrideId ?? null,
    creditWeight: s.creditWeight ?? 1,
  }));

export const ExportBundleSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().min(10),
  appVersion: z.string().min(1),
  data: z.object({
    settings: z.array(
      z.object({ key: z.string(), valueJson: z.string(), updatedAt: z.string() }),
    ),
    subjects: z.array(SubjectExportSchema),
    timetableSlots: z.array(
      z.object({
        id: z.string(),
        subjectId: z.string(),
        weekType: z.enum(['A', 'B', 'BOTH']),
        dayOfWeek: z.number(),
        periodIndex: z.number(),
        startTime: z.string(),
        endTime: z.string(),
        roomOverride: z.string().nullable(),
        notes: z.string().nullable(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    tasks: z.array(
      z.object({
        id: z.string(),
        subjectId: z.string().nullable(),
        title: z.string(),
        description: z.string().nullable(),
        dueAt: z.string().nullable(),
        status: z.enum(['pending', 'completed']),
        priority: z.enum(['low', 'medium', 'high']),
        estimatedMinutes: z.number().nullable(),
        source: z.enum(['manual', 'exam_prep', 'ib_milestone']),
        completedAt: z.string().nullable(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    subtasks: z.array(
      z.object({
        id: z.string(),
        taskId: z.string(),
        title: z.string(),
        isCompleted: z.boolean(),
        sortOrder: z.number(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    exams: z.array(
      z.object({
        id: z.string(),
        subjectId: z.string(),
        title: z.string(),
        paperName: z.string().nullable(),
        examAt: z.string(),
        durationMinutes: z.number(),
        location: z.string().nullable(),
        syllabusNotes: z.string().nullable(),
        status: z.enum(['upcoming', 'completed']),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    examRevisionItems: z.array(
      z.object({
        id: z.string(),
        examId: z.string(),
        title: z.string(),
        isCompleted: z.boolean(),
        sortOrder: z.number(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    grades: z.array(
      z.object({
        id: z.string(),
        subjectId: z.string(),
        title: z.string(),
        assessmentType: z.enum(['ia', 'test', 'mock', 'predicted', 'other']),
        score: z.number().nullable(),
        maxScore: z.number().nullable(),
        ibGrade: z.number().nullable(),
        weight: z.number(),
        isPredicted: z.boolean(),
        recordedAt: z.string(),
        category: z.string().nullable().optional(),
        termId: z.string().nullable().optional(),
        creditWeight: z.number().nullable().optional(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    ibCoreItems: z.array(
      z.object({
        id: z.string(),
        category: z.enum(['IA', 'EE', 'TOK', 'CAS']),
        subjectId: z.string().nullable(),
        title: z.string(),
        description: z.string().nullable(),
        targetDate: z.string().nullable(),
        status: z.enum(['not_started', 'in_progress', 'submitted', 'completed']),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    ibMilestones: z.array(
      z.object({
        id: z.string(),
        ibCoreItemId: z.string(),
        title: z.string(),
        dueAt: z.string().nullable(),
        isCompleted: z.boolean(),
        completedAt: z.string().nullable(),
        sortOrder: z.number(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    casLogs: z.array(
      z.object({
        id: z.string(),
        strand: z.enum(['creativity', 'activity', 'service']),
        title: z.string(),
        activityDate: z.string(),
        hours: z.number(),
        reflection: z.string().nullable(),
        supervisorName: z.string().nullable(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    ),
    focusSessions: z.array(
      z.object({
        id: z.string(),
        taskId: z.string().nullable(),
        subjectId: z.string().nullable(),
        mode: z.enum(['work', 'short_break', 'long_break']),
        plannedMinutes: z.number(),
        actualMinutes: z.number(),
        startedAt: z.string(),
        endedAt: z.string(),
        status: z.enum(['completed', 'cancelled']),
        createdAt: z.string(),
      }),
    ),
    programs: z
      .array(
        z.object({
          id: z.string(),
          presetId: z.string().nullable(),
          isCustom: z.boolean(),
          name: z.string(),
          definition: ProgramPresetSchema,
          isEnabled: z.boolean(),
          stageId: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
      )
      .default([]),
    academicYears: z
      .array(
        z.object({
          id: z.string(),
          programId: z.string(),
          label: z.string(),
          startDate: z.string(),
          endDate: z.string(),
          isCurrent: z.boolean(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
      )
      .default([]),
    terms: z
      .array(
        z.object({
          id: z.string(),
          academicYearId: z.string(),
          programId: z.string(),
          label: z.string(),
          startDate: z.string(),
          endDate: z.string(),
          weight: z.number(),
          sortOrder: z.number(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
      )
      .default([]),
    targets: z
      .array(
        z.object({
          id: z.string(),
          subjectId: z.string(),
          scaleValue: z.string(),
          note: z.string().nullable(),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
      )
      .default([]),
    programTrackerItems: z
      .array(
        z.object({
          id: z.string(),
          programId: z.string(),
          templateKey: z.string(),
          subjectId: z.string().nullable(),
          title: z.string(),
          targetDate: z.string().nullable(),
          status: z.enum(['not_started', 'in_progress', 'submitted', 'completed']),
          notes: z.string().nullable(),
          milestones: z.array(
            z.object({
              id: z.string(),
              title: z.string(),
              dueAt: z.string().nullable(),
              isCompleted: z.boolean(),
            }),
          ),
          isSample: z.boolean().default(false),
          createdAt: z.string(),
          updatedAt: z.string(),
        }),
      )
      .default([]),
  }),
});
