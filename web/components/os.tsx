'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { AppId, Step } from '@/lib/brain';
import { Apple, Arrow, Battery, Check, Doc, Gear, GitHub, Grid, Ring, Video, Wifi } from './icons';

export const GITHUB_URL = 'https://github.com/';
export const RELEASES_URL = 'https://github.com/';

// ---------------------------------------------------------------- wallpaper (our own: midnight blue, luminous waves)

export function Wallpaper() {
  const waves = [
    { d: 'M-100 520 C 300 380, 620 640, 980 500 S 1700 300, 2100 460', w: 2.2, o: 0.55, dur: 28 },
    { d: 'M-100 600 C 360 470, 700 720, 1060 580 S 1720 380, 2100 540', w: 1.4, o: 0.35, dur: 34 },
    { d: 'M-100 700 C 420 560, 760 820, 1120 680 S 1760 470, 2100 640', w: 3, o: 0.28, dur: 40 },
    { d: 'M-100 800 C 380 690, 820 900, 1180 780 S 1800 600, 2100 740', w: 1.2, o: 0.3, dur: 46 },
    { d: 'M-100 430 C 260 320, 640 520, 1000 410 S 1680 230, 2100 360', w: 1, o: 0.22, dur: 52 },
  ];
  return (
    <div className="wallpaper" aria-hidden>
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

// ---------------------------------------------------------------- menu bar

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return '';
  const day = now.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${day} ${time}`;
}

export function MenuBar({ onIsland, onOpen }: { onIsland: () => void; onOpen: (a: AppId) => void }) {
  const clock = useClock();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);
  return (
    <header className="menubar">
      <div className="mb-left">
        <span className="mb-apple">
          <Apple />
        </span>
        <b>Finder</b>
        {['Dosya', 'Düzen', 'Görüntü', 'Git', 'Pencere', 'Yardım'].map((m) => (
          <span key={m} className="mb-item">
            {m}
          </span>
        ))}
      </div>
      <div className="mb-right">
        <button
          className={`mb-status${menu ? ' on' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setMenu((v) => !v)}
          aria-label="Stajyer menüsü"
          data-target="menubar-stajyer"
        >
          <Ring size={15} />
        </button>
        <span className="mb-icon">
          <Wifi size={16} />
        </span>
        <span className="mb-icon">
          <Battery />
        </span>
        <span className="mb-item">TR</span>
        <span className="mb-clock" suppressHydrationWarning>
          {clock}
        </span>
        <AnimatePresence>
          {menu && (
            <motion.div
              className="mb-menu"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="mm-head">
                <Ring size={13} /> Stajyer çalışıyor
              </div>
              <button onClick={() => (setMenu(false), onIsland())}>
                Adayı aç <kbd>⌘⏎</kbd>
              </button>
              <button onClick={() => (setMenu(false), onOpen('about'))}>Nasıl çalışır</button>
              <button onClick={() => (setMenu(false), onOpen('settings'))}>Ayarlar…</button>
              <hr />
              <button onClick={() => (setMenu(false), onOpen('download'))}>Stajyer'i indir</button>
              <a href={GITHUB_URL} target="_blank" rel="noopener">
                GitHub
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- desktop icons + dock

export function DesktopIcons({ onOpen }: { onOpen: (a: AppId) => void }) {
  return (
    <nav className="desk-icons" aria-label="Masaüstü">
      <button className="desk-icon" onClick={() => onOpen('download')} data-target="icon-download">
        <span className="di-img di-blue">
          <Arrow size={30} />
        </span>
        <span className="di-label">Stajyer'i indir</span>
      </button>
      <a className="desk-icon" href={GITHUB_URL} target="_blank" rel="noopener" data-target="icon-github">
        <span className="di-img di-dark">
          <GitHub size={30} />
        </span>
        <span className="di-label">GitHub</span>
      </a>
      <button className="desk-icon" onClick={() => onOpen('about')} data-target="icon-about">
        <span className="di-img di-paper">
          <Doc size={28} />
        </span>
        <span className="di-label">Nasıl çalışır</span>
      </button>
    </nav>
  );
}

type DockItem = { id: string; label: string; icon: React.ReactNode; cls: string; app?: AppId; island?: boolean; href?: string };

export function Dock({ open, onOpen, onIsland }: { open: AppId[]; onOpen: (a: AppId) => void; onIsland: () => void }) {
  const items: (DockItem | 'sep')[] = [
    { id: 'stajyer', label: 'Stajyer', icon: <Ring size={26} />, cls: 'dk-stajyer', island: true },
    { id: 'sheets', label: 'Tablolar', icon: <Grid size={26} />, cls: 'dk-sheets', app: 'sheets' },
    { id: 'meeting', label: 'Toplantı', icon: <Video size={26} />, cls: 'dk-meeting', app: 'meeting' },
    { id: 'settings', label: 'Ayarlar', icon: <Gear size={26} />, cls: 'dk-settings', app: 'settings' },
    { id: 'about', label: 'Nasıl çalışır', icon: <Doc size={25} />, cls: 'dk-about', app: 'about' },
    'sep',
    { id: 'download', label: 'İndir', icon: <Arrow size={26} />, cls: 'dk-download', app: 'download' },
    { id: 'github', label: 'GitHub', icon: <GitHub size={26} />, cls: 'dk-github', href: GITHUB_URL },
  ];
  return (
    <div className="dock-wrap">
      <nav className="dock" aria-label="Dock">
        {items.map((it, i) =>
          it === 'sep' ? (
            <span key={`sep${i}`} className="dock-sep" />
          ) : it.href ? (
            <a key={it.id} className="dock-item" href={it.href} target="_blank" rel="noopener" data-target={`dock-${it.id}`}>
              <span className={`dk-img ${it.cls}`}>{it.icon}</span>
              <span className="dk-tip">{it.label}</span>
            </a>
          ) : (
            <button key={it.id} className="dock-item" onClick={() => (it.island ? onIsland() : it.app && onOpen(it.app))} data-target={`dock-${it.id}`}>
              <span className={`dk-img ${it.cls}`}>{it.icon}</span>
              <span className="dk-tip">{it.label}</span>
              {it.app && open.includes(it.app) && <span className="dk-dot" />}
            </button>
          ),
        )}
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------- notification

export function Notification({ show, onTry, onClose }: { show: boolean; onTry: () => void; onClose: () => void }) {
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
            <b>Stajyer çalışıyor</b>
            <span>Bu Mac canlı bir demo. Adaya bir şey sor; gösterdiği yere tıkla.</span>
          </div>
          <div className="notif-actions">
            <button onClick={onTry}>Dene</button>
            <button onClick={onClose}>Kapat</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- window

export type WinState = { open: boolean; z: number; x: number; y: number; w: number; h: number };

export function Window({
  id,
  title,
  state,
  onClose,
  onFocus,
  onMove,
  children,
  className = '',
}: {
  id: AppId;
  title: string;
  state: WinState;
  onClose: () => void;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const drag = useRef<{ sx: number; sy: number; x: number; y: number } | null>(null);
  return (
    <AnimatePresence>
      {state.open && (
        <motion.section
          key={id}
          className={`win ${className}`}
          style={{ left: state.x, top: state.y, width: state.w, height: state.h, zIndex: 10 + state.z }}
          initial={{ opacity: 0, scale: 0.94, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          onPointerDown={onFocus}
          aria-label={title}
        >
          <div
            className="win-bar"
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = { sx: e.clientX, sy: e.clientY, x: state.x, y: state.y };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d) onMove(d.x + e.clientX - d.sx, Math.max(30, d.y + e.clientY - d.sy));
            }}
            onPointerUp={() => (drag.current = null)}
          >
            <div className="lights">
              <button className="l-close" onClick={onClose} aria-label="Kapat" />
              <span className="l-min" />
              <span className="l-max" />
            </div>
            <span className="win-title">{title}</span>
          </div>
          <div className="win-body">{children}</div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------- pointer (guided steps)

type Rect = { x: number; y: number; w: number; h: number };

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
            <span className="pl-label">
              {usingFallback && fallback ? `Önce: ${fallback.label}` : total > 1 ? `${stepNo}/${total} · ${step.label}` : step.label}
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
