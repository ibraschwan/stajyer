/* global onb, hydrateIcons, PushToTalk */
// First-run tour: welcome → agent → permissions → voice → shortcuts → ready.
(function () {
  const $ = (id) => document.getElementById(id);
  const steps = [...document.querySelectorAll('.step')];
  const LAST = steps.length - 1;
  const NEXT_LABELS = ['Başlayalım', 'Devam', 'Devam', 'Devam', 'Devam', 'Bitir'];
  let step = 0;
  let status = null;
  const done = { tap: 0, ptt: false, assist: false };

  hydrateIcons();

  // ---------------------------------------------------------------- navigation

  function renderProgress() {
    $('progress').replaceChildren(
      ...steps.map((_, i) => {
        const s = document.createElement('span');
        if (i < step) s.className = 'done';
        if (i === step) s.className = 'cur';
        return s;
      }),
    );
  }

  function go(n, persist = true) {
    const prev = step;
    step = Math.max(0, Math.min(LAST, n));
    steps.forEach((el, i) => {
      el.classList.toggle('active', i === step);
      el.classList.toggle('left', i < step);
    });
    $('back').style.visibility = step === 0 ? 'hidden' : 'visible';
    renderProgress();
    updateNext();
    if (persist) onb.setStep(step);
    if (step === 5 && prev !== 5) setTimeout(() => onb.demoPoint(), 500);
  }

  function updateNext() {
    const next = $('next');
    next.textContent = NEXT_LABELS[step];
    let skip = false;
    if (step === 2 && status) {
      const p = status.perms;
      const all = p.screen === 'granted' && p.mic === 'granted' && p.input === 'ready' && p.ax === 'granted';
      next.textContent = all ? 'Devam' : 'Sonra hallederim';
      skip = !all;
    }
    // While a permission is missing, "İzin ver" is the action to take; skipping is the quiet choice.
    next.classList.toggle('primary', !skip);
    next.classList.toggle('ghost', skip);
  }

  $('next').addEventListener('click', () => (step === LAST ? onb.finish() : go(step + 1)));
  $('back').addEventListener('click', () => go(step - 1));
  $('close').addEventListener('click', () => onb.close());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.metaKey) $('next').click();
    else if (e.key === 'ArrowRight') go(step + 1);
    else if (e.key === 'ArrowLeft') go(step - 1);
    else if (e.key === 'Enter' && e.metaKey) markAssist();
  });

  // ---------------------------------------------------------------- live status

  async function refresh() {
    status = await onb.status();
    renderAgents();
    renderPerms();
    $('ptt-key').textContent = status.pttKey;
    $('ptt-key-2').textContent = status.pttKey;
    $('hide-key').textContent = status.hideKey;
    // Three states: still looking, found, or looked and found nothing (it used to say "aranıyor…" forever).
    const stt = status.stt || { scanning: true };
    $('stt-label').textContent = stt.available
      ? `Yerel ses tanıma: ${stt.label}`
      : stt.scanning
        ? 'Ses tanıma aranıyor…'
        : 'Bu Mac’te yerel ses tanıma (Whisper) bulunamadı; yazarak kullanabilirsin. Kurulum: Ayarlar › Toplantı & transkript.';
    $('stt-label').classList.toggle('warn', !stt.available && !stt.scanning);
    updateNext();
  }

  function renderAgents() {
    const box = $('agents');
    // Installed agents first (the greyed ones last), and 4 cards as 2×2 rather than 3 + a lone one.
    const list = [...status.agents].sort((x, y) => Number(y.available) - Number(x.available));
    // No agent at all: say so plainly (otherwise four greyed cards and "you can change it anytime").
    const none = !list.some((x) => x.available);
    $('agent-none').hidden = !none;
    $('agent-hint').hidden = none;
    box.style.gridTemplateColumns = `repeat(${list.length === 4 ? 2 : Math.min(3, list.length)}, 1fr)`;
    box.replaceChildren(
      ...list.map((a) => {
        const b = document.createElement('button');
        b.className = `agent${a.available ? ' ok' : ' na'}${a.available && a.id === status.agentId ? ' sel' : ''}`;
        b.innerHTML = '<b></b><span></span>';
        b.firstChild.textContent = a.name;
        b.lastChild.textContent = a.available ? 'Hazır ✓' : 'Kurulu değil';
        b.disabled = !a.available;
        b.addEventListener('click', async () => {
          status = await onb.setAgent(a.id);
          renderAgents();
        });
        return b;
      }),
    );
  }

  const PERM_TEXT = {
    granted: 'Verildi ✓',
    ready: 'Verildi ✓',
    'waiting-permission': 'Bekleniyor',
    building: 'Hazırlanıyor…',
    denied: 'Gerekli',
    restricted: 'Kısıtlı',
    'not-determined': 'Gerekli',
    off: 'Gerekli',
    error: 'Hata',
  };
  function renderPerms() {
    for (const el of document.querySelectorAll('.perm')) {
      const v = status.perms[el.dataset.perm];
      const ok = v === 'granted' || v === 'ready';
      el.classList.toggle('ok', ok);
      el.querySelector('.status').textContent = PERM_TEXT[v] || v;
    }
  }
  for (const b of document.querySelectorAll('[data-req]')) {
    b.addEventListener('click', async () => {
      status = await onb.request(b.dataset.req);
      renderPerms();
      updateNext();
    });
  }
  setInterval(refresh, 1200);

  // ---------------------------------------------------------------- voice

  const rec = new PushToTalk();
  let recording = false;
  const mic = $('mic');
  const heard = $('heard');

  async function startRec() {
    if (recording) return;
    recording = true;
    mic.classList.add('live');
    heard.classList.remove('ok');
    heard.textContent = 'Dinliyorum…';
    try {
      await rec.start((rms) => {
        $('mic-level').style.transform = `scale(${1 + Math.min(0.5, rms * 6)})`;
      });
    } catch (err) {
      recording = false;
      mic.classList.remove('live');
      heard.textContent = `Mikrofon açılamadı: ${err.message}`;
    }
  }

  async function stopRec(cancel) {
    if (!recording) return;
    recording = false;
    mic.classList.remove('live');
    if (cancel) {
      await rec.cancel();
      heard.textContent = 'İptal edildi. Tuşu tek başına basılı tut.';
      return;
    }
    const pcm = await rec.stop();
    if (!pcm) {
      heard.textContent = 'Biraz daha uzun basılı tut ve konuş.';
      return;
    }
    mic.classList.add('busy');
    heard.textContent = 'Yazıya döküyorum…';
    const r = await onb.transcribe(pcm.buffer);
    mic.classList.remove('busy');
    if (r.ok && r.text) {
      heard.textContent = `Seni duydum: “${r.text}”`;
      heard.classList.add('ok');
      done.ptt = true;
      $('k-ptt').classList.add('ok');
    } else {
      heard.textContent = r.error || 'Bir şey duyamadım, tekrar dener misin?';
    }
  }

  onb.onPtt((kind) => {
    if (kind === 'start') {
      if (step !== 3 && step !== 4) go(3);
      startRec();
    } else if (kind === 'stop') stopRec(false);
    else if (kind === 'cancel') stopRec(true);
  });
  // Fallback when the key isn't available yet: hold the mic button.
  mic.addEventListener('pointerdown', (e) => {
    mic.setPointerCapture(e.pointerId);
    startRec();
  });
  mic.addEventListener('pointerup', () => stopRec(false));

  // ---------------------------------------------------------------- shortcuts

  onb.onKey((k) => {
    if (k === 'assist') return markAssist();
    if (k !== 'tap') return;
    done.tap += 1;
    const card = $('k-tap');
    card.classList.add('flash');
    setTimeout(() => card.classList.remove('flash'), 250);
    if (done.tap >= 2) card.classList.add('ok'); // hid and brought back
  });
  function markAssist() {
    done.assist = true;
    $('k-assist').classList.add('ok');
  }
  $('k-assist').addEventListener('click', markAssist);

  $('demo').addEventListener('click', () => onb.demoPoint());

  // ---------------------------------------------------------------- start

  (async () => {
    await refresh();
    go(status.step || 0, false);
  })();
})();
