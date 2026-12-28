export interface UpdateSettings {
  autoCheckEnabled: boolean;
  includePrereleases: boolean;
  dismissedVersion: string | null;
  lastCheckedAt: string | null;
}

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up_to_date'
  | 'downloading'
  | 'downloaded'
  | 'installing'
  | 'error';

export interface ReleaseAssetInfo {
  name: string;
  downloadUrl: string;
  size: number;
  contentType?: string | undefined;
}

export interface UpdateReleaseInfo {
  version: string;
  tagName: string;
  name: string;
  notes: string;
  publishedAt: string;
  htmlUrl: string;
  prerelease: boolean;
  asset: ReleaseAssetInfo | null;
  checksumUrl: string | null;
}

export interface UpdateStatusDto {
  phase: UpdatePhase;
  currentVersion: string;
  platform: NodeJS.Platform;
  arch: string;
  release: UpdateReleaseInfo | null;
  downloadedBytes: number;
  totalBytes: number;
  progressPercent: number;
  downloadedFilePath: string | null;
  checksumVerified: boolean | null;
  checkedAt: string | null;
  errorKey: string | null;
  errorDetail?: string | null | undefined;
}
