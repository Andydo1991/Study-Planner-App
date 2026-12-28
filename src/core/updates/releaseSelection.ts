import type { ReleaseAssetInfo, UpdateReleaseInfo } from '../../shared/types/updates';

export interface RawGithubAsset {
  name: string;
  browser_download_url: string;
  size: number;
  content_type?: string | undefined;
}

export interface RawGithubRelease {
  tag_name: string;
  name?: string | null | undefined;
  body?: string | null | undefined;
  draft?: boolean | undefined;
  prerelease?: boolean | undefined;
  published_at?: string | null | undefined;
  html_url: string;
  assets?: RawGithubAsset[] | undefined;
}

export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

const MAX_NOTES_LENGTH = 8000;
const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
const DIGITS_ONLY_RE = /^\d+$/;
const SHA256_LINE_RE = /^([0-9a-fA-F]{64})\s+\*?(.+)$/;

/** Parse a SemVer 2.0.0 version string (optional leading "v" and build metadata). */
export function parseSemver(raw: string): ParsedSemver | null {
  const match = SEMVER_RE.exec(raw.trim());
  if (!match) return null;
  const majorStr = match[1];
  const minorStr = match[2];
  const patchStr = match[3];
  if (majorStr === undefined || minorStr === undefined || patchStr === undefined) return null;
  const preRaw = match[4];
  const prerelease = preRaw ? preRaw.split('.').filter((part) => part.length > 0) : [];
  return {
    major: Number.parseInt(majorStr, 10),
    minor: Number.parseInt(minorStr, 10),
    patch: Number.parseInt(patchStr, 10),
    prerelease,
  };
}

/** Compare two SemVer strings; returns >0 if a > b, <0 if a < b, 0 if equal. */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;

  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const len = Math.min(aPre.length, bPre.length);
  for (let i = 0; i < len; i++) {
    const idA = aPre[i]!;
    const idB = bPre[i]!;
    if (idA === idB) continue;
    const numA = DIGITS_ONLY_RE.test(idA);
    const numB = DIGITS_ONLY_RE.test(idB);
    if (numA && numB) {
      return Number.parseInt(idA, 10) - Number.parseInt(idB, 10);
    }
    if (numA) return -1;
    if (numB) return 1;
    return idA < idB ? -1 : 1;
  }
  return aPre.length - bPre.length;
}

/** Return true when candidate is strictly newer than current per SemVer 2.0.0. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const parsedCandidate = parseSemver(candidate);
  const parsedCurrent = parseSemver(current);
  if (!parsedCandidate || !parsedCurrent) return false;
  return compareSemver(candidate, current) > 0;
}

function toAssetInfo(asset: RawGithubAsset): ReleaseAssetInfo {
  return {
    name: asset.name,
    downloadUrl: asset.browser_download_url,
    size: Number.isFinite(asset.size) && asset.size >= 0 ? asset.size : 0,
    ...(asset.content_type !== undefined ? { contentType: asset.content_type } : {}),
  };
}

/** Select the best matching installer asset for the given OS and architecture. */
export function selectAssetForPlatform(
  assets: RawGithubAsset[],
  platform: NodeJS.Platform,
  arch: string,
  linuxPackagePreference: 'deb' | 'rpm' = 'deb',
): ReleaseAssetInfo | null {
  const normalizedArch = arch.toLowerCase();
  const lowerName = (a: RawGithubAsset): string => a.name.toLowerCase();
  const hasExt = (a: RawGithubAsset, ext: string): boolean => lowerName(a).endsWith(ext);

  if (platform === 'win32') {
    const otherWinArch = normalizedArch === 'arm64' ? 'x64' : 'arm64';
    const match =
      assets.find((a) => hasExt(a, '.exe') && lowerName(a).includes(`win-${normalizedArch}`)) ??
      assets.find((a) => hasExt(a, '.exe') && !lowerName(a).includes(`win-${otherWinArch}`)) ??
      assets.find((a) => hasExt(a, '.zip') && lowerName(a).includes(`win-${normalizedArch}`));
    return match ? toAssetInfo(match) : null;
  }

  if (platform === 'darwin') {
    const match =
      assets.find((a) => hasExt(a, '.dmg') && lowerName(a).includes(`mac-${normalizedArch}`)) ??
      assets.find((a) => hasExt(a, '.dmg') && lowerName(a).includes('mac-universal')) ??
      assets.find((a) => hasExt(a, '.pkg') && lowerName(a).includes(`mac-${normalizedArch}`)) ??
      assets.find((a) => hasExt(a, '.pkg') && lowerName(a).includes('mac-universal'));
    return match ? toAssetInfo(match) : null;
  }

  if (platform === 'linux') {
    const primaryExt = linuxPackagePreference === 'rpm' ? '.rpm' : '.deb';
    const fallbackExt = primaryExt === '.deb' ? '.rpm' : '.deb';
    // electron-builder names Debian/RPM packages with distro arch aliases (amd64, x86_64, aarch64).
    const archTokens =
      normalizedArch === 'x64'
        ? ['linux-x64', 'linux-amd64', 'linux-x86_64']
        : normalizedArch === 'arm64'
          ? ['linux-arm64', 'linux-aarch64']
          : [`linux-${normalizedArch}`];
    const matchesArch = (a: RawGithubAsset): boolean =>
      archTokens.some((token) => lowerName(a).includes(token));
    const match =
      assets.find((a) => hasExt(a, primaryExt) && matchesArch(a)) ??
      assets.find((a) => hasExt(a, fallbackExt) && matchesArch(a));
    return match ? toAssetInfo(match) : null;
  }

  return null;
}

/** Find the SHA256SUMS.txt asset download URL if attached to the release. */
export function findChecksumAssetUrl(assets: RawGithubAsset[]): string | null {
  const match = assets.find((a) => a.name.toLowerCase() === 'sha256sums.txt');
  return match ? match.browser_download_url : null;
}

/** Parse standard sha256sum output into a basename -> lowercase SHA-256 hex map. */
export function parseSha256Sums(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = SHA256_LINE_RE.exec(line);
    if (!match) continue;
    const hash = match[1];
    const fileToken = match[2];
    if (!hash || !fileToken) continue;
    const normalizedPath = fileToken.trim().replace(/\\/g, '/');
    const baseName = normalizedPath.split('/').pop()?.trim();
    if (!baseName) continue;
    out[baseName] = hash.toLowerCase();
  }
  return out;
}

export interface ReleaseSelectionOptions {
  includePrereleases: boolean;
  platform: NodeJS.Platform;
  arch: string;
  linuxPackagePreference?: 'deb' | 'rpm' | undefined;
}

/** Pick the highest SemVer release strictly newer than currentVersion matching policy. */
export function selectBestRelease(
  releases: RawGithubRelease[],
  currentVersion: string,
  options: ReleaseSelectionOptions,
): UpdateReleaseInfo | null {
  let best: RawGithubRelease | null = null;
  let bestVersion = '';

  for (const rel of releases) {
    if (rel.draft) continue;
    const parsed = parseSemver(rel.tag_name);
    if (!parsed) continue;
    const isPre = Boolean(rel.prerelease) || parsed.prerelease.length > 0;
    if (isPre && !options.includePrereleases) continue;

    const normalizedVersion = rel.tag_name.trim().replace(/^v/i, '');
    if (!isNewerVersion(normalizedVersion, currentVersion)) continue;
    if (!best || compareSemver(normalizedVersion, bestVersion) > 0) {
      best = rel;
      bestVersion = normalizedVersion;
    }
  }

  if (!best) return null;

  const assets = Array.isArray(best.assets) ? best.assets : [];
  const parsedBest = parseSemver(best.tag_name);
  const rawNotes = typeof best.body === 'string' ? best.body.trim() : '';
  const notes =
    rawNotes.length > MAX_NOTES_LENGTH ? `${rawNotes.slice(0, MAX_NOTES_LENGTH)}…` : rawNotes;

  return {
    version: bestVersion,
    tagName: best.tag_name,
    name: (best.name && best.name.trim()) || best.tag_name,
    notes,
    publishedAt: best.published_at ?? '',
    htmlUrl: best.html_url,
    prerelease: Boolean(best.prerelease) || Boolean(parsedBest && parsedBest.prerelease.length > 0),
    asset: selectAssetForPlatform(
      assets,
      options.platform,
      options.arch,
      options.linuxPackagePreference,
    ),
    checksumUrl: findChecksumAssetUrl(assets),
  };
}
