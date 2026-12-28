import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import { app, shell } from 'electron';
import { parseSha256Sums, selectBestRelease } from '../../core/updates/releaseSelection';
import { err, ok, type Result } from '../../shared/types/common';
import type {
  UpdateReleaseInfo,
  UpdateSettings,
  UpdateStatusDto,
} from '../../shared/types/updates';
import type { RotatingLogger } from '../logger/rotatingLogger';
import {
  downloadAssetToFile,
  fetchGithubReleases,
  fetchTextAsset,
  GITHUB_RELEASES_WEB,
  isAllowedReleasePageUrl,
} from './githubClient';

const INITIAL_CHECK_DELAY_MS = 15_000;
const PERIODIC_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const PROGRESS_EMIT_THROTTLE_MS = 150;

function detectLinuxPackagePreference(): 'deb' | 'rpm' {
  if (process.platform !== 'linux') return 'deb';
  try {
    if (existsSync('/etc/os-release')) {
      const text = readFileSync('/etc/os-release', 'utf8').toLowerCase();
      if (/(fedora|rhel|centos|rocky|alma|opensuse|suse)/.test(text)) {
        return 'rpm';
      }
      if (/(ubuntu|debian|mint|pop|elementary|zorin|kali)/.test(text)) {
        return 'deb';
      }
    }
  } catch {
    // Fall back to binary detection
  }
  if (existsSync('/usr/bin/rpm') && !existsSync('/usr/bin/dpkg')) return 'rpm';
  return 'deb';
}

function safeUnlink(filePath: string): void {
  try {
    unlinkSync(filePath);
  } catch {
    // Ignore missing temp files
  }
}

export interface UpdateManagerDeps {
  getSettings: () => UpdateSettings;
  updateSettings: (patch: Partial<UpdateSettings>) => void;
  logger: RotatingLogger;
  onStatusChanged: (status: UpdateStatusDto) => void;
  onUpdateAvailableNotify: (release: UpdateReleaseInfo) => void;
  onRequestQuit: () => void;
}

export class UpdateManager {
  private readonly linuxPkgPref: 'deb' | 'rpm';
  private status: UpdateStatusDto;
  private startupTimer: NodeJS.Timeout | null = null;
  private periodicTimer: NodeJS.Timeout | null = null;
  private downloadAbort: AbortController | null = null;
  private activePartPath: string | null = null;
  private notifiedVersions = new Set<string>();
  private checkInFlight: Promise<UpdateStatusDto> | null = null;

  constructor(private readonly deps: UpdateManagerDeps) {
    this.linuxPkgPref = detectLinuxPackagePreference();
    this.status = {
      phase: 'idle',
      currentVersion: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      release: null,
      downloadedBytes: 0,
      totalBytes: 0,
      progressPercent: 0,
      downloadedFilePath: null,
      checksumVerified: null,
      checkedAt: deps.getSettings().lastCheckedAt,
      errorKey: null,
      errorDetail: null,
    };
  }

  start(): void {
    this.syncTimers(this.deps.getSettings().autoCheckEnabled, true);
  }

  stop(): void {
    this.clearTimers();
    this.abortActiveDownload();
  }

  onSettingsChanged(next: UpdateSettings): void {
    this.syncTimers(next.autoCheckEnabled, false);
    if (!next.includePrereleases && this.status.release?.prerelease) {
      this.abortActiveDownload();
      this.setStatus({
        phase: 'idle',
        release: null,
        downloadedBytes: 0,
        totalBytes: 0,
        progressPercent: 0,
        downloadedFilePath: null,
        checksumVerified: null,
        errorKey: null,
        errorDetail: null,
      });
    }
  }

  getStatus(): UpdateStatusDto {
    return { ...this.status };
  }

  async checkForUpdates(manual: boolean): Promise<UpdateStatusDto> {
    if (this.status.phase === 'downloading' || this.status.phase === 'installing') {
      return this.getStatus();
    }
    if (this.checkInFlight) {
      return this.checkInFlight;
    }

    this.checkInFlight = this.runCheck(manual).finally(() => {
      this.checkInFlight = null;
    });
    return this.checkInFlight;
  }

  async downloadUpdate(): Promise<UpdateStatusDto> {
    const release = this.status.release;
    if (!release) {
      return this.getStatus();
    }
    if (!release.asset) {
      this.setStatus({
        phase: 'error',
        errorKey: 'errors:updates.noAsset',
        errorDetail: null,
      });
      return this.getStatus();
    }
    if (this.status.phase === 'downloading') {
      return this.getStatus();
    }

    const safeFileName = basename(release.asset.name);
    const destDir = join(app.getPath('temp'), 'study-planner-updates', release.version);
    const destPath = join(destDir, safeFileName);
    const partPath = `${destPath}.part`;

    mkdirSync(destDir, { recursive: true });
    this.downloadAbort = new AbortController();
    this.activePartPath = partPath;
    let lastEmitAt = 0;

    this.setStatus({
      phase: 'downloading',
      downloadedBytes: 0,
      totalBytes: release.asset.size,
      progressPercent: 0,
      downloadedFilePath: null,
      checksumVerified: null,
      errorKey: null,
      errorDetail: null,
    });

    try {
      const result = await downloadAssetToFile({
        url: release.asset.downloadUrl,
        partPath,
        appVersion: this.status.currentVersion,
        expectedSize: release.asset.size,
        signal: this.downloadAbort.signal,
        onProgress: (downloaded, total) => {
          const now = Date.now();
          if (now - lastEmitAt < PROGRESS_EMIT_THROTTLE_MS && (total === 0 || downloaded < total)) {
            return;
          }
          lastEmitAt = now;
          const pct = total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : 0;
          this.setStatus({
            phase: 'downloading',
            downloadedBytes: downloaded,
            totalBytes: total,
            progressPercent: pct,
          });
        },
      });

      let checksumVerified: boolean | null = null;
      if (release.checksumUrl) {
        try {
          const sumsText = await fetchTextAsset(release.checksumUrl, this.status.currentVersion);
          const sums = parseSha256Sums(sumsText);
          const expected = sums[safeFileName];
          if (expected) {
            if (expected !== result.sha256) {
              safeUnlink(partPath);
              this.deps.logger.error(
                'updater',
                `SHA-256 mismatch for ${safeFileName}: expected ${expected}, got ${result.sha256}`,
              );
              this.setStatus({
                phase: 'error',
                downloadedBytes: 0,
                progressPercent: 0,
                downloadedFilePath: null,
                checksumVerified: false,
                errorKey: 'errors:updates.checksumMismatch',
                errorDetail: null,
              });
              return this.getStatus();
            }
            checksumVerified = true;
          }
        } catch (error) {
          this.deps.logger.warn(
            'updater',
            `Could not verify SHA256SUMS.txt: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      safeUnlink(destPath);
      renameSync(partPath, destPath);
      this.activePartPath = null;
      this.downloadAbort = null;

      this.setStatus({
        phase: 'downloaded',
        downloadedBytes: result.size,
        totalBytes: result.size,
        progressPercent: 100,
        downloadedFilePath: destPath,
        checksumVerified,
        errorKey: null,
        errorDetail: null,
      });
      return this.getStatus();
    } catch (error) {
      this.activePartPath = null;
      this.downloadAbort = null;
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'ABORTED') {
        this.setStatus({
          phase: 'available',
          downloadedBytes: 0,
          progressPercent: 0,
          errorKey: null,
          errorDetail: null,
        });
        return this.getStatus();
      }
      this.deps.logger.error('updater', `Download failed: ${msg}`);
      this.setStatus({
        phase: 'error',
        downloadedBytes: 0,
        progressPercent: 0,
        downloadedFilePath: null,
        checksumVerified: null,
        errorKey: 'errors:updates.downloadFailed',
        errorDetail: msg,
      });
      return this.getStatus();
    }
  }

  cancelDownload(): UpdateStatusDto {
    this.abortActiveDownload();
    if (this.status.release) {
      this.setStatus({
        phase: 'available',
        downloadedBytes: 0,
        progressPercent: 0,
        errorKey: null,
        errorDetail: null,
      });
    } else {
      this.setStatus({
        phase: 'idle',
        downloadedBytes: 0,
        progressPercent: 0,
        errorKey: null,
        errorDetail: null,
      });
    }
    return this.getStatus();
  }

  async installDownloaded(): Promise<Result<void>> {
    const filePath = this.status.downloadedFilePath;
    if (!filePath || !existsSync(filePath)) {
      this.setStatus({
        phase: 'error',
        errorKey: 'errors:updates.installFailed',
        errorDetail: null,
      });
      return err('NOT_FOUND', 'errors:updates.installFailed');
    }

    const lower = filePath.toLowerCase();
    if (process.platform === 'win32' && lower.endsWith('.zip')) {
      shell.showItemInFolder(filePath);
      return ok(undefined);
    }

    this.setStatus({ phase: 'installing', errorKey: null, errorDetail: null });
    const openError = await shell.openPath(filePath);
    if (openError) {
      this.deps.logger.warn('updater', `shell.openPath returned error: ${openError}`);
      if (process.platform === 'linux') {
        shell.showItemInFolder(filePath);
        this.setStatus({ phase: 'downloaded', errorKey: null, errorDetail: null });
        return ok(undefined);
      }
      this.setStatus({
        phase: 'error',
        errorKey: 'errors:updates.installFailed',
        errorDetail: openError,
      });
      return err('INTERNAL_ERROR', 'errors:updates.installFailed');
    }

    if (process.platform === 'win32' || process.platform === 'darwin') {
      setTimeout(() => this.deps.onRequestQuit(), 500);
    }
    return ok(undefined);
  }

  async openReleasePage(url?: string): Promise<Result<void>> {
    const target = url && url.trim() ? url.trim() : (this.status.release?.htmlUrl ?? GITHUB_RELEASES_WEB);
    if (!isAllowedReleasePageUrl(target) && target !== GITHUB_RELEASES_WEB) {
      return err('VALIDATION_ERROR', 'errors:updates.invalidUrl');
    }
    await shell.openExternal(target);
    return ok(undefined);
  }

  revealDownloaded(): Result<void> {
    const filePath = this.status.downloadedFilePath;
    if (!filePath || !existsSync(filePath)) {
      return err('NOT_FOUND', 'errors:updates.installFailed');
    }
    shell.showItemInFolder(filePath);
    return ok(undefined);
  }

  private async runCheck(manual: boolean): Promise<UpdateStatusDto> {
    if (manual || this.status.phase === 'idle') {
      this.setStatus({ phase: 'checking', errorKey: null, errorDetail: null });
    }

    const nowIso = new Date().toISOString();
    try {
      const releases = await fetchGithubReleases(this.status.currentVersion);
      const settings = this.deps.getSettings();
      this.deps.updateSettings({ lastCheckedAt: nowIso });

      const best = selectBestRelease(releases, this.status.currentVersion, {
        includePrereleases: settings.includePrereleases,
        platform: process.platform,
        arch: process.arch,
        linuxPackagePreference: this.linuxPkgPref,
      });

      if (best) {
        const keepDownloaded =
          this.status.phase === 'downloaded' &&
          this.status.release?.version === best.version &&
          Boolean(this.status.downloadedFilePath && existsSync(this.status.downloadedFilePath));

        this.setStatus({
          phase: keepDownloaded ? 'downloaded' : 'available',
          release: best,
          checkedAt: nowIso,
          errorKey: null,
          errorDetail: null,
          ...(keepDownloaded
            ? {}
            : {
                downloadedBytes: 0,
                totalBytes: best.asset?.size ?? 0,
                progressPercent: 0,
                downloadedFilePath: null,
                checksumVerified: null,
              }),
        });

        if (
          !this.notifiedVersions.has(best.version) &&
          best.version !== settings.dismissedVersion
        ) {
          this.notifiedVersions.add(best.version);
          this.deps.onUpdateAvailableNotify(best);
        }
      } else {
        this.setStatus({
          phase: manual ? 'up_to_date' : 'idle',
          release: null,
          downloadedBytes: 0,
          totalBytes: 0,
          progressPercent: 0,
          downloadedFilePath: null,
          checksumVerified: null,
          checkedAt: nowIso,
          errorKey: null,
          errorDetail: null,
        });
      }
      return this.getStatus();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.deps.logger.warn('updater', `Update check failed: ${msg}`);
      if (manual) {
        const isNetwork =
          /ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|REQUEST_TIMEOUT|socket hang up/i.test(
            msg,
          );
        this.setStatus({
          phase: 'error',
          errorKey: isNetwork ? 'errors:updates.networkError' : 'errors:updates.checkFailed',
          errorDetail: msg,
        });
      } else {
        this.setStatus({ phase: 'idle', errorKey: null, errorDetail: null });
      }
      return this.getStatus();
    }
  }

  private clearTimers(): void {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
    if (this.periodicTimer) {
      clearInterval(this.periodicTimer);
      this.periodicTimer = null;
    }
  }

  private syncTimers(enabled: boolean, runStartupCheck: boolean): void {
    this.clearTimers();
    if (!enabled) return;
    if (runStartupCheck) {
      this.startupTimer = setTimeout(() => {
        this.startupTimer = null;
        if (this.deps.getSettings().autoCheckEnabled) {
          void this.checkForUpdates(false);
        }
      }, INITIAL_CHECK_DELAY_MS);
    }
    this.periodicTimer = setInterval(() => {
      if (this.deps.getSettings().autoCheckEnabled) {
        void this.checkForUpdates(false);
      }
    }, PERIODIC_CHECK_INTERVAL_MS);
  }

  private abortActiveDownload(): void {
    if (this.downloadAbort) {
      this.downloadAbort.abort();
      this.downloadAbort = null;
    }
    if (this.activePartPath) {
      safeUnlink(this.activePartPath);
      this.activePartPath = null;
    }
  }

  private setStatus(patch: Partial<UpdateStatusDto>): void {
    this.status = { ...this.status, ...patch };
    this.deps.onStatusChanged(this.getStatus());
  }
}
