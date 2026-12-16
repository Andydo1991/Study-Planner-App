import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import commonEn from '../locales/en/common.json';
import errorsEn from '../locales/en/errors.json';
import modulesEn from '../locales/en/modules.json';
import notificationsEn from '../locales/en/notifications.json';
import settingsEn from '../locales/en/settings.json';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    ns: ['common', 'modules', 'settings', 'notifications', 'errors'],
    defaultNS: 'common',
    resources: {
      en: {
        common: commonEn,
        modules: modulesEn,
        settings: settingsEn,
        notifications: notificationsEn,
        errors: errorsEn,
      },
    },
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
