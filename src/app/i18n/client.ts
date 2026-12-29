'use client';

import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import LanguageDetector from 'i18next-browser-languagedetector';

// /zh is the indexable Chinese page, so its URL beats any stored preference
const languageDetector = new LanguageDetector();
languageDetector.addDetector({
  name: 'zhPath',
  lookup: () => (typeof window !== 'undefined' && isZhPath() ? 'zh' : undefined),
});

function isZhPath(): boolean {
  return /^\/zh\/?$/.test(window.location.pathname);
}

i18next
  .use(initReactI18next)
  .use(languageDetector)
  .use(resourcesToBackend((language: string, namespace: string) => {
    return import(`../../../public/locales/${language}/${namespace}.json`);
  }))
  .init({
    fallbackLng: 'en',
    ns: ['common'],
    defaultNS: 'common',
    supportedLngs: ['en', 'zh'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['zhPath', 'querystring', 'cookie', 'localStorage', 'navigator'],
      caches: ['cookie', 'localStorage'],
    },
  });

// Keep <html lang> in sync so screen readers pick the right voice
i18next.on('languageChanged', (lng) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng.startsWith('zh') ? 'zh-Hans' : 'en';
    // Switching to English on /zh must leave that URL, or a reload undoes it
    if (!lng.startsWith('zh') && isZhPath()) {
      window.history.replaceState(null, '', `/${window.location.search}${window.location.hash}`);
    }
  }
});

export default i18next;
