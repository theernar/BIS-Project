import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useSession } from './session';
import { getPreferences, savePreferences } from './preferences.functions';
import { changeLanguage, getLanguage, subscribeLanguage, type Language } from './i18n-core';
export { t, tIn, getLanguage, LANGUAGES } from './i18n-core';
export function useLanguage() { return useSyncExternalStore(subscribeLanguage, getLanguage, () => 'kk' as Language); }
let revision = 0;
export function LanguageProvider({ children }: { children: ReactNode }) {
  const session = useSession();
  const language = useLanguage();
  useEffect(() => {
    let active = true;
    const startRevision = revision;
    if (!session?.token) { changeLanguage('kk'); return; }
    const key = `aza-language:${session.seller_id}`;
    const cached = localStorage.getItem(key);
    changeLanguage(cached === 'en' || cached === 'ru' ? cached : 'kk');
    void getPreferences({ data: { token: session.token } }).then(result => {
      if (active && startRevision === revision) { changeLanguage(result.language); localStorage.setItem(key, result.language); }
    }).catch(() => {});
    return () => { active = false; };
  }, [session?.token, session?.seller_id]);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return children;
}
export async function selectLanguage(next: Language, token: string, sellerId: string) {
  revision++;
  changeLanguage(next);
  localStorage.setItem(`aza-language:${sellerId}`, next);
  await savePreferences({ data: { token, language: next } });
}
