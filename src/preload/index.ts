import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants/ipcChannels';
import type { StudyPlannerAPI } from '../shared/types/api';

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T): void => {
    cb(payload);
  };
  ipcRenderer.on(channel, listener);
  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

const api: StudyPlannerAPI = {
  app: {
    getBootstrap: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_BOOTSTRAP),
    completeOnboarding: (input) => ipcRenderer.invoke(IPC_CHANNELS.APP_COMPLETE_ONBOARDING, input),
    loadSeedData: (input) => ipcRenderer.invoke(IPC_CHANNELS.APP_LOAD_SEED_DATA, input),
    removeSampleData: () => ipcRenderer.invoke(IPC_CHANNELS.APP_REMOVE_SAMPLE_DATA),
    hasSampleData: () => ipcRenderer.invoke(IPC_CHANNELS.APP_HAS_SAMPLE_DATA),
    recoverDb: (input) => ipcRenderer.invoke(IPC_CHANNELS.APP_RECOVER_DB, input),
  },
  subjects: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_LIST, input),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_UPSERT, input),
    archive: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_ARCHIVE, input),
    reorder: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_REORDER, input),
    getLinkedCounts: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_GET_LINKED_COUNTS, input),
    deletePermanent: (input) => ipcRenderer.invoke(IPC_CHANNELS.SUBJECTS_DELETE_PERMANENT, input),
  },
  timetable: {
    getWeek: (input) => ipcRenderer.invoke(IPC_CHANNELS.TIMETABLE_GET_WEEK, input),
    upsertSlot: (input) => ipcRenderer.invoke(IPC_CHANNELS.TIMETABLE_UPSERT_SLOT, input),
    deleteSlot: (input) => ipcRenderer.invoke(IPC_CHANNELS.TIMETABLE_DELETE_SLOT, input),
  },
  tasks: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_LIST, input),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_UPSERT, input),
    toggleStatus: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_TOGGLE_STATUS, input),
    delete: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_DELETE, input),
    upsertSubtask: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_UPSERT_SUBTASK, input),
    deleteSubtask: (input) => ipcRenderer.invoke(IPC_CHANNELS.TASKS_DELETE_SUBTASK, input),
  },
  exams: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.EXAMS_LIST, input),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.EXAMS_UPSERT, input),
    delete: (input) => ipcRenderer.invoke(IPC_CHANNELS.EXAMS_DELETE, input),
    upsertRevisionItem: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.EXAMS_UPSERT_REVISION_ITEM, input),
    deleteRevisionItem: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.EXAMS_DELETE_REVISION_ITEM, input),
  },
  grades: {
    getSummary: () => ipcRenderer.invoke(IPC_CHANNELS.GRADES_GET_SUMMARY),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_UPSERT, input),
    delete: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_DELETE, input),
    setCoreBonus: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_SET_CORE_BONUS, input),
  },
  focus: {
    logSession: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_LOG_SESSION, input),
    listHistory: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_LIST_HISTORY, input),
    notifyComplete: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_NOTIFY_COMPLETE, input),
  },
  ib: {
    listCoreItems: (input) => ipcRenderer.invoke(IPC_CHANNELS.IB_LIST_CORE_ITEMS, input),
    upsertCoreItem: (input) => ipcRenderer.invoke(IPC_CHANNELS.IB_UPSERT_CORE_ITEM, input),
    upsertMilestone: (input) => ipcRenderer.invoke(IPC_CHANNELS.IB_UPSERT_MILESTONE, input),
    listCasLogs: () => ipcRenderer.invoke(IPC_CHANNELS.IB_LIST_CAS_LOGS),
    upsertCasLog: (input) => ipcRenderer.invoke(IPC_CHANNELS.IB_UPSERT_CAS_LOG, input),
    deleteCasLog: (input) => ipcRenderer.invoke(IPC_CHANNELS.IB_DELETE_CAS_LOG, input),
  },
  today: {
    getDashboard: (input) => ipcRenderer.invoke(IPC_CHANNELS.TODAY_GET_DASHBOARD, input),
  },
  search: {
    query: (input) => ipcRenderer.invoke(IPC_CHANNELS.SEARCH_QUERY, input),
  },
  notifications: {
    sendTest: () => ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_SEND_TEST),
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.NOTIFICATIONS_GET_STATUS),
  },
  settings: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_ALL),
    update: (input) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, input),
  },
  data: {
    exportJson: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_EXPORT_JSON),
    importJson: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_IMPORT_JSON),
    listBackups: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_LIST_BACKUPS),
    createBackup: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_CREATE_BACKUP),
    restoreBackup: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA_RESTORE_BACKUP, input),
    getPaths: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_GET_PATHS),
  },
  log: {
    error: (input) => ipcRenderer.invoke(IPC_CHANNELS.LOG_ERROR, input),
  },
  events: {
    onNavigate: (cb) => subscribe(IPC_CHANNELS.EVENT_NAVIGATE, cb),
    onOpenQuickAdd: (cb) => subscribe(IPC_CHANNELS.EVENT_OPEN_QUICK_ADD, cb),
    onDataChanged: (cb) => subscribe(IPC_CHANNELS.EVENT_DATA_CHANGED, cb),
    onLocaleChanged: (cb) => subscribe(IPC_CHANNELS.EVENT_LOCALE_CHANGED, cb),
  },
};

function readBootArg(prefix: string, fallback: string): string {
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const bootInfo = {
  theme: readBootArg('--boot-theme=', 'system'),
  lang: readBootArg('--boot-lang=', 'en'),
  splash: readBootArg('--boot-splash=', '1') === '1',
  version: readBootArg('--boot-version=', '1.0.0'),
} as const;

contextBridge.exposeInMainWorld('boot', bootInfo);
contextBridge.exposeInMainWorld('studyPlanner', api);
