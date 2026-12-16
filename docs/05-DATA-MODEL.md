# 05 — Data Model & SQLite Schema

- **Purpose**: Specify the SQLite database schema, Entity-Relationship diagram, indexes, migration strategy, ID/timestamp rules, backup/restore format, and versioned JSON export schema.
- **Audience**: Core developers, main-process DB engineers, and QA engineers.
- **Prerequisites**: [02-REQUIREMENTS.md](02-REQUIREMENTS.md), [03-ARCHITECTURE.md](03-ARCHITECTURE.md)
- **Related Docs**: [06-IPC-API-CONTRACT.md](06-IPC-API-CONTRACT.md) · [08-SCHEDULER-NOTIFICATIONS.md](08-SCHEDULER-NOTIFICATIONS.md) · [10-SETTINGS-SPEC.md](10-SETTINGS-SPEC.md)

---

## 1. Database Engine & Pragmas

- **Engine**: SQLite via `better-sqlite3` stored at `app.getPath('userData')/study-planner.db`.
- **Required Pragmas on every connection**:
  - `PRAGMA journal_mode = WAL;`
  - `PRAGMA foreign_keys = ON;`
  - `PRAGMA busy_timeout = 5000;`
  - `PRAGMA synchronous = NORMAL;`

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
  subjects ||--o{ timetable_slots : "scheduled in"
  subjects ||--o{ tasks : "tagged with"
  subjects ||--o{ exams : "has"
  subjects ||--o{ grades : "scored in"
  subjects ||--o{ ib_core_items : "optional IA link"
  subjects ||--o{ focus_sessions : "optional focus"
  tasks ||--o{ subtasks : "contains"
  tasks ||--o{ focus_sessions : "optional focus"
  exams ||--o{ exam_revision_items : "has checklist"
  ib_core_items ||--o{ ib_milestones : "broken into"
  reminders ||--o{ notification_log : "logged in"

  subjects {
    TEXT id PK
    TEXT name
    TEXT short_code
    TEXT level
    TEXT color_token
  }
  tasks {
    TEXT id PK
    TEXT subject_id FK
    TEXT title
    TEXT due_at
    TEXT status
    TEXT priority
  }
  exams {
    TEXT id PK
    TEXT subject_id FK
    TEXT title
    TEXT exam_at
    TEXT status
  }
  grades {
    TEXT id PK
    TEXT subject_id FK
    TEXT assessment_type
    INTEGER ib_grade
    REAL score
    REAL max_score
    INTEGER is_predicted
  }
  ib_core_items {
    TEXT id PK
    TEXT category
    TEXT subject_id FK
    TEXT title
    TEXT status
  }
  cas_logs {
    TEXT id PK
    TEXT strand
    TEXT activity_date
    REAL hours
  }
  reminders {
    TEXT id PK
    TEXT entity_type
    TEXT entity_id
    TEXT trigger_at
    TEXT status
  }
  notification_log {
    TEXT id PK
    TEXT reminder_id FK
    TEXT dedupe_key UK
    TEXT sent_at
    TEXT delivery_status
  }
```

---

## 3. Schema Specification (`0001_initial.sql` + `0002_user_subjects.sql`)

> [!NOTE]
> `migrations/0002_user_subjects.sql` rebuilds `subjects` (making `short_code` optional max 6 chars, `level IN ('SL', 'HL', 'NONE')`, replacing `color_token` with hex `color`, adding `ib_group`, `counts_toward_total`, `is_sample`, migrating legacy `subject-*` tokens to hex) and adds `is_sample` to `timetable_slots`, `tasks`, `exams`, `grades`, `ib_core_items`, and `cas_logs` while preserving all foreign-key links (`foreign_key_check`).

```sql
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
  start_time TEXT NOT NULL, -- 'HH:mm' 24h local
  end_time TEXT NOT NULL,   -- 'HH:mm' 24h local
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
  due_at TEXT,              -- ISO-8601 UTC or NULL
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
  exam_at TEXT NOT NULL,    -- ISO-8601 UTC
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
  target_date TEXT,         -- ISO-8601 date 'YYYY-MM-DD'
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'submitted', 'completed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ib_milestones (
  id TEXT PRIMARY KEY,
  ib_core_item_id TEXT NOT NULL REFERENCES ib_core_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_at TEXT,              -- ISO-8601 UTC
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
  activity_date TEXT NOT NULL, -- 'YYYY-MM-DD'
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
  trigger_at TEXT NOT NULL, -- ISO-8601 UTC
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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_timetable_day ON timetable_slots(day_of_week, week_type);
CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_subject ON tasks(subject_id);
CREATE INDEX IF NOT EXISTS idx_exams_at ON exams(exam_at);
CREATE INDEX IF NOT EXISTS idx_grades_subject ON grades(subject_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_trigger ON reminders(status, trigger_at);
CREATE INDEX IF NOT EXISTS idx_cas_strand_date ON cas_logs(strand, activity_date);
```

---

## 4. ID, Timestamp, & Migration Rules

1. **IDs**: UUIDv4 strings (`crypto.randomUUID()`) generated in Node/Core.
2. **Timestamps**: Always stored as ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`). Calendar-only fields (`activity_date`, `target_date`, `week_ab_start_date`) are stored as `YYYY-MM-DD` local calendar strings; timetable slot times (`start_time`, `end_time`) are stored as `HH:mm` 24-hour local strings.
3. **Migrations**:
   - Numbered forward-only files in `migrations/` (`0001_initial.sql`, `0002_...sql`).
   - Executed sequentially inside a single SQLite transaction per migration.
   - Before running any migration on an existing DB, the migrator copies `study-planner.db` to `backups/pre-migration-v<N>-<timestamp>.db`.

---

## 5. Backup, Recovery, & JSON Export Schema

### Automatic SQLite Backups

- Triggered on app startup if the latest backup is > 24 hours old (uses SQLite `db.backup()` API so WAL state is consistent).
- Stored in `userData/backups/study-planner-YYYYMMDD-HHmmss.db`.
- Retention: keep newest `backup_retention_count` (default `7`), delete older ones.

### Corrupted-DB Recovery

- On startup, run `PRAGMA quick_check;`.
- If not `'ok'`, rename `study-planner.db` (and `-wal`/`-shm`) to `study-planner.corrupt-<timestamp>.db`, launch in **Recovery Mode**, and present the user with:
  1. Restore from most recent valid backup (verified with `quick_check`).
  2. Import from a JSON export file.
  3. Start fresh with an empty database (quarantined file preserved).

### Versioned JSON Export Format (`schemaVersion: 3`, backward-compatible with v1 & v2)

```json
{
  "schemaVersion": 3,
  "exportedAt": "2026-12-16T12:00:00.000Z",
  "appVersion": "1.0.0-rc.1",
  "data": {
    "settings": [],
    "programs": [],
    "academicYears": [],
    "terms": [],
    "subjects": [
      {
        "id": "...",
        "name": "...",
        "shortName": "...",
        "level": "SL | HL | NONE",
        "color": "#2563eb",
        "ibGroup": "1..6 | OTHER | NONE",
        "countsTowardTotal": true,
        "programId": "vn-thpt | ib-dp | ...",
        "scaleOverrideId": null,
        "creditWeight": 1,
        "teacher": null,
        "room": null,
        "sortOrder": 0,
        "isSample": false,
        "archivedAt": null
      }
    ],
    "targets": [],
    "programTrackerItems": [],
    "timetableSlots": [],
    "tasks": [],
    "subtasks": [],
    "exams": [],
    "examRevisionItems": [],
    "grades": [],
    "focusSessions": [],
    "ibCoreItems": [],
    "ibMilestones": [],
    "casLogs": [],
    "reminders": []
  }
}
```

Import validates the JSON payload with `zod` (`ExportBundleSchema`), transforms legacy `schemaVersion: 1` (`shortCode`/`colorToken`) subjects automatically, auto-creates the `ib-dp` program if importing an older v1/v2 IB-only bundle without `programs`, checks `schemaVersion <= CURRENT_EXPORT_SCHEMA_VERSION`, and replaces all tables inside a single SQLite transaction.

---

## 6. Multi-Curriculum Tables (`migrations/0003_multi_curriculum.sql`)

- **`programs`**: `id`, `preset_id`, `is_custom`, `name`, `json_definition`, `is_enabled`, `stage_id`, `created_at`, `updated_at`.
- **`academic_years`**: `id`, `program_id`, `label`, `start_date`, `end_date`, `is_current`, timestamps.
- **`terms`**: `id`, `academic_year_id`, `program_id`, `label`, `start_date`, `end_date`, `weight`, `sort_order`, timestamps.
- **`targets`**: `id`, `subject_id` (unique FK), `scale_value`, `note`, timestamps.
- **`program_tracker_items`**: `id`, `program_id`, `template_key`, `subject_id`, `title`, `target_date`, `status`, `notes`, `milestones_json`, `is_sample`, timestamps.
- **Altered columns**: `subjects` adds `program_id`, `scale_override_id`, `credit_weight`; `grades` adds `category`, `term_id`, `credit_weight`. Existing v1/v2 installs are migrated automatically into `ib-dp`.
