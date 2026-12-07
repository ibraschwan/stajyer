// Every visible word on stajyer.app. "**x**" renders bold. Turkish is the source; the
// other locales are typed against it, so a missing key is a type error.

import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { it } from './locales/it';
import { ja } from './locales/ja';
import { pt } from './locales/pt';
import { tr, type Strings } from './locales/tr';
import { zh } from './locales/zh';

export type { Strings };
export type Lang = 'tr' | 'en' | 'pt' | 'es' | 'de' | 'fr' | 'it' | 'ja' | 'zh';

export const STRINGS: Record<Lang, Strings> = { tr, en, pt, es, de, fr, it, ja, zh };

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
