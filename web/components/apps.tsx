'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Arrow, Check, GitHub, Ring } from './icons';
import { GITHUB_URL, RELEASES_URL } from './os';

// ---------------------------------------------------------------- Tablolar (the guided-steps demo)

export function Sheets() {
  const [menu, setMenu] = useState(false);
  const [chart, setChart] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.sh-menu, [data-target="ekle"]')) setMenu(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);
  const rows = [
    ['Bulut', '42.100', '44.800', '47.300'],
    ['Maaşlar', '310.000', '310.000', '325.000'],
    ['Pazarlama', '58.000', '61.500', '72.000'],
    ['Ofis', '24.000', '24.000', '24.000'],
  ];
  return (
    <div className="sheets">
      <div className="sh-toolbar">
        <button className={`sh-btn${menu ? ' pressed' : ''}`} data-target="ekle" onClick={() => setMenu((v) => !v)}>
          Ekle <span className="caret">▾</span>
        </button>
        <button className="sh-btn">Biçim</button>
        <button className="sh-btn">Sırala</button>
        <button className="sh-btn">Filtre</button>
        <button className="sh-btn sh-share">Paylaş</button>
        <AnimatePresence>
          {menu && (
            <motion.div className="sh-menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.14 }}>
              <button onClick={() => setMenu(false)}>Tablo</button>
              <button
                data-target="grafik"
                onClick={() => {
                  setMenu(false);
                  setChart(true);
                }}
              >
                Grafik
              </button>
              <button onClick={() => setMenu(false)}>Metin kutusu</button>
              <button onClick={() => setMenu(false)}>Şekil</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="sh-body">
        <aside className="sh-side">
          <span className="sel">Q1 Bütçesi</span>
          <span>Q2 Plan</span>
          <span>Ekip</span>
          <span>Satış</span>
        </aside>
        <div className="sh-sheet">
          <div className="sh-row head">
            <span>Kalem</span>
            <span>Ocak</span>
            <span>Şubat</span>
            <span>Mart</span>
          </div>
          {rows.map((r) => (
            <div key={r[0]} className="sh-row">
              {r.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </div>
          ))}
          <div className="sh-row total">
            <span>Toplam</span>
            <span>434.100</span>
            <span>440.300</span>
            <span>468.300</span>
          </div>
          <AnimatePresence>
            {chart && (
              <motion.div className="sh-chart" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
                <div className="sh-chart-title">Toplam gider</div>
                <div className="sh-bars">
                  {[58, 61, 72].map((h, i) => (
                    <motion.i key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.15 + i * 0.08, type: 'spring', stiffness: 160, damping: 18 }} />
                  ))}
                </div>
                <div className="sh-axis">
                  <span>Oca</span>
                  <span>Şub</span>
                  <span>Mar</span>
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

const LINES: [string, string, string][] = [
  ['14:03', 'Karşı taraf', 'Lansmanı mart sonuna çekebilir miyiz? Satış ekibi ilk çeyrekte görmek istiyor.'],
  ['14:04', 'Ben', 'Test süresini iki haftaya indirirsek olur, ama ödeme ekranı riskli.'],
  ['14:05', 'Karşı taraf', 'Ödeme kısmını Elif’e verelim. Pazarlamaya 72 bin ayırmıştık, o değişmiyor.'],
  ['14:05', 'Karşı taraf', 'Sen ne dersin, 28 Mart olur mu?'],
];

export function Meeting() {
  const [n, setN] = useState(1);
  const [notes, setNotes] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v >= LINES.length ? 1 : v + 1)), 2600);
    return () => clearInterval(t);
  }, []);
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
            <b>Ürün planlama</b>
            <span className="mt-live">
              <i /> Dinleniyor
            </span>
          </div>
          {LINES.slice(0, n).map(([t, who, text], i) => (
            <motion.div key={i} className="mt-line" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <span className="mt-t">{t}</span>
              <div>
                <span className={`mt-who${who === 'Ben' ? ' me' : ''}`}>{who}</span>
                {text}
              </div>
            </motion.div>
          ))}
          <button className={`mt-notes-btn${notes ? ' on' : ''}`} data-target="notlar" onClick={() => setNotes((v) => !v)}>
            <Ring size={13} /> Stajyer notları
          </button>
        </div>
      </div>
      <AnimatePresence>
        {notes && (
          <motion.aside className="mt-notes" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div>
              <b>Konular</b>Lansman tarihi · Ödeme ekranı riski · Pazarlama bütçesi
            </div>
            <div>
              <b>Kararlar</b>Lansman hedefi 28 Mart, test süresi iki hafta.
            </div>
            <div>
              <b>Veriler</b>72.000 pazarlama bütçesi · 2 hafta test
            </div>
            <div>
              <b>Aksiyonlar</b>☐ Ödeme ekranı testleri · Elif · 14 Mart
            </div>
            <div className="mt-say">
              <b>Söyleyebileceğin</b>“Elif'in takvimi uyarsa 28 Mart'ı hedefleyelim; ödeme testlerini öne alalım.”
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------------------------------------------------------------- Ayarlar

const AGENTS = [
  ['Claude Code', 'Haiku · Sonnet · Opus'],
  ['Codex', 'hesabındaki modeller'],
  ['Antigravity', 'ACP'],
  ['OpenCode', 'ACP'],
  ['Başka bir ACP ajanı', 'Ad = komut, bir satır'],
];

export function Settings() {
  const [sel, setSel] = useState(0);
  return (
    <div className="settings">
      <aside className="st-side">
        <span className="sel">Ajan ve model</span>
        <span>Kısayollar</span>
        <span>İzinler</span>
        <span>Ses → yazı</span>
      </aside>
      <div className="st-main">
        <h3>Ajan</h3>
        <p className="st-desc">Stajyer kendi modelini getirmez; Mac'indeki kodlama ajanıyla düşünür. API anahtarı gerekmez.</p>
        <div className="st-agents" data-target="ajan-secici">
          {AGENTS.map(([name, hint], i) => (
            <button key={name} className={`st-agent${sel === i ? ' sel' : ''}`} onClick={() => setSel(i)}>
              <span className="st-radio">{sel === i && <Check size={11} />}</span>
              <b>{name}</b>
              <span>{hint}</span>
            </button>
          ))}
        </div>
        <h3>Kısayollar</h3>
        <div className="st-keys">
          <div>
            <kbd>⌘</kbd>
            <kbd>⏎</kbd> Ekrana bak
          </div>
          <div>
            <kbd>sağ ⌥</kbd> basılı tut, konuş
          </div>
          <div>
            <kbd>control</kbd> dokun, gizle
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- İndir

export function Download() {
  return (
    <div className="download">
      <div className="dl-icon">
        <Ring size={44} />
      </div>
      <h2>Stajyer</h2>
      <p className="dl-sub">Ekranını gören stajyer. Açık kaynak, ücretsiz.</p>
      <a className="dl-btn" href={RELEASES_URL} target="_blank" rel="noopener" data-target="indir-btn">
        <Arrow size={16} /> macOS için indir
      </a>
      <a className="dl-gh" href={GITHUB_URL} target="_blank" rel="noopener">
        <GitHub size={14} /> Kaynak kod
      </a>
      <ul className="dl-facts">
        <li>Apple Silicon Mac</li>
        <li>Claude Code, Codex, Antigravity ya da OpenCode kurulu olmalı</li>
        <li>İlk açılışta bir dakikalık tanıtım</li>
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- Nasıl çalışır (the readable page; also what search engines see)

export function About() {
  return (
    <article className="about">
      <header className="ab-hero">
        <span className="ab-pill">Açık kaynak · macOS</span>
        <h1>Ekranını gören stajyer.</h1>
        <p>Toplantını dinler, projeni bilir, gereken düğmeyi gösterir. Mac'indeki Claude Code, Codex ya da Antigravity ile çalışır, API anahtarı istemez.</p>
      </header>

      <section id="hareketler">
        <h2>Üç hareket yeter</h2>
        <ul className="ab-list">
          <li>
            <kbd>⌘</kbd>
            <kbd>⏎</kbd> <b>Ekrana bak.</b> Ne gördüğüne bakar, o an en işe yarar şeyi söyler; gerekirse yerini gösterir.
          </li>
          <li>
            <kbd>sağ ⌥</kbd> <b>Konuş.</b> Basılı tut, sorunu söyle, bırak. Sesin bu Mac'te yazıya dökülür.
          </li>
          <li>
            <kbd>control</kbd> <b>Gizle.</b> Bir dokunuşla kaybolur, bir dokunuşla döner.
          </li>
        </ul>
      </section>

      <section id="gosterme">
        <h2>Tahmin etmez, gösterir</h2>
        <p>
          Yapay zekâ ekranda bir yeri kabaca söyler. Stajyer o noktanın çevresindeki gerçek düğmeyi macOS'un Erişilebilirlik ağacından bulur ve imleci tam üstüne koyar. Sen tıkladığında bunu da kendisi
          anlar: onay koyar, sıradaki adıma geçer. Bu kısımda yapay zekâ yok, ölçüm var.<span className="desktop-only"> Bu sayfadaki Tablolar penceresinde dene.</span>
        </p>
      </section>

      <section id="toplanti">
        <h2>Toplantıda yanında</h2>
        <p>
          Konuşulanı Whisper ile bu Mac'te yazıya döker; Teams, Zoom ve Meet sesini bilgisayardan ayrıca alır. Konuları gruplar, rakamları ve kararları toplar. Sana soru sorulunca söyleyeceğin
          cümleyi verir.
        </p>
      </section>

      <section id="ajanlar">
        <h2>Beynini sen seç</h2>
        <p>
          Claude Code, Codex, Antigravity, OpenCode ya da ACP konuşan herhangi bir ajan. Zaten ödediğin aboneliği kullanır. Önceki bir Claude Code ya da Codex oturumuna bağlanabilirsin: o oturumda
          konuşulan her şeyi bilerek cevap verir, gerekirse projenin koduna bakar.
        </p>
      </section>

      <section id="takip">
        <h2>Ne yaptığını bilir</h2>
        <p>
          Hangi uygulamaya geçtin, hangi sayfadasın, hangi düğmeye bastın ve sonucunda ne değişti: bunları ekran görüntüsünden yorumlamaz, macOS'tan okur. “Beğendim mi?” sorusunun cevabı tahmin değil,
          ölçümdür.
        </p>
      </section>

      <section id="gizlilik">
        <h2>Senin Mac'inde kalır</h2>
        <ul className="ab-grid">
          <li>
            <b>API anahtarı yok.</b> Kurulu ajanının girişini kullanır; arada bize ait sunucu yok.
          </li>
          <li>
            <b>Ses bu Mac'te.</b> Konuşmalar yerelde yazıya dökülür; ses dosyası hiçbir yere gitmez.
          </li>
          <li>
            <b>Ekran yalnızca sorunca.</b> Görüntü sen sorduğunda alınır, yalnızca senin ajanına gider.
          </li>
          <li>
            <b>Yazdıkların kaydedilmez.</b> Etkinlik takibi bellekte durur, 15 dakika sonra unutulur.
          </li>
        </ul>
      </section>

      <section id="sss">
        <h2>Sık sorulanlar</h2>
        <details>
          <summary>Ücretli mi?</summary>
          <p>Stajyer ücretsiz ve açık kaynak. Cevapları senin ajanın ürettiği için o ajanın kendi ücreti geçerli.</p>
        </details>
        <details>
          <summary>Hangi izinleri istiyor?</summary>
          <p>Ekran kaydı, mikrofon, giriş izleme ve erişilebilirlik. Hiçbiri olmadan da yazarak kullanabilirsin.</p>
        </details>
        <details>
          <summary>Windows var mı?</summary>
          <p>Şimdilik yalnızca macOS; gösterme ve takip macOS'un Erişilebilirlik altyapısına dayanıyor.</p>
        </details>
        <details>
          <summary>Neden “Stajyer”?</summary>
          <p>Çünkü işi senin yerine yapmaz. Yanında oturur, takıldığın yeri gösterir. Gerisi sende.</p>
        </details>
      </section>

      <footer className="ab-cta">
        <a className="dl-btn" href={RELEASES_URL} target="_blank" rel="noopener">
          <Arrow size={16} /> macOS için indir
        </a>
        <a className="dl-gh" href={GITHUB_URL} target="_blank" rel="noopener">
          <GitHub size={14} /> GitHub
        </a>
      </footer>
    </article>
  );
}
