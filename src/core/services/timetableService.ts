import type { TimetableSlotDto, WeekScheduleDto } from '../../shared/types/dto';
import { err, ok, type Result } from '../../shared/types/common';
import { computeWeekType, getWeekDates } from '../timetable/weekAbCalculator';
import type {
  Clock,
  IdGenerator,
  TimetableRepository,
  UpsertTimetableSlotData,
} from '../types/repositories';
import type { SettingsService } from './settingsService';

export class TimetableService {
  constructor(
    private readonly repo: TimetableRepository,
    private readonly settingsService: SettingsService,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  getWeek(dateIso: string): WeekScheduleDto {
    const settings = this.settingsService.getAll();
    const dateOnly = dateIso.slice(0, 10);
    const weekType = computeWeekType(
      dateOnly,
      settings.timetable.weekAbStartDate,
      settings.timetable.weekAbStartType,
    );
    const weekDates = getWeekDates(dateOnly, settings.general.firstDayOfWeek);
    const slots = this.repo.listForWeekType(weekType);
    return { dateIso: dateOnly, weekType, weekDates, slots };
  }

  upsertSlot(input: UpsertTimetableSlotData): Result<TimetableSlotDto> {
    if (input.endTime <= input.startTime) {
      return err('VALIDATION_ERROR', 'errors:timetable.invalidTimeRange');
    }
    const id = input.id ?? this.ids.nextId();
    const slot = this.repo.upsert({
      ...input,
      id,
      nowIso: this.clock.nowIso(),
    });
    return ok(slot);
  }

  deleteSlot(id: string): Result<void> {
    const existing = this.repo.findById(id);
    if (!existing) {
      return err('NOT_FOUND', 'errors:common.notFound');
    }
    this.repo.delete(id);
    return ok(undefined);
  }
}
