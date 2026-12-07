'use client';

// The Stajyer menu bar item's panel: quick controls, like a small Control Center.

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { AGENTS, agentOf, useDemo } from './ctx';
import { Activity, Command, Cpu, Cursor, EyeOff, Gear, Mic, Ring, Sparkle } from './icons';
import { Toggle } from './ui';

type Tab = 'ask' | 'meeting' | 'pointing' | 'tracking' | 'agent' | 'keys';
const TABS: { id: Tab; icon: React.ReactNode }[] = [
  { id: 'ask', icon: <Sparkle size={15} /> },
  { id: 'meeting', icon: <Mic size={15} /> },
  { id: 'pointing', icon: <Cursor size={15} /> },
  { id: 'tracking', icon: <Activity size={15} /> },
  { id: 'agent', icon: <Cpu size={15} /> },
  { id: 'keys', icon: <Command size={15} /> },
];

export function Panel({ onClose, meetingLive, setMeetingLive }: { onClose: () => void; meetingLive: boolean; setMeetingLive: (v: boolean) => void }) {
  const { t } = useLang();
  const d = useDemo();
  const [tab, setTab] = useState<Tab>('ask');
  const p = d.prefs;
  const agent = agentOf(p);
  const model = p.model[agent.id] === 'default' ? t.set.rows.defaultModel : p.model[agent.id];
  const r = t.set.rows;

  return (
    <motion.div
      className="mb-panel"
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      onPointerDown={(e) => e.stopPropagation()}
      data-target="panel"
    >
      <div className="pn-head">
        <span className="pn-logo">
          <Ring size={22} />
        </span>
        <div>
          <b>Stajyer</b>
          <span>
            <i className={d.hidden ? 'off' : ''} /> {agent.id === 'acp' ? r.anyAcp : agent.name} · {model} · {d.hidden ? t.panel.hidden : t.panel.ready}
          </span>
        </div>
      </div>

      <div className="pn-tabs" role="tablist">
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab === x.id} aria-label={t.panel.tabs[x.id]} title={t.panel.tabs[x.id]} className={tab === x.id ? 'sel' : ''} onClick={() => setTab(x.id)} data-target={`pn-${x.id}`}>
            {x.icon}
          </button>
        ))}
      </div>

      <div className="pn-title">{t.panel.tabs[tab]}</div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} className="pn-body" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
          {tab === 'ask' && (
            <>
              <button className="pn-big" onClick={() => (onClose(), d.ask(''))}>
                <Sparkle size={14} /> {t.panel.lookNow} <kbd>{p.keys.look}</kbd>
              </button>
              <div className="pn-chips">
                {t.brain.suggestions.map((s) => (
                  <button key={s} onClick={() => (onClose(), d.ask(s))}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 'meeting' && (
            <>
              <div className="pn-switch">
                <span>
                  <b>{meetingLive ? t.panel.meetingOn : t.panel.meetingOff}</b>
                  <small>{t.panel.meetingHint}</small>
                </span>
                <Toggle on={meetingLive} onChange={setMeetingLive} label={t.panel.tabs.meeting} />
              </div>
              <div className="pn-row2">
                <button onClick={() => (onClose(), d.open('meeting'))}>{t.panel.openNotes}</button>
                <button onClick={() => (onClose(), d.setSettingsPage('meeting'), d.open('settings'))}>{r.lang[0]}: {r.langOpts[p.sttLang]}</button>
              </div>
            </>
          )}
          {tab === 'pointing' && (
            <div className="pn-switch">
              <span>
                <b>{p.pointing ? t.panel.pointingOn : t.panel.pointingOff}</b>
                <small>{t.panel.pointingHint}</small>
              </span>
              <Toggle on={p.pointing} onChange={(v) => d.setPrefs({ pointing: v })} label={t.panel.tabs.pointing} />
            </div>
          )}
          {tab === 'tracking' && (
            <>
              <div className="pn-switch">
                <span>
                  <b>{p.tracking ? t.panel.trackingOn : t.panel.trackingOff}</b>
                </span>
                <Toggle on={p.tracking} onChange={(v) => d.setPrefs({ tracking: v })} label={t.panel.tabs.tracking} />
              </div>
              <div className="pn-log">
                {d.log.length ? (
                  d.log.slice(0, 5).map((e) => (
                    <div key={e.k}>
                      <time>{e.time}</time>
                      <span>{e.text}</span>
                    </div>
                  ))
                ) : (
                  <small>{t.panel.trackingEmpty}</small>
                )}
              </div>
            </>
          )}
          {tab === 'agent' && (
            <>
              <div className="pn-chips agents">
                {AGENTS.filter((a) => a.installed).map((a) => (
                  <button key={a.id} className={p.agent === a.id ? 'sel' : ''} onClick={() => d.setPrefs({ agent: a.id })} data-target={`pn-agent-${a.id}`}>
                    {a.name}
                  </button>
                ))}
              </div>
              <div className="pn-sub">{t.panel.model}</div>
              <div className="pn-chips">
                {agent.models.map((m) => (
                  <button key={m} className={p.model[agent.id] === m ? 'sel' : ''} onClick={() => d.setPrefs({ model: { ...p.model, [agent.id]: m } })}>
                    {m === 'default' ? r.defaultModel : m}
                  </button>
                ))}
              </div>
              <small className="pn-hint">{t.panel.agentHint}</small>
            </>
          )}
          {tab === 'keys' && (
            <div className="pn-keys">
              <div>
                <span>{t.keys.look}</span>
                <kbd>{p.keys.look}</kbd>
              </div>
              <div>
                <span>{t.keys.toggle}</span>
                <kbd>{p.keys.toggle}</kbd>
              </div>
              <div>
                <span>{t.keys.ptt}</span>
                <kbd>{r.keyNames[p.ptt]}</kbd>
              </div>
              <div>
                <span>{t.keys.hide}</span>
                <kbd>{r.keyNames[p.hideKey]}</kbd>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="pn-foot">
        <button onClick={() => (onClose(), d.open('settings'))} data-target="pn-settings">
          <Gear size={14} /> {t.panel.settings}
        </button>
        <button onClick={() => (onClose(), d.setHidden(!d.hidden))}>
          <EyeOff size={14} /> {d.hidden ? t.panel.show : t.panel.hide}
        </button>
      </div>
    </motion.div>
  );
}
