'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type AppId, type Reply, type Step, SUGGESTIONS, think } from '@/lib/brain';
import { About, Download, Meeting, Settings, Sheets } from './apps';
import { Island, type Turn } from './Island';
import { DesktopIcons, Dock, MenuBar, Notification, Pointer, Wallpaper, Window, type WinState } from './os';

const TITLES: Record<AppId, string> = {
  sheets: 'Tablolar — Q1 Bütçesi',
  meeting: 'Toplantı — Ürün planlama',
  about: 'Nasıl çalışır',
  download: 'Stajyer’i indir',
  settings: 'Stajyer Ayarları',
};

// Default window frames, relative to the viewport.
function frames(W: number, H: number): Record<AppId, Omit<WinState, 'open' | 'z'>> {
  const cx = (w: number) => Math.max(16, Math.round((W - w) / 2));
  return {
    sheets: { w: Math.min(760, W - 40), h: Math.min(500, H - 330), x: cx(Math.min(760, W - 40)) - 60, y: Math.max(230, Math.round(H * 0.26)) },
    meeting: { w: Math.min(820, W - 40), h: Math.min(470, H - 320), x: cx(Math.min(820, W - 40)) + 40, y: Math.max(226, Math.round(H * 0.25)) },
    about: { w: Math.min(640, W - 40), h: Math.min(600, H - 250), x: Math.max(24, Math.round(W * 0.1)), y: Math.max(130, Math.round(H * 0.15)) },
    download: { w: 380, h: 430, x: cx(380) + 120, y: Math.max(220, Math.round(H * 0.24)) },
    settings: { w: Math.min(640, W - 40), h: 440, x: cx(Math.min(640, W - 40)) + 30, y: Math.max(220, Math.round(H * 0.24)) },
  };
}

const APPS: AppId[] = ['sheets', 'meeting', 'about', 'download', 'settings'];

export function Desktop() {
  const [wins, setWins] = useState<Record<AppId, WinState> | null>(null);
  const z = useRef(1);
  const [islandOpen, setIslandOpen] = useState(false);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [chips, setChips] = useState<string[]>(SUGGESTIONS);
  const [guide, setGuide] = useState<{ steps: Step[]; idx: number } | null>(null);
  const [tick, setTick] = useState<{ x: number; y: number; k: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [notif, setNotif] = useState(false);
  const streamTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const f = frames(window.innerWidth, window.innerHeight);
    setWins(Object.fromEntries(APPS.map((a) => [a, { ...f[a], open: false, z: 0 }])) as Record<AppId, WinState>);
    const t = setTimeout(() => setNotif(true), 900);
    return () => clearTimeout(t);
  }, []);

  const focus = useCallback((a: AppId) => setWins((w) => (w ? { ...w, [a]: { ...w[a], z: ++z.current } } : w)), []);
  const open = useCallback((a: AppId) => setWins((w) => (w ? { ...w, [a]: { ...w[a], open: true, z: ++z.current } } : w)), []);
  const close = useCallback((a: AppId) => setWins((w) => (w ? { ...w, [a]: { ...w[a], open: false } } : w)), []);
  const move = useCallback((a: AppId, x: number, y: number) => setWins((w) => (w ? { ...w, [a]: { ...w[a], x, y } } : w)), []);
  const openApps = wins ? APPS.filter((a) => wins[a].open) : [];

  // ---- ask: answer streams in word by word, then the guided steps start
  const ask = useCallback(
    (text: string) => {
      setIslandOpen(true);
      setNotif(false);
      setToast(null);
      const reply: Reply = think(text, openApps);
      reply.open?.forEach(open);
      setGuide(null);
      setChips([]);
      if (streamTimer.current) clearTimeout(streamTimer.current);
      const words = reply.text.split(/(\s+)/);
      let i = 0;
      setTurn({ q: text.trim(), a: '', streaming: true });
      const step = () => {
        i += 2;
        const done = i >= words.length;
        setTurn({ q: text.trim(), a: words.slice(0, i).join(''), streaming: !done });
        if (!done) streamTimer.current = setTimeout(step, 38);
        else {
          setChips(reply.chips ?? []);
          if (reply.steps?.length) setTimeout(() => setGuide({ steps: reply.steps!, idx: 0 }), 350);
          if (reply.scrollTo) setTimeout(() => document.getElementById(reply.scrollTo!)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
        }
      };
      streamTimer.current = setTimeout(step, 280);
    },
    [openApps, open],
  );

  // ---- ⌘⏎ anywhere = "look at the screen"; Esc closes the island
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        ask('');
      } else if (e.key === 'Escape') {
        setIslandOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ask]);

  // ---- deterministic step tracking: a click on the pointed control ticks it off
  useEffect(() => {
    if (!guide) return;
    const onClick = (e: MouseEvent) => {
      const st = guide.steps[guide.idx];
      const hit = (e.target as HTMLElement).closest?.(`[data-target="${st.target}"]`);
      if (!hit) return;
      const r = hit.getBoundingClientRect();
      setTick({ x: r.left + r.width / 2, y: r.top + r.height / 2, k: Date.now() });
      setTimeout(() => setTick(null), 900);
      const next = guide.idx + 1;
      if (next < guide.steps.length) setTimeout(() => setGuide({ steps: guide.steps, idx: next }), 450);
      else {
        setGuide(null);
        setToast(guide.steps.length > 1 ? 'Tüm adımlar tamam ✓' : 'Tamam ✓');
        setTimeout(() => setToast(null), 2600);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [guide]);

  const current = guide ? guide.steps[guide.idx] : null;

  // Never point at something hidden behind another window: raise the window that holds the target.
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => {
      const win = document.querySelector(`[data-target="${current.target}"]`)?.closest('.win');
      const id = win && APPS.find((a) => win.classList.contains(`win-${a}`));
      if (id) focus(id);
    }, 60);
    return () => clearTimeout(t);
  }, [current, focus]);
  const previous = guide && guide.idx > 0 ? guide.steps[guide.idx - 1] : null;

  return (
    <div className="desktop-root">
      <Wallpaper />
      <MenuBar onIsland={() => setIslandOpen(true)} onOpen={open} />
      <Island
        open={islandOpen}
        setOpen={setIslandOpen}
        turn={turn}
        chips={chips}
        progress={guide ? `${guide.idx + 1}/${guide.steps.length}` : null}
        onAsk={ask}
      />
      <DesktopIcons onOpen={open} />

      {wins &&
        APPS.map((a) => (
          <Window key={a} id={a} title={TITLES[a]} state={wins[a]} onClose={() => close(a)} onFocus={() => focus(a)} onMove={(x, y) => move(a, x, y)} className={`win-${a}`}>
            {a === 'sheets' && <Sheets />}
            {a === 'meeting' && <Meeting />}
            {a === 'about' && <About />}
            {a === 'download' && <Download />}
            {a === 'settings' && <Settings />}
          </Window>
        ))}

      <Dock open={openApps} onOpen={open} onIsland={() => setIslandOpen(true)} />
      <Notification
        show={notif}
        onTry={() => {
          setNotif(false);
          setIslandOpen(true);
        }}
        onClose={() => setNotif(false)}
      />
      <Pointer step={current} fallback={previous} stepNo={guide ? guide.idx + 1 : 0} total={guide ? guide.steps.length : 0} tick={tick} />
      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
