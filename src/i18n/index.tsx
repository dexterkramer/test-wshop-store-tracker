import { languageFor } from './language';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { deviceLocales } from './deviceLocales';
import en from './en.json';
import fr from './fr.json';

export { languageFor };

const catalogs: Record<'fr' | 'en', typeof fr> = { fr, en };

const LanguageContext = createContext<ReturnType<typeof languageFor> | null>(null);

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguage] = useState(() => languageFor(deviceLocales()));
  useEffect(() => {
    const refresh = () => setLanguage(languageFor(deviceLocales()));
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    if (typeof window !== 'undefined') window.addEventListener?.('languagechange', refresh);
    return () => {
      subscription.remove();
      if (typeof window !== 'undefined') window.removeEventListener?.('languagechange', refresh);
    };
  }, []);
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext) ?? languageFor(deviceLocales());
}

export function useMessages() {
  return catalogs[useLanguage()];
}
