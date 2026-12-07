// Stajyer site: hero demo (island → answer → guided pointer steps), scroll reveal.
(function () {
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- hero demo
  const D = $('demo');
  const island = $('island');
  const input = $('isl-input');
  const q = $('isl-q');
  const a = $('isl-a');
  const cursor = $('pl-cursor');
  const box = $('pl-box');
  const label = $('pl-label');
  const tick = $('pl-tick');
  const toast = $('toast');
  const menu = $('menu');
  const ekle = $('tb-ekle');
  const grafik = $('mi-grafik');
  const chart = $('chart');
  const PLACEHOLDER = '<span class="ph">Bir şey sor veya ara</span>';
  const QUESTION = 'Bu tabloya grafik nasıl eklerim?';
  const ANSWER = ['Önce', ' <span class="mark">Ekle</span>', ' menüsünü', ' aç,', ' sonra', ' <b>Grafik</b>’i', ' seç.', ' Gösteriyorum.'];

  let pos = { x: 0, y: 0 };

  function rect(el) {
    const r = el.getBoundingClientRect();
    const d = D.getBoundingClientRect();
    const scale = d.width / D.offsetWidth || 1;
    return { x: (r.left - d.left) / scale, y: (r.top - d.top) / scale, w: r.width / scale, h: r.height / scale };
  }
  const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

  function place(p) {
    pos = p;
    cursor.style.transform = `translate(${p.x - 4}px, ${p.y - 3}px)`;
  }

  function fly(to, ms) {
    const from = { ...pos };
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const dur = ms || Math.min(1100, 420 + dist * 0.6);
    const cx = (from.x + to.x) / 2;
    const cy = Math.min(from.y, to.y) - Math.min(140, dist * 0.25);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        const t = ease(Math.min(1, (now - t0) / dur));
        place({
          x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * cx + t * t * to.x,
          y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * cy + t * t * to.y,
        });
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  function outline(el, text) {
    const r = rect(el);
    const pad = 5;
    Object.assign(box.style, { left: `${r.x - pad}px`, top: `${r.y - pad}px`, width: `${r.w + pad * 2}px`, height: `${r.h + pad * 2}px` });
    label.textContent = text;
    box.classList.add('show');
  }

  async function click(el) {
    cursor.style.transition = 'opacity 250ms ease, scale 120ms ease';
    cursor.style.scale = '0.86';
    await sleep(120);
    cursor.style.scale = '1';
    const c = center(rect(el));
    Object.assign(tick.style, { left: `${c.x}px`, top: `${c.y}px` });
    box.classList.remove('show');
    tick.classList.add('show');
  }

  async function typeQuestion() {
    input.innerHTML = '<span class="typed"></span><span class="caret"></span>';
    const t = input.querySelector('.typed');
    for (const ch of QUESTION) {
      t.textContent += ch;
      await sleep(34 + Math.random() * 30);
    }
    await sleep(350);
  }

  async function streamAnswer() {
    a.innerHTML = '';
    let html = '';
    for (const w of ANSWER) {
      html += w;
      a.innerHTML = html;
      await sleep(85);
    }
  }

  function reset() {
    island.classList.remove('open');
    input.innerHTML = PLACEHOLDER;
    q.textContent = '';
    a.innerHTML = '';
    [box, tick, toast, chart, menu].forEach((el) => el.classList.remove('show', 'open'));
    ekle.classList.remove('pressed');
    grafik.classList.remove('hover');
    cursor.style.opacity = '0';
  }

  async function run() {
    reset();
    await sleep(900);
    island.classList.add('open');
    await sleep(250);
    await typeQuestion();
    q.textContent = QUESTION;
    input.innerHTML = PLACEHOLDER;
    await sleep(500);
    await streamAnswer();
    await sleep(500);

    // step 1
    place({ x: D.offsetWidth - 140, y: D.offsetHeight - 90 });
    cursor.style.opacity = '1';
    await fly(center(rect(ekle)));
    outline(ekle, '1/2 · Ekle');
    await sleep(1400);
    await click(ekle);
    ekle.classList.add('pressed');
    menu.classList.add('open');
    await sleep(750);
    tick.classList.remove('show');

    // step 2
    await fly(center(rect(grafik)), 600);
    grafik.classList.add('hover');
    outline(grafik, '2/2 · Grafik');
    await sleep(1300);
    await click(grafik);
    await sleep(350);
    menu.classList.remove('open');
    ekle.classList.remove('pressed');
    chart.classList.add('show');
    await sleep(500);
    tick.classList.remove('show');
    cursor.style.opacity = '0';
    toast.classList.add('show');
    await sleep(2600);
  }

  async function loop() {
    if (reduce) {
      // A still frame for reduced motion: the first step, mid-way.
      island.classList.add('open');
      q.textContent = QUESTION;
      a.innerHTML = ANSWER.join('');
      outline(ekle, '1/2 · Ekle');
      return;
    }
    for (;;) await run();
  }

  // The demo is designed at 1020×600; scale it to fit narrow screens.
  const stage = D.parentElement;
  function fit() {
    const inner = stage.clientWidth - parseFloat(getComputedStyle(stage).paddingLeft) * 2;
    const k = Math.min(1, inner / 1020);
    D.style.transform = k < 1 ? `scale(${k})` : '';
    D.style.marginBottom = k < 1 ? `${-600 * (1 - k)}px` : '';
  }
  fit();
  window.addEventListener('resize', fit);

  // Start when the demo is on screen.
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        loop();
      }
    },
    { threshold: 0.25 },
  );
  io.observe(D);

  // ---------------------------------------------------------------- nav: blends in at the top, glass once scrolled
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---------------------------------------------------------------- reveal on scroll
  const items = document.querySelectorAll('.section h2, .section .sub, .grid3 > *, .split > *, .meet > *, .facts, .agents, .grid4 > *, .faq, .final');
  items.forEach((el) => el.classList.add('reveal'));
  const rio = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          rio.unobserve(e.target);
        }
      }
    },
    { threshold: 0.12 },
  );
  items.forEach((el) => rio.observe(el));
})();
