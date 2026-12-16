export const IPC_CHANNELS = {
  APP_GET_BOOTSTRAP: 'app:getBootstrap',
  APP_COMPLETE_ONBOARDING: 'app:completeOnboarding',
  APP_LOAD_SEED_DATA: 'app:loadSeedData',
  APP_REMOVE_SAMPLE_DATA: 'app:removeSampleData',
  APP_HAS_SAMPLE_DATA: 'app:hasSampleData',
  APP_RECOVER_DB: 'app:recoverDb',

  SUBJECTS_LIST: 'subjects:list',
  SUBJECTS_UPSERT: 'subjects:upsert',
  SUBJECTS_ARCHIVE: 'subjects:archive',
  SUBJECTS_REORDER: 'subjects:reorder',
  SUBJECTS_GET_LINKED_COUNTS: 'subjects:getLinkedCounts',
  SUBJECTS_DELETE_PERMANENT: 'subjects:deletePermanent',

  TIMETABLE_GET_WEEK: 'timetable:getWeek',
  TIMETABLE_UPSERT_SLOT: 'timetable:upsertSlot',
  TIMETABLE_DELETE_SLOT: 'timetable:deleteSlot',

  TASKS_LIST: 'tasks:list',
  TASKS_UPSERT: 'tasks:upsert',
  TASKS_TOGGLE_STATUS: 'tasks:toggleStatus',
  TASKS_DELETE: 'tasks:delete',
  TASKS_UPSERT_SUBTASK: 'tasks:upsertSubtask',
  TASKS_DELETE_SUBTASK: 'tasks:deleteSubtask',

  EXAMS_LIST: 'exams:list',
  EXAMS_UPSERT: 'exams:upsert',
  EXAMS_DELETE: 'exams:delete',
  EXAMS_UPSERT_REVISION_ITEM: 'exams:upsertRevisionItem',
  EXAMS_DELETE_REVISION_ITEM: 'exams:deleteRevisionItem',

  GRADES_GET_SUMMARY: 'grades:getSummary',
  GRADES_UPSERT: 'grades:upsert',
  GRADES_DELETE: 'grades:delete',
  GRADES_SET_CORE_BONUS: 'grades:setCoreBonus',

  FOCUS_LOG_SESSION: 'focus:logSession',
  FOCUS_LIST_HISTORY: 'focus:listHistory',
  FOCUS_NOTIFY_COMPLETE: 'focus:notifyComplete',

  IB_LIST_CORE_ITEMS: 'ib:listCoreItems',
  IB_UPSERT_CORE_ITEM: 'ib:upsertCoreItem',
  IB_UPSERT_MILESTONE: 'ib:upsertMilestone',
  IB_LIST_CAS_LOGS: 'ib:listCasLogs',
  IB_UPSERT_CAS_LOG: 'ib:upsertCasLog',
  IB_DELETE_CAS_LOG: 'ib:deleteCasLog',

  TODAY_GET_DASHBOARD: 'today:getDashboard',
  SEARCH_QUERY: 'search:query',

  NOTIFICATIONS_SEND_TEST: 'notifications:sendTest',
  NOTIFICATIONS_GET_STATUS: 'notifications:getStatus',

  SETTINGS_GET_ALL: 'settings:getAll',
  SETTINGS_UPDATE: 'settings:update',

  DATA_EXPORT_JSON: 'data:exportJson',
  DATA_IMPORT_JSON: 'data:importJson',
  DATA_LIST_BACKUPS: 'data:listBackups',
  DATA_CREATE_BACKUP: 'data:createBackup',
  DATA_RESTORE_BACKUP: 'data:restoreBackup',
  DATA_GET_PATHS: 'data:getPaths',

  LOG_ERROR: 'log:error',

  EVENT_NAVIGATE: 'event:navigate',
  EVENT_OPEN_QUICK_ADD: 'event:openQuickAdd',
  EVENT_DATA_CHANGED: 'event:dataChanged',
  EVENT_LOCALE_CHANGED: 'event:localeChanged',
} as const;
