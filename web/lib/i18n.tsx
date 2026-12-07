'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANGS, STRINGS, type Lang, type Strings } from './strings';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Strings };
const LangCtx = createContext<Ctx>({ lang: 'tr', setLang: () => {}, t: STRINGS.tr });

// Turkish by default (that's how the static page is rendered); after mount a saved choice,
// else the browser's language (falling back to English) takes over.
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('tr');
  useEffect(() => {
    const saved = localStorage.getItem('stajyer.lang');
    const known = LANGS.find((l) => l.id === saved);
    if (known) return setLangState(known.id);
    const nav = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) => l.toLowerCase());
    const hit = nav.map((n) => LANGS.find((l) => n.startsWith(l.match))).find(Boolean);
    setLangState(hit ? hit.id : 'en');
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = STRINGS[lang].meta.title;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('stajyer.lang', l);
  }, []);
  return <LangCtx.Provider value={{ lang, setLang, t: STRINGS[lang] }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);

// "**bold**" → <b>
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}
    </>
  );
}
