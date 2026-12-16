-- Multi-curriculum support: programs, academic years, terms, targets, program tracker items,
-- plus subject.program_id / scale_override_id / credit_weight and grades.category / term_id / credit_weight.

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY,
  preset_id TEXT,
  is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  name TEXT NOT NULL,
  json_definition TEXT NOT NULL DEFAULT '',
  is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
  stage_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_current INTEGER NOT NULL DEFAULT 1 CHECK (is_current IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS terms (
  id TEXT PRIMARY KEY,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS targets (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL UNIQUE REFERENCES subjects(id) ON DELETE CASCADE,
  scale_value TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS program_tracker_items (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  target_date TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'submitted', 'completed')),
  notes TEXT,
  milestones_json TEXT NOT NULL DEFAULT '[]',
  is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

ALTER TABLE subjects ADD COLUMN program_id TEXT REFERENCES programs(id) ON DELETE SET NULL;
ALTER TABLE subjects ADD COLUMN scale_override_id TEXT;
ALTER TABLE subjects ADD COLUMN credit_weight REAL NOT NULL DEFAULT 1;

ALTER TABLE grades ADD COLUMN category TEXT;
ALTER TABLE grades ADD COLUMN term_id TEXT REFERENCES terms(id) ON DELETE SET NULL;
ALTER TABLE grades ADD COLUMN credit_weight REAL;

CREATE INDEX IF NOT EXISTS idx_subjects_program ON subjects(program_id);
CREATE INDEX IF NOT EXISTS idx_grades_term ON grades(term_id);
CREATE INDEX IF NOT EXISTS idx_terms_program ON terms(program_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_tracker_program ON program_tracker_items(program_id);

-- Migrate existing IB installs safely: install 'ib-dp' and attach existing subjects to it.
INSERT OR IGNORE INTO programs (id, preset_id, is_custom, name, json_definition, is_enabled, stage_id, created_at, updated_at)
SELECT
  'ib-dp',
  'ib-dp',
  0,
  'IB Diploma Programme',
  '',
  1,
  'dp1',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE EXISTS (SELECT 1 FROM subjects)
   OR EXISTS (SELECT 1 FROM grades)
   OR EXISTS (SELECT 1 FROM ib_core_items)
   OR EXISTS (SELECT 1 FROM settings WHERE key = 'onboardingCompleted' AND value_json = 'true');

UPDATE subjects
SET program_id = 'ib-dp'
WHERE program_id IS NULL
  AND EXISTS (SELECT 1 FROM programs WHERE id = 'ib-dp');
