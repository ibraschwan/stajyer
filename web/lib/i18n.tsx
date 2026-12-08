'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { readStore, writeStore } from './storage';
import { LANGS, loadLang, strings, TR, type Lang, type Strings } from './strings';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Strings };
const LangCtx = createContext<Ctx>({ lang: 'tr', setLang: () => {}, t: TR });

// Turkish by default (that's how the static page is rendered); after mount a saved choice,
// else the browser's language (falling back to English) takes over.
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangRaw] = useState<Lang>('tr');
  // Switch only once the language's strings are here (the rarer ones load on demand).
  const setLangState = useCallback((l: Lang) => {
    loadLang(l).then(() => setLangRaw(l)).catch(() => setLangRaw('en'));
  }, []);
  useEffect(() => {
    const saved = readStore('local', 'stajyer.lang');
    const known = LANGS.find((l) => l.id === saved);
    if (known) return setLangState(known.id);
    const nav = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) => l.toLowerCase());
    const hit = nav.map((n) => LANGS.find((l) => n.startsWith(l.match))).find(Boolean);
    setLangState(hit ? hit.id : 'en');
  }, [setLangState]);
  useEffect(() => {
    document.documentElement.lang = lang;
    // The visitor's language is on screen now: show the page (see the script in app/layout.tsx).
    if (lang !== 'tr') document.documentElement.removeAttribute('data-lang-pending');
    const want = strings(lang).meta.title;
    document.title = want;
    // Next's metadata can write the static (Turkish) <title> back after hydration — it did for
    // English, whose strings are ready at once. Keep the tab title in the visitor's language.
    const keep = new MutationObserver(() => {
      if (document.title !== want) document.title = want;
    });
    keep.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => keep.disconnect();
  }, [lang]);
  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      writeStore('local', 'stajyer.lang', l);
    },
    [setLangState],
  );
  return <LangCtx.Provider value={{ lang, setLang, t: strings(lang) }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);

// "**bold**" → <b>
export function Rich({ text }: { text: string }) {
  // While an answer streams in, a bold run may be open ("**Q1 Bud"): show it bold, not as asterisks.
  if ((text.match(/\*\*/g)?.length ?? 0) % 2) text = text.endsWith('**') ? text.slice(0, -2) : `${text}**`;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}
    </>
  );
}
