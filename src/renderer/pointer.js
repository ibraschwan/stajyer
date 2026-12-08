/* global pointer */
// Flies an animated cursor from where the mouse is to each point, with a pulsing ring + label.
(function () {
  const cursor = document.getElementById('cursor');
  const marks = document.getElementById('marks');
  let run = 0;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // macOS "Reduce motion": the pointer appears at the target instead of flying there.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function fly(from, to, ms, token) {
    if (reduceMotion.matches) {
      cursor.style.transform = `translate(${to.x - 4}px, ${to.y - 3}px)`;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const t0 = performance.now();
      // a gentle arc: control point above the straight line
      const cx = (from.x + to.x) / 2;
      const cy = Math.min(from.y, to.y) - Math.min(160, Math.hypot(to.x - from.x, to.y - from.y) * 0.25);
      const step = (now) => {
        if (token !== run) return resolve();
        const t = ease(Math.min(1, (now - t0) / ms));
        const x = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * cx + t * t * to.x;
        const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * cy + t * t * to.y;
        cursor.style.transform = `translate(${x - 4}px, ${y - 3}px)`;
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  function mark(p, i, total) {
    const wrap = document.createElement('div');
    wrap.style.cssText = `position:absolute;left:${p.x}px;top:${p.y}px`;
    wrap.innerHTML = '<div class="ring"></div><div class="ring second"></div>';
    if (p.w && p.h && p.w < 900 && p.h < 500) {
      // Snapped to a real control: outline it exactly.
      const box = document.createElement('div');
      box.className = 'box';
      box.style.cssText = `width:${p.w + 12}px;height:${p.h + 12}px;margin:${-(p.h + 12) / 2}px 0 0 ${-(p.w + 12) / 2}px`;
      wrap.prepend(box);
      wrap.querySelectorAll('.ring').forEach((r) => r.remove());
    }
    if (p.label || total > 1) {
      const b = document.createElement('div');
      b.className = 'bubble';
      if (total > 1) {
        const n = document.createElement('b');
        n.textContent = `${i + 1}.`;
        b.append(n);
      }
      b.append(document.createTextNode(p.label || ''));
      if (wrap.querySelector('.box')) {
        // Beside the outlined control, not on top of it (right if there's room, else left).
        const right = window.innerWidth - (p.x + p.w / 2) > 330;
        b.classList.add(right ? 'beside-r' : 'beside-l');
        b.style.left = `${right ? p.w / 2 + 14 : -(p.w / 2 + 14)}px`;
      }
      wrap.append(b);
    }
    marks.append(wrap);
    return wrap;
  }

  pointer.onShow(async ({ from, points, persist }) => {
    const token = ++run;
    marks.replaceChildren();
    cursor.classList.remove('fade');
    cursor.style.opacity = '1';
    let at = from;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const dist = Math.hypot(p.x - at.x, p.y - at.y);
      await fly(at, p, Math.min(1100, 380 + dist * 0.45), token);
      if (token !== run) return;
      const m = mark(p, i, points.length);
      at = p;
      if (persist) continue;
      await sleep(2600);
      if (token !== run) return;
      if (i < points.length - 1) m.classList.add('fade');
    }
    if (persist) return; // a guided step: stay until the user does it
    await sleep(1200);
    if (token !== run) return;
    cursor.classList.add('fade');
    marks.classList.add('fade');
    setTimeout(() => {
      if (token === run) {
        marks.replaceChildren();
        marks.classList.remove('fade');
      }
    }, 500);
  });

  // Step done: green tick where it was, then everything fades.
  pointer.onDone(({ x, y }) => {
    run++;
    marks.replaceChildren();
    const tick = document.createElement('div');
    tick.className = 'tick';
    tick.style.cssText = `left:${x}px;top:${y}px`;
    tick.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0b2914" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    marks.append(tick);
    cursor.classList.add('fade');
    setTimeout(() => marks.classList.add('fade'), 800);
    setTimeout(() => {
      marks.replaceChildren();
      marks.classList.remove('fade');
    }, 1300);
  });
  pointer.onClear(() => {
    run++;
    marks.replaceChildren();
    cursor.style.opacity = '0';
  });
})();
