-- pragma:disable-fk
-- Rebuild subjects table for fully user-defined subjects (level NONE, optional short_code, hex color, ib_group, counts_toward_total, is_sample)
CREATE TABLE subjects_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_code TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT 'NONE' CHECK (level IN ('SL', 'HL', 'NONE')),
  color TEXT NOT NULL DEFAULT '#2563eb',
  ib_group TEXT NOT NULL DEFAULT 'NONE' CHECK (ib_group IN ('1', '2', '3', '4', '5', '6', 'OTHER', 'NONE')),
  counts_toward_total INTEGER NOT NULL DEFAULT 1 CHECK (counts_toward_total IN (0, 1)),
  teacher TEXT,
  room TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1)),
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT INTO subjects_new (
  id, name, short_code, level, color, ib_group, counts_toward_total, teacher, room, sort_order, is_sample, archived_at, created_at, updated_at
)
SELECT
  id,
  name,
  substr(short_code, 1, 6),
  CASE WHEN level IN ('SL', 'HL') THEN level ELSE 'NONE' END,
  CASE color_token
    WHEN 'subject-blue' THEN '#2563eb'
    WHEN 'subject-green' THEN '#16a34a'
    WHEN 'subject-purple' THEN '#7c3aed'
    WHEN 'subject-amber' THEN '#d97706'
    WHEN 'subject-rose' THEN '#e11d48'
    WHEN 'subject-teal' THEN '#0d9488'
    ELSE CASE WHEN color_token LIKE '#%' THEN color_token ELSE '#2563eb' END
  END,
  'NONE',
  1,
  teacher,
  room,
  sort_order,
  0,
  archived_at,
  created_at,
  updated_at
FROM subjects;

DROP TABLE subjects;
ALTER TABLE subjects_new RENAME TO subjects;

CREATE INDEX IF NOT EXISTS idx_subjects_archived_sort ON subjects(archived_at, sort_order);

-- Tag sample rows so sample data can be removed cleanly without touching user data
ALTER TABLE timetable_slots ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
ALTER TABLE tasks ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
ALTER TABLE exams ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
ALTER TABLE grades ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
ALTER TABLE ib_core_items ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
ALTER TABLE cas_logs ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0 CHECK (is_sample IN (0, 1));
