'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { AppId, Step } from '@/lib/brain';
import { Rich, useLang } from '@/lib/i18n';
import { Arrow, Check, Doc, Gear, GitHub, Grid, Ring, Video } from './icons';
import { GITHUB_URL } from './links';

export { GITHUB_URL, RELEASES_URL } from './links';
// ---------------------------------------------------------------- wallpaper (our own: midnight blue, luminous waves)

export function Wallpaper({ onPress }: { onPress?: () => void }) {
  const waves = [
    { d: 'M-100 520 C 300 380, 620 640, 980 500 S 1700 300, 2100 460', w: 2.2, o: 0.55, dur: 28 },
    { d: 'M-100 600 C 360 470, 700 720, 1060 580 S 1720 380, 2100 540', w: 1.4, o: 0.35, dur: 34 },
    { d: 'M-100 700 C 420 560, 760 820, 1120 680 S 1760 470, 2100 640', w: 3, o: 0.28, dur: 40 },
    { d: 'M-100 800 C 380 690, 820 900, 1180 780 S 1800 600, 2100 740', w: 1.2, o: 0.3, dur: 46 },
    { d: 'M-100 430 C 260 320, 640 520, 1000 410 S 1680 230, 2100 360', w: 1, o: 0.22, dur: 52 },
  ];
  return (
    <div className="wallpaper" aria-hidden onPointerDown={onPress}>
      <svg viewBox="0 0 2000 1200" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="wp-a" cx="22%" cy="18%" r="60%">
            <stop offset="0" stopColor="#3d5ee8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#3d5ee8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wp-b" cx="82%" cy="88%" r="55%">
            <stop offset="0" stopColor="#7b5cff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#7b5cff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wp-c" cx="10%" cy="95%" r="45%">
            <stop offset="0" stopColor="#1fb6ff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#1fb6ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wp-line" x1="0" x2="1">
            <stop offset="0" stopColor="#8fb2ff" stopOpacity="0" />
            <stop offset="0.35" stopColor="#c9d8ff" stopOpacity="1" />
            <stop offset="0.7" stopColor="#8fb2ff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#b59bff" stopOpacity="0" />
          </linearGradient>
          <filter id="wp-glow" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        <rect width="2000" height="1200" fill="#060a1c" />
        <rect width="2000" height="1200" fill="url(#wp-a)" />
        <rect width="2000" height="1200" fill="url(#wp-b)" />
        <rect width="2000" height="1200" fill="url(#wp-c)" />
        {waves.map((w, i) => (
          <g key={i} className="wave" style={{ animationDuration: `${w.dur}s` }}>
            <path d={w.d} stroke="url(#wp-line)" strokeWidth={w.w * 5} opacity={w.o * 0.5} fill="none" filter="url(#wp-glow)" />
            <path d={w.d} stroke="url(#wp-line)" strokeWidth={w.w} opacity={w.o} fill="none" />
          </g>
        ))}
      </svg>
      <div className="grain" />
    </div>
  );
}

// ---------------------------------------------------------------- desktop icons + dock

export function DesktopIcons({ onOpen }: { onOpen: (a: AppId) => void }) {
  const { t } = useLang();
  return (
    <nav className="desk-icons" aria-label="Desktop">
      <button className="desk-icon" onDoubleClick={() => onOpen('settings')} onClick={() => onOpen('settings')} data-target="icon-settings">
        <span className="di-img di-gray">
          <Gear size={30} />
        </span>
        <span className="di-label">{t.icons.settings}</span>
      </button>
      <button className="desk-icon" onClick={() => onOpen('download')} data-target="icon-download">
        <span className="di-img di-blue">
          <Arrow size={30} />
        </span>
        <span className="di-label">{t.icons.download}</span>
      </button>
      <a className="desk-icon" href={GITHUB_URL} target="_blank" rel="noopener" data-target="icon-github">
        <span className="di-img di-dark">
          <GitHub size={30} />
        </span>
        <span className="di-label">{t.icons.github}</span>
      </a>
      <button className="desk-icon" onClick={() => onOpen('about')} data-target="icon-about">
        <span className="di-img di-paper">
          <Doc size={28} />
        </span>
        <span className="di-label">{t.icons.about}</span>
      </button>
    </nav>
  );
}

type DockItem = { id: string; icon: React.ReactNode; cls: string; app?: AppId; island?: boolean; href?: string };

export function Dock({ open, onOpen, onIsland, hidden }: { open: AppId[]; onOpen: (a: AppId) => void; onIsland: () => void; hidden: boolean }) {
  const { t } = useLang();
  const items: (DockItem | 'sep')[] = [
    { id: 'stajyer', icon: <Ring size={26} />, cls: 'dk-stajyer', island: true },
    { id: 'sheets', icon: <Grid size={26} />, cls: 'dk-sheets', app: 'sheets' },
    { id: 'meeting', icon: <Video size={26} />, cls: 'dk-meeting', app: 'meeting' },
    { id: 'settings', icon: <Gear size={26} />, cls: 'dk-settings', app: 'settings' },
    { id: 'about', icon: <Doc size={25} />, cls: 'dk-about', app: 'about' },
    'sep',
    { id: 'download', icon: <Arrow size={26} />, cls: 'dk-download', app: 'download' },
    { id: 'github', icon: <GitHub size={26} />, cls: 'dk-github', href: GITHUB_URL },
  ];
  const label = (id: string) => t.dock[id as keyof typeof t.dock];
  return (
    <div className={`dock-wrap${hidden ? ' away' : ''}`}>
      <nav className="dock" aria-label="Dock">
        {items.map((it, i) =>
          it === 'sep' ? (
            <span key={`sep${i}`} className="dock-sep" />
          ) : it.href ? (
            <a key={it.id} className="dock-item" href={it.href} target="_blank" rel="noopener" data-target={`dock-${it.id}`}>
              <span className={`dk-img ${it.cls}`}>{it.icon}</span>
              <span className="dk-tip">{label(it.id)}</span>
            </a>
          ) : (
            <button key={it.id} className="dock-item" onClick={() => (it.island ? onIsland() : it.app && onOpen(it.app))} data-target={`dock-${it.id}`}>
              <span className={`dk-img ${it.cls}`}>{it.icon}</span>
              <span className="dk-tip">{label(it.id)}</span>
              {((it.app && open.includes(it.app)) || it.island) && <span className="dk-dot" />}
            </button>
          ),
        )}
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------- notification

export function Notification({
  show,
  mode,
  onPrimary,
  onSecondary,
  onClose,
}: {
  show: boolean;
  mode: 'start' | 'end';
  onPrimary: () => void;
  onSecondary: () => void;
  onClose: () => void;
}) {
  const { t } = useLang();
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="notif"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          role="status"
        >
          <span className="notif-icon">
            <Ring size={20} />
          </span>
          <div className="notif-text">
            <b>{mode === 'start' ? t.notif.title : t.notif.endTitle}</b>
            <span>{mode === 'start' ? t.notif.body : t.notif.endBody}</span>
          </div>
          <div className="notif-actions">
            <button onClick={onPrimary}>{mode === 'start' ? t.notif.watch : t.notif.again}</button>
            <button onClick={mode === 'start' ? onSecondary : onClose}>{mode === 'start' ? t.notif.try : t.notif.close}</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- window

export type WinState = { open: boolean; min: boolean; zoom: boolean; z: number; x: number; y: number; w: number; h: number };

// Drag from any element marked data-drag (the title bar, or a settings window's toolbar).
export function Window({
  id,
  title,
  state,
  onClose,
  onFocus,
  onMove,
  onMin,
  onZoom,
  children,
  className = '',
  bare = false,
  fixed = false,
  focused,
}: {
  id: AppId;
  title: string;
  state: WinState;
  onClose: () => void;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onMin: () => void;
  onZoom: () => void;
  children: React.ReactNode;
  className?: string;
  bare?: boolean; // no title bar: the content draws its own (System Settings style)
  fixed?: boolean; // fixed-size panel: minimise and zoom are disabled
  focused: boolean;
}) {
  const drag = useRef<{ sx: number; sy: number; x: number; y: number } | null>(null);
  const box = state.zoom
    ? { left: 8, top: 40, width: 'calc(100vw - 16px)', height: 'calc(100vh - 130px)' }
    : { left: state.x, top: state.y, width: state.w, height: state.h };
  const lights = (
    <div className="lights">
      <button className="l-close" onClick={onClose} aria-label="close" data-target={`close-${id}`} />
      {/* Fixed-size panels (the About box) can't be minimised or zoomed on a Mac: those two are grey. */}
      <button className="l-min" onClick={onMin} aria-label="minimize" disabled={fixed} />
      <button className="l-max" onClick={onZoom} aria-label="zoom" disabled={fixed} />
    </div>
  );
  return (
    <AnimatePresence>
      {state.open && !state.min && (
        <motion.section
          key={id}
          className={`win ${className}${bare ? ' bare' : ''}${focused ? ' focused' : ''}`}
          style={{ ...box, zIndex: 10 + state.z }}
          initial={{ opacity: 0, scale: 0.94, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 300, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          onPointerDown={(e) => {
            onFocus();
            const el = e.target as HTMLElement;
            if (!el.closest('[data-drag]') || el.closest('button, input, a, select, textarea') || state.zoom) return;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { sx: e.clientX, sy: e.clientY, x: state.x, y: state.y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) onMove(d.x + e.clientX - d.sx, Math.max(30, d.y + e.clientY - d.sy));
          }}
          onPointerUp={() => (drag.current = null)}
          onDoubleClick={(e) => (e.target as HTMLElement).closest('[data-drag]') && !(e.target as HTMLElement).closest('button') && onZoom()}
          aria-label={title}
        >
          {bare ? (
            <div className="win-lights-float">{lights}</div>
          ) : (
            <div className="win-bar" data-drag>
              {lights}
              <span className="win-title">{title}</span>
            </div>
          )}
          <div className="win-body">{children}</div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- the visitor's own cursor during the tour

export function Ghost({ pos }: { pos: { x: number; y: number; on: boolean; click: number } }) {
  return (
    <div className="ghost-layer" aria-hidden>
      <motion.div
        className="ghost"
        initial={false}
        animate={{ x: pos.x, y: pos.y, opacity: pos.on ? 1 : 0 }}
        transition={{ x: { type: 'spring', stiffness: 70, damping: 17 }, y: { type: 'spring', stiffness: 70, damping: 17 }, opacity: { duration: 0.3 } }}
      >
        <svg width="22" height="30" viewBox="0 0 22 30">
          <path d="M2 1.5v23.2l5.6-5.3 3.6 8.4 3.9-1.7-3.5-8.3H19L2 1.5Z" fill="#000" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
        <AnimatePresence>
          {pos.click > 0 && (
            <motion.span key={pos.click} className="ghost-click" initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 1.6, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

// Keys being pressed during the tour (⌘ ⏎, right ⌥ held, control).
export function Keycaps({ keys }: { keys: { caps: string[]; held?: string } | null }) {
  return (
    <AnimatePresence>
      {keys && (
        <motion.div className="keycaps" initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={{ type: 'spring', stiffness: 380, damping: 28 }}>
          {keys.caps.map((k) => (
            <motion.kbd key={k} initial={{ y: 0 }} animate={{ y: [0, 3, 0] }} transition={{ duration: 0.25, delay: 0.1 }}>
              {k}
            </motion.kbd>
          ))}
          {keys.held && <span>{keys.held}</span>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// The narrator: what the tour is showing right now.
export function TourBar({ caption, step, total, onStop }: { caption: string | null; step: number; total: number; onStop: () => void }) {
  const { t } = useLang();
  return (
    <AnimatePresence>
      {caption !== null && (
        <motion.div className="tourbar" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
          <span className="tb-live">
            <i /> {t.tour.playing}
          </span>
          {/* keyed fade-in only: an exit + mode="wait" left the caption invisible when captions changed quickly */}
          <motion.span key={caption} className="tb-cap" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <Rich text={caption} />
          </motion.span>
          <span className="tb-dots">
            {Array.from({ length: total }, (_, i) => (
              <i key={i} className={i < step ? 'done' : i === step ? 'now' : ''} />
            ))}
          </span>
          <button onClick={onStop}>{t.tour.stop}</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- pointer (guided steps)

type Rect = { x: number; y: number; w: number; h: number };

// Put the label beside the target, not under it: under it sits what comes next (a menu's items, a link).
const LABEL_ROOM = 200;
// Where the label goes: right of the outline, else left, else below; never off screen and never
// over the open island (it sat on the island's answer text when the target was just left of it).
const side = (r: Rect, text: string) => {
  if (typeof window === 'undefined') return 'below';
  const w = Math.min(LABEL_ROOM, text.length * 7.5 + 24);
  const isl = document.querySelector('.island.open')?.getBoundingClientRect();
  const free = (x: number, y: number) =>
    x >= 0 && x + w <= window.innerWidth && !(isl && x < isl.right && x + w > isl.left && y < isl.bottom && y + 32 > isl.top);
  const midY = r.y + r.h / 2 - 16;
  if (free(r.x + r.w + 18, midY)) return 'right';
  if (free(r.x - 18 - w, midY)) return 'left';
  return 'below';
};

export function Pointer({
  step,
  fallback,
  stepNo,
  total,
  tick,
}: {
  step: Step | null;
  fallback: Step | null; // when the step's control isn't on screen (e.g. its menu closed), point at the previous one
  stepNo: number;
  total: number;
  tick: { x: number; y: number; k: number } | null;
}) {
  const first = useLang().t.pointerFirst;
  const [rect, setRect] = useState<Rect | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false });

  // Follow the target (windows can move, menus open) every frame while a step is active.
  useEffect(() => {
    if (!step) {
      setRect(null);
      return;
    }
    let raf = 0;
    const find = (s: Step | null) => {
      if (!s) return null;
      const el = document.querySelector<HTMLElement>(`[data-target="${s.target}"]`);
      const r = el?.getBoundingClientRect();
      return r && r.width > 0 ? r : null;
    };
    const loop = () => {
      let r = find(step);
      const fb = !r && !!fallback;
      if (fb) r = find(fallback);
      setUsingFallback(fb);
      if (r) {
        setRect((prev) => (prev && prev.x === r.left && prev.y === r.top && prev.w === r.width && prev.h === r.height ? prev : { x: r.left, y: r.top, w: r.width, h: r.height }));
      } else setRect(null);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [step, fallback]);

  useEffect(() => {
    if (rect) setCursor({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, visible: true });
    else if (!step) setCursor((c) => ({ ...c, visible: false }));
  }, [rect, step]);

  const labelText = step ? (usingFallback && fallback ? `${first}: ${fallback.label}` : total > 1 ? `${stepNo}/${total} · ${step.label}` : step.label) : '';
  return (
    <div className="pointer-layer" aria-hidden>
      <AnimatePresence>
        {step && rect && (
          <motion.div
            key={usingFallback && fallback ? fallback.target : step.target}
            className="pl-box"
            initial={{ opacity: 0, scale: 1.25 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            style={{ left: rect.x - 6, top: rect.y - 6, width: rect.w + 12, height: rect.h + 12 }}
          >
            <span className={`pl-label ${side(rect, labelText)}`}>
              {labelText}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <motion.svg
        className="pl-cursor"
        width="30"
        height="30"
        viewBox="0 0 34 34"
        initial={false}
        animate={{ x: cursor.x - 4, y: cursor.y - 3, opacity: cursor.visible ? 1 : 0 }}
        transition={{ x: { type: 'spring', stiffness: 90, damping: 16 }, y: { type: 'spring', stiffness: 90, damping: 16 }, opacity: { duration: 0.25 } }}
      >
        <defs>
          <linearGradient id="pl-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5b8efb" />
            <stop offset="1" stopColor="#2f6bf5" />
          </linearGradient>
        </defs>
        <path d="M5 3.5 28 14.6c1.2.6 1.1 2.3-.2 2.7l-9.3 2.8-4.3 8.7c-.6 1.2-2.3 1.1-2.8-.1L3 5.6C2.5 4.3 3.8 2.9 5 3.5Z" fill="url(#pl-g)" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </motion.svg>
      <AnimatePresence>
        {tick && (
          <motion.div
            key={tick.k}
            className="pl-tick"
            style={{ left: tick.x, top: tick.y }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
          >
            <Check size={18} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
