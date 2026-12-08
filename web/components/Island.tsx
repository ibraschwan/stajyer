'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Rich, useLang } from '@/lib/i18n';
import { Enter, Ring, Sparkle } from './icons';

export type Turn = { q: string; a: string; streaming: boolean };

export function Island({
  open,
  setOpen,
  hidden,
  listening,
  turn,
  chips,
  progress,
  value,
  setValue,
  onAsk,
  lookKey,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  hidden: boolean;
  listening: boolean; // push-to-talk held: the draft is what's being heard
  turn: Turn | null;
  chips: string[];
  progress: string | null; // "1/2" while guiding
  value: string;
  setValue: (v: string) => void;
  onAsk: (text: string) => void;
  lookKey: string;
}) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && !listening) setTimeout(() => input.current?.focus({ preventScroll: true }), 120);
  }, [open, listening]);

  const submit = (text: string) => {
    onAsk(text);
    setValue('');
  };

  return (
    <div className="island-anchor">
      <motion.div className="island-slide" initial={false} animate={{ y: hidden ? -90 : 0, opacity: hidden ? 0 : 1 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <motion.div
        layout
        className={`island${open ? ' open' : ''}`}
        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        onClick={() => !open && setOpen(true)}
        // Reachable from the keyboard like any button: Tab to it, Enter/Space opens it.
        tabIndex={open ? -1 : 0}
        onKeyDown={(e) => {
          if (!open && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        role={open ? 'dialog' : 'button'}
        aria-label="Stajyer"
        data-target="island"
      >
        {!open ? (
          <motion.div layout="position" className="isl-pill">
            <span className="isl-ring">
              <Ring size={13} />
            </span>
            <span className="isl-hint">{progress ? `${t.island.step} ${progress}` : t.island.ask}</span>
            {progress ? <span className="isl-live" /> : <kbd className="isl-kbd">⌘⏎</kbd>}
          </motion.div>
        ) : (
          <motion.div layout="position" className="isl-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}>
            <form
              className={`isl-input${listening ? ' listening' : ''}`}
              onSubmit={(e) => {
                e.preventDefault();
                if (value.trim()) submit(value);
              }}
            >
              <span className="isl-ring">
                <Ring size={14} />
              </span>
              {listening ? (
                <div className="isl-heard">
                  <span className="isl-bars" aria-hidden>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
                    ))}
                  </span>
                  <span className={value ? '' : 'dim'}>{value || t.island.listening}</span>
                </div>
              ) : (
                <input
                  ref={input}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={t.island.placeholder}
                  aria-label={t.island.ask}
                  data-target="island-input"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpen(false);
                  }}
                />
              )}
              <button type="submit" className={`isl-send${value.trim() ? ' ready' : ''}`} aria-label={t.island.send}>
                <Enter size={14} />
              </button>
            </form>

            <AnimatePresence mode="popLayout">
              {turn && (
                <motion.div key={turn.q} className="isl-turn" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {turn.q ? (
                    <div className="isl-q">{turn.q}</div>
                  ) : (
                    <div className="isl-q auto">
                      <Sparkle size={12} /> {t.island.look}
                    </div>
                  )}
                  <div className={`isl-a${turn.streaming ? ' streaming' : ''}`}>
                    <Rich text={turn.a} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {chips.length > 0 && (
              <div className="isl-chips">
                {chips.map((c, i) => (
                  <button key={c} onClick={() => submit(c)} data-target={`chip-${i}`}>
                    {c}
                  </button>
                ))}
              </div>
            )}

            <div className="isl-foot">
              <span>
                <kbd>{lookKey}</kbd> {t.island.lookKey}
              </span>
              <span>
                <kbd>esc</kbd> {t.island.close}
              </span>
              <span className="isl-demo">{t.island.demo}</span>
            </div>
          </motion.div>
        )}
      </motion.div>
      </motion.div>
    </div>
  );
}
