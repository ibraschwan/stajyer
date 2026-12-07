'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Enter, Ring, Sparkle } from './icons';

export type Turn = { q: string; a: string; streaming: boolean };

// **bold** → <b>
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}
    </>
  );
}

export function Island({
  open,
  setOpen,
  turn,
  chips,
  progress,
  onAsk,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  turn: Turn | null;
  chips: string[];
  progress: string | null; // "1/2" while guiding
  onAsk: (text: string) => void;
}) {
  const [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 120);
  }, [open]);

  const submit = (text: string) => {
    onAsk(text);
    setValue('');
  };

  return (
    <div className="island-anchor">
      <motion.div
        layout
        className={`island${open ? ' open' : ''}`}
        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        onClick={() => !open && setOpen(true)}
        role={open ? 'dialog' : 'button'}
        aria-label="Stajyer"
      >
        {!open ? (
          <motion.div layout="position" className="isl-pill">
            <span className="isl-ring">
              <Ring size={13} />
            </span>
            <span className="isl-hint">{progress ? `Adım ${progress}` : 'Stajyer’e sor'}</span>
            {progress ? <span className="isl-live" /> : <kbd className="isl-kbd">⌘⏎</kbd>}
          </motion.div>
        ) : (
          <motion.div layout="position" className="isl-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}>
            <form
              className="isl-input"
              onSubmit={(e) => {
                e.preventDefault();
                if (value.trim()) submit(value);
              }}
            >
              <span className="isl-ring">
                <Ring size={14} />
              </span>
              <input
                ref={input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Bir şey sor… (ör. Tabloya grafik nasıl eklerim?)"
                aria-label="Stajyer'e sor"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false);
                }}
              />
              <button type="submit" className={`isl-send${value.trim() ? ' ready' : ''}`} aria-label="Gönder">
                <Enter size={14} />
              </button>
            </form>

            <AnimatePresence mode="popLayout">
              {turn && (
                <motion.div key={turn.q} className="isl-turn" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {turn.q ? <div className="isl-q">{turn.q}</div> : <div className="isl-q auto"><Sparkle size={12} /> Ekrana bak</div>}
                  <div className={`isl-a${turn.streaming ? ' streaming' : ''}`}>
                    <Rich text={turn.a} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {chips.length > 0 && (
              <div className="isl-chips">
                {chips.map((c) => (
                  <button key={c} onClick={() => submit(c)}>
                    {c}
                  </button>
                ))}
              </div>
            )}

            <div className="isl-foot">
              <span>
                <kbd>⌘</kbd>
                <kbd>⏎</kbd> ekrana bak
              </span>
              <span>
                <kbd>esc</kbd> kapat
              </span>
              <span className="isl-demo">Bu sayfadaki Stajyer kuralları olan bir demo</span>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
