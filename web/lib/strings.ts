// Every visible word on stajyer.app. "**x**" renders bold. Turkish is the source; the
// other locales are typed against it, so a missing key is a type error.

import { en } from './locales/en';
import { tr, type Strings } from './locales/tr';

export type { Strings };
export type Lang = 'tr' | 'en' | 'pt' | 'es' | 'de' | 'fr' | 'it' | 'ja' | 'zh';

// Turkish and English ship with the page; the other seven load only when chosen
// (they are ~50 KB gzipped together, most visitors never need them).
const LOADED: Partial<Record<Lang, Strings>> = { tr, en };
const LOADERS: Record<Exclude<Lang, 'tr' | 'en'>, () => Promise<Strings>> = {
  pt: () => import('./locales/pt').then((m) => m.pt),
  es: () => import('./locales/es').then((m) => m.es),
  de: () => import('./locales/de').then((m) => m.de),
  fr: () => import('./locales/fr').then((m) => m.fr),
  it: () => import('./locales/it').then((m) => m.it),
  ja: () => import('./locales/ja').then((m) => m.ja),
  zh: () => import('./locales/zh').then((m) => m.zh),
};

/** Strings for a language that is loaded (falls back to Turkish until it is). */
export const strings = (l: Lang): Strings => LOADED[l] ?? tr;
export const isLoaded = (l: Lang) => !!LOADED[l];
export async function loadLang(l: Lang): Promise<Strings> {
  if (LOADED[l]) return LOADED[l]!;
  const s = await LOADERS[l as keyof typeof LOADERS]();
  LOADED[l] = s;
  return s;
}
export { tr as TR, en as EN };

export const LANGS: { id: Lang; flag: string; name: string; match: string }[] = [
  { id: 'tr', flag: '🇹🇷', name: 'Türkçe', match: 'tr' },
  { id: 'en', flag: '🇺🇸', name: 'English (US)', match: 'en' },
  { id: 'pt', flag: '🇧🇷', name: 'Português (Brasil)', match: 'pt' },
  { id: 'es', flag: '🇪🇸', name: 'Español', match: 'es' },
  { id: 'de', flag: '🇩🇪', name: 'Deutsch', match: 'de' },
  { id: 'fr', flag: '🇫🇷', name: 'Français', match: 'fr' },
  { id: 'it', flag: '🇮🇹', name: 'Italiano', match: 'it' },
  { id: 'ja', flag: '🇯🇵', name: '日本語', match: 'ja' },
  { id: 'zh', flag: '🇨🇳', name: '简体中文', match: 'zh' },
];
