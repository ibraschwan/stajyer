// The demo's "brain": rule-based, on purpose. The real Stajyer thinks with your own agent
// (Claude Code, Codex, Antigravity…) and looks at your real screen; this page can't, so it
// matches a few intents and says so when it doesn't know.

import { EN, strings, TR, type Lang } from './strings';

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

export const suggestions = (lang: Lang) => strings(lang).brain.suggestions;

const norm = (s: string, lang: Lang = 'tr') => s.toLocaleLowerCase(lang === 'tr' ? 'tr' : 'en').replace(/[^\p{L}\p{N}\s]/gu, ' ');
const has = (t: string, words: readonly string[]) => words.some((w) => t.includes(w));
type Kw = keyof (typeof TR)['brain']['kw'];
// A question may be typed in any language: the visitor's own, plus Turkish and English.
const kw = (lang: Lang, k: Kw) => [...strings(lang).brain.kw[k], ...TR.brain.kw[k], ...EN.brain.kw[k]];

export function think(input: string, openApps: AppId[], lang: Lang): Reply {
  const r = strings(lang).brain;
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
  // The two questions people ask before downloading; the answers are the FAQ's own.
  const faq = strings(lang).about.faq;
  if (is('price')) return { text: faq[0][1], open: ['about'], scrollTo: 'sss', chips: [r.suggestions[3]] };
  if (is('windows')) return { text: faq[2][1], open: ['about'], scrollTo: 'sss' };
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
