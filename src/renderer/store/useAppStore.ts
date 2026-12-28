import { create } from 'zustand';
import type { BootstrapState } from '../../shared/types/api';
import type { AppSettings } from '../../shared/types/dto';
import type { UpdateStatusDto } from '../../shared/types/updates';
import type { NavRoute } from '../app/RouterShell';

export interface ToastMessage {
  message: string;
  tone: 'info' | 'success' | 'danger';
}

interface AppStoreState {
  bootstrap: BootstrapState | null;
  settings: AppSettings | null;
  updateStatus: UpdateStatusDto | null;
  activeRoute: NavRoute;
  settingsTab: string;
  wizardOpen: boolean;
  searchOpen: boolean;
  quickAddOpen: boolean;
  dataRevision: number;
  toast: ToastMessage | null;
  setBootstrap: (b: BootstrapState) => void;
  setSettings: (s: AppSettings) => void;
  setUpdateStatus: (status: UpdateStatusDto | null) => void;
  setActiveRoute: (r: NavRoute) => void;
  setSettingsTab: (tab: string) => void;
  setWizardOpen: (open: boolean) => void;
  openSubjectsSettings: () => void;
  openUpdatesSettings: () => void;
  setSearchOpen: (open: boolean) => void;
  setQuickAddOpen: (open: boolean) => void;
  bumpDataRevision: () => void;
  showToast: (message: string, tone?: 'info' | 'success' | 'danger') => void;
  dismissToast: () => void;
}

export const useAppStore = create<AppStoreState>((set) => ({
  bootstrap: null,
  settings: null,
  updateStatus: null,
  activeRoute: 'today',
  settingsTab: 'general',
  wizardOpen: false,
  searchOpen: false,
  quickAddOpen: false,
  dataRevision: 0,
  toast: null,
  setBootstrap: (bootstrap) =>
    set((state) => ({
      bootstrap,
      settings: bootstrap.settings,
      activeRoute:
        state.bootstrap === null
          ? (bootstrap.settings.general?.defaultScreen ?? 'today')
          : state.activeRoute,
    })),
  setSettings: (settings) => set({ settings }),
  setUpdateStatus: (updateStatus) => set({ updateStatus }),
  setActiveRoute: (activeRoute) => set({ activeRoute }),
  setSettingsTab: (settingsTab) => set({ settingsTab }),
  setWizardOpen: (wizardOpen) => set({ wizardOpen }),
  openSubjectsSettings: () => set({ activeRoute: 'settings', settingsTab: 'subjects' }),
  openUpdatesSettings: () => set({ activeRoute: 'settings', settingsTab: 'about' }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setQuickAddOpen: (quickAddOpen) => set({ quickAddOpen }),
  bumpDataRevision: () => set((s) => ({ dataRevision: s.dataRevision + 1 })),
  showToast: (message, tone = 'info') => set({ toast: { message, tone } }),
  dismissToast: () => set({ toast: null }),
}));
