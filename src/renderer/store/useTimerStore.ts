import { create } from 'zustand';
import type { FocusGuardStatusDto, FocusMode } from '../../shared/types/dto';

interface TimerState {
  mode: FocusMode;
  running: boolean;
  plannedMinutes: number;
  remainingSeconds: number;
  startedAtIso: string | null;
  targetEndMs: number | null;
  taskId: string | null;
  subjectId: string | null;
  completedWorkCount: number;
  guardStatus: FocusGuardStatusDto | null;
  setMode: (mode: FocusMode, minutes: number) => void;
  setLink: (taskId: string | null, subjectId: string | null) => void;
  setGuardStatus: (status: FocusGuardStatusDto | null) => void;
  start: () => void;
  pause: () => void;
  reset: (minutes: number) => void;
  syncTick: (
    focusConfig: {
      workMinutes: number;
      shortBreakMinutes: number;
      longBreakMinutes: number;
      longBreakInterval: number;
      autoStartNext: boolean;
    },
    onFinished: (payload: {
      mode: FocusMode;
      plannedMinutes: number;
      actualMinutes: number;
      startedAtIso: string;
      endedAtIso: string;
    }) => void,
  ) => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  mode: 'work',
  running: false,
  plannedMinutes: 25,
  remainingSeconds: 25 * 60,
  startedAtIso: null,
  targetEndMs: null,
  taskId: null,
  subjectId: null,
  completedWorkCount: 0,
  guardStatus: null,

  setMode: (mode, minutes) =>
    set({
      mode,
      running: false,
      plannedMinutes: minutes,
      remainingSeconds: minutes * 60,
      startedAtIso: null,
      targetEndMs: null,
    }),

  setLink: (taskId, subjectId) => set({ taskId, subjectId }),

  setGuardStatus: (guardStatus) => set({ guardStatus }),

  start: () => {
    const state = get();
    if (state.running) return;
    const nowMs = Date.now();
    set({
      running: true,
      startedAtIso: state.startedAtIso ?? new Date(nowMs).toISOString(),
      targetEndMs: nowMs + state.remainingSeconds * 1000,
    });
  },

  pause: () => {
    const state = get();
    if (!state.running || !state.targetEndMs) return;
    const remainingSeconds = Math.max(0, Math.ceil((state.targetEndMs - Date.now()) / 1000));
    set({ running: false, remainingSeconds, targetEndMs: null });
  },

  reset: (minutes) =>
    set({
      running: false,
      plannedMinutes: minutes,
      remainingSeconds: minutes * 60,
      startedAtIso: null,
      targetEndMs: null,
    }),

  syncTick: (cfg, onFinished) => {
    const state = get();
    if (!state.running || !state.targetEndMs) return;
    const left = Math.max(0, Math.ceil((state.targetEndMs - Date.now()) / 1000));
    if (left > 0) {
      if (left !== state.remainingSeconds) {
        set({ remainingSeconds: left });
      }
      return;
    }

    const endedAtIso = new Date().toISOString();
    const startedAtIso = state.startedAtIso ?? endedAtIso;
    const finishedMode = state.mode;
    const plannedMinutes = state.plannedMinutes;

    const nextWorkCount =
      finishedMode === 'work' ? state.completedWorkCount + 1 : state.completedWorkCount;
    let nextMode: FocusMode = 'work';
    let nextMinutes = cfg.workMinutes;
    if (finishedMode === 'work') {
      const isLong = nextWorkCount % cfg.longBreakInterval === 0;
      nextMode = isLong ? 'long_break' : 'short_break';
      nextMinutes = isLong ? cfg.longBreakMinutes : cfg.shortBreakMinutes;
    }

    set({
      mode: nextMode,
      plannedMinutes: nextMinutes,
      remainingSeconds: nextMinutes * 60,
      completedWorkCount: nextWorkCount,
      running: cfg.autoStartNext,
      startedAtIso: cfg.autoStartNext ? endedAtIso : null,
      targetEndMs: cfg.autoStartNext ? Date.now() + nextMinutes * 60 * 1000 : null,
    });

    onFinished({
      mode: finishedMode,
      plannedMinutes,
      actualMinutes: plannedMinutes,
      startedAtIso,
      endedAtIso,
    });
  },
}));
