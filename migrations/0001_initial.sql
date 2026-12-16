CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_code TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('SL', 'HL')),
  color_token TEXT NOT NULL DEFAULT 'subject-blue',
  teacher TEXT,
  room TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS timetable_slots (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  week_type TEXT NOT NULL CHECK (week_type IN ('A', 'B', 'BOTH')),
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  period_index INTEGER NOT NULL CHECK (period_index >= 1),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  room_override TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  estimated_minutes INTEGER CHECK (estimated_minutes IS NULL OR estimated_minutes > 0),
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'exam_prep', 'ib_milestone')),
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subtasks (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  paper_name TEXT,
  exam_at TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 90 CHECK (duration_minutes > 0),
  location TEXT,
  syllabus_notes TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_revision_items (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grades (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('ia', 'test', 'mock', 'predicted', 'other')),
  score REAL,
  max_score REAL CHECK (max_score IS NULL OR max_score > 0),
  ib_grade INTEGER CHECK (ib_grade IS NULL OR (ib_grade BETWEEN 1 AND 7)),
  weight REAL NOT NULL DEFAULT 1.0 CHECK (weight >= 0),
  is_predicted INTEGER NOT NULL DEFAULT 0 CHECK (is_predicted IN (0, 1)),
  recorded_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ib_core_items (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('IA', 'EE', 'TOK', 'CAS')),
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  target_date TEXT,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'submitted', 'completed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ib_milestones (
  id TEXT PRIMARY KEY,
  ib_core_item_id TEXT NOT NULL REFERENCES ib_core_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_at TEXT,
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  completed_at TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cas_logs (
  id TEXT PRIMARY KEY,
  strand TEXT NOT NULL CHECK (strand IN ('creativity', 'activity', 'service')),
  title TEXT NOT NULL,
  activity_date TEXT NOT NULL,
  hours REAL NOT NULL CHECK (hours > 0),
  reflection TEXT,
  supervisor_name TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  mode TEXT NOT NULL CHECK (mode IN ('work', 'short_break', 'long_break')),
  planned_minutes INTEGER NOT NULL CHECK (planned_minutes > 0),
  actual_minutes INTEGER NOT NULL CHECK (actual_minutes >= 0),
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('completed', 'cancelled')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('task', 'exam', 'timetable_slot', 'ib_milestone', 'daily_summary', 'focus_session')),
  entity_id TEXT NOT NULL,
  trigger_at TEXT NOT NULL,
  title_key TEXT NOT NULL,
  body_params_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'snoozed', 'dismissed', 'cancelled')),
  snoozed_until TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notification_log (
  id TEXT PRIMARY KEY,
  reminder_id TEXT REFERENCES reminders(id) ON DELETE SET NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  notification_type TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('sent', 'suppressed_quiet_hours', 'failed')),
  action_taken TEXT NOT NULL DEFAULT 'none' CHECK (action_taken IN ('none', 'clicked', 'snoozed', 'marked_done'))
);

CREATE INDEX IF NOT EXISTS idx_timetable_day ON timetable_slots(day_of_week, week_type);
CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_subject ON tasks(subject_id);
CREATE INDEX IF NOT EXISTS idx_exams_at ON exams(exam_at);
CREATE INDEX IF NOT EXISTS idx_grades_subject ON grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_trigger ON reminders(status, trigger_at);
CREATE INDEX IF NOT EXISTS idx_cas_strand_date ON cas_logs(strand, activity_date);
