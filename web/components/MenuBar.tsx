'use client';

// The macOS menu bar: Apple menu, the focused app's menus (hover switches menus once one is
// open, like the real thing), the Stajyer status item, a language menu and the clock.

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { LANGS } from '@/lib/strings';
import { Apple, Battery, Check, Chevron, Globe, Ring, Wifi } from './icons';
import { StarButton } from './Star';
import { Panel } from './Panel';

export type MenuItem = { label: string; kbd?: string; act?: () => void; disabled?: boolean; checked?: boolean; sub?: MenuItem[] } | 'sep';
export type MenuDef = { id: string; title: React.ReactNode; bold?: boolean; items: MenuItem[] };

function useClock(locale: string) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return '';
  const day = now.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return `${day}  ${time}`;
}

function Items({ items, close }: { items: MenuItem[]; close: () => void }) {
  const [sub, setSub] = useState<number | null>(null);
  return (
    <>
      {items.map((it, i) =>
        it === 'sep' ? (
          <hr key={i} />
        ) : (
          <div key={i} className="mi-wrap" onMouseEnter={() => setSub(it.sub ? i : null)}>
            <button
              className={`mi${it.disabled ? ' dis' : ''}${sub === i ? ' hot' : ''}`}
              disabled={it.disabled}
              onClick={() => {
                if (it.sub) return setSub(i);
                close();
                it.act?.();
              }}
            >
              <span className="mi-check">{it.checked && <Check size={11} />}</span>
              <span className="mi-label">{it.label}</span>
              {it.kbd && <span className="mi-kbd">{it.kbd}</span>}
              {it.sub && <Chevron size={11} className="mi-arrow" />}
            </button>
            {it.sub && sub === i && (
              <div className="mb-menu sub">
                <Items items={it.sub} close={close} />
              </div>
            )}
          </div>
        ),
      )}
    </>
  );
}

export function MenuBar({
  menus,
  meetingLive,
  setMeetingLive,
}: {
  menus: MenuDef[];
  meetingLive: boolean;
  setMeetingLive: (v: boolean) => void;
}) {
  const { t, lang, setLang } = useLang();
  const clock = useClock(t.locale);
  const [open, setOpen] = useState<string | null>(null); // menu id, 'stajyer' or 'lang'

  // Like macOS with a notch: menus that would run under the island are left out.
  const left = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(Infinity);
  useLayoutEffect(() => {
    const measure = () => {
      const slots = [...(left.current?.children ?? [])] as HTMLElement[];
      const limit = window.innerWidth / 2 - 118 - 14; // collapsed island is 236 px wide, centred
      const i = slots.findIndex((el) => el.getBoundingClientRect().right > limit);
      setCut(i < 0 ? Infinity : i);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [menus.map((m) => (typeof m.title === 'string' ? m.title : m.id)).join('|')]);

  useEffect(() => {
    if (!open) return;
    // Menus sit above notifications on a Mac: an open menu or panel dismisses the banner.
    window.dispatchEvent(new Event('stajyer:menu-open'));
    const close = () => setOpen(null);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', esc);
    window.addEventListener('stajyer:menus-close', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', esc);
      window.removeEventListener('stajyer:menus-close', close);
    };
  }, [open]);

  const title = (id: string) => ({
    className: `mb-title${open === id ? ' on' : ''}`,
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      setOpen((o) => (o === id ? null : id));
    },
    onMouseEnter: () => open && open !== id && setOpen(id),
    'data-target': `menu-${id}`,
  });
  const close = () => setOpen(null);

  return (
    <header className="menubar">
      <div className="mb-left" ref={left}>
        {menus.map((m, i) => (
          <div key={m.id} className={`mb-slot${i >= cut ? ' cut' : ''}`} aria-hidden={i >= cut || undefined}>
            {/* The Apple menu's title is a logo: give it the name VoiceOver uses on a Mac. */}
            <button {...title(m.id)} aria-haspopup="menu" aria-expanded={open === m.id} aria-label={typeof m.title === 'string' ? undefined : m.id === 'apple' ? 'Apple' : m.id}>
              {m.bold ? <b>{m.title}</b> : m.title}
            </button>
            <AnimatePresence>
              {open === m.id && (
                <motion.div className="mb-menu" role="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.06 }} onPointerDown={(e) => e.stopPropagation()}>
                  <Items items={m.items} close={close} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <div className="mb-right">
        <StarButton variant="menubar" where="menubar" />
        <div className="mb-slot">
          <button {...title('stajyer')} aria-label="Stajyer" data-target="menubar-stajyer">
            <Ring size={15} />
          </button>
          <AnimatePresence>{open === 'stajyer' && <Panel onClose={close} meetingLive={meetingLive} setMeetingLive={setMeetingLive} />}</AnimatePresence>
        </div>
        <div className="mb-slot">
          <button {...title('lang')} aria-label={t.menu.language} data-target="menubar-lang">
            <span className="mb-lang">
              <Globe size={14} /> {t.short}
            </span>
          </button>
          <AnimatePresence>
            {open === 'lang' && (
              <motion.div className="mb-menu right" role="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.08 }} onPointerDown={(e) => e.stopPropagation()}>
                {LANGS.map((l) => (
                  <button key={l.id} className="mi" onClick={() => (setLang(l.id), close())}>
                    <span className="mi-check">{lang === l.id && <Check size={11} />}</span>
                    <span className="mi-flag">{l.flag}</span>
                    <span className="mi-label">{l.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <span className="mb-icon">
          <Wifi size={16} />
        </span>
        <span className="mb-icon">
          <Battery />
        </span>
        <span className="mb-clock" suppressHydrationWarning>
          {clock}
        </span>
      </div>
    </header>
  );
}

export const AppleLogo = () => <Apple />;
