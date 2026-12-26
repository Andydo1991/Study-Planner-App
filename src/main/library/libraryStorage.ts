import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, normalize, relative, resolve, sep } from 'node:path';
import { shell } from 'electron';

export const MAX_IN_APP_READ_BYTES = 50 * 1024 * 1024; // 50 MB

export class LibraryStorage {
  constructor(private readonly getRootDir: () => string) {}

  getRootPath(): string {
    const root = resolve(this.getRootDir());
    mkdirSync(root, { recursive: true });
    return root;
  }

  getFilesDir(): string {
    const filesDir = join(this.getRootPath(), 'files');
    mkdirSync(filesDir, { recursive: true });
    return filesDir;
  }

  resolveSafeBlobPath(relPath: string): string {
    const filesDir = this.getFilesDir();
    const cleaned = normalize(relPath).replace(/^([/\\])+/, '');
    const full = resolve(filesDir, cleaned);
    const rel = relative(filesDir, full);
    if (rel === '' || rel.startsWith('..') || rel.includes(`..${sep}`)) {
      throw new Error('Invalid library storage path');
    }
    return full;
  }

  importFromHostPath(hostFilePath: string, fileId: string, ext: string): {
    storageRelPath: string;
    sizeBytes: number;
  } {
    const cleanExt = ext ? `.${ext.replace(/[^a-zA-Z0-9]/g, '')}` : '';
    const relPath = `${fileId}${cleanExt}`;
    const destPath = this.resolveSafeBlobPath(relPath);
    copyFileSync(hostFilePath, destPath);
    const st = statSync(destPath);
    return { storageRelPath: relPath, sizeBytes: st.size };
  }

  saveNewBytes(bytes: Uint8Array, fileId: string, ext: string): {
    storageRelPath: string;
    sizeBytes: number;
  } {
    const cleanExt = ext ? `.${ext.replace(/[^a-zA-Z0-9]/g, '')}` : '';
    const relPath = `${fileId}${cleanExt}`;
    const destPath = this.resolveSafeBlobPath(relPath);
    writeFileSync(destPath, bytes);
    return { storageRelPath: relPath, sizeBytes: bytes.byteLength };
  }

  overwriteBytes(relPath: string, bytes: Uint8Array): number {
    const destPath = this.resolveSafeBlobPath(relPath);
    writeFileSync(destPath, bytes);
    return bytes.byteLength;
  }

  readBytes(relPath: string): Uint8Array {
    const fullPath = this.resolveSafeBlobPath(relPath);
    if (!existsSync(fullPath)) {
      throw new Error('File blob not found on disk');
    }
    const st = statSync(fullPath);
    if (st.size > MAX_IN_APP_READ_BYTES) {
      throw new Error('FILE_TOO_LARGE_FOR_IN_APP');
    }
    return new Uint8Array(readFileSync(fullPath));
  }

  deleteBlob(relPath: string): void {
    try {
      const fullPath = this.resolveSafeBlobPath(relPath);
      if (existsSync(fullPath)) {
        unlinkSync(fullPath);
      }
    } catch {
      // Ignore missing or invalid blob on delete
    }
  }

  clearAllBlobs(): void {
    try {
      const filesDir = this.getFilesDir();
      rmSync(filesDir, { recursive: true, force: true });
      mkdirSync(filesDir, { recursive: true });
    } catch {
      // Ignore cleanup failures
    }
  }

  migrateFilesToNewRoot(oldRootDir: string, newRootDir: string): void {
    const srcFiles = join(resolve(oldRootDir), 'files');
    const dstFiles = join(resolve(newRootDir), 'files');
    mkdirSync(dstFiles, { recursive: true });
    if (resolve(srcFiles) !== resolve(dstFiles) && existsSync(srcFiles)) {
      cpSync(srcFiles, dstFiles, { recursive: true, force: false });
    }
  }

  async openExternal(relPath: string): Promise<string> {
    const fullPath = this.resolveSafeBlobPath(relPath);
    return shell.openPath(fullPath);
  }

  revealInFolder(relPath: string): void {
    const fullPath = this.resolveSafeBlobPath(relPath);
    shell.showItemInFolder(fullPath);
  }

  async openRootFolder(): Promise<string> {
    return shell.openPath(this.getRootPath());
  }
}
