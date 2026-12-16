import type { SupportedLocale } from '../../shared/types/dto';
import type {
  Clock,
  ExportRepository,
  IbCoreRepository,
  IdGenerator,
  SubjectRepository,
  TaskRepository,
  TimetableRepository,
  ExamRepository,
  GradeRepository,
} from '../types/repositories';

export interface LocalizedSeedStrings {
  subjects: Array<{ name: string; shortCode: string; level: 'SL' | 'HL'; colorToken: string }>;
  taskTitles: [string, string, string];
  subtaskTitles: [string, string];
  examTitle: string;
  examPaper: string;
  revisionTopics: [string, string];
  gradeTitle: string;
  eeTitle: string;
  eeMilestones: [string, string];
  tokTitle: string;
  casTitle: string;
  casReflection: string;
}

const SEED_STRINGS: Record<SupportedLocale, LocalizedSeedStrings> = {
  en: {
    subjects: [
      { name: 'Mathematics AA', shortCode: 'MATH', level: 'HL', colorToken: 'subject-blue' },
      { name: 'Physics', shortCode: 'PHYS', level: 'HL', colorToken: 'subject-purple' },
      { name: 'Chemistry', shortCode: 'CHEM', level: 'HL', colorToken: 'subject-teal' },
      { name: 'English A Lang & Lit', shortCode: 'ENG', level: 'SL', colorToken: 'subject-amber' },
      { name: 'Economics', shortCode: 'ECON', level: 'SL', colorToken: 'subject-green' },
      { name: 'Vietnamese B', shortCode: 'VIE', level: 'SL', colorToken: 'subject-rose' },
    ],
    taskTitles: [
      'Complete Calculus Integration Problem Set',
      'Draft Physics IA Methodology Section',
      'Read Economics Macro Policy Case Study',
    ],
    subtaskTitles: ['Review class notes', 'Verify final calculations'],
    examTitle: 'Mathematics AA Mock Exam',
    examPaper: 'Paper 1 (No Calculator)',
    revisionTopics: ['Vectors & Complex Numbers', 'Differential Equations'],
    gradeTitle: 'Midterm Mock Assessment',
    eeTitle: 'Extended Essay — Physics Aerodynamics',
    eeMilestones: ['Research Question Approval', 'First Complete Draft (3,500 words)'],
    tokTitle: 'TOK Essay Prescribed Title #3',
    casTitle: 'School Coding Club Mentoring',
    casReflection: 'Guided Grade 9 students through debugging algorithms.',
  },
  vi: {
    subjects: [
      { name: 'Toán học AA', shortCode: 'TOAN', level: 'HL', colorToken: 'subject-blue' },
      { name: 'Vật lý', shortCode: 'LY', level: 'HL', colorToken: 'subject-purple' },
      { name: 'Hóa học', shortCode: 'HOA', level: 'HL', colorToken: 'subject-teal' },
      {
        name: 'Tiếng Anh A Lang & Lit',
        shortCode: 'ANH',
        level: 'SL',
        colorToken: 'subject-amber',
      },
      { name: 'Kinh tế học', shortCode: 'KT', level: 'SL', colorToken: 'subject-green' },
      { name: 'Tiếng Việt B', shortCode: 'TV', level: 'SL', colorToken: 'subject-rose' },
    ],
    taskTitles: [
      'Hoàn thành bài tập Tích phân',
      'Viết nháp phần Phương pháp nghiên cứu IA Vật lý',
      'Đọc tình huống Chính sách Kinh tế vĩ mô',
    ],
    subtaskTitles: ['Ôn lại ghi chú trên lớp', 'Kiểm tra lại kết quả tính toán'],
    examTitle: 'Thi thử Toán học AA',
    examPaper: 'Đề 1 (Không máy tính)',
    revisionTopics: ['Vectơ & Số phức', 'Phương trình vi phân'],
    gradeTitle: 'Bài kiểm tra giữa kỳ',
    eeTitle: 'Tiểu luận Mở rộng (EE) — Khí động lực học',
    eeMilestones: ['Duyệt câu hỏi nghiên cứu', 'Bản nháp đầy đủ đầu tiên'],
    tokTitle: 'Bài luận TOK — Đề tài số 3',
    casTitle: 'Hướng dẫn CLB Lập trình trường',
    casReflection: 'Hỗ trợ học sinh lớp 9 sửa lỗi thuật toán.',
  },
  'zh-CN': {
    subjects: [
      { name: '数学 AA', shortCode: 'MATH', level: 'HL', colorToken: 'subject-blue' },
      { name: '物理', shortCode: 'PHYS', level: 'HL', colorToken: 'subject-purple' },
      { name: '化学', shortCode: 'CHEM', level: 'HL', colorToken: 'subject-teal' },
      { name: '英语 A 语言与文学', shortCode: 'ENG', level: 'SL', colorToken: 'subject-amber' },
      { name: '经济学', shortCode: 'ECON', level: 'SL', colorToken: 'subject-green' },
      { name: '中文 B', shortCode: 'CHN', level: 'SL', colorToken: 'subject-rose' },
    ],
    taskTitles: ['完成微积分积分习题集', '起草物理 IA 实验方法部分', '阅读宏观经济政策案例'],
    subtaskTitles: ['复习课堂笔记', '核对最终计算结果'],
    examTitle: '数学 AA 模拟考试',
    examPaper: 'Paper 1（禁用计算器）',
    revisionTopics: ['向量与复数', '微分方程'],
    gradeTitle: '期中模拟评估',
    eeTitle: '专题论文 (EE) — 物理空气动力学',
    eeMilestones: ['确定研究问题', '完成初稿（3500 字）'],
    tokTitle: 'TOK 论文第 3 题',
    casTitle: '校园编程社团辅导',
    casReflection: '指导九年级同学调试基础算法。',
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
  ) {}

  seedSampleData(locale: SupportedLocale, resetExisting: boolean): void {
    if (resetExisting) {
      this.exportRepo.clearAllData();
    } else if (this.subjectRepo.list(true).length > 0) {
      return;
    }

    const strings = SEED_STRINGS[locale];
    const nowIso = this.clock.nowIso();
    const todayDate = this.clock.todayLocalDate();

    const createdSubjects = strings.subjects.map((s, idx) =>
      this.subjectRepo.upsert({
        id: this.ids.nextId(),
        name: s.name,
        shortCode: s.shortCode,
        level: s.level,
        colorToken: s.colorToken,
        room: `R-${201 + idx}`,
        sortOrder: idx,
        nowIso,
      }),
    );

    const [s0, s1, s2, s3, s4] = createdSubjects;
    if (s0 && s1 && s2 && s3 && s4) {
      this.timetableRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s0.id,
        weekType: 'BOTH',
        dayOfWeek: 1,
        periodIndex: 1,
        startTime: '08:30',
        endTime: '09:20',
        nowIso,
      });
      this.timetableRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s1.id,
        weekType: 'A',
        dayOfWeek: 1,
        periodIndex: 2,
        startTime: '09:30',
        endTime: '10:20',
        nowIso,
      });
      this.timetableRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s2.id,
        weekType: 'B',
        dayOfWeek: 1,
        periodIndex: 2,
        startTime: '09:30',
        endTime: '10:20',
        nowIso,
      });

      const task1 = this.taskRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s0.id,
        title: strings.taskTitles[0],
        dueAt: `${todayDate}T18:00:00.000Z`,
        priority: 'high',
        estimatedMinutes: 45,
        nowIso,
      });
      this.taskRepo.upsertSubtask({
        id: this.ids.nextId(),
        taskId: task1.id,
        title: strings.subtaskTitles[0],
        isCompleted: true,
        sortOrder: 0,
        nowIso,
      });
      this.taskRepo.upsertSubtask({
        id: this.ids.nextId(),
        taskId: task1.id,
        title: strings.subtaskTitles[1],
        isCompleted: false,
        sortOrder: 1,
        nowIso,
      });

      this.taskRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s1.id,
        title: strings.taskTitles[1],
        dueAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        priority: 'medium',
        estimatedMinutes: 60,
        nowIso,
      });

      this.taskRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s4.id,
        title: strings.taskTitles[2],
        dueAt: new Date(Date.now() + 4 * 86_400_000).toISOString(),
        priority: 'low',
        estimatedMinutes: 30,
        nowIso,
      });

      const exam = this.examRepo.upsert({
        id: this.ids.nextId(),
        subjectId: s0.id,
        title: strings.examTitle,
        paperName: strings.examPaper,
        examAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        durationMinutes: 90,
        location: 'Hall A',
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

      const sampleIb = [7, 6, 6, 6, 7, 6];
      createdSubjects.forEach((subj, i) => {
        this.gradeRepo.upsert({
          id: this.ids.nextId(),
          subjectId: subj.id,
          title: strings.gradeTitle,
          assessmentType: 'mock',
          ibGrade: sampleIb[i] ?? 6,
          isPredicted: true,
          recordedAt: nowIso,
          nowIso,
        });
      });

      const ee = this.ibRepo.upsertCoreItem({
        id: this.ids.nextId(),
        category: 'EE',
        subjectId: s1.id,
        title: strings.eeTitle,
        status: 'in_progress',
        targetDate: todayDate,
        nowIso,
      });
      this.ibRepo.upsertMilestone({
        id: this.ids.nextId(),
        ibCoreItemId: ee.id,
        title: strings.eeMilestones[0],
        isCompleted: true,
        sortOrder: 0,
        nowIso,
      });
      this.ibRepo.upsertMilestone({
        id: this.ids.nextId(),
        ibCoreItemId: ee.id,
        title: strings.eeMilestones[1],
        dueAt: new Date(Date.now() + 10 * 86_400_000).toISOString(),
        isCompleted: false,
        sortOrder: 1,
        nowIso,
      });

      this.ibRepo.upsertCoreItem({
        id: this.ids.nextId(),
        category: 'TOK',
        title: strings.tokTitle,
        status: 'in_progress',
        nowIso,
      });

      this.ibRepo.upsertCasLog({
        id: this.ids.nextId(),
        strand: 'service',
        title: strings.casTitle,
        activityDate: todayDate,
        hours: 2.5,
        reflection: strings.casReflection,
        nowIso,
      });
    }
  }
}
