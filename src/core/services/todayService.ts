import type { SubjectDto, TodayDashboardDto } from '../../shared/types/dto';
import { computeWeekType, getIsoDayOfWeek } from '../timetable/weekAbCalculator';
import type {
  ExamRepository,
  IbCoreRepository,
  SubjectRepository,
  TaskRepository,
  TimetableRepository,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class TodayService {
  constructor(
    private readonly subjectRepo: SubjectRepository,
    private readonly timetableRepo: TimetableRepository,
    private readonly taskRepo: TaskRepository,
    private readonly examRepo: ExamRepository,
    private readonly ibRepo: IbCoreRepository,
    private readonly settingsService: SettingsService,
  ) {}

  getDashboard(dateIso: string): TodayDashboardDto {
    const dateOnly = dateIso.slice(0, 10);
    const settings = this.settingsService.getAll();
    const weekType = computeWeekType(
      dateOnly,
      settings.timetable.weekAbStartDate,
      settings.timetable.weekAbStartType,
    );
    const dayOfWeek = getIsoDayOfWeek(dateOnly);

    const subjects = this.subjectRepo.list(false);
    const subjectMap = new Map<string, SubjectDto>(subjects.map((s) => [s.id, s]));

    const todayClasses = this.timetableRepo
      .listForWeekType(weekType)
      .filter((slot) => slot.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .flatMap((slot) => {
        const subject = subjectMap.get(slot.subjectId);
        return subject ? [{ slot, subject }] : [];
      });

    const pendingTasks = this.taskRepo.list({ status: 'pending' });
    const startOfTodayMs = Date.parse(`${dateOnly}T00:00:00.000Z`);
    const endOfTodayMs = Date.parse(`${dateOnly}T23:59:59.999Z`);

    const overdueTasks = pendingTasks.filter((t) => {
      if (!t.dueAt) return false;
      const ms = Date.parse(t.dueAt);
      return !Number.isNaN(ms) && ms < startOfTodayMs;
    });

    const dueTodayTasks = pendingTasks.filter((t) => {
      if (!t.dueAt) return false;
      const ms = Date.parse(t.dueAt);
      return !Number.isNaN(ms) && ms >= startOfTodayMs && ms <= endOfTodayMs;
    });

    const upcomingExams = this.examRepo
      .list(false)
      .filter((e) => e.status === 'upcoming')
      .slice(0, 5);

    const coreItems = this.ibRepo.listCoreItems();
    const nearestMilestones = coreItems
      .flatMap((item) =>
        item.milestones
          .filter((m) => !m.isCompleted && m.dueAt !== null)
          .map((milestone) => ({ item, milestone })),
      )
      .sort((a, b) => (a.milestone.dueAt ?? '').localeCompare(b.milestone.dueAt ?? ''))
      .slice(0, 5);

    return {
      dateIso: dateOnly,
      weekType,
      todayClasses,
      overdueTasks,
      dueTodayTasks,
      upcomingExams,
      nearestMilestones,
    };
  }
}
