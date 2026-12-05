import { createContext, useContext, useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import {
  formatDate,
  localeStorageKey,
  localizePlace,
  normalizeLocale,
  readStoredLocale,
  translate,
} from './i18n.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(() => {
    try {
      return readStoredLocale(window.localStorage);
    } catch {
      return 'en-HK';
    }
  });
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translate(locale, 'Thomas Express · Deliver a little closer');
    try {
      window.localStorage.setItem(localeStorageKey, locale);
    } catch {
      /* A blocked storage setting must not prevent changing language. */
    }
  }, [locale]);
  return (
    <LanguageContext.Provider
      value={{
        locale,
        setLocale: (value) => setLocale(normalizeLocale(value)),
        t: (message, values) => translate(locale, message, values),
        placeName: (place) => localizePlace(place, locale),
        dateTime: (value) => formatDate(value, locale),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);

export function LanguageSelector() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <label className="language-selector">
      <Languages size={17} aria-hidden="true" />
      <span className="compact-locale" aria-hidden="true">
        {locale === 'zh-HK' ? '繁中' : 'EN'}
      </span>
      <select
        aria-label={t('Language')}
        data-testid="language-selector"
        value={locale}
        onChange={(event) => setLocale(event.target.value)}
      >
        <option value="en-HK" lang="en-HK">
          English
        </option>
        <option value="zh-HK" lang="zh-HK">
          繁體中文（香港）
        </option>
      </select>
    </label>
  );
}
