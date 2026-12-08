'use client';

import { readStore, writeStore } from '@/lib/storage';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type AppId, type Reply, type Step, suggestions, think } from '@/lib/brain';
import { useLang } from '@/lib/i18n';
import { LANGS } from '@/lib/strings';
import { About, Download, InfoBox, Meeting, Sheets } from './apps';
import { DEFAULT_PREFS, DemoCtx, type LogEntry, type Prefs, recording } from './ctx';
import { Island, type Turn } from './Island';
import { Apple } from './icons';
import { GITHUB_URL } from './links';
import { type MenuDef, MenuBar } from './MenuBar';
import { DesktopIcons, Dock, Ghost, Keycaps, Notification, Pointer, TourBar, Wallpaper, Window, type WinState } from './os';
import { SettingsApp } from './SettingsApp';
import { runTour, TOUR_STEPS, type TourApi } from './tour';

const APPS: AppId[] = ['sheets', 'meeting', 'about', 'download', 'settings', 'info'];

// Default window frames, relative to the viewport. Every window ends above the band the tour
// bar and the Dock use (bottom 175 px), shrinking and moving up on short screens.
function frames(W: number, H: number): Record<AppId, Pick<WinState, 'x' | 'y' | 'w' | 'h'>> {
  const cx = (w: number) => Math.max(16, Math.round((W - w) / 2));
  const sw = Math.min(860, W - 40);
  const floor = H - 175;
  const fit = (f: { x: number; y: number; w: number; h: number }) => {
    const h = Math.max(240, Math.min(f.h, floor - 110));
    return { ...f, h, y: Math.max(40, Math.min(f.y, floor - h)) };
  };
  return {
    // The open island reaches ~260 px down; on tall enough screens these start below it.
    sheets: fit({ w: Math.min(760, W - 40), h: 460, x: cx(Math.min(760, W - 40)) - 60, y: Math.max(270, Math.round(H * 0.27)) }),
    meeting: fit({ w: Math.min(820, W - 40), h: 460, x: cx(Math.min(820, W - 40)) + 40, y: Math.max(266, Math.round(H * 0.27)) }),
    about: fit({ w: Math.min(640, W - 40), h: 455, x: Math.max(24, Math.round(W * 0.1)), y: Math.max(270, Math.round(H * 0.27)) }),
    download: fit({ w: 380, h: 470, x: cx(380) + 120, y: Math.max(250, Math.round(H * 0.25)) }),
    settings: fit({ w: sw, h: 600, x: cx(sw) - 20, y: Math.max(110, Math.round(H * 0.13)) }),
    info: fit({ w: 300, h: 260, x: cx(300), y: Math.max(270, Math.round(H * 0.27)) }),
  };
}

// "⌘ ⏎", "⌥ Space": the same notation the shortcut recorder writes.
function comboOf(e: KeyboardEvent) {
  const mods = [e.ctrlKey && '⌃', e.altKey && '⌥', e.shiftKey && '⇧', e.metaKey && '⌘'].filter(Boolean);
  const key = e.code === 'Space' ? 'Space' : e.key === 'Enter' ? '⏎' : e.code.replace(/^Key|^Digit/, '');
  return [...mods, key].join(' ');
}

const now = (locale: string) => new Date().toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function Desktop() {
  const { t, lang, setLang } = useLang();
  const [wins, setWins] = useState<Record<AppId, WinState> | null>(null);
  const z = useRef(1);
  const [islandOpen, setIslandOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState('');
  const [turn, setTurn] = useState<Turn | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [guide, setGuide] = useState<{ steps: Step[]; idx: number } | null>(null);
  const [tick, setTick] = useState<{ x: number; y: number; k: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [notif, setNotif] = useState<'start' | 'end' | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [settingsPage, setSettingsPage] = useState('general');
  const [meetingLive, setMeetingLive] = useState(true);
  const [dockHidden, setDockHidden] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  // tour
  const [caption, setCaption] = useState<string | null>(null);
  const [tourStep, setTourStep] = useState(0);
  const [keys, setKeys] = useState<{ caps: string[]; held?: string } | null>(null);
  const [ghost, setGhost] = useState({ x: 0, y: 0, on: false, click: 0 });
  const tourAbort = useRef<AbortController | null>(null);
  const streamTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tRef = useRef(t);
  tRef.current = t;
  // The tour keeps the ask() it started with; read the language at call time, or a tour that
  // began before the visitor's language loaded answers in Turkish under English captions.
  const langRef = useRef(lang);
  langRef.current = lang;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const guideRef = useRef(guide);
  guideRef.current = guide;

  const setPrefs = useCallback((patch: Partial<Prefs>) => setPrefsState((p) => ({ ...p, ...patch })), []);
  const addLog = useCallback((text: string) => {
    if (!prefsRef.current.tracking) return;
    setLog((l) => [{ k: Date.now() + Math.random(), time: now(tRef.current.locale), text }, ...l].slice(0, 40));
  }, []);

  const appName = useCallback((a: AppId | null) => {
    const n = tRef.current.appName;
    return a === 'sheets' ? n.sheets : a === 'meeting' ? n.meeting : a ? n.stajyer : n.finder;
  }, []);
  const winName = useCallback((a: AppId) => tRef.current.titles[a] || appName(a), [appName]);

  useEffect(() => {
    const f = frames(window.innerWidth, window.innerHeight);
    setWins(Object.fromEntries(APPS.map((a) => [a, { ...f[a], open: false, min: false, zoom: false, z: 0 }])) as Record<AppId, WinState>);
  }, []);

  const focused: AppId | null = useMemo(() => {
    if (!wins) return null;
    const vis = APPS.filter((a) => wins[a].open && !wins[a].min);
    return vis.length ? vis.reduce((m, a) => (wins[a].z > wins[m].z ? a : m)) : null;
  }, [wins]);

  const winsRef = useRef(wins);
  winsRef.current = wins;
  const focus = useCallback(
    (a: AppId) => {
      const w = winsRef.current;
      if (!w || w[a].z === Math.max(...APPS.map((x) => w[x].z))) return;
      addLog(tRef.current.act.focused(winName(a)));
      const zz = ++z.current;
      setWins((v) => (v ? { ...v, [a]: { ...v[a], z: zz } } : v));
    },
    [addLog, winName],
  );
  const open = useCallback(
    (a: AppId) => {
      const w = winsRef.current;
      if (!w) return;
      addLog(w[a].open && !w[a].min ? tRef.current.act.focused(winName(a)) : tRef.current.act.opened(winName(a)));
      const zz = ++z.current;
      setWins((v) => (v ? { ...v, [a]: { ...v[a], open: true, min: false, z: zz } } : v));
    },
    [addLog, winName],
  );
  const close = useCallback(
    (a: AppId) => {
      addLog(tRef.current.act.closed(winName(a)));
      setWins((v) => (v ? { ...v, [a]: { ...v[a], open: false, zoom: false } } : v));
    },
    [addLog, winName],
  );
  const patchWin = useCallback((a: AppId, p: Partial<WinState>) => setWins((w) => (w ? { ...w, [a]: { ...w[a], ...p } } : w)), []);
  const openApps = wins ? APPS.filter((a) => wins[a].open && !wins[a].min) : [];
  const openAppsRef = useRef(openApps);
  openAppsRef.current = openApps;

  // ---- ask: answer streams in word by word, then the guided steps start
  const ask = useCallback(
    (text: string) => {
      setIslandOpen(true);
      setHidden(false);
      setNotif(null);
      setToast(null);
      addLog(tRef.current.act.asked(text.trim()));
      const reply: Reply = think(text, openAppsRef.current, langRef.current);
      if (reply.settingsPage) setSettingsPage(reply.settingsPage);
      reply.open?.forEach(open);
      setGuide(null);
      setChips([]);
      if (streamTimer.current) clearTimeout(streamTimer.current);
      // Words and the spaces between them; CJK has no spaces, so each of its characters is a
      // piece of its own (else a Japanese or Chinese answer appears all at once instead of streaming).
      const words = reply.text.match(/\s+|[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]|[^\s\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+/g) ?? [reply.text];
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
    [open, addLog],
  );

  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;
  const toggleHidden = useCallback(
    (v?: boolean) => {
      const next = v ?? !hiddenRef.current;
      if (next === hiddenRef.current) return;
      hiddenRef.current = next;
      addLog(next ? tRef.current.act.hidden : tRef.current.act.shown);
      setHidden(next);
    },
    [addLog],
  );

  // ---- keyboard: the look / toggle shortcuts from Settings, Esc, and a lone Control tap = hide
  useEffect(() => {
    let ctrlDown = 0;
    let ctrlClean = false;
    let lastTap = 0;
    const onDown = (e: KeyboardEvent) => {
      if (recording.on) return;
      if (e.key === 'Control') {
        ctrlDown = Date.now();
        ctrlClean = true;
        return;
      }
      ctrlClean = false;
      const combo = comboOf(e);
      const p = prefsRef.current;
      if (combo === p.keys.look || (p.keys.look === '⌘ ⏎' && combo === '⌃ ⏎')) {
        e.preventDefault();
        ask('');
      } else if (combo === p.keys.toggle) {
        e.preventDefault();
        setHidden(false);
        setIslandOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setIslandOpen(false);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key !== 'Control' || !ctrlClean || Date.now() - ctrlDown > 400 || recording.on) return;
      if (prefsRef.current.hideKey !== 'control') return;
      const nowMs = Date.now();
      if (prefsRef.current.tapMode === 1 && nowMs - lastTap > 400) {
        lastTap = nowMs;
        return;
      }
      lastTap = 0;
      toggleHidden();
    };
    // Control held for a click (right-click on a Mac), a scroll (zoom) or a tab switch is not a "tap".
    const dirty = () => (ctrlClean = false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('pointerdown', dirty, true);
    window.addEventListener('wheel', dirty, true);
    window.addEventListener('blur', dirty);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('pointerdown', dirty, true);
      window.removeEventListener('wheel', dirty, true);
      window.removeEventListener('blur', dirty);
    };
  }, [ask, toggleHidden]);

  // ---- deterministic step tracking + activity log: every click is read, not guessed
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest?.('button, a, [role=switch], .sys-row.click') as HTMLElement | null;
      if (el) {
        const label = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32);
        const win = el.closest('.win');
        const app = win ? APPS.find((a) => win.classList.contains(`win-${a}`)) ?? null : null;
        if (label && !['close', 'minimize', 'zoom'].includes(label)) addLog(tRef.current.act.clicked(label, app ? appName(app) : el.closest('.menubar') ? tRef.current.act.menubar : tRef.current.act.desktop));
      }
      const g = guideRef.current;
      if (!g || g.idx < 0) return;
      const st = g.steps[g.idx];
      const hit = (e.target as HTMLElement).closest?.(`[data-target="${st.target}"]`);
      if (!hit) return;
      const r = hit.getBoundingClientRect();
      setTick({ x: r.left + r.width / 2, y: r.top + r.height / 2, k: Date.now() });
      setTimeout(() => setTick(null), 900);
      addLog(tRef.current.act.step(st.label));
      const next = g.idx + 1;
      if (next < g.steps.length) {
        setGuide({ ...g, idx: -1 }); // between steps
        setTimeout(() => setGuide({ steps: g.steps, idx: next }), 450);
      } else {
        setGuide(null);
        setToast(g.steps.length > 1 ? tRef.current.toast.all : tRef.current.toast.one);
        setTimeout(() => setToast(null), 2600);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [addLog, appName]);

  const current = guide && guide.idx >= 0 ? guide.steps[guide.idx] : null;
  const previous = guide && guide.idx > 0 ? guide.steps[guide.idx - 1] : null;

  // Never point at something hidden behind another window: raise the window that holds the target.
  // If the open island covers the target, fold it to its pill (it keeps showing "Step 1/2").
  useEffect(() => {
    if (!current) return;
    const id = setTimeout(() => {
      const el = document.querySelector(`[data-target="${current.target}"]`);
      const win = el?.closest('.win');
      const a = win && APPS.find((x) => win.classList.contains(`win-${x}`));
      if (a) focus(a);
      const t = el?.getBoundingClientRect();
      const isl = document.querySelector('.island.open')?.getBoundingClientRect();
      if (t && isl && t.top < isl.bottom + 8 && t.bottom > isl.top && t.left < isl.right && t.right > isl.left) setIslandOpen(false);
    }, 60);
    return () => clearTimeout(id);
  }, [current, focus]);

  // ---- reset
  const reset = useCallback(() => {
    tourAbort.current?.abort();
    const f = frames(window.innerWidth, window.innerHeight);
    setWins(Object.fromEntries(APPS.map((a) => [a, { ...f[a], open: false, min: false, zoom: false, z: 0 }])) as Record<AppId, WinState>);
    setIslandOpen(false);
    setHidden(false);
    setTurn(null);
    setChips([]);
    setGuide(null);
    setDraft('');
    setLog([]);
    setPrefsState(DEFAULT_PREFS);
    setSettingsPage('general');
    setMeetingLive(true);
    setDockHidden(false);
    setNotif(null);
    setToast(tRef.current.toast.reset);
    setTimeout(() => setToast(null), 1800);
  }, []);

  // ---- the tour: a scripted minute that drives the real UI; any real touch hands control back
  const stopTour = useCallback(() => {
    const wasRunning = !!tourAbort.current;
    tourAbort.current?.abort();
    tourAbort.current = null;
    setCaption(null);
    setKeys(null);
    setListening(false);
    setGhost((g) => ({ ...g, on: false }));
    if (wasRunning) {
      // Stopped mid-scene: don't leave the island hidden or a half-spoken sentence in its input.
      setDraft('');
      toggleHidden(false);
    }
  }, [toggleHidden]);

  const playTour = useCallback(() => {
    stopTour();
    const ac = new AbortController();
    tourAbort.current = ac;
    setNotif(null);
    window.dispatchEvent(new Event('stajyer:menus-close'));
    const f = frames(window.innerWidth, window.innerHeight);
    setWins(Object.fromEntries(APPS.map((a) => [a, { ...f[a], open: false, min: false, zoom: false, z: 0 }])) as Record<AppId, WinState>);
    setIslandOpen(false);
    setHidden(false);
    setTurn(null);
    setChips([]);
    setGuide(null);
    setDraft('');
    setPrefsState((p) => ({ ...p, pointing: true, tracking: true, agent: 'claude' }));
    setGhost({ x: window.innerWidth / 2, y: Math.round(window.innerHeight * 0.5), on: true, click: 0 }); // clear of the tour bar's text
    const api: TourApi = {
      signal: ac.signal,
      t: () => tRef.current,
      caption: (key, i) => {
        const t = tRef.current;
        // The first thing a visitor reads: what Stajyer is, then what this page is.
        setCaption(key === 'intro' ? `**${t.about.h1}** ${t.tour.caps.intro}` : t.tour.caps[key]);
        setTourStep(i);
      },
      ghostTo: (x, y) => setGhost((g) => ({ ...g, x, y, on: true })),
      ghostClick: () => setGhost((g) => ({ ...g, click: g.click + 1 })),
      keys: setKeys,
      ask,
      openIsland: (v) => setIslandOpen(v),
      listen: setListening,
      draft: setDraft,
      hide: (v) => toggleHidden(v),
      settingsPage: setSettingsPage,
      fresh: () => {
        setTurn(null);
        setChips([]);
        setGuide(null);
      },
    };
    runTour(api)
      .then(() => {
        if (ac.signal.aborted) return;
        tourAbort.current = null;
        setCaption(null);
        setGhost((g) => ({ ...g, on: false }));
        setNotif('end');
      })
      .catch(() => {});
  }, [ask, stopTour, toggleHidden]);

  // A real (trusted) touch, key or scroll stops the tour; the tour's own clicks are synthetic.
  useEffect(() => {
    const onReal = (e: Event) => {
      if (!e.isTrusted || !tourAbort.current) return;
      if ((e.target as HTMLElement)?.closest?.('.tourbar')) return;
      stopTour();
    };
    for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, onReal, true);
    return () => {
      for (const ev of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(ev, onReal, true);
    };
  }, [stopTour]);

  // First visit in this tab: play the tour by itself. Afterwards: offer it.
  useEffect(() => {
    if (!wins || window.innerWidth <= 820) return; // phones get the plain page
    // Returning in this tab, or asked the OS for less motion: offer the tour instead of playing it.
    if (readStore('session', 'stajyer.toured') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = setTimeout(() => setNotif('start'), 900);
      return () => clearTimeout(id);
    }
    writeStore('session', 'stajyer.toured', '1');
    const id = setTimeout(playTour, 1400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wins === null]);

  // ---- menus
  const m = t.menu;
  const name = appName(focused);
  const menus: MenuDef[] = [
    {
      id: 'apple',
      title: <Apple />,
      items: [
        { label: m.about, act: () => open('info') },
        'sep',
        { label: m.settings, kbd: '⌘,', act: () => open('settings') },
        { label: m.download, act: () => open('download') },
        'sep',
        { label: m.watch, act: playTour },
        { label: m.language, sub: LANGS.map((l) => ({ label: `${l.flag}  ${l.name}`, checked: l.id === lang, act: () => setLang(l.id) })) },
        'sep',
        { label: m.reset, act: reset },
      ],
    },
    {
      id: 'app',
      bold: true,
      title: name,
      items: [
        { label: m.about, act: () => open('info') },
        { label: m.settings, kbd: '⌘,', act: () => open('settings') },
        'sep',
        { label: m.watch, act: playTour },
      ],
    },
    {
      id: 'file',
      title: m.file,
      items: [
        { label: m.newWindow, kbd: '⌘N', disabled: true },
        { label: m.closeWindow, kbd: '⌘W', disabled: !focused, act: () => focused && close(focused) },
      ],
    },
    {
      id: 'edit',
      title: m.edit,
      items: [
        { label: m.undo, kbd: '⌘Z', disabled: true },
        'sep',
        { label: m.cut, kbd: '⌘X', disabled: true },
        { label: m.copy, kbd: '⌘C', disabled: true },
        { label: m.paste, kbd: '⌘V', disabled: true },
        { label: m.selectAll, kbd: '⌘A', disabled: true },
      ],
    },
    {
      id: 'view',
      title: m.view,
      items: [
        {
          label: fullscreen ? m.exitFullscreen : m.fullscreen,
          kbd: '⌃⌘F',
          act: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()).catch?.(() => {}),
        },
        { label: dockHidden ? m.showDock : m.hideDock, kbd: '⌥⌘D', act: () => setDockHidden((v) => !v) },
      ],
    },
    {
      id: 'go',
      title: m.go,
      items: [
        { label: t.dock.sheets, act: () => open('sheets') },
        { label: t.dock.meeting, act: () => open('meeting') },
        { label: t.titles.settings, act: () => open('settings') },
        { label: t.dock.about, act: () => open('about') },
        { label: t.dock.download, act: () => open('download') },
        'sep',
        { label: m.github, act: () => window.open(GITHUB_URL, '_blank', 'noopener') },
      ],
    },
    {
      id: 'window',
      title: m.window,
      items: [
        { label: m.minimize, kbd: '⌘M', disabled: !focused, act: () => focused && patchWin(focused, { min: true }) },
        { label: m.zoom, disabled: !focused, act: () => focused && wins && patchWin(focused, { zoom: !wins[focused].zoom }) },
        'sep',
        {
          label: m.bringAll,
          disabled: !wins || !APPS.some((a) => wins[a].open),
          act: () => setWins((w) => (w ? (Object.fromEntries(APPS.map((a) => [a, w[a].open ? { ...w[a], min: false } : w[a]])) as Record<AppId, WinState>) : w)),
        },
        'sep',
        ...(wins && APPS.some((a) => wins[a].open)
          ? APPS.filter((a) => wins[a].open).map((a) => ({ label: winName(a) || t.menu.about, checked: a === focused, act: () => open(a) }))
          : [{ label: m.noWindows, disabled: true }]),
      ],
    },
    {
      id: 'help',
      title: m.help,
      items: [
        { label: m.askStajyer, kbd: '⌘⏎', act: () => (setHidden(false), setIslandOpen(true)) },
        { label: m.watch, act: playTour },
        { label: t.dock.about, act: () => open('about') },
      ],
    },
  ];

  useEffect(() => {
    const dismiss = () => setNotif(null);
    window.addEventListener('stajyer:menu-open', dismiss);
    return () => window.removeEventListener('stajyer:menu-open', dismiss);
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const demo = useMemo(
    () => ({
      prefs,
      setPrefs,
      log,
      open,
      ask,
      openIsland: () => (setHidden(false), setIslandOpen(true)),
      hidden,
      setHidden: (v: boolean) => toggleHidden(v),
      settingsPage,
      setSettingsPage,
      playTour,
      reset,
    }),
    [prefs, setPrefs, log, open, ask, hidden, toggleHidden, settingsPage, playTour, reset],
  );

  // Before the visitor asks anything, the island offers the suggestions.
  const shownChips = turn ? chips : suggestions(lang);

  return (
    <DemoCtx.Provider value={demo}>
      <div className="desktop-root">
        {/* A click on the empty desktop folds the island, like clicking outside any popover. */}
        <Wallpaper onPress={() => setIslandOpen(false)} />
        <MenuBar menus={menus} meetingLive={meetingLive} setMeetingLive={setMeetingLive} />
        <Island
          open={islandOpen}
          setOpen={setIslandOpen}
          hidden={hidden}
          listening={listening}
          turn={turn}
          chips={shownChips}
          progress={guide ? `${Math.max(0, guide.idx) + 1}/${guide.steps.length}` : null}
          value={draft}
          setValue={setDraft}
          onAsk={ask}
          lookKey={prefs.keys.look}
        />
        <DesktopIcons onOpen={open} />

        {wins &&
          APPS.map((a) => (
            <Window
              key={a}
              id={a}
              title={t.titles[a]}
              state={wins[a]}
              focused={a === focused}
              bare={a === 'settings'}
              onClose={() => close(a)}
              onFocus={() => focus(a)}
              onMove={(x, y) => patchWin(a, { x, y })}
              onMin={() => patchWin(a, { min: true })}
              onZoom={() => patchWin(a, { zoom: !wins[a].zoom })}
              className={`win-${a}`}
              fixed={a === 'info'}
            >
              {a === 'sheets' && <Sheets />}
              {a === 'meeting' && <Meeting live={meetingLive} />}
              {a === 'about' && <About />}
              {a === 'download' && <Download />}
              {a === 'settings' && <SettingsApp />}
              {a === 'info' && <InfoBox />}
            </Window>
          ))}

        <Dock open={openApps} onOpen={open} onIsland={() => (setHidden(false), setIslandOpen(true))} hidden={dockHidden} />
        <Notification
          show={!!notif && !caption}
          mode={notif ?? 'start'}
          onPrimary={playTour}
          onSecondary={() => {
            setNotif(null);
            setIslandOpen(true);
          }}
          onClose={() => setNotif(null)}
        />
        <Pointer step={prefs.pointing ? current : null} fallback={previous} stepNo={guide ? guide.idx + 1 : 0} total={guide ? guide.steps.length : 0} tick={tick} />
        <AnimatePresence>
          {toast && (
            <motion.div className="toast" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
        <Keycaps keys={keys} />
        <TourBar caption={caption} step={tourStep} total={TOUR_STEPS} onStop={stopTour} />
        <Ghost pos={ghost} />
      </div>
    </DemoCtx.Provider>
  );
}
