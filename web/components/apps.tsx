'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Rich, useLang } from '@/lib/i18n';
import { Arrow, Chevron, GitHub, Ring } from './icons';
import { GITHUB_URL, RELEASES_URL } from './links';

// ---------------------------------------------------------------- Tablolar (the guided-steps demo)

export function Sheets() {
  const { t } = useLang();
  const s = t.sheets;
  const [menu, setMenu] = useState(false);
  const [chart, setChart] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  // On short windows the new chart lands below the fold: scroll the sheet so the result is seen.
  useEffect(() => {
    if (!chart) return;
    const id = setTimeout(() => {
      const sheet = chartRef.current?.closest('.sh-sheet');
      sheet?.scrollTo({ top: sheet.scrollHeight, behavior: 'smooth' });
    }, 250);
    return () => clearTimeout(id);
  }, [chart]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.sh-menu, [data-target="ekle"]')) setMenu(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);
  return (
    <div className="sheets">
      <div className="sh-toolbar">
        <button className={`sh-btn${menu ? ' pressed' : ''}`} data-target="ekle" onClick={() => setMenu((v) => !v)}>
          {s.insert} <Chevron dir="down" size={11} className="caret" />
        </button>
        <button className="sh-btn">{s.format}</button>
        <button className="sh-btn">{s.sort}</button>
        <button className="sh-btn">{s.filter}</button>
        <button className="sh-btn sh-share">{s.share}</button>
        <AnimatePresence>
          {menu && (
            <motion.div className="sh-menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }}>
              <button onClick={() => setMenu(false)}>{s.table}</button>
              <button
                data-target="grafik"
                onClick={() => {
                  setMenu(false);
                  setChart(true);
                }}
              >
                {s.chart}
              </button>
              <button onClick={() => setMenu(false)}>{s.text}</button>
              <button onClick={() => setMenu(false)}>{s.shape}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="sh-body">
        <aside className="sh-side">
          {s.tabs.map((x, i) => (
            <span key={x} className={i === 0 ? 'sel' : ''}>
              {x}
            </span>
          ))}
        </aside>
        <div className="sh-sheet">
          <div className="sh-row head">
            {s.head.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
          {s.rows.map((r) => (
            <div key={r[0]} className="sh-row">
              {r.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          ))}
          <div className="sh-row total">
            {s.total.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
          <AnimatePresence>
            {chart && (
              <motion.div
                className="sh-chart"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                ref={chartRef}
              >
                <div className="sh-chart-title">{s.chartTitle}</div>
                <div className="sh-bars">
                  {[58, 61, 72].map((h, i) => (
                    <motion.i key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.15 + i * 0.08, type: 'spring', stiffness: 160, damping: 18 }} />
                  ))}
                </div>
                <div className="sh-axis">
                  {s.months.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Toplantı

export function Meeting({ live }: { live: boolean }) {
  const { t } = useLang();
  const m = t.meeting;
  const [n, setN] = useState(1);
  const [notes, setNotes] = useState(false);
  const linesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = linesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [n]);
  useEffect(() => {
    if (!live) return;
    // Lines accumulate like a real transcript and stay; they don't wrap around and vanish.
    const id = setInterval(() => setN((v) => Math.min(m.lines.length, v + 1)), 2600);
    return () => clearInterval(id);
  }, [live, m.lines.length]);
  return (
    <div className="meeting">
      <div className="mt-stage">
        <div className="mt-tiles">
          <div className="mt-tile" style={{ ['--c1' as string]: '#3a4a7a', ['--c2' as string]: '#1c2747' }}>
            <span className="mt-avatar">EK</span>
            <span className="mt-name">Elif K.</span>
          </div>
          <div className="mt-tile speaking" style={{ ['--c1' as string]: '#4a3a6a', ['--c2' as string]: '#24193d' }}>
            <span className="mt-avatar">AY</span>
            <span className="mt-name">Ahmet Y.</span>
          </div>
        </div>
        <div className="mt-transcript">
          <div className="mt-head">
            <b>{m.title}</b>
            <span className={`mt-live${live ? '' : ' off'}`}>
              <i /> {live ? m.live : t.panel.meetingOff}
            </span>
          </div>
          {/* Lines scroll (newest kept in view); the notes button stays put below them. */}
          <div className="mt-lines" ref={linesRef}>
            {m.lines.slice(0, n).map(([time, who, text], i) => (
              <motion.div key={i} className="mt-line" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <span className="mt-t">{time}</span>
                <div>
                  <span className={`mt-who${who === 'me' ? ' me' : ''}`}>{who === 'me' ? m.me : m.them}</span>
                  {text}
                </div>
              </motion.div>
            ))}
          </div>
          <div className="mt-foot">
            <button className={`mt-notes-btn${notes ? ' on' : ''}`} data-target="notlar" onClick={() => setNotes((v) => !v)}>
              <Ring size={13} /> {m.notes}
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {notes && (
          <motion.aside className="mt-notes" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            {m.n.map(([h, body]) => (
              <div key={h}>
                <b>{h}</b>
                {body}
              </div>
            ))}
            <div className="mt-say">
              <b>{m.sayTitle}</b>
              {m.say}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- İndir

export function Download() {
  const { t } = useLang();
  return (
    <div className="download">
      <div className="dl-icon">
        <Ring size={44} />
      </div>
      <h2>Stajyer</h2>
      <p className="dl-sub">{t.download.sub}</p>
      <a className="dl-btn" href={RELEASES_URL} target="_blank" rel="noopener" data-target="indir-btn">
        <Arrow size={16} /> {t.download.btn}
      </a>
      <a className="dl-gh" href={GITHUB_URL} target="_blank" rel="noopener">
        <GitHub size={14} /> {t.download.source}
      </a>
      <ul className="dl-facts">
        {t.download.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- "About Stajyer" (Apple menu)

export function InfoBox() {
  const { t } = useLang();
  return (
    <div className="infobox">
      <span className="ib-icon">
        <Ring size={40} />
      </span>
      <b>Stajyer</b>
      <span>{t.aboutBox.version}</span>
      <span className="dim">{t.aboutBox.line}</span>
      <span className="dim small">
        {t.aboutBox.license} · {t.aboutBox.site}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------- Nasıl çalışır (the readable page; also what search engines see)

export function About() {
  const { t } = useLang();
  const a = t.about;
  return (
    <article className="about">
      <header className="ab-hero">
        <span className="ab-pill">{a.pill}</span>
        <h1>{a.h1}</h1>
        <p>{a.lead}</p>
        {/* The actions up front too: on a phone the footer is ~2000 px away. */}
        <div className="ab-cta top">
          <a className="dl-btn" href={RELEASES_URL} target="_blank" rel="noopener">
            <Arrow size={16} /> {t.download.btn}
          </a>
          <a className="dl-gh" href={GITHUB_URL} target="_blank" rel="noopener">
            <GitHub size={14} /> GitHub
          </a>
        </div>
      </header>

      <section id="hareketler">
        <h2>{a.movesTitle}</h2>
        <ul className="ab-list">
          {a.moves.map(([keys, text]) => (
            <li key={text}>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}{' '}
              <Rich text={text} />
            </li>
          ))}
        </ul>
      </section>

      {a.sections.map(([id, h, p]) => (
        <section key={id} id={id}>
          <h2>{h}</h2>
          <p>
            {p}
            {id === 'gosterme' && <span className="desktop-only">{a.tryHere}</span>}
          </p>
        </section>
      ))}

      <section id="gizlilik">
        <h2>{a.privacyTitle}</h2>
        <ul className="ab-grid">
          {a.privacy.map((x) => (
            <li key={x}>
              <Rich text={x} />
            </li>
          ))}
        </ul>
      </section>

      <section id="sss">
        <h2>{a.faqTitle}</h2>
        {a.faq.map(([q, ans]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{ans}</p>
          </details>
        ))}
      </section>

      <footer className="ab-cta">
        <a className="dl-btn" href={RELEASES_URL} target="_blank" rel="noopener">
          <Arrow size={16} /> {t.download.btn}
        </a>
        <a className="dl-gh" href={GITHUB_URL} target="_blank" rel="noopener">
          <GitHub size={14} /> GitHub
        </a>
      </footer>
    </article>
  );
}
