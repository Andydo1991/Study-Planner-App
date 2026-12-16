import { SUBJECT_COLOR_PALETTE } from '../../shared/constants/subjectColors';
import type { SubjectDto, SupportedLocale } from '../../shared/types/dto';
import type {
  Clock,
  ExamRepository,
  ExportRepository,
  GradeRepository,
  IbCoreRepository,
  IdGenerator,
  SubjectRepository,
  TaskRepository,
  TimetableRepository,
} from '../types/repositories';
import type { ProgramService } from './programService';

interface GenericSampleStrings {
  sampleSubjectPrefix: string;
  sampleCodePrefix: string;
  taskTemplates: [string, string, string];
  subtaskTemplates: [string, string];
  examSuffix: string;
  examPaper: string;
  revisionTopics: [string, string];
  gradeTitle: string;
  iaSuffix: string;
  iaMilestone: string;
  casTitle: string;
  casReflection: string;
}

const SAMPLE_STRINGS: Record<SupportedLocale, GenericSampleStrings> = {
  en: {
    sampleSubjectPrefix: 'Sample Subject',
    sampleCodePrefix: 'SMP',
    taskTemplates: [
      '[Sample] Problem Set — {{subject}}',
      '[Sample] Reading Notes — {{subject}}',
      '[Sample] Lab / Draft Review — {{subject}}',
    ],
    subtaskTemplates: ['Review class notes', 'Check final draft'],
    examSuffix: '[Sample] Practice Exam',
    examPaper: 'Paper 1 (Sample)',
    revisionTopics: ['Core Concepts Review', 'Timed Practice Questions'],
    gradeTitle: '[Sample] Formative Assessment',
    iaSuffix: '[Sample] Coursework / IA',
    iaMilestone: '[Sample] First Draft Checkpoint',
    casTitle: '[Sample] Community & Club Activity',
    casReflection: 'Sample reflection entry (safe to remove anytime).',
  },
  vi: {
    sampleSubjectPrefix: 'Môn học mẫu',
    sampleCodePrefix: 'MAU',
    taskTemplates: [
      '[Mẫu] Bài tập thực hành — {{subject}}',
      '[Mẫu] Ghi chú đọc hiểu — {{subject}}',
      '[Mẫu] Ôn tập / Nháp bài — {{subject}}',
    ],
    subtaskTemplates: ['Xem lại ghi chú trên lớp', 'Kiểm tra bản nháp cuối'],
    examSuffix: '[Mẫu] Kỳ thi thử',
    examPaper: 'Đề thi thử 1',
    revisionTopics: ['Ôn tập kiến thức trọng tâm', 'Làm đề bấm giờ'],
    gradeTitle: '[Mẫu] Đánh giá quá trình',
    iaSuffix: '[Mẫu] Bài tập lớn / IA',
    iaMilestone: '[Mẫu] Mốc hoàn thành bản nháp',
    casTitle: '[Mẫu] Hoạt động CLB & Cộng đồng',
    casReflection: 'Ghi chú suy ngẫm mẫu (có thể xóa bất kỳ lúc nào).',
  },
  'zh-CN': {
    sampleSubjectPrefix: '示例科目',
    sampleCodePrefix: 'SMP',
    taskTemplates: [
      '[示例] 练习题集 — {{subject}}',
      '[示例] 课堂阅读笔记 — {{subject}}',
      '[示例] 初稿复习 — {{subject}}',
    ],
    subtaskTemplates: ['复习课堂笔记', '核对最终草稿'],
    examSuffix: '[示例] 模拟测验',
    examPaper: '试卷 1（示例）',
    revisionTopics: ['核心概念梳理', '限时模拟练习'],
    gradeTitle: '[示例] 阶段性评估',
    iaSuffix: '[示例] 课程研究 / IA',
    iaMilestone: '[示例] 初稿检查节点',
    casTitle: '[示例] 社团与社区活动',
    casReflection: '示例反思记录（可随时一键清除）。',
  },
  'zh-TW': {
    sampleSubjectPrefix: '範例科目',
    sampleCodePrefix: 'SMP',
    taskTemplates: [
      '[範例] 練習題集 — {{subject}}',
      '[範例] 課堂閱讀筆記 — {{subject}}',
      '[範例] 初稿複習 — {{subject}}',
    ],
    subtaskTemplates: ['複習課堂筆記', '核對最終草稿'],
    examSuffix: '[範例] 模擬測驗',
    examPaper: '試卷 1（範例）',
    revisionTopics: ['核心概念梳理', '限時模擬練習'],
    gradeTitle: '[範例] 階段性評量',
    iaSuffix: '[範例] 課程研究 / IA',
    iaMilestone: '[範例] 初稿檢查節點',
    casTitle: '[範例] 社團與社區活動',
    casReflection: '範例反思紀錄（可隨時一鍵清除）。',
  },
  fr: {
    sampleSubjectPrefix: 'Matière exemple',
    sampleCodePrefix: 'EXM',
    taskTemplates: [
      '[Exemple] Exercices — {{subject}}',
      '[Exemple] Notes de lecture — {{subject}}',
      '[Exemple] Révision de brouillon — {{subject}}',
    ],
    subtaskTemplates: ['Relire les notes de cours', 'Vérifier la version finale'],
    examSuffix: '[Exemple] Examen blanc',
    examPaper: 'Épreuve 1 (Exemple)',
    revisionTopics: ['Révision des notions clés', 'Sujet chronométré'],
    gradeTitle: '[Exemple] Évaluation formative',
    iaSuffix: '[Exemple] Dossier / IA',
    iaMilestone: '[Exemple] Validation du premier brouillon',
    casTitle: '[Exemple] Activité associative & club',
    casReflection: 'Réflexion exemple (supprimable en un clic).',
  },
  de: {
    sampleSubjectPrefix: 'Beispielfach',
    sampleCodePrefix: 'BSP',
    taskTemplates: [
      '[Beispiel] Aufgabenblatt — {{subject}}',
      '[Beispiel] Lektürenotizen — {{subject}}',
      '[Beispiel] Entwurf prüfen — {{subject}}',
    ],
    subtaskTemplates: ['Unterrichtsnotizen wiederholen', 'Endfassung prüfen'],
    examSuffix: '[Beispiel] Probeklausur',
    examPaper: 'Klausurteil 1 (Beispiel)',
    revisionTopics: ['Kernkonzepte wiederholen', 'Übungsklausur unter Zeitdruck'],
    gradeTitle: '[Beispiel] Leistungsnachweis',
    iaSuffix: '[Beispiel] Facharbeit / IA',
    iaMilestone: '[Beispiel] Meilenstein Erstentwurf',
    casTitle: '[Beispiel] AG & soziales Engagement',
    casReflection: 'Beispiel-Reflexion (jederzeit entfernbar).',
  },
  es: {
    sampleSubjectPrefix: 'Asignatura ejemplo',
    sampleCodePrefix: 'EJM',
    taskTemplates: [
      '[Ejemplo] Lista de ejercicios — {{subject}}',
      '[Ejemplo] Apuntes de lectura — {{subject}}',
      '[Ejemplo] Revisión de borrador — {{subject}}',
    ],
    subtaskTemplates: ['Repasar apuntes de clase', 'Revisar versión final'],
    examSuffix: '[Ejemplo] Examen de práctica',
    examPaper: 'Prueba 1 (Ejemplo)',
    revisionTopics: ['Repaso de conceptos clave', 'Práctica cronometrada'],
    gradeTitle: '[Ejemplo] Evaluación continua',
    iaSuffix: '[Ejemplo] Trabajo de curso / IA',
    iaMilestone: '[Ejemplo] Control del primer borrador',
    casTitle: '[Ejemplo] Club y servicio comunitario',
    casReflection: 'Reflexión de ejemplo (se puede eliminar en un clic).',
  },
};

export class SeedService {
  constructor(
    private readonly exportRepo: ExportRepository,
    private readonly subjectRepo: SubjectRepository,
    private readonly timetableRepo: TimetableRepository,
    private readonly taskRepo: TaskRepository,
    private readonly examRepo: ExamRepository,
    private readonly gradeRepo: GradeRepository,
    private readonly ibRepo: IbCoreRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly programService?: ProgramService,
  ) {}

  hasSampleData(): boolean {
    return this.exportRepo.hasSampleData();
  }

  removeSampleData(): void {
    this.exportRepo.removeSampleData();
  }

  /**
   * Generates clearly tagged (`is_sample = 1`) sample data driven by whatever
   * active subjects the user has configured. Only creates generic numbered
   * "Sample Subject 1..3" placeholders if the user currently has zero subjects.
   */
  seedSampleData(locale: SupportedLocale, resetExisting: boolean): void {
    if (resetExisting) {
      this.exportRepo.removeSampleData();
    } else if (this.exportRepo.hasSampleData()) {
      return;
    }

    const strings = SAMPLE_STRINGS[locale];
    const nowIso = this.clock.nowIso();
    const todayDate = this.clock.todayLocalDate();

    const installed = this.programService?.listInstalled(true) ?? [];
    const primaryProgram = installed[0] ?? null;

    let targetSubjects: SubjectDto[] = this.subjectRepo.list(false);
    if (targetSubjects.length === 0) {
      targetSubjects = [0, 1, 2].map((i) =>
        this.subjectRepo.upsert({
          id: this.ids.nextId(),
          name: `${strings.sampleSubjectPrefix} ${i + 1}`,
          shortName: `${strings.sampleCodePrefix}${i + 1}`,
          level: primaryProgram?.presetId === 'ib-dp' || !primaryProgram ? (i === 0 ? 'HL' : 'SL') : 'NONE',
          color: SUBJECT_COLOR_PALETTE[i]!,
          ibGroup: 'NONE',
          countsTowardTotal: true,
          room: `R-${101 + i}`,
          sortOrder: i,
          programId: primaryProgram?.id ?? null,
          isSample: true,
          nowIso,
        }),
      );
    }

    const pickSubj = (idx: number): SubjectDto => targetSubjects[idx % targetSubjects.length]!;

    // Spread timetable sample slots across up to 3 user subjects
    targetSubjects.slice(0, 3).forEach((subj, idx) => {
      this.timetableRepo.upsert({
        id: this.ids.nextId(),
        subjectId: subj.id,
        weekType: idx === 0 ? 'BOTH' : idx === 1 ? 'A' : 'B',
        dayOfWeek: idx + 1,
        periodIndex: 1,
        startTime: '08:30',
        endTime: '09:20',
        isSample: true,
        nowIso,
      });
    });

    // Generate sample tasks tied to the user's current subjects
    strings.taskTemplates.forEach((tpl, idx) => {
      const subj = pickSubj(idx);
      const dueAt =
        idx === 0
          ? `${todayDate}T18:00:00.000Z`
          : new Date(Date.now() + (idx + 1) * 86_400_000).toISOString();
      const task = this.taskRepo.upsert({
        id: this.ids.nextId(),
        subjectId: subj.id,
        title: tpl.replace('{{subject}}', subj.name),
        dueAt,
        priority: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low',
        estimatedMinutes: 45,
        isSample: true,
        nowIso,
      });
      if (idx === 0) {
        this.taskRepo.upsertSubtask({
          id: this.ids.nextId(),
          taskId: task.id,
          title: strings.subtaskTemplates[0],
          isCompleted: true,
          sortOrder: 0,
          nowIso,
        });
        this.taskRepo.upsertSubtask({
          id: this.ids.nextId(),
          taskId: task.id,
          title: strings.subtaskTemplates[1],
          isCompleted: false,
          sortOrder: 1,
          nowIso,
        });
      }
    });

    const examSubj = pickSubj(0);
    const exam = this.examRepo.upsert({
      id: this.ids.nextId(),
      subjectId: examSubj.id,
      title: `${strings.examSuffix} — ${examSubj.name}`,
      paperName: strings.examPaper,
      examAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      durationMinutes: 90,
      location: 'Room A',
      isSample: true,
      nowIso,
    });
    this.examRepo.upsertRevisionItem({
      id: this.ids.nextId(),
      examId: exam.id,
      title: strings.revisionTopics[0],
      isCompleted: true,
      sortOrder: 0,
      nowIso,
    });
    this.examRepo.upsertRevisionItem({
      id: this.ids.nextId(),
      examId: exam.id,
      title: strings.revisionTopics[1],
      isCompleted: false,
      sortOrder: 1,
      nowIso,
    });

    const primaryScale =
      primaryProgram?.definition.gradeScales.find(
        (s) => s.id === primaryProgram.definition.defaultScaleId,
      ) ?? primaryProgram?.definition.gradeScales[0];
    const primaryCatId = primaryProgram?.definition.assessmentCategories[0]?.id ?? null;
    const primaryTermId = primaryProgram
      ? (this.programService?.listTerms(primaryProgram.id)[0]?.id ?? null)
      : null;

    targetSubjects.forEach((subj, i) => {
      if (!primaryScale || primaryScale.id === 'ib-1-7') {
        this.gradeRepo.upsert({
          id: this.ids.nextId(),
          subjectId: subj.id,
          title: strings.gradeTitle,
          assessmentType: 'test',
          ibGrade: i % 2 === 0 ? 6 : 5,
          category: primaryCatId,
          termId: primaryTermId,
          isPredicted: false,
          recordedAt: nowIso,
          isSample: true,
          nowIso,
        });
      } else {
        const sampleRatio = i % 2 === 0 ? 0.85 : 0.78;
        const maxScore = primaryScale.max;
        const score = Math.round(maxScore * sampleRatio * 10) / 10;
        this.gradeRepo.upsert({
          id: this.ids.nextId(),
          subjectId: subj.id,
          title: strings.gradeTitle,
          assessmentType: 'test',
          score,
          maxScore,
          category: primaryCatId,
          termId: primaryTermId,
          isPredicted: false,
          recordedAt: nowIso,
          isSample: true,
          nowIso,
        });
      }
    });

    const isIb = !primaryProgram || primaryProgram.presetId === 'ib-dp';
    if (isIb) {
      const iaSubj = pickSubj(0);
      const iaItem = this.ibRepo.upsertCoreItem({
        id: this.ids.nextId(),
        category: 'IA',
        subjectId: iaSubj.id,
        title: `${strings.iaSuffix} — ${iaSubj.name}`,
        status: 'in_progress',
        targetDate: todayDate,
        isSample: true,
        nowIso,
      });
      this.ibRepo.upsertMilestone({
        id: this.ids.nextId(),
        ibCoreItemId: iaItem.id,
        title: strings.iaMilestone,
        dueAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
        isCompleted: false,
        sortOrder: 0,
        nowIso,
      });

      this.ibRepo.upsertCasLog({
        id: this.ids.nextId(),
        strand: 'service',
        title: strings.casTitle,
        activityDate: todayDate,
        hours: 2.0,
        reflection: strings.casReflection,
        isSample: true,
        nowIso,
      });
    } else if (this.programService && primaryProgram.definition.trackerTemplates.length > 0) {
      const tpl = primaryProgram.definition.trackerTemplates[0]!;
      const subj = pickSubj(0);
      this.programService.upsertTrackerItem({
        programId: primaryProgram.id,
        templateKey: tpl.id,
        subjectId: subj.id,
        title: `${strings.iaSuffix} — ${subj.name}`,
        targetDate: todayDate,
        status: 'in_progress',
        milestones: tpl.defaultMilestones.slice(0, 2).map((m, idx) => ({
          id: `ms-${idx}-${this.ids.nextId().slice(0, 6)}`,
          title: m,
          dueAt: null,
          isCompleted: idx === 0,
        })),
        isSample: true,
      });
    }
  }
}
