// The self-playing demo: a ghost of the visitor's cursor uses the real UI (real clicks on
// real controls), so everything it shows is what a visitor can do themselves.

import type { Strings } from '@/lib/strings';

type CapKey = keyof Strings['tour']['caps'];

export type TourApi = {
  signal: AbortSignal;
  t: () => Strings;
  caption: (key: CapKey, i: number) => void;
  ghostTo: (x: number, y: number) => void;
  ghostClick: () => void;
  keys: (k: { caps: string[]; held?: string } | null) => void;
  ask: (q: string) => void;
  openIsland: (v: boolean) => void;
  listen: (v: boolean) => void;
  draft: (s: string) => void;
  hide: (v: boolean) => void;
  settingsPage: (p: string) => void;
  fresh: () => void; // clear the island's last answer
};

export const TOUR_STEPS = 10;

export async function runTour(api: TourApi) {
  const { signal } = api;
  const sleep = (ms: number) =>
    new Promise<void>((res, rej) => {
      if (signal.aborted) return rej(new Error('stopped'));
      const id = setTimeout(res, ms);
      signal.addEventListener('abort', () => (clearTimeout(id), rej(new Error('stopped'))), { once: true });
    });

  const find = async (target: string, timeout = 4000) => {
    const t0 = Date.now();
    for (;;) {
      const el = document.querySelector<HTMLElement>(`[data-target="${target}"]`);
      const r = el?.getBoundingClientRect();
      if (el && r && r.width > 0) return el;
      if (Date.now() - t0 > timeout) throw new Error(`tour: ${target} not found`);
      await sleep(80);
    }
  };
  const move = async (target: string) => {
    const el = await find(target);
    const r = el.getBoundingClientRect();
    api.ghostTo(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2);
    await sleep(900);
    return el;
  };
  const click = async (target: string) => {
    const el = await move(target);
    api.ghostClick();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    el.click();
    await sleep(250);
  };
  // wait until the island has finished streaming its answer
  const answered = async () => {
    await sleep(400);
    for (let i = 0; i < 120 && document.querySelector('.isl-a.streaming'); i++) await sleep(100);
  };

  // 0 · intro
  api.caption('intro', 0);
  await sleep(3400);

  // 1 · open a spreadsheet
  api.caption('open', 1);
  await click('dock-sheets');
  await sleep(1400);

  // 2 · ⌘⏎: look at the screen
  api.caption('look', 2);
  api.keys({ caps: ['⌘', '⏎'] });
  await sleep(450);
  api.ask('');
  await sleep(500);
  api.keys(null);
  await answered();
  await sleep(1200);
  await click('chip-0');

  // 3 · it points, you click; it notices
  api.caption('guide', 3);
  await answered();
  await sleep(1000);
  await click('ekle');
  await sleep(1300);
  await click('grafik');
  await sleep(2200);

  // 4 · push to talk
  api.caption('talk', 4);
  const t = api.t();
  api.openIsland(true);
  api.keys({ caps: [t.keys.rightOpt], held: t.tour.held });
  api.draft('');
  api.listen(true);
  await sleep(700);
  const spoken = t.tour.spoken;
  for (let i = 1; i <= spoken.length; i++) {
    api.draft(spoken.slice(0, i));
    await sleep(38);
  }
  await sleep(600);
  api.listen(false);
  api.keys(null);
  api.draft('');
  api.ask(spoken);

  // 5 · meeting notes
  api.caption('meeting', 5);
  await answered();
  await sleep(1300);
  await click('notlar');
  await sleep(3200);

  // 6 · pick the agent from the menu bar
  api.caption('agent', 6);
  api.openIsland(false);
  await click('menubar-stajyer');
  await sleep(600);
  await click('pn-agent');
  await sleep(700);
  await click('pn-agent-codex');
  await sleep(1300);
  api.settingsPage('agents');
  await click('pn-settings');
  await sleep(2400);

  // 7 · deterministic tracking: everything above, read not guessed
  api.caption('track', 7);
  await click('set-tracking');
  await sleep(3600);

  // 8 · one key hides it
  api.caption('hide', 8);
  await move('island');
  api.keys({ caps: ['control'] });
  await sleep(300);
  api.hide(true);
  await sleep(500);
  api.keys(null);
  await sleep(1300);
  api.keys({ caps: ['control'] });
  await sleep(300);
  api.hide(false);
  await sleep(500);
  api.keys(null);
  await sleep(1200);

  // 9 · your turn: tidy up first (close Settings with its own red button), then hand over
  await click('close-settings');
  await sleep(500);
  api.caption('end', 9);
  api.fresh();
  await click('island');
  await sleep(2600);
}
