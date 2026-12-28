import { createHash } from 'node:crypto';
import { createWriteStream, mkdirSync, unlinkSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import https from 'node:https';
import { dirname } from 'node:path';
import type { RawGithubRelease } from '../../core/updates/releaseSelection';

export const GITHUB_OWNER = 'Andydo1991';
export const GITHUB_REPO = 'Study-Planner-App';
export const GITHUB_RELEASES_API =
  'https://api.github.com/repos/Andydo1991/Study-Planner-App/releases?per_page=15';
export const GITHUB_RELEASES_WEB = 'https://github.com/Andydo1991/Study-Planner-App/releases';

const ALLOWED_HOSTS = new Set<string>([
  'api.github.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
]);

const MAX_REDIRECTS = 5;

export function isAllowedUpdateUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function isAllowedReleasePageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname.toLowerCase() !== 'github.com') return false;
    return parsed.pathname.toLowerCase().startsWith(`/${GITHUB_OWNER}/${GITHUB_REPO}/`.toLowerCase());
  } catch {
    return false;
  }
}

interface HttpGetOptions {
  url: string;
  accept: string;
  appVersion: string;
  timeoutMs: number;
  signal?: AbortSignal | undefined;
}

function openGetStream(options: HttpGetOptions, redirectsLeft = MAX_REDIRECTS): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    if (!isAllowedUpdateUrl(options.url)) {
      reject(new Error(`Disallowed update URL: ${options.url}`));
      return;
    }
    if (options.signal?.aborted) {
      reject(new Error('ABORTED'));
      return;
    }

    const req = https.get(
      options.url,
      {
        headers: {
          Accept: options.accept,
          'User-Agent': `Study-Planner/${options.appVersion}`,
        },
        timeout: options.timeoutMs,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('Too many redirects'));
            return;
          }
          const nextUrl = new URL(location, options.url).toString();
          resolve(openGetStream({ ...options, url: nextUrl }, redirectsLeft - 1));
          return;
        }
        if (status < 200 || status >= 300) {
          res.resume();
          reject(new Error(`HTTP ${status}`));
          return;
        }
        resolve(res);
      },
    );

    const onAbort = (): void => {
      req.destroy(new Error('ABORTED'));
    };

    if (options.signal) {
      options.signal.addEventListener('abort', onAbort, { once: true });
      req.on('close', () => options.signal?.removeEventListener('abort', onAbort));
    }

    req.on('timeout', () => {
      req.destroy(new Error('REQUEST_TIMEOUT'));
    });
    req.on('error', reject);
  });
}

export async function fetchGithubReleases(
  appVersion: string,
  timeoutMs = 12_000,
): Promise<RawGithubRelease[]> {
  const res = await openGetStream({
    url: GITHUB_RELEASES_API,
    accept: 'application/vnd.github+json',
    appVersion,
    timeoutMs,
  });

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  const maxBytes = 2 * 1024 * 1024;
  for await (const chunk of res) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      res.destroy();
      throw new Error('Releases response exceeded size limit');
    }
    chunks.push(buf);
  }

  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('Unexpected GitHub Releases API payload');
  }
  return parsed as RawGithubRelease[];
}

export async function fetchTextAsset(
  url: string,
  appVersion: string,
  maxBytes = 256 * 1024,
): Promise<string> {
  const res = await openGetStream({
    url,
    accept: 'text/plain, application/octet-stream',
    appVersion,
    timeoutMs: 12_000,
  });

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of res) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      res.destroy();
      throw new Error('Checksum asset exceeded size limit');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export interface DownloadAssetOptions {
  url: string;
  partPath: string;
  appVersion: string;
  expectedSize?: number | undefined;
  onProgress: (downloaded: number, total: number) => void;
  signal?: AbortSignal | undefined;
}

function safeUnlink(filePath: string): void {
  try {
    unlinkSync(filePath);
  } catch {
    // Ignore cleanup errors when partial file does not exist
  }
}

export async function downloadAssetToFile(
  options: DownloadAssetOptions,
): Promise<{ sha256: string; size: number }> {
  mkdirSync(dirname(options.partPath), { recursive: true });
  safeUnlink(options.partPath);

  const res = await openGetStream({
    url: options.url,
    accept: 'application/octet-stream',
    appVersion: options.appVersion,
    timeoutMs: 30_000,
    signal: options.signal,
  });

  const headerLen = Number.parseInt(String(res.headers['content-length'] ?? '0'), 10);
  const totalBytes =
    Number.isFinite(headerLen) && headerLen > 0 ? headerLen : (options.expectedSize ?? 0);

  const hash = createHash('sha256');
  const writer = createWriteStream(options.partPath);
  let downloaded = 0;

  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (error: Error): void => {
      if (settled) return;
      settled = true;
      writer.destroy();
      res.destroy();
      safeUnlink(options.partPath);
      reject(error);
    };

    const onAbort = (): void => fail(new Error('ABORTED'));
    if (options.signal) {
      if (options.signal.aborted) {
        fail(new Error('ABORTED'));
        return;
      }
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    res.on('data', (rawChunk: Buffer | string) => {
      const chunk = Buffer.isBuffer(rawChunk) ? rawChunk : Buffer.from(rawChunk);
      hash.update(chunk);
      downloaded += chunk.length;
      options.onProgress(downloaded, totalBytes);
      if (!writer.write(chunk)) {
        res.pause();
        writer.once('drain', () => res.resume());
      }
    });

    res.on('error', (err) => fail(err));
    writer.on('error', (err) => fail(err));

    res.on('end', () => {
      writer.end(() => {
        if (options.signal) options.signal.removeEventListener('abort', onAbort);
        if (settled) return;
        settled = true;
        resolve({ sha256: hash.digest('hex').toLowerCase(), size: downloaded });
      });
    });
  });
}
