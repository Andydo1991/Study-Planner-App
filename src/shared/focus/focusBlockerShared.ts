export const SUGGESTED_DISTRACTION_SITES = [
  'youtube.com',
  'facebook.com',
  'instagram.com',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'reddit.com',
  'twitch.tv',
  'netflix.com',
  'discord.com',
] as const;

export const SUGGESTED_STUDY_SITES = [
  'wikipedia.org',
  'khanacademy.org',
  'scholar.google.com',
  'docs.google.com',
  'classroom.google.com',
  'quizlet.com',
  'desmos.com',
  'wolframalpha.com',
] as const;

const SCHEME_PREFIX_RE = /^[a-z][a-z0-9+.-]*:\/\//i;
const HOST_CHAR_RE = /^[a-z0-9.-]+$/i;

export function normalizeAppIdentifier(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  const parts = trimmed.split(/[\\/]/);
  const base = (parts[parts.length - 1] ?? trimmed).trim();
  return base.replace(/\.(exe|app)$/i, '');
}

export function normalizeSiteRule(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || /\s/.test(trimmed)) return '';

  const withoutScheme = trimmed.replace(SCHEME_PREFIX_RE, '');
  const withoutFragment = withoutScheme.split('#')[0] ?? '';
  const withoutQuery = withoutFragment.split('?')[0] ?? '';
  const withoutTrailingSlash = withoutQuery.replace(/\/+$/, '');
  if (!withoutTrailingSlash) return '';

  const slashIdx = withoutTrailingSlash.indexOf('/');
  const rawHost = slashIdx === -1 ? withoutTrailingSlash : withoutTrailingSlash.slice(0, slashIdx);
  const rawPath = slashIdx === -1 ? '' : withoutTrailingSlash.slice(slashIdx);

  const hostWithoutPort = rawHost.split(':')[0] ?? '';
  const cleanHost = hostWithoutPort.replace(/^www\./, '');
  if (!cleanHost || !HOST_CHAR_RE.test(cleanHost)) return '';
  if (cleanHost === 'localhost') {
    return rawPath ? `localhost${rawPath}` : 'localhost';
  }
  if (!cleanHost.includes('.') || cleanHost.startsWith('.') || cleanHost.endsWith('.')) {
    return '';
  }

  return rawPath ? `${cleanHost}${rawPath}` : cleanHost;
}
