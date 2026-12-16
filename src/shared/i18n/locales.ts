import type { SupportedLocale } from '../types/dto';

export interface LocaleDefinition {
  code: SupportedLocale;
  nativeLabel: string;
  intlTag: string;
}

export const SUPPORTED_LOCALES: LocaleDefinition[] = [
  { code: 'en', nativeLabel: 'English', intlTag: 'en-US' },
  { code: 'vi', nativeLabel: 'Tiếng Việt', intlTag: 'vi-VN' },
  { code: 'zh-CN', nativeLabel: '简体中文', intlTag: 'zh-CN' },
];

export const I18N_NAMESPACES = [
  'common',
  'modules',
  'settings',
  'notifications',
  'errors',
] as const;

/**
 * Normalizes OS locale strings (e.g., `vi-VN`, `zh-Hans-CN`, `zh-SG`, `en-GB`)
 * into a supported app locale, falling back to `en`.
 */
export function normalizeOsLocale(rawLocale: string | undefined | null): SupportedLocale {
  if (!rawLocale) return 'en';
  const norm = rawLocale.trim().toLowerCase();
  if (norm.startsWith('vi')) {
    return 'vi';
  }
  if (norm === 'zh-cn' || norm.startsWith('zh-hans') || norm === 'zh-sg' || norm === 'zh_cn') {
    return 'zh-CN';
  }
  return 'en';
}

export function getIntlTag(locale: SupportedLocale): string {
  return SUPPORTED_LOCALES.find((l) => l.code === locale)?.intlTag ?? 'en-US';
}
