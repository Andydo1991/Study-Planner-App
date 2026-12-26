import type Database from 'better-sqlite3';
import { classifyFileExt } from '../../core/library/fileKind';
import type { SubjectDto } from '../../shared/types/dto';
import type { LibraryFileDto, LibraryFolderDto } from '../../shared/types/library';

interface FolderRow {
  id: string;
  subject_id: string | null;
  parent_id: string | null;
  name: string;
  is_system_root: number;
  created_at: string;
  updated_at: string;
}

interface FileRow {
  id: string;
  folder_id: string;
  name: string;
  ext: string;
  mime_type: string;
  size_bytes: number;
  storage_rel_path: string;
  created_at: string;
  updated_at: string;
}

function mapFolder(row: FolderRow): LibraryFolderDto {
  return {
    id: row.id,
    subjectId: row.subject_id,
    parentId: row.parent_id,
    name: row.name,
    isSystemRoot: row.is_system_root === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFile(row: FileRow): LibraryFileDto {
  const cls = classifyFileExt(row.name);
  return {
    id: row.id,
    folderId: row.folder_id,
    name: row.name,
    ext: row.ext || cls.ext,
    kind: cls.kind,
    mimeType: row.mime_type || cls.mimeType,
    sizeBytes: row.size_bytes,
    storageRelPath: row.storage_rel_path,
    editableInApp: cls.editableInApp,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface LibraryRepository {
  ensureRootFolders(subjects: SubjectDto[], generalName: string, nowIso: string): void;
  listAllFolders(): LibraryFolderDto[];
  getFolder(id: string): LibraryFolderDto | null;
  listChildFolders(parentId: string | null): LibraryFolderDto[];
  createFolder(input: {
    id: string;
    subjectId: string | null;
    parentId: string | null;
    name: string;
    isSystemRoot: boolean;
    nowIso: string;
  }): LibraryFolderDto;
  renameFolder(id: string, name: string, nowIso: string): LibraryFolderDto | null;
  moveFolder(id: string, targetParentId: string | null, nowIso: string): LibraryFolderDto | null;
  deleteFolderTree(id: string): { deletedStorageRelPaths: string[] };
  listFilesInFolder(folderId: string): LibraryFileDto[];
  searchFolders(query: string): LibraryFolderDto[];
  searchFiles(query: string): LibraryFileDto[];
  getFile(id: string): LibraryFileDto | null;
  insertFile(input: {
    id: string;
    folderId: string;
    name: string;
    ext: string;
    mimeType: string;
    sizeBytes: number;
    storageRelPath: string;
    nowIso: string;
  }): LibraryFileDto;
  renameFile(id: string, name: string, ext: string, mimeType: string, nowIso: string): LibraryFileDto | null;
  moveFile(id: string, targetFolderId: string, nowIso: string): LibraryFileDto | null;
  updateFileSizeAndTime(id: string, sizeBytes: number, nowIso: string): LibraryFileDto | null;
  deleteFile(id: string): LibraryFileDto | null;
}

export function createLibraryRepo(db: Database.Database): LibraryRepository {
  return {
    ensureRootFolders(subjects, generalName, nowIso) {
      db.transaction(() => {
        const gen = db.prepare('SELECT id, name FROM library_folders WHERE id = ?').get('root-general') as
          | { id: string; name: string }
          | undefined;
        if (!gen) {
          db.prepare(
            `INSERT INTO library_folders (id, subject_id, parent_id, name, is_system_root, created_at, updated_at)
             VALUES (?, NULL, NULL, ?, 1, ?, ?)`,
          ).run('root-general', generalName, nowIso, nowIso);
        } else if (gen.name !== generalName) {
          db.prepare('UPDATE library_folders SET name = ?, updated_at = ? WHERE id = ?').run(
            generalName,
            nowIso,
            'root-general',
          );
        }

        for (const s of subjects) {
          const bySubj = db
            .prepare('SELECT id, name FROM library_folders WHERE subject_id = ? AND parent_id IS NULL')
            .get(s.id) as { id: string; name: string } | undefined;
          if (!bySubj) {
            const rootId = `root-subj-${s.id}`;
            const existsById = db.prepare('SELECT id FROM library_folders WHERE id = ?').get(rootId) as
              | { id: string }
              | undefined;
            if (!existsById) {
              db.prepare(
                `INSERT INTO library_folders (id, subject_id, parent_id, name, is_system_root, created_at, updated_at)
                 VALUES (?, ?, NULL, ?, 1, ?, ?)`,
              ).run(rootId, s.id, s.name, nowIso, nowIso);
            } else {
              db.prepare(
                'UPDATE library_folders SET subject_id = ?, name = ?, updated_at = ? WHERE id = ?',
              ).run(s.id, s.name, nowIso, rootId);
            }
          } else if (bySubj.name !== s.name) {
            db.prepare('UPDATE library_folders SET name = ?, updated_at = ? WHERE id = ?').run(
              s.name,
              nowIso,
              bySubj.id,
            );
          }
        }
      })();
    },

    listAllFolders() {
      const rows = db
        .prepare(
          'SELECT * FROM library_folders ORDER BY is_system_root DESC, CASE WHEN id = ? THEN 0 ELSE 1 END, name COLLATE NOCASE ASC',
        )
        .all('root-general') as FolderRow[];
      return rows.map(mapFolder);
    },

    getFolder(id) {
      const row = db.prepare('SELECT * FROM library_folders WHERE id = ?').get(id) as
        | FolderRow
        | undefined;
      return row ? mapFolder(row) : null;
    },

    listChildFolders(parentId) {
      const rows =
        parentId === null
          ? (db
              .prepare(
                'SELECT * FROM library_folders WHERE parent_id IS NULL ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END, is_system_root DESC, name COLLATE NOCASE ASC',
              )
              .all('root-general') as FolderRow[])
          : (db
              .prepare(
                'SELECT * FROM library_folders WHERE parent_id = ? ORDER BY name COLLATE NOCASE ASC',
              )
              .all(parentId) as FolderRow[]);
      return rows.map(mapFolder);
    },

    createFolder(input) {
      db.prepare(
        `INSERT INTO library_folders (id, subject_id, parent_id, name, is_system_root, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        input.id,
        input.subjectId,
        input.parentId,
        input.name,
        input.isSystemRoot ? 1 : 0,
        input.nowIso,
        input.nowIso,
      );
      return this.getFolder(input.id)!;
    },

    renameFolder(id, name, nowIso) {
      const info = db
        .prepare('UPDATE library_folders SET name = ?, updated_at = ? WHERE id = ?')
        .run(name, nowIso, id);
      if (info.changes === 0) return null;
      return this.getFolder(id);
    },

    moveFolder(id, targetParentId, nowIso) {
      const info = db
        .prepare('UPDATE library_folders SET parent_id = ?, updated_at = ? WHERE id = ?')
        .run(targetParentId, nowIso, id);
      if (info.changes === 0) return null;
      return this.getFolder(id);
    },

    deleteFolderTree(id) {
      const all = this.listAllFolders();
      const childrenByParent = new Map<string, string[]>();
      for (const f of all) {
        if (!f.parentId) continue;
        const list = childrenByParent.get(f.parentId) ?? [];
        list.push(f.id);
        childrenByParent.set(f.parentId, list);
      }
      const folderIds: string[] = [];
      const queue = [id];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        folderIds.push(cur);
        for (const ch of childrenByParent.get(cur) ?? []) {
          queue.push(ch);
        }
      }
      const placeholders = folderIds.map(() => '?').join(',');
      const fileRows = db
        .prepare(`SELECT storage_rel_path FROM library_files WHERE folder_id IN (${placeholders})`)
        .all(...folderIds) as Array<{ storage_rel_path: string }>;
      db.prepare('DELETE FROM library_folders WHERE id = ?').run(id);
      return { deletedStorageRelPaths: fileRows.map((r) => r.storage_rel_path) };
    },

    listFilesInFolder(folderId) {
      const rows = db
        .prepare('SELECT * FROM library_files WHERE folder_id = ? ORDER BY name COLLATE NOCASE ASC')
        .all(folderId) as FileRow[];
      return rows.map(mapFile);
    },

    searchFolders(query) {
      const pattern = `%${query.trim()}%`;
      const rows = db
        .prepare(
          'SELECT * FROM library_folders WHERE name LIKE ? COLLATE NOCASE ORDER BY name COLLATE NOCASE ASC LIMIT 100',
        )
        .all(pattern) as FolderRow[];
      return rows.map(mapFolder);
    },

    searchFiles(query) {
      const pattern = `%${query.trim()}%`;
      const rows = db
        .prepare(
          'SELECT * FROM library_files WHERE name LIKE ? COLLATE NOCASE ORDER BY updated_at DESC LIMIT 200',
        )
        .all(pattern) as FileRow[];
      return rows.map(mapFile);
    },

    getFile(id) {
      const row = db.prepare('SELECT * FROM library_files WHERE id = ?').get(id) as FileRow | undefined;
      return row ? mapFile(row) : null;
    },

    insertFile(input) {
      db.prepare(
        `INSERT INTO library_files (id, folder_id, name, ext, mime_type, size_bytes, storage_rel_path, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        input.id,
        input.folderId,
        input.name,
        input.ext,
        input.mimeType,
        input.sizeBytes,
        input.storageRelPath,
        input.nowIso,
        input.nowIso,
      );
      return this.getFile(input.id)!;
    },

    renameFile(id, name, ext, mimeType, nowIso) {
      const info = db
        .prepare(
          'UPDATE library_files SET name = ?, ext = ?, mime_type = ?, updated_at = ? WHERE id = ?',
        )
        .run(name, ext, mimeType, nowIso, id);
      if (info.changes === 0) return null;
      return this.getFile(id);
    },

    moveFile(id, targetFolderId, nowIso) {
      const info = db
        .prepare('UPDATE library_files SET folder_id = ?, updated_at = ? WHERE id = ?')
        .run(targetFolderId, nowIso, id);
      if (info.changes === 0) return null;
      return this.getFile(id);
    },

    updateFileSizeAndTime(id, sizeBytes, nowIso) {
      const info = db
        .prepare('UPDATE library_files SET size_bytes = ?, updated_at = ? WHERE id = ?')
        .run(sizeBytes, nowIso, id);
      if (info.changes === 0) return null;
      return this.getFile(id);
    },

    deleteFile(id) {
      const existing = this.getFile(id);
      if (!existing) return null;
      db.prepare('DELETE FROM library_files WHERE id = ?').run(id);
      return existing;
    },
  };
}
