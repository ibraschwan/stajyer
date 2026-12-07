// The demo's "brain": rule-based, on purpose. The real Stajyer thinks with your own agent
// (Claude Code, Codex, Antigravity…) and looks at your real screen; this page can't, so it
// matches a few intents and says so when it doesn't know.

import { STRINGS, type Lang } from './strings';

export type AppId = 'sheets' | 'meeting' | 'about' | 'download' | 'settings' | 'info';

export type Step = { target: string; label: string };

export type Reply = {
  text: string; // **bold** allowed
  open?: AppId[];
  steps?: Step[];
  chips?: string[];
  scrollTo?: string; // section id inside the About window
  settingsPage?: string;
};

export const suggestions = (lang: Lang) => STRINGS[lang].brain.suggestions;

const norm = (s: string, lang: Lang = 'tr') => s.toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en').replace(/[^\p{L}\p{N}\s]/gu, ' ');
const has = (t: string, words: readonly string[]) => words.some((w) => t.includes(w));
type Kw = keyof (typeof STRINGS)['tr']['brain']['kw'];
// A question may be typed in any language: the visitor's own, plus Turkish and English.
const kw = (lang: Lang, k: Kw) => [...STRINGS[lang].brain.kw[k], ...STRINGS.tr.brain.kw[k], ...STRINGS.en.brain.kw[k]];

export function think(input: string, openApps: AppId[], lang: Lang): Reply {
  const r = STRINGS[lang].brain;
  const t = norm(input, lang);
  const is = (k: Kw) => has(t, kw(lang, k).map((w) => norm(w, lang)));
  const chart = (): Reply => ({
    text: r.chart,
    open: ['sheets'],
    steps: [
      { target: 'ekle', label: r.labels.ekle },
      { target: 'grafik', label: r.labels.grafik },
    ],
  });

  if (!t.trim()) {
    // ⌘⏎ with nothing typed: "look at the screen"
    if (openApps.includes('sheets')) return { text: r.lookSheets, chips: [r.show] };
    if (openApps.includes('meeting')) return { text: r.lookMeeting, steps: [{ target: 'notlar', label: r.labels.notlar }] };
    return { text: r.lookEmpty, chips: r.suggestions };
  }

  if (is('show') && openApps.includes('sheets')) return chart();
  if (is('chart')) return chart();

  if (is('meeting')) {
    return { text: r.meeting, open: ['meeting'], steps: [{ target: 'notlar', label: r.labels.notlar }] };
  }
  if (is('download')) {
    return { text: r.download, open: ['download'], steps: [{ target: 'indir-btn', label: r.labels.indir }] };
  }
  if (is('agents')) {
    return { text: r.agents, open: ['settings'], settingsPage: 'agents', steps: [{ target: 'ajan-secici', label: r.labels.ajan }] };
  }
  if (is('github')) {
    return { text: r.github, steps: [{ target: 'icon-github', label: r.labels.github }] };
  }
  if (is('privacy')) {
    return { text: r.privacy, open: ['about'], scrollTo: 'gizlilik' };
  }
  if (is('tracking')) {
    return { text: r.tracking, open: ['settings'], settingsPage: 'tracking', steps: [{ target: 'live-log', label: r.labels.log }] };
  }
  if (is('settings')) {
    return { text: r.settings, open: ['settings'], settingsPage: 'general' };
  }
  if (is('pointing')) {
    return { ...chart(), text: r.pointing };
  }
  if (is('whoami')) {
    return { text: r.whoami, open: ['about'], chips: r.suggestions };
  }
  return { text: r.fallback, chips: r.suggestions };
}
