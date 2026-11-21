import translations from './translations.json';
export type Language = 'kk' | 'en' | 'ru';
export const LANGUAGES = { kk: 'Қазақша', en: 'English', ru: 'Русский' };
let language: Language = 'kk';
const listeners = new Set<() => void>();
export const getLanguage = () => language;
export const subscribeLanguage = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function changeLanguage(next: Language) { language = next; listeners.forEach(l => l()); }
export function t(text: string): string {
  if (language === 'kk') return text;
  const entry = (translations as Record<string, string[]>)[text.trim()];
  return entry ? text.replace(text.trim(), entry[language === 'en' ? 0 : 1] ?? text.trim()) : text;
}
/** Translate into an explicit language (used where a widget has its own language switch). */
export function tIn(text: string, lang: Language): string {
  if (lang === 'kk') return text;
  const entry = (translations as Record<string, string[]>)[text.trim()];
  return entry ? text.replace(text.trim(), entry[lang === 'en' ? 0 : 1] ?? text.trim()) : text;
}
