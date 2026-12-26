-- Study Drive / Library folders and managed files

CREATE TABLE IF NOT EXISTS library_folders (
  id TEXT PRIMARY KEY,
  subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
  parent_id TEXT REFERENCES library_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_system_root INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_library_folders_parent ON library_folders(parent_id, name);
CREATE INDEX IF NOT EXISTS idx_library_folders_subject ON library_folders(subject_id);

CREATE TABLE IF NOT EXISTS library_files (
  id TEXT PRIMARY KEY,
  folder_id TEXT NOT NULL REFERENCES library_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ext TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  storage_rel_path TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_library_files_folder ON library_files(folder_id, name);
CREATE INDEX IF NOT EXISTS idx_library_files_name ON library_files(name);
