import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import { BrowserWindow, dialog, type IpcMainInvokeEvent } from 'electron';
import {
  buildBreadcrumbs,
  classifyFileExt,
  ensureExtension,
  sanitizeDisplayName,
  wouldCreateFolderCycle,
} from '../../core/library/fileKind';
import {
  createEmptyOfficeBuffer,
  readDocxBuffer,
  readPptxBuffer,
  readXlsxBuffer,
  writeDocxBuffer,
  writePptxBuffer,
  writeXlsxBuffer,
} from '../../core/library/officeCodecs';
import { IPC_CHANNELS } from '../../shared/constants/ipcChannels';
import {
  IdParamSchema,
  LibraryCreateDocumentSchema,
  LibraryCreateFolderSchema,
  LibraryImportFilesSchema,
  LibraryListContentsSchema,
  LibraryMoveFileSchema,
  LibraryMoveFolderSchema,
  LibraryPickImportSchema,
  LibraryRenameSchema,
  LibrarySaveDocumentSchema,
  VoidInputSchema,
} from '../../shared/schemas/ipcSchemas';
import { err, ok, type Result } from '../../shared/types/common';
import type { LibraryFileContentDto, LibraryFileDto } from '../../shared/types/library';
import type { LibraryRepository } from '../db/sqliteLibraryRepo';
import type { AppServices } from '../db/sqliteRepositories';
import type { LibraryStorage } from '../library/libraryStorage';
import type { RotatingLogger } from '../logger/rotatingLogger';
import { registerValidatedHandler } from './ipcHelpers';

export interface LibraryHandlerDeps {
  services: AppServices;
  libraryRepo: LibraryRepository;
  storage: LibraryStorage;
  logger: RotatingLogger;
  getGeneralFolderName: () => string;
  getParentWindow: (event?: IpcMainInvokeEvent) => BrowserWindow | null;
}

export function registerLibraryHandlers(deps: LibraryHandlerDeps): void {
  const { services, libraryRepo, storage, logger } = deps;

  const syncRoots = (): void => {
    const activeSubjects = services.subjects.list(false);
    libraryRepo.ensureRootFolders(
      activeSubjects,
      deps.getGeneralFolderName(),
      services.clock.nowIso(),
    );
  };

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_LIST_CONTENTS,
    LibraryListContentsSchema,
    logger,
    (input) => {
      syncRoots();
      const allFolders = libraryRepo.listAllFolders();
      const rootFolders = allFolders.filter((f) => f.parentId === null);
      const query = input?.search?.trim() ?? '';

      if (query) {
        return ok({
          rootFolders,
          allFolders,
          folders: libraryRepo.searchFolders(query).filter((f) => !f.isSystemRoot),
          files: libraryRepo.searchFiles(query),
          breadcrumbs: [],
          currentFolderId: input?.folderId ?? null,
          libraryRootPath: storage.getRootPath(),
        });
      }

      const currentFolderId =
        input?.folderId === undefined
          ? (rootFolders[0]?.id ?? null)
          : input.folderId;
      const validCurrent =
        currentFolderId && allFolders.some((f) => f.id === currentFolderId) ? currentFolderId : null;

      return ok({
        rootFolders,
        allFolders,
        folders: libraryRepo.listChildFolders(validCurrent),
        files: validCurrent ? libraryRepo.listFilesInFolder(validCurrent) : [],
        breadcrumbs: buildBreadcrumbs(allFolders, validCurrent),
        currentFolderId: validCurrent,
        libraryRootPath: storage.getRootPath(),
      });
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_CREATE_FOLDER,
    LibraryCreateFolderSchema,
    logger,
    (input) => {
      syncRoots();
      const cleanName = sanitizeDisplayName(input.name);
      if (input.parentId && !libraryRepo.getFolder(input.parentId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const parent = input.parentId ? libraryRepo.getFolder(input.parentId) : null;
      const created = libraryRepo.createFolder({
        id: randomUUID(),
        parentId: input.parentId,
        subjectId: input.subjectId ?? parent?.subjectId ?? null,
        name: cleanName,
        isSystemRoot: false,
        nowIso: services.clock.nowIso(),
      });
      return ok(created);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_RENAME_FOLDER,
    LibraryRenameSchema,
    logger,
    (input) => {
      const existing = libraryRepo.getFolder(input.id);
      if (!existing) return err('NOT_FOUND', 'errors:notFound');
      if (existing.isSystemRoot) return err('VALIDATION_ERROR', 'errors:library.cannotModifyRoot');
      const updated = libraryRepo.renameFolder(
        input.id,
        sanitizeDisplayName(input.name),
        services.clock.nowIso(),
      );
      return updated ? ok(updated) : err('NOT_FOUND', 'errors:notFound');
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_MOVE_FOLDER,
    LibraryMoveFolderSchema,
    logger,
    (input) => {
      const existing = libraryRepo.getFolder(input.id);
      if (!existing) return err('NOT_FOUND', 'errors:notFound');
      if (existing.isSystemRoot) return err('VALIDATION_ERROR', 'errors:library.cannotModifyRoot');
      if (input.targetParentId && !libraryRepo.getFolder(input.targetParentId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const all = libraryRepo.listAllFolders();
      if (wouldCreateFolderCycle(all, input.id, input.targetParentId)) {
        return err('VALIDATION_ERROR', 'errors:library.folderCycle');
      }
      const updated = libraryRepo.moveFolder(
        input.id,
        input.targetParentId,
        services.clock.nowIso(),
      );
      return updated ? ok(updated) : err('NOT_FOUND', 'errors:notFound');
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_DELETE_FOLDER,
    IdParamSchema,
    logger,
    (input) => {
      const existing = libraryRepo.getFolder(input.id);
      if (!existing) return err('NOT_FOUND', 'errors:notFound');
      if (existing.isSystemRoot) return err('VALIDATION_ERROR', 'errors:library.cannotModifyRoot');
      const { deletedStorageRelPaths } = libraryRepo.deleteFolderTree(input.id);
      for (const rel of deletedStorageRelPaths) {
        storage.deleteBlob(rel);
      }
      return ok(undefined);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_IMPORT_FILES,
    LibraryImportFilesSchema,
    logger,
    (input) => {
      if (!libraryRepo.getFolder(input.folderId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const created: LibraryFileDto[] = [];
      const nowIso = services.clock.nowIso();
      for (const item of input.items) {
        const id = randomUUID();
        if (item.filePath && item.filePath.trim()) {
          const originalName = sanitizeDisplayName(item.name || basename(item.filePath));
          const cls = classifyFileExt(originalName);
          const { storageRelPath, sizeBytes } = storage.importFromHostPath(
            item.filePath,
            id,
            cls.ext,
          );
          created.push(
            libraryRepo.insertFile({
              id,
              folderId: input.folderId,
              name: originalName,
              ext: cls.ext,
              mimeType: cls.mimeType,
              sizeBytes,
              storageRelPath,
              nowIso,
            }),
          );
        } else if (item.bytesBase64 !== undefined && item.name) {
          const originalName = sanitizeDisplayName(item.name);
          const cls = classifyFileExt(originalName);
          const rawBytes = new Uint8Array(Buffer.from(item.bytesBase64, 'base64'));
          const { storageRelPath, sizeBytes } = storage.saveNewBytes(rawBytes, id, cls.ext);
          created.push(
            libraryRepo.insertFile({
              id,
              folderId: input.folderId,
              name: originalName,
              ext: cls.ext,
              mimeType: cls.mimeType,
              sizeBytes,
              storageRelPath,
              nowIso,
            }),
          );
        }
      }
      return ok(created);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_PICK_IMPORT_FILES,
    LibraryPickImportSchema,
    logger,
    async (input) => {
      if (!libraryRepo.getFolder(input.folderId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const win = BrowserWindow.getFocusedWindow() ?? deps.getParentWindow();
      const pickerRes = await (win
        ? dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] })
        : dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] }));
      if (pickerRes.canceled || pickerRes.filePaths.length === 0) {
        return ok([] as LibraryFileDto[]);
      }
      const nowIso = services.clock.nowIso();
      const created: LibraryFileDto[] = [];
      for (const hostPath of pickerRes.filePaths) {
        const id = randomUUID();
        const originalName = sanitizeDisplayName(basename(hostPath));
        const cls = classifyFileExt(originalName);
        const { storageRelPath, sizeBytes } = storage.importFromHostPath(hostPath, id, cls.ext);
        created.push(
          libraryRepo.insertFile({
            id,
            folderId: input.folderId,
            name: originalName,
            ext: cls.ext,
            mimeType: cls.mimeType,
            sizeBytes,
            storageRelPath,
            nowIso,
          }),
        );
      }
      return ok(created);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_CREATE_DOCUMENT,
    LibraryCreateDocumentSchema,
    logger,
    async (input) => {
      if (!libraryRepo.getFolder(input.folderId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const ext = input.kind === 'text' ? 'txt' : input.kind;
      const finalName = ensureExtension(input.name, ext);
      const cls = classifyFileExt(finalName);
      const id = randomUUID();
      const bytes =
        input.kind === 'text'
          ? new Uint8Array(Buffer.from('', 'utf8'))
          : await createEmptyOfficeBuffer(input.kind, finalName);
      const { storageRelPath, sizeBytes } = storage.saveNewBytes(bytes, id, cls.ext);
      const created = libraryRepo.insertFile({
        id,
        folderId: input.folderId,
        name: finalName,
        ext: cls.ext,
        mimeType: cls.mimeType,
        sizeBytes,
        storageRelPath,
        nowIso: services.clock.nowIso(),
      });
      return ok(created);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_RENAME_FILE,
    LibraryRenameSchema,
    logger,
    (input) => {
      const existing = libraryRepo.getFile(input.id);
      if (!existing) return err('NOT_FOUND', 'errors:notFound');
      const finalName = ensureExtension(input.name, existing.ext);
      const cls = classifyFileExt(finalName);
      const updated = libraryRepo.renameFile(
        input.id,
        finalName,
        cls.ext,
        cls.mimeType,
        services.clock.nowIso(),
      );
      return updated ? ok(updated) : err('NOT_FOUND', 'errors:notFound');
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_MOVE_FILE,
    LibraryMoveFileSchema,
    logger,
    (input) => {
      if (!libraryRepo.getFolder(input.targetFolderId)) {
        return err('NOT_FOUND', 'errors:notFound');
      }
      const updated = libraryRepo.moveFile(
        input.id,
        input.targetFolderId,
        services.clock.nowIso(),
      );
      return updated ? ok(updated) : err('NOT_FOUND', 'errors:notFound');
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_DELETE_FILE,
    IdParamSchema,
    logger,
    (input) => {
      const deleted = libraryRepo.deleteFile(input.id);
      if (!deleted) return err('NOT_FOUND', 'errors:notFound');
      storage.deleteBlob(deleted.storageRelPath);
      return ok(undefined);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_READ_FILE,
    IdParamSchema,
    logger,
    async (input): Promise<Result<LibraryFileContentDto>> => {
      const file = libraryRepo.getFile(input.id);
      if (!file) return err('NOT_FOUND', 'errors:notFound');

      if (file.kind === 'doc' || file.kind === 'ppt' || file.kind === 'other') {
        return ok({ kind: file.kind, file });
      }

      let bytes: Uint8Array;
      try {
        bytes = storage.readBytes(file.storageRelPath);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg === 'FILE_TOO_LARGE_FOR_IN_APP') {
          return err('VALIDATION_ERROR', 'errors:library.fileTooLarge');
        }
        return err('INTERNAL_ERROR', 'errors:library.readFailed');
      }

      try {
        if (file.kind === 'pdf') {
          return ok({
            kind: 'pdf',
            file,
            bytesBase64: Buffer.from(bytes).toString('base64'),
          });
        }
        if (file.kind === 'docx') {
          const doc = await readDocxBuffer(bytes);
          return ok({ kind: 'docx', file, doc });
        }
        if (file.kind === 'xlsx' || file.kind === 'xls') {
          if (file.kind === 'xls') {
            return ok({ kind: 'other', file });
          }
          const workbook = await readXlsxBuffer(bytes);
          return ok({ kind: 'xlsx', file, workbook });
        }
        if (file.kind === 'pptx') {
          const deck = await readPptxBuffer(bytes);
          return ok({ kind: 'pptx', file, deck });
        }
        if (file.kind === 'image') {
          const b64 = Buffer.from(bytes).toString('base64');
          return ok({
            kind: 'image',
            file,
            dataUrl: `data:${file.mimeType};base64,${b64}`,
          });
        }
        if (file.kind === 'text') {
          return ok({
            kind: 'text',
            file,
            text: Buffer.from(bytes).toString('utf8'),
          });
        }
        return ok({ kind: 'other', file });
      } catch (e) {
        logger.error(
          'library:readFile',
          `Failed to parse ${file.name}: ${e instanceof Error ? e.message : String(e)}`,
        );
        return err('INTERNAL_ERROR', 'errors:library.readFailed');
      }
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_SAVE_DOCUMENT,
    LibrarySaveDocumentSchema,
    logger,
    async (input) => {
      const file = libraryRepo.getFile(input.id);
      if (!file) return err('NOT_FOUND', 'errors:notFound');

      let outBytes: Uint8Array;
      if (input.payload.kind === 'docx') {
        outBytes = await writeDocxBuffer(input.payload.doc);
      } else if (input.payload.kind === 'xlsx') {
        outBytes = await writeXlsxBuffer(input.payload.workbook);
      } else if (input.payload.kind === 'pptx') {
        outBytes = await writePptxBuffer(input.payload.deck);
      } else {
        outBytes = new Uint8Array(Buffer.from(input.payload.text, 'utf8'));
      }

      const sizeBytes = storage.overwriteBytes(file.storageRelPath, outBytes);
      const updated = libraryRepo.updateFileSizeAndTime(
        file.id,
        sizeBytes,
        services.clock.nowIso(),
      );
      return updated ? ok(updated) : err('NOT_FOUND', 'errors:notFound');
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_OPEN_EXTERNAL,
    IdParamSchema,
    logger,
    async (input) => {
      const file = libraryRepo.getFile(input.id);
      if (!file) return err('NOT_FOUND', 'errors:notFound');
      const openErr = await storage.openExternal(file.storageRelPath);
      if (openErr) {
        logger.warn('library:openExternal', `shell.openPath error: ${openErr}`);
        return err('INTERNAL_ERROR', 'errors:library.openExternalFailed');
      }
      return ok(undefined);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_REVEAL_IN_FOLDER,
    IdParamSchema,
    logger,
    (input) => {
      const file = libraryRepo.getFile(input.id);
      if (!file) return err('NOT_FOUND', 'errors:notFound');
      storage.revealInFolder(file.storageRelPath);
      return ok(undefined);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_OPEN_ROOT_FOLDER,
    VoidInputSchema,
    logger,
    async () => {
      const openErr = await storage.openRootFolder();
      if (openErr) {
        return err('INTERNAL_ERROR', 'errors:library.openExternalFailed');
      }
      return ok(undefined);
    },
  );

  registerValidatedHandler(
    IPC_CHANNELS.LIBRARY_CHANGE_ROOT_FOLDER,
    VoidInputSchema,
    logger,
    async () => {
      const win = BrowserWindow.getFocusedWindow() ?? deps.getParentWindow();
      const currentRoot = storage.getRootPath();
      const picked = await (win
        ? dialog.showOpenDialog(win, {
            defaultPath: currentRoot,
            properties: ['openDirectory', 'createDirectory'],
          })
        : dialog.showOpenDialog({
            defaultPath: currentRoot,
            properties: ['openDirectory', 'createDirectory'],
          }));
      if (picked.canceled || !picked.filePaths[0]) {
        return ok({ canceled: true });
      }
      const nextRoot = picked.filePaths[0];
      storage.migrateFilesToNewRoot(currentRoot, nextRoot);
      const currentSettings = services.settings.getAll();
      services.settings.update({
        data: { ...currentSettings.data, libraryRootPath: nextRoot },
      });
      return ok({ canceled: false, libraryRootPath: nextRoot });
    },
  );
}
