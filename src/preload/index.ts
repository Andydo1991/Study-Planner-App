import { contextBridge, ipcRenderer, webUtils } from 'electron';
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
    getMultiSummary: () => ipcRenderer.invoke(IPC_CHANNELS.GRADES_GET_MULTI_SUMMARY),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_UPSERT, input),
    delete: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_DELETE, input),
    setCoreBonus: (input) => ipcRenderer.invoke(IPC_CHANNELS.GRADES_SET_CORE_BONUS, input),
  },
  programs: {
    listPresets: () => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_LIST_PRESETS),
    listInstalled: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_LIST_INSTALLED, input),
    enable: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_ENABLE, input),
    disable: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DISABLE, input),
    setPrimary: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_SET_PRIMARY, input),
    setStage: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_SET_STAGE, input),
    duplicateAsCustom: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DUPLICATE_AS_CUSTOM, input),
    saveCustom: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_SAVE_CUSTOM, input),
    resetToPreset: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_RESET_TO_PRESET, input),
    deleteCustom: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DELETE_CUSTOM, input),
    exportCustomJson: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_EXPORT_CUSTOM_JSON, input),
    importCustomJson: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_IMPORT_CUSTOM_JSON, input),
    listTerms: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_LIST_TERMS, input),
    upsertTerm: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_UPSERT_TERM, input),
    deleteTerm: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DELETE_TERM, input),
    listTargets: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_LIST_TARGETS, input),
    upsertTarget: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_UPSERT_TARGET, input),
    deleteTarget: (input) => ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DELETE_TARGET, input),
    listTrackerItems: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_LIST_TRACKER_ITEMS, input),
    upsertTrackerItem: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_UPSERT_TRACKER_ITEM, input),
    deleteTrackerItem: (input) =>
      ipcRenderer.invoke(IPC_CHANNELS.PROGRAMS_DELETE_TRACKER_ITEM, input),
  },
  focus: {
    logSession: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_LOG_SESSION, input),
    listHistory: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_LIST_HISTORY, input),
    notifyComplete: (input) => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_NOTIFY_COMPLETE, input),
    startGuard: () => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_START_GUARD),
    stopGuard: () => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_STOP_GUARD),
    getGuardStatus: () => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_GET_GUARD_STATUS),
    listRunningApps: () => ipcRenderer.invoke(IPC_CHANNELS.FOCUS_LIST_RUNNING_APPS),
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
    exportJson: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA_EXPORT_JSON, input),
    importJson: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA_IMPORT_JSON, input),
    listBackups: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_LIST_BACKUPS),
    createBackup: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_CREATE_BACKUP),
    restoreBackup: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA_RESTORE_BACKUP, input),
    resetAll: (input) => ipcRenderer.invoke(IPC_CHANNELS.DATA_RESET_ALL, input),
    getPaths: () => ipcRenderer.invoke(IPC_CHANNELS.DATA_GET_PATHS),
  },
  log: {
    error: (input) => ipcRenderer.invoke(IPC_CHANNELS.LOG_ERROR, input),
  },
  library: {
    listContents: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_LIST_CONTENTS, input),
    createFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_CREATE_FOLDER, input),
    renameFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_RENAME_FOLDER, input),
    moveFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_MOVE_FOLDER, input),
    deleteFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_DELETE_FOLDER, input),
    importFiles: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_IMPORT_FILES, input),
    pickAndImportFiles: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_PICK_IMPORT_FILES, input),
    createDocument: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_CREATE_DOCUMENT, input),
    renameFile: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_RENAME_FILE, input),
    moveFile: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_MOVE_FILE, input),
    deleteFile: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_DELETE_FILE, input),
    readFile: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_READ_FILE, input),
    saveDocument: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_SAVE_DOCUMENT, input),
    openExternal: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_OPEN_EXTERNAL, input),
    revealInFolder: (input) => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_REVEAL_IN_FOLDER, input),
    openRootFolder: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_OPEN_ROOT_FOLDER),
    changeRootFolder: () => ipcRenderer.invoke(IPC_CHANNELS.LIBRARY_CHANGE_ROOT_FOLDER),
    getPathForFile: (file: File): string => {
      try {
        return webUtils.getPathForFile(file) || '';
      } catch {
        return '';
      }
    },
  },
  updates: {
    getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_GET_STATUS),
    check: (input) => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_CHECK, input),
    download: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_DOWNLOAD),
    cancelDownload: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_CANCEL_DOWNLOAD),
    install: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_INSTALL),
    openReleasePage: (input) => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_OPEN_RELEASE_PAGE, input),
    revealDownloaded: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATES_REVEAL_DOWNLOADED),
  },
  events: {
    onNavigate: (cb) => subscribe(IPC_CHANNELS.EVENT_NAVIGATE, cb),
    onOpenQuickAdd: (cb) => subscribe(IPC_CHANNELS.EVENT_OPEN_QUICK_ADD, cb),
    onDataChanged: (cb) => subscribe(IPC_CHANNELS.EVENT_DATA_CHANGED, cb),
    onLocaleChanged: (cb) => subscribe(IPC_CHANNELS.EVENT_LOCALE_CHANGED, cb),
    onFocusGuardStatus: (cb) => subscribe(IPC_CHANNELS.EVENT_FOCUS_GUARD_STATUS, cb),
    onUpdateStatus: (cb) => subscribe(IPC_CHANNELS.EVENT_UPDATE_STATUS, cb),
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
