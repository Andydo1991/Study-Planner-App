import type { LibraryFileKind, LibraryFolderDto } from '../../shared/types/library';

export interface FileClassification {
  ext: string;
  kind: LibraryFileKind;
  mimeType: string;
  editableInApp: boolean;
}

const IMAGE_MIMES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
};

const TEXT_MIMES: Record<string, string> = {
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  log: 'text/plain',
};

export function extractExtension(fileName: string): string {
  const base = fileName.trim().split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) return '';
  return base.slice(dot + 1).toLowerCase();
}

export function classifyFileExt(fileName: string): FileClassification {
  const ext = extractExtension(fileName);
  if (ext === 'pdf') {
    return { ext, kind: 'pdf', mimeType: 'application/pdf', editableInApp: false };
  }
  if (ext === 'docx') {
    return {
      ext,
      kind: 'docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      editableInApp: true,
    };
  }
  if (ext === 'doc') {
    return {
      ext,
      kind: 'doc',
      mimeType: 'application/msword',
      editableInApp: false,
    };
  }
  if (ext === 'xlsx') {
    return {
      ext,
      kind: 'xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      editableInApp: true,
    };
  }
  if (ext === 'xls') {
    return {
      ext,
      kind: 'xls',
      mimeType: 'application/vnd.ms-excel',
      editableInApp: false,
    };
  }
  if (ext === 'pptx') {
    return {
      ext,
      kind: 'pptx',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      editableInApp: true,
    };
  }
  if (ext === 'ppt') {
    return {
      ext,
      kind: 'ppt',
      mimeType: 'application/vnd.ms-powerpoint',
      editableInApp: false,
    };
  }
  if (IMAGE_MIMES[ext]) {
    return { ext, kind: 'image', mimeType: IMAGE_MIMES[ext]!, editableInApp: false };
  }
  if (TEXT_MIMES[ext]) {
    return { ext, kind: 'text', mimeType: TEXT_MIMES[ext]!, editableInApp: true };
  }
  return {
    ext: ext || 'bin',
    kind: 'other',
    mimeType: 'application/octet-stream',
    editableInApp: false,
  };
}

export function sanitizeDisplayName(name: string, fallback = 'Untitled'): string {
  const noCtrl = Array.from(name)
    .map((ch) => (ch.charCodeAt(0) < 32 ? ' ' : ch))
    .join('');
  const cleaned = noCtrl
    .replace(/[<>:"/\\|?*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  return cleaned || fallback;
}

export function ensureExtension(name: string, ext: string): string {
  const cleanExt = ext.replace(/^\./, '').toLowerCase();
  const base = sanitizeDisplayName(name, 'Untitled');
  if (!cleanExt) return base;
  if (base.toLowerCase().endsWith(`.${cleanExt}`)) return base;
  return `${base}.${cleanExt}`.slice(0, 160);
}

export function wouldCreateFolderCycle(
  folders: ReadonlyArray<Pick<LibraryFolderDto, 'id' | 'parentId'>>,
  folderId: string,
  targetParentId: string | null,
): boolean {
  if (!targetParentId) return false;
  if (targetParentId === folderId) return true;
  const parentMap = new Map(folders.map((f) => [f.id, f.parentId]));
  const visited = new Set<string>();
  let cursor: string | null = targetParentId;
  while (cursor) {
    if (cursor === folderId) return true;
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }
  return false;
}

export function buildBreadcrumbs(
  folders: ReadonlyArray<LibraryFolderDto>,
  currentFolderId: string | null,
): LibraryFolderDto[] {
  if (!currentFolderId) return [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const trail: LibraryFolderDto[] = [];
  const seen = new Set<string>();
  let cursor: string | null = currentFolderId;
  while (cursor && !seen.has(cursor)) {
    seen.add(cursor);
    const folder = byId.get(cursor);
    if (!folder) break;
    trail.unshift(folder);
    cursor = folder.parentId;
  }
  return trail;
}
