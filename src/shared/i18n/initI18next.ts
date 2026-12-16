import i18next, { type i18n as I18nInstance, type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import commonEn from '../../locales/en/common.json';
import errorsEn from '../../locales/en/errors.json';
import modulesEn from '../../locales/en/modules.json';
import notificationsEn from '../../locales/en/notifications.json';
import settingsEn from '../../locales/en/settings.json';
import commonVi from '../../locales/vi/common.json';
import errorsVi from '../../locales/vi/errors.json';
import modulesVi from '../../locales/vi/modules.json';
import notificationsVi from '../../locales/vi/notifications.json';
import settingsVi from '../../locales/vi/settings.json';
import commonZhCn from '../../locales/zh-CN/common.json';
import errorsZhCn from '../../locales/zh-CN/errors.json';
import modulesZhCn from '../../locales/zh-CN/modules.json';
import notificationsZhCn from '../../locales/zh-CN/notifications.json';
import settingsZhCn from '../../locales/zh-CN/settings.json';
import commonZhTw from '../../locales/zh-TW/common.json';
import errorsZhTw from '../../locales/zh-TW/errors.json';
import modulesZhTw from '../../locales/zh-TW/modules.json';
import notificationsZhTw from '../../locales/zh-TW/notifications.json';
import settingsZhTw from '../../locales/zh-TW/settings.json';
import commonFr from '../../locales/fr/common.json';
import errorsFr from '../../locales/fr/errors.json';
import modulesFr from '../../locales/fr/modules.json';
import notificationsFr from '../../locales/fr/notifications.json';
import settingsFr from '../../locales/fr/settings.json';
import commonDe from '../../locales/de/common.json';
import errorsDe from '../../locales/de/errors.json';
import modulesDe from '../../locales/de/modules.json';
import notificationsDe from '../../locales/de/notifications.json';
import settingsDe from '../../locales/de/settings.json';
import commonEs from '../../locales/es/common.json';
import errorsEs from '../../locales/es/errors.json';
import modulesEs from '../../locales/es/modules.json';
import notificationsEs from '../../locales/es/notifications.json';
import settingsEs from '../../locales/es/settings.json';
import type { SupportedLocale } from '../types/dto';
import { I18N_NAMESPACES } from './locales';

export const BUNDLED_RESOURCES: Resource = {
  en: {
    common: commonEn,
    modules: modulesEn,
    settings: settingsEn,
    notifications: notificationsEn,
    errors: errorsEn,
  },
  vi: {
    common: commonVi,
    modules: modulesVi,
    settings: settingsVi,
    notifications: notificationsVi,
    errors: errorsVi,
  },
  'zh-CN': {
    common: commonZhCn,
    modules: modulesZhCn,
    settings: settingsZhCn,
    notifications: notificationsZhCn,
    errors: errorsZhCn,
  },
  'zh-TW': {
    common: commonZhTw,
    modules: modulesZhTw,
    settings: settingsZhTw,
    notifications: notificationsZhTw,
    errors: errorsZhTw,
  },
  fr: {
    common: commonFr,
    modules: modulesFr,
    settings: settingsFr,
    notifications: notificationsFr,
    errors: errorsFr,
  },
  de: {
    common: commonDe,
    modules: modulesDe,
    settings: settingsDe,
    notifications: notificationsDe,
    errors: errorsDe,
  },
  es: {
    common: commonEs,
    modules: modulesEs,
    settings: settingsEs,
    notifications: notificationsEs,
    errors: errorsEs,
  },
};

export async function createMainI18n(initialLocale: SupportedLocale): Promise<I18nInstance> {
  const instance = i18next.createInstance();
  await instance.init({
    lng: initialLocale,
    fallbackLng: 'en',
    ns: [...I18N_NAMESPACES],
    defaultNS: 'common',
    resources: BUNDLED_RESOURCES,
    interpolation: { escapeValue: false },
  });
  return instance;
}

export function initRendererI18n(initialLocale: SupportedLocale = 'en'): I18nInstance {
  if (!i18next.isInitialized) {
    void i18next.use(initReactI18next).init({
      lng: initialLocale,
      fallbackLng: 'en',
      ns: [...I18N_NAMESPACES],
      defaultNS: 'common',
      resources: BUNDLED_RESOURCES,
      interpolation: { escapeValue: false },
    });
  }
  return i18next;
}
