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
  { code: 'zh-TW', nativeLabel: '繁體中文', intlTag: 'zh-TW' },
  { code: 'fr', nativeLabel: 'Français', intlTag: 'fr-FR' },
  { code: 'de', nativeLabel: 'Deutsch', intlTag: 'de-DE' },
  { code: 'es', nativeLabel: 'Español', intlTag: 'es-ES' },
];

export const I18N_NAMESPACES = [
  'common',
  'modules',
  'settings',
  'notifications',
  'errors',
] as const;

/**
 * Normalizes OS locale strings (e.g., `vi-VN`, `zh-Hans-CN`, `zh-Hant-TW`, `fr-FR`, `de-DE`, `es-ES`)
 * into a supported app locale, falling back to `en`.
 */
export function normalizeOsLocale(rawLocale: string | undefined | null): SupportedLocale {
  if (!rawLocale) return 'en';
  const norm = rawLocale.trim().toLowerCase().replace(/_/g, '-');
  if (norm.startsWith('vi')) return 'vi';
  if (
    norm.startsWith('zh-tw') ||
    norm.startsWith('zh-hk') ||
    norm.startsWith('zh-mo') ||
    norm.startsWith('zh-hant')
  ) {
    return 'zh-TW';
  }
  if (norm === 'zh' || norm.startsWith('zh-cn') || norm.startsWith('zh-hans') || norm.startsWith('zh-sg')) {
    return 'zh-CN';
  }
  if (norm.startsWith('fr')) return 'fr';
  if (norm.startsWith('de')) return 'de';
  if (norm.startsWith('es')) return 'es';
  return 'en';
}

export function getIntlTag(locale: SupportedLocale): string {
  return SUPPORTED_LOCALES.find((l) => l.code === locale)?.intlTag ?? 'en-US';
}
