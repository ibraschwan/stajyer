'use client';

// "Stajyer Settings": laid out like macOS System Settings, with the real app's settings.

import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { LANGS, type Lang } from '@/lib/strings';
import { AGENTS, agentOf, recording, useDemo } from './ctx';
import { Activity, Arrow, Check, Chevron, Command, Cpu, Cursor, Doc, EyeOff, Gear, GitHub, Globe, Hand, Info, Island, Lock, Mic, Monitor, Ring, Search } from './icons';
import { GITHUB_URL, RELEASES_URL } from './links';
import { Card, Popup, Row, Segmented, Toggle } from './ui';

type PageId = 'general' | 'shortcuts' | 'agents' | 'instructions' | 'screen' | 'pointing' | 'tracking' | 'meeting' | 'permissions' | 'privacy' | 'about';

const NAV: { group: 'basics' | 'ai' | 'help' | 'system'; items: { id: PageId; icon: React.ReactNode; color: string; rows: string[] }[] }[] = [
  {
    group: 'basics',
    items: [
      { id: 'general', icon: <Gear size={14} />, color: '#8e8e93', rows: ['language', 'cwd', 'tools'] },
      { id: 'shortcuts', icon: <Command size={14} />, color: '#8e8e93', rows: ['look', 'toggle', 'ptt', 'hideKey', 'tapMode'] },
    ],
  },
  {
    group: 'ai',
    items: [
      { id: 'agents', icon: <Cpu size={14} />, color: '#bf5af2', rows: ['model', 'effort', 'resume'] },
      { id: 'instructions', icon: <Doc size={14} />, color: '#ff9f0a', rows: ['prompt', 'promptMode', 'profiles'] },
      { id: 'screen', icon: <Monitor size={14} />, color: '#0a84ff', rows: ['shot', 'transcript'] },
    ],
  },
  {
    group: 'help',
    items: [
      { id: 'pointing', icon: <Cursor size={14} />, color: '#0a84ff', rows: ['pointing', 'snap', 'guide'] },
      { id: 'tracking', icon: <Activity size={14} />, color: '#30d158', rows: ['tracking', 'reads', 'keep'] },
      { id: 'meeting', icon: <Mic size={14} />, color: '#ff453a', rows: ['lang', 'whisper', 'sysAudio', 'glossary'] },
    ],
  },
  {
    group: 'system',
    items: [
      { id: 'permissions', icon: <Hand size={14} />, color: '#0a84ff', rows: [] },
      { id: 'privacy', icon: <Lock size={14} />, color: '#636366', rows: [] },
      { id: 'about', icon: <Info size={14} />, color: '#8e8e93', rows: [] },
    ],
  },
];
const ALL = NAV.flatMap((g) => g.items);

export function SettingsApp() {
  const { t } = useLang();
  const d = useDemo();
  const page = (ALL.find((p) => p.id === d.settingsPage)?.id ?? 'general') as PageId;
  const [q, setQ] = useState('');
  const hist = useRef<{ back: PageId[]; fwd: PageId[] }>({ back: [], fwd: [] });
  const go = (p: PageId) => {
    if (p === page) return;
    hist.current.back.push(page);
    hist.current.fwd = [];
    d.setSettingsPage(p);
  };

  // Search matches page names and the titles/descriptions of their rows, like System Settings.
  const matches = useMemo(() => {
    // Locale lower-case, then fold dotted/dotless i so "API" (→ "apı" in Turkish) still matches "api".
    const low = (x: string) => x.toLocaleLowerCase(t.locale).replace(/ı/g, 'i').normalize('NFD').replace(/\u0307/g, '');
    const s = low(q.trim());
    if (!s) return null;
    const rows = t.set.rows as unknown as Record<string, unknown>;
    const r = t.set.rows;
    // What each page shows besides its plain rows (nested lists, names), so search finds it too.
    const extra: Partial<Record<PageId, string[]>> = {
      general: [r.permsBtn],
      agents: [r.agent, r.anyAcp, ...AGENTS.flatMap((a) => [a.name, ...a.models]), ...r.sessions.flat()],
      instructions: [r.profiles, ...t.set.profiles.flat()],
      tracking: [r.liveLog],
      permissions: [...Object.values(r.perm).flat(), r.granted],
      privacy: r.privacy.flat(),
      about: [t.aboutBox.version, t.aboutBox.line, t.aboutBox.license, r.tour, r.source],
    };
    return new Set(
      ALL.filter((p) => {
        const texts = [
          ...t.set.pages[p.id],
          ...(extra[p.id] ?? []),
          ...p.rows.flatMap((k) => (Array.isArray(rows[k]) ? (rows[k] as string[]) : typeof rows[k] === 'string' ? [rows[k] as string] : [])),
        ];
        // Word-start match like System Settings ("api" shouldn't hit "yapış"); CJK has no spaces, so substring there.
        const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(s);
        const words = (x: string) => ' ' + low(x).replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ');
        return texts.some((x) => typeof x === 'string' && (cjk ? low(x).includes(s) : words(x).includes(' ' + s)));
      }).map((p) => p.id),
    );
  }, [q, t]);
  useEffect(() => {
    if (matches && matches.size && !matches.has(page)) d.setSettingsPage([...matches][0]);
  }, [matches, page, d]);

  const agent = agentOf(d.prefs);
  const model = d.prefs.model[agent.id];
  const [title, desc] = t.set.pages[page];

  return (
    <div className="sys">
      <aside className="sys-side">
        <div className="sys-side-top" data-drag />
        <label className="sys-search">
          <Search size={13} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.set.search} aria-label={t.set.search} />
        </label>
        <div className="sys-nav">
          <button className={`sys-me${page === 'about' ? ' sel' : ''}`} onClick={() => go('about')}>
            <span className="sys-me-ic">
              <Ring size={20} />
            </span>
            <span>
              <b>{t.set.card.name}</b>
              <small>{t.set.card.sub(agent.id === 'acp' ? t.set.rows.anyAcp : agent.name, model === 'default' ? t.set.rows.defaultModel : model)}</small>
            </span>
          </button>
          {NAV.map((g) => {
            const items = g.items.filter((it) => !matches || matches.has(it.id));
            if (!items.length) return null;
            return (
              <div key={g.group} className="sys-group">
                <div className="sys-gh">{t.set.groups[g.group]}</div>
                {items.map((it) => (
                  <button key={it.id} className={`sys-item${page === it.id ? ' sel' : ''}`} onClick={() => go(it.id)} data-target={`set-${it.id}`}>
                    <span className="sys-ic" style={{ background: it.color }}>
                      {it.icon}
                    </span>
                    {t.set.pages[it.id][0]}
                  </button>
                ))}
              </div>
            );
          })}
          {matches && !matches.size && <div className="sys-none">{t.set.noResults}</div>}
        </div>
      </aside>

      <main className="sys-main">
        <div className="sys-top" data-drag>
          <div className="sys-arrows">
            <button
              aria-label="‹"
              disabled={!hist.current.back.length}
              onClick={() => {
                const p = hist.current.back.pop();
                if (p) (hist.current.fwd.push(page), d.setSettingsPage(p));
              }}
            >
              <Chevron dir="left" size={14} />
            </button>
            <button
              aria-label="›"
              disabled={!hist.current.fwd.length}
              onClick={() => {
                const p = hist.current.fwd.pop();
                if (p) (hist.current.back.push(page), d.setSettingsPage(p));
              }}
            >
              <Chevron size={14} />
            </button>
          </div>
          <b>{title}</b>
        </div>
        <div className="sys-content">
          <motion.div key={page} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
              {page !== 'about' && (
                <header className="sys-head">
                  <h2>{title}</h2>
                  {desc && <p>{desc}</p>}
                </header>
              )}
              <PageBody page={page} go={go} />
          </motion.div>
        </div>
      </main>
    </div>
  );
}

function PageBody({ page, go }: { page: PageId; go: (p: PageId) => void }) {
  const { t, lang, setLang } = useLang();
  const d = useDemo();
  const p = d.prefs;
  const r = t.set.rows;
  const set = d.setPrefs;
  const permCount = Object.values(p.perms).filter(Boolean).length;

  switch (page) {
    case 'general':
      return (
        <>
          <Card className="sys-summary">
            <div className="sys-sum-top">
              <b>{r.ready(permCount, 4)}</b>
              <button className="sys-pill" onClick={() => go('permissions')}>
                {r.permsBtn}
              </button>
            </div>
            <div className="sys-bar">
              <i style={{ width: `${(permCount / 4) * 100}%` }} />
            </div>
          </Card>
          <Card>
            <Row icon={<Globe size={14} />} color="#0a84ff" title={r.language[0]} desc={r.language[1]}>
              <Popup value={lang} label={r.language[0]} options={LANGS.map((l) => [l.id, `${l.flag}  ${l.name}`])} onChange={(v) => setLang(v as Lang)} />
            </Row>
            <Row icon={<Doc size={14} />} color="#8e8e93" title={r.cwd[0]} desc={r.cwd[1]}>
              <span className="sys-path">{p.cwd}</span>
            </Row>
            <Row icon={<Command size={14} />} color="#ff9f0a" title={r.tools[0]} desc={r.tools[1]}>
              <Toggle on={p.allowTools} onChange={(v) => set({ allowTools: v })} label={r.tools[0]} />
            </Row>
          </Card>
        </>
      );

    case 'shortcuts':
      return (
        <Card>
          <Row icon={<Monitor size={14} />} color="#0a84ff" title={r.look[0]} desc={r.look[1]}>
            <Recorder value={p.keys.look} onChange={(v) => set({ keys: { ...p.keys, look: v } })} taken={{ value: p.keys.toggle, name: t.keys.toggle }} />
          </Row>
          <Row icon={<Island size={14} />} color="#5e5ce6" title={r.toggle[0]} desc={r.toggle[1]}>
            <Recorder value={p.keys.toggle} onChange={(v) => set({ keys: { ...p.keys, toggle: v } })} taken={{ value: p.keys.look, name: t.keys.look }} />
          </Row>
          <Row icon={<Mic size={14} />} color="#ff453a" title={r.ptt[0]} desc={r.ptt[1]}>
            <Popup value={p.ptt} label={r.ptt[0]} options={['right-option', 'right-command', 'fn', 'off'].map((k) => [k, r.keyNames[k]])} onChange={(v) => set({ ptt: v })} />
          </Row>
          <Row icon={<EyeOff size={14} />} color="#636366" title={r.hideKey[0]} desc={r.hideKey[1]}>
            <Popup value={p.hideKey} label={r.hideKey[0]} options={['control', 'fn', 'off'].map((k) => [k, r.keyNames[k]])} onChange={(v) => set({ hideKey: v })} />
          </Row>
          <Row icon={<Hand size={14} />} color="#8e8e93" title={r.tapMode[0]} desc={r.tapMode[1]}>
            <Segmented value={p.tapMode} options={r.tapOpts} onChange={(i) => set({ tapMode: i })} label={r.tapMode[0]} />
          </Row>
        </Card>
      );

    case 'agents': {
      const agent = agentOf(p);
      return (
        <>
          <Card target="ajan-secici">
            {AGENTS.map((a) => (
              <Row
                key={a.id}
                icon={<span className="sys-letter">{a.id === 'acp' ? '⋯' : a.name[0]}</span>}
                color={a.id === 'claude' ? '#d97757' : a.id === 'codex' ? '#1f1f22' : a.id === 'antigravity' ? '#4285f4' : a.id === 'opencode' ? '#3a3a3c' : '#48484a'}
                title={a.id === 'acp' ? r.anyAcp : a.name}
                desc={a.via}
                onClick={a.installed ? () => set({ agent: a.id }) : undefined}
              >
                {p.agent === a.id ? (
                  <span className="sys-active">
                    <Check size={11} /> {r.active}
                  </span>
                ) : (
                  <span className={`sys-status${a.installed ? ' ok' : ''}`}>{a.installed ? r.installed : r.notInstalled}</span>
                )}
              </Row>
            ))}
          </Card>
          <Card>
            <Row title={r.model[0]} desc={r.model[1]}>
              <Popup
                value={p.model[agent.id]}
                label={r.model[0]}
                options={agent.models.map((m) => [m, m === 'default' ? r.defaultModel : m])}
                onChange={(v) => set({ model: { ...p.model, [agent.id]: v } })}
              />
            </Row>
            <Row title={r.effort[0]} desc={r.effort[1]}>
              <Segmented value={p.effort} options={r.effortOpts} onChange={(i) => set({ effort: i })} label={r.effort[0]} />
            </Row>
          </Card>
          <Sessions />
        </>
      );
    }

    case 'instructions': {
      const prompt = p.prompts[p.profile] ?? t.set.profiles[p.profile][1];
      return (
        <>
          <Card className="sys-prof">
            <div className="sys-prof-list" role="listbox" aria-label={r.profiles}>
              {t.set.profiles.map(([name], i) => (
                <button key={name} className={p.profile === i ? 'sel' : ''} onClick={() => set({ profile: i })}>
                  {name}
                </button>
              ))}
            </div>
            <div className="sys-prof-edit">
              <label>{r.prompt}</label>
              <textarea value={prompt} onChange={(e) => set({ prompts: { ...p.prompts, [p.profile]: e.target.value } })} spellCheck={false} />
            </div>
          </Card>
          <Card>
            <Row title={r.promptMode[0]} desc={r.promptMode[1]}>
              <Segmented value={p.promptMode} options={r.promptModeOpts} onChange={(i) => set({ promptMode: i })} label={r.promptMode[0]} />
            </Row>
          </Card>
        </>
      );
    }

    case 'screen':
      return (
        <Card>
          <Row icon={<Monitor size={14} />} color="#0a84ff" title={r.shot[0]} desc={r.shot[1]}>
            <Toggle on={p.autoScreen} onChange={(v) => set({ autoScreen: v })} label={r.shot[0]} />
          </Row>
          <Row icon={<Mic size={14} />} color="#ff453a" title={r.transcript[0]} desc={r.transcript[1]}>
            <Toggle on={p.includeTranscript} onChange={(v) => set({ includeTranscript: v })} label={r.transcript[0]} />
          </Row>
        </Card>
      );

    case 'pointing':
      return (
        <Card>
          <Row icon={<Cursor size={14} />} color="#0a84ff" title={r.pointing[0]} desc={r.pointing[1]}>
            <Toggle on={p.pointing} onChange={(v) => set({ pointing: v })} label={r.pointing[0]} />
          </Row>
          <Row title={r.snap[0]} desc={r.snap[1]}>
            <span className="sys-status ok">{p.perms.ax ? r.auto : '—'}</span>
          </Row>
          <Row title={r.guide[0]} desc={r.guide[1]}>
            <span className="sys-status ok">{p.pointing ? r.auto : '—'}</span>
          </Row>
        </Card>
      );

    case 'tracking':
      return (
        <>
          <Card>
            <Row icon={<Activity size={14} />} color="#30d158" title={r.tracking[0]} desc={r.tracking[1]}>
              <Toggle on={p.tracking} onChange={(v) => set({ tracking: v })} label={r.tracking[0]} />
            </Row>
            <Row title={r.reads[0]} desc={r.reads[1]} />
            <Row title={r.keep[0]} desc={r.keep[1]}>
              <span className="sys-status">{r.keepVal}</span>
            </Row>
          </Card>
          <div className="sys-sub">{r.liveLog}</div>
          <Card className="sys-log" target="live-log">
            {d.log.length ? (
              d.log.slice(0, 14).map((e) => (
                <div key={e.k} className="sys-log-row">
                  <time>{e.time}</time>
                  <span>{e.text}</span>
                </div>
              ))
            ) : (
              <div className="sys-log-empty">{t.panel.trackingEmpty}</div>
            )}
          </Card>
        </>
      );

    case 'meeting':
      return (
        <Card>
          <Row title={r.lang[0]} desc={r.lang[1]}>
            <Segmented value={p.sttLang} options={r.langOpts} onChange={(i) => set({ sttLang: i })} label={r.lang[0]} />
          </Row>
          <Row title={r.whisper[0]} desc={r.whisper[1]}>
            <span className="sys-active">
              <Check size={11} />
            </span>
          </Row>
          <Row title={r.sysAudio[0]} desc={r.sysAudio[1]}>
            <Toggle on={p.sysAudio} onChange={(v) => set({ sysAudio: v })} label={r.sysAudio[0]} />
          </Row>
          <div className="sys-row col">
            <div className="sys-row-text">
              <b>{r.glossary[0]}</b>
              <span>{r.glossary[1]}</span>
            </div>
            <input className="sys-input" value={p.glossary} placeholder={r.glossaryPh} onChange={(e) => set({ glossary: e.target.value })} />
          </div>
        </Card>
      );

    case 'permissions':
      return (
        <>
          <Card className="sys-summary">
            <div className="sys-sum-top">
              <b>{r.ready(permCount, 4)}</b>
            </div>
            <div className="sys-bar">
              <i style={{ width: `${(permCount / 4) * 100}%` }} />
            </div>
          </Card>
          <Card>
            {(['screen', 'mic', 'ax', 'input'] as const).map((k) => (
              <Row
                key={k}
                icon={k === 'screen' ? <Monitor size={14} /> : k === 'mic' ? <Mic size={14} /> : k === 'ax' ? <Hand size={14} /> : <Command size={14} />}
                color={k === 'mic' ? '#ff453a' : k === 'input' ? '#8e8e93' : '#0a84ff'}
                title={r.perm[k][0]}
                desc={r.perm[k][1]}
              >
                {p.perms[k] ? (
                  <span className="sys-active">
                    <Check size={11} /> {r.granted}
                  </span>
                ) : (
                  <button className="sys-pill blue" onClick={() => set({ perms: { ...p.perms, [k]: true } })}>
                    {r.grant}
                  </button>
                )}
              </Row>
            ))}
          </Card>
        </>
      );

    case 'privacy':
      return (
        <Card>
          {r.privacy.map(([a, b]) => (
            <Row key={a} icon={<Lock size={13} />} color="#636366" title={a} desc={b} />
          ))}
        </Card>
      );

    case 'about':
      return (
        <div className="sys-about">
          <span className="sys-about-ic">
            <Ring size={46} />
          </span>
          <h2>Stajyer</h2>
          <p>{t.aboutBox.version}</p>
          <p className="dim">{t.aboutBox.line}</p>
          <div className="sys-about-btns">
            <button className="sys-pill blue" onClick={d.playTour}>
              {r.tour}
            </button>
            <a className="sys-pill" href={GITHUB_URL} target="_blank" rel="noopener">
              <GitHub size={12} /> {r.source}
            </a>
            <a className="sys-pill" href={RELEASES_URL} target="_blank" rel="noopener">
              <Arrow size={12} /> {t.download.btn}
            </a>
          </div>
          <p className="dim small">{t.aboutBox.license}</p>
        </div>
      );
  }
}

function Sessions() {
  const { t } = useLang();
  const r = t.set.rows;
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(-1);
  return (
    <Card>
      <Row title={r.resume[0]} desc={r.resume[1]} onClick={() => setOpen((v) => !v)}>
        <span className="sys-status">{sel >= 0 ? r.sessions[sel][0].split(' · ')[0] : r.newSession}</span>
        <Chevron size={13} dir={open ? 'down' : 'right'} className="sys-chev" />
      </Row>
      {open &&
        r.sessions.map(([name, when], i) => (
          <Row key={name} title={name} desc={when} onClick={() => setSel(i)}>
            {sel === i && (
              <span className="sys-active">
                <Check size={11} />
              </span>
            )}
          </Row>
        ))}
    </Card>
  );
}

// Click, then press the new combination.
// `taken`: the other shortcut. Giving both the same keys made the second one dead (the first match
// wins); refuse it and name the shortcut that already has it.
function Recorder({ value, onChange, taken }: { value: string; onChange: (v: string) => void; taken?: { value: string; name: string } }) {
  const { t } = useLang();
  const [rec, setRec] = useState(false);
  const [clash, setClash] = useState<string | null>(null);
  useEffect(() => {
    if (!rec) return;
    recording.on = true;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') return setRec(false);
      if (['Meta', 'Control', 'Alt', 'Shift'].includes(e.key)) return;
      const mods = [e.ctrlKey && '⌃', e.altKey && '⌥', e.shiftKey && '⇧', e.metaKey && '⌘'].filter(Boolean);
      if (!mods.length) return;
      const key = e.code === 'Space' ? 'Space' : e.key === 'Enter' ? '⏎' : e.code.replace(/^Key|^Digit/, '');
      const combo = [...mods, key].join(' ');
      if (taken && combo === taken.value) {
        setClash(taken.name);
        setTimeout(() => setClash(null), 1600);
        return; // still recording: press another
      }
      onChange(combo);
      setRec(false);
    };
    const off = () => setRec(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', off);
    return () => {
      recording.on = false;
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', off);
    };
  }, [rec, onChange]);
  return (
    <button className={`sys-key${rec ? ' rec' : ''}${clash ? ' clash' : ''}`} onClick={() => setRec(true)} onPointerDown={(e) => e.stopPropagation()}>
      {rec ? (clash ? `⚠ ${clash}` : t.set.rows.record) : value}
    </button>
  );
}
