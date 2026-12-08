/* global stajyer, marked, ICONS, hydrateIcons, AudioCapture, PushToTalk */
(function () {
  const $ = (id) => document.getElementById(id);
  const el = {
    root: $('root'),
    panel: $('panel'),
    input: $('input'),
    send: $('send'),
    shotChip: $('shot-chip'),
    shotImg: $('shot-img'),
    body: $('body'),
    views: {
      chat: $('view-chat'),
      transcript: $('view-transcript'),
      history: $('view-history'),
      sessions: $('view-sessions'),
      activity: $('view-activity'),
    },
    messages: $('messages'),
    transcript: $('transcript'),
    caption: $('caption'),
    captionWho: $('caption-who'),
    captionText: $('caption-text'),
    toolbar: $('toolbar'),
    btnShot: $('btn-shot'),
    btnEye: $('btn-eye'),
    btnModes: $('btn-modes'),
    btnListen: $('btn-listen'),
    rec: $('rec'),
    recTime: $('rec-time'),
    recPause: $('rec-pause'),
    btnRight: $('btn-right'),
    btnRightLabel: $('btn-right-label'),
    btnRightKeys: $('btn-right-keys'),
    modeName: $('mode-name'),
    modes: $('modes-menu'),
    notice: $('notice'),
  };

  const S = {
    settings: null,
    status: {},
    view: 'chat',
    messages: [], // { role, text, auto?, screen?, streaming?, error?, interrupted? }
    busy: false,
    statusKind: null,
    statusLabel: null,
    hasShot: false,
    chatTitle: null,
    linked: null, // past agent session this chat continues from
    agents: [], // installed coding agents
    agentId: 'claude',
    models: [], // models of the current agent
    sessionsAgent: null, // tab shown in the session picker
    transcript: [],
    listening: false,
    paused: false,
    recElapsed: 0,
    recTick: null,
    capture: null,
    sources: [],
  };

  const SPEAKER = { mic: 'Ben', system: 'Karşı taraf' };
  const LANG_NAMES = { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', auto: 'Otomatik' };

  // ------------------------------------------------------------------ markdown

  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  marked.use({
    gfm: true,
    breaks: true,
    renderer: {
      html(token) {
        return escapeHtml(token.text || token.raw || '');
      },
    },
  });
  // [POINT:x,y:label] tags drive the on-screen pointer; in the text they become a small marker.
  const POINT_TAG = /\[POINT:\s*[\d.]+\s*,\s*[\d.]+\s*(?::\s*([^\]]*))?\]/g;
  const md = (text) => marked.parse(String(text || '').replace(POINT_TAG, (_m, label) => (label ? ` **↗ ${label.trim()}**` : '')));

  // ------------------------------------------------------------------ window sizing + click-through

  let interactive = false;
  const setInteractive = (on) => {
    if (on !== interactive) {
      interactive = on;
      stajyer.ui.interactive(on);
    }
  };

  // ---- island: collapsed pill under the notch, expands downward when there is something to show
  let hover = false;
  let pinned = false; // an answer is on screen: stay open until the mouse has visited and left
  let leaveTimer = null;
  document.addEventListener('mousemove', (e) => {
    const over = !!(e.target.closest && e.target.closest('.panel, .popover, .notice'));
    setInteractive(over);
    if (over) {
      clearTimeout(leaveTimer);
      if (!hover) {
        hover = true;
        refresh();
      }
    } else if (hover) {
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        hover = false;
        if (!S.busy) pinned = false;
        refresh();
      }, 450);
    }
  });
  document.addEventListener('mouseleave', () => {
    setInteractive(false);
    if (hover) {
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        hover = false;
        if (!S.busy) pinned = false;
        refresh();
      }, 450);
    }
  });

  function isExpanded() {
    return (
      hover ||
      pinned ||
      S.busy ||
      (document.hasFocus() && document.activeElement === el.input) ||
      el.input.value.trim().length > 0 ||
      S.view !== 'chat' ||
      S.listening ||
      S.hasShot ||
      !el.modes.hidden ||
      el.panel.classList.contains('ptt') ||
      el.panel.classList.contains('ptt-busy')
    );
  }

  // A click anywhere on the collapsed pill means "let me type".
  el.panel.addEventListener('mousedown', (e) => {
    if (el.panel.classList.contains('collapsed') && !e.target.closest('button, textarea')) {
      e.preventDefault();
      stajyer.ui.focus();
      el.input.focus();
    }
  });
  el.input.addEventListener('focus', () => refresh());
  // Debug aid: which condition keeps the island open (inspect via DevTools).
  window.__island = () => ({ hover, pinned, busy: S.busy, focus: document.hasFocus() && document.activeElement === el.input, text: !!el.input.value.trim(), view: S.view, listening: S.listening, shot: S.hasShot, modes: !el.modes.hidden });
  el.input.addEventListener('blur', () => setTimeout(refresh, 0));
  window.addEventListener('blur', () => setTimeout(refresh, 0));
  window.addEventListener('focus', () => refresh());

  stajyer.ui.onGeometry(({ notch }) => document.documentElement.style.setProperty('--notch-h', `${notch}px`));
  stajyer.ui.onLeave(() => {
    el.panel.classList.remove('entering');
    el.panel.classList.add('leaving');
  });
  function playEnter() {
    el.panel.classList.remove('leaving', 'entering');
    void el.panel.offsetWidth; // restart the animation
    el.panel.classList.add('entering');
  }
  el.panel.addEventListener('animationend', () => el.panel.classList.remove('entering'));

  // ------------------------------------------------------------------ views

  function setView(view) {
    S.view = view;
    for (const [name, node] of Object.entries(el.views)) node.hidden = name !== view;
    if (view === 'history') renderHistory();
    if (view === 'sessions') {
      renderSessions();
      setTimeout(() => $('sessions-query').focus(), 0);
    }
    if (view === 'transcript') renderTranscript();
    if (view === 'activity') renderActivity();
    if (view === 'chat') scrollToEnd();
    refresh();
  }

  function refresh() {
    el.panel.classList.toggle('collapsed', !isExpanded());
    const chatHasContent = S.messages.length > 0 || S.busy;
    el.body.hidden = S.view === 'chat' && !chatHasContent;

    // send key
    const ready = el.input.value.trim().length > 0 || S.hasShot;
    el.send.classList.toggle('ready', ready && !S.busy);
    el.send.classList.toggle('busy', S.busy);
    el.send.innerHTML = S.busy ? ICONS.stop : ICONS.enter;
    el.send.title = S.busy ? 'Durdur (Esc)' : 'Gönder (Enter) · Ekranla yardım (⌘ Enter)';

    // toolbar
    if (S.settings) {
      el.btnEye.classList.toggle('on', !!S.settings.autoScreen);
      el.btnEye.innerHTML = S.settings.autoScreen ? ICONS.eye : ICONS.eyeOff;
      el.btnEye.title = S.settings.autoScreen ? 'Ekran her soruda ekleniyor (kapat)' : 'Ekran eklenmiyor (aç)';
      const prof = S.settings.profiles.find((p) => p.id === S.settings.activeProfileId);
      el.modeName.innerHTML = `<span class="m-model"></span><span class="m-sep">·</span><span class="m-mode"></span>`;
      el.modeName.firstChild.textContent = agentLabel();
      el.modeName.lastChild.textContent = prof ? prof.name : '';
      if (S.linked) {
        el.modeName.insertAdjacentHTML('beforeend', '<span class="m-sep">·</span><span class="m-link"></span>');
        el.modeName.lastChild.textContent = `↪ ${S.linked.title}`;
        el.modeName.title = `Bağlı oturum: ${S.linked.title}\n${S.linked.cwd}`;
      } else el.modeName.title = 'Model ve mod seç';
    }
    el.btnModes.classList.toggle('on', !el.modes.hidden);
    el.btnShot.classList.toggle('on', S.hasShot);

    el.btnListen.hidden = S.listening;
    el.rec.hidden = !S.listening;
    el.rec.classList.toggle('paused', S.paused);
    el.recPause.innerHTML = S.paused ? ICONS.play : ICONS.pause;
    el.recPause.title = S.paused ? 'Devam et' : 'Duraklat';
    el.panel.classList.toggle('listening', S.listening && !S.paused);
    el.caption.hidden = !(S.listening && S.view === 'chat' && S.transcript.length);

    if (S.messages.length) {
      el.btnRightLabel.textContent = 'Yeni sohbet';
      el.btnRightKeys.innerHTML = '<span class="kbd">⌘</span><span class="kbd">R</span>';
    } else {
      el.btnRightLabel.textContent = S.view === 'history' ? 'Kapat' : 'Geçmiş';
      el.btnRightKeys.innerHTML = `<span class="kbd">${ICONS.down}</span>`;
    }
  }

  // ------------------------------------------------------------------ chat rendering

  let streamNode = null;
  let renderQueued = false;

  function messageNode(m) {
    if (m.role === 'user') {
      const n = document.createElement('div');
      n.className = 'msg-user';
      if (m.auto) {
        n.innerHTML = `<span class="tag">${ICONS.sparkle}</span>Ekrana bak ve yardım et`;
      } else {
        n.textContent = m.text;
        if (m.text.includes('\n') || m.text.length > 70) n.classList.add('multiline');
      }
      if (m.screen) n.insertAdjacentHTML('beforeend', `<span class="tag" title="Ekran görüntüsü eklendi">${ICONS.screen}</span>`);
      return n;
    }
    const n = document.createElement('div');
    n.className = 'msg-ai';
    paintAssistant(n, m);
    return n;
  }

  function paintAssistant(n, m) {
    n.classList.toggle('streaming', !!m.streaming && !!m.text);
    n.classList.toggle('error', !!m.error && !m.text);
    n.classList.toggle('interrupted', !!m.interrupted);
    if (!m.text && m.error) {
      n.textContent = m.error;
      if (m.errorAction) {
        const b = document.createElement('button');
        b.className = 'pill-btn err-action';
        b.textContent = m.errorAction.label;
        b.addEventListener('click', m.errorAction.run);
        n.append(document.createElement('br'), b);
      }
      return;
    }
    if (!m.text && m.streaming) {
      n.innerHTML = `<div class="status"><span class="dot"></span><span class="shimmer">${escapeHtml(S.statusLabel || 'Düşünüyor…')}</span></div>`;
      return;
    }
    n.innerHTML = md(m.text);
    if (!m.streaming && m.text) {
      const actions = document.createElement('div');
      actions.className = 'msg-actions';
      actions.innerHTML = `<button class="icon-btn" title="Kopyala">${ICONS.copy}</button>`;
      actions.firstChild.addEventListener('click', () => {
        navigator.clipboard.writeText(m.text);
        flash(actions.firstChild);
      });
      n.append(actions);
    }
  }

  function renderMessages() {
    el.messages.replaceChildren(...S.messages.map(messageNode));
    const last = S.messages[S.messages.length - 1];
    streamNode = last && last.role === 'assistant' && last.streaming ? el.messages.lastChild : null;
    scrollToEnd();
    refresh();
  }

  function queueStreamPaint() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      const last = S.messages[S.messages.length - 1];
      if (streamNode && last) paintAssistant(streamNode, last);
      scrollToEnd();
    });
  }

  function scrollToEnd() {
    if (S.view !== 'chat') return;
    const b = el.body;
    requestAnimationFrame(() => (b.scrollTop = b.scrollHeight));
  }

  const TOOL_LABELS = {
    Read: 'Dosya okunuyor…',
    Grep: 'Kodda aranıyor…',
    Glob: 'Dosyalara bakılıyor…',
    WebSearch: 'Web’de aranıyor…',
    WebFetch: 'Sayfa okunuyor…',
  };
  function statusText(st) {
    switch (st.kind) {
      case 'starting':
        return S.linked ? 'Bağlı oturum yükleniyor…' : 'Claude Code başlatılıyor…';
      case 'tool':
        return TOOL_LABELS[st.label] || `${st.label || 'Araç'} kullanılıyor…`;
      case 'thinking':
        return 'Düşünüyor…';
      default:
        return 'Düşünüyor…';
    }
  }

  stajyer.chat.onEvent((ev) => {
    const last = S.messages[S.messages.length - 1];
    if (ev.type === 'status') {
      if (ev.kind === 'starting' && !S.busy) return; // prewarm
      if (ev.kind !== 'writing') S.statusLabel = statusText(ev);
      if (last && last.streaming) queueStreamPaint();
      return;
    }
    if (!last || last.role !== 'assistant') return;
    if (ev.type === 'delta') {
      last.text += ev.text;
      queueStreamPaint();
    } else if (ev.type === 'done') {
      last.streaming = false;
      if (ev.text && ev.text.length >= last.text.length) last.text = ev.text;
      if (ev.isError && !last.text) last.error = ev.errorText || 'Bir hata oluştu.';
      else if (ev.isError) last.text += `\n\n_${ev.errorText || 'Bir hata oluştu.'}_`;
      last.interrupted = !!ev.interrupted;
      S.busy = false;
      S.statusLabel = null;
      renderMessages();
      flushFollowUp();
    } else if (ev.type === 'error') {
      last.streaming = false;
      last.error = ev.message;
      S.busy = false;
      renderMessages();
      flushFollowUp();
    }
  });

  stajyer.chat.onReset(() => resetLocal());

  function resetLocal() {
    S.messages = [];
    S.busy = false;
    S.hasShot = false;
    S.chatTitle = null;
    S.linked = null;
    pinned = false;
    if (!S.listening) S.transcript = [];
    el.shotChip.hidden = true;
    renderMessages();
    setView('chat');
  }

  async function send({ withScreen, voice } = {}) {
    if (S.busy) {
      stajyer.chat.stop();
      return;
    }
    const text = el.input.value;
    const useScreen = withScreen ?? !!(S.settings && S.settings.autoScreen);
    S.busy = true;
    pinned = true;
    S.statusLabel = useScreen || S.hasShot ? 'Ekrana bakıyor…' : 'Düşünüyor…';
    S.messages.push({ role: 'user', text: text.trim(), auto: !text.trim(), screen: useScreen || S.hasShot }, { role: 'assistant', text: '', streaming: true });
    el.input.value = '';
    autosize();
    S.hasShot = false;
    el.shotChip.hidden = true;
    if (S.view !== 'chat') setView('chat');
    renderMessages();

    const res = await stajyer.chat.send({ text, withScreen: useScreen, voice: !!voice });
    const userMsg = S.messages[S.messages.length - 2];
    if (res && res.ok) {
      userMsg.screen = res.message.screen;
      if (!S.chatTitle) S.chatTitle = (text.trim() || 'Ekran yardımı').slice(0, 70);
      renderMessages();
    } else {
      const last = S.messages[S.messages.length - 1];
      last.streaming = false;
      last.error = (res && res.error) || 'Gönderilemedi.';
      // A dead end otherwise: offer the way out right in the message.
      if (res && res.code === 'NO_AGENT') last.errorAction = { label: 'Ajanı seç', run: () => openSettings('agents') };
      S.busy = false;
      renderMessages();
    }
  }

  // ------------------------------------------------------------------ input

  function autosize() {
    el.input.style.height = 'auto';
    el.input.style.height = `${Math.min(120, el.input.scrollHeight)}px`;
    refresh();
  }
  el.input.addEventListener('input', autosize);
  // Enter with a follow-up typed while an answer is still coming: stop it, then send the
  // follow-up as soon as the turn has wound down (it used to stop the answer and drop the question).
  let pendingFollowUp = null;
  el.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      const opts = { withScreen: e.metaKey || e.ctrlKey ? true : undefined };
      if (S.busy && el.input.value.trim()) {
        pendingFollowUp = opts;
        stajyer.chat.stop();
        return;
      }
      send(opts);
    }
  });
  function flushFollowUp() {
    if (!pendingFollowUp || S.busy) return;
    const opts = pendingFollowUp;
    pendingFollowUp = null;
    if (el.input.value.trim()) setTimeout(() => send(opts), 0);
  }
  el.send.addEventListener('click', () => send());

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      newChat();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (!el.modes.hidden) closeModes();
      else if (S.busy) stajyer.chat.stop();
      else if (S.view !== 'chat') setView('chat');
      else {
        pinned = false;
        el.input.blur();
        refresh();
      }
      // Esc never hides the overlay: too easy to hit by accident with no obvious way back.
    } else if ((e.metaKey || e.ctrlKey) && e.key === ',') {
      e.preventDefault();
      openSettings();
    }
  });

  el.messages.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a) {
      e.preventDefault();
      stajyer.ui.openExternal(a.href);
    }
  });

  function newChat() {
    stajyer.chat.reset();
    resetLocal();
    el.input.focus();
  }

  // ------------------------------------------------------------------ toolbar actions

  // Settings live in their own window ("Stajyer Ayarları").
  function openSettings(page) {
    stajyer.ui.openSettings(page);
  }
  $('btn-logo').addEventListener('click', () => openSettings());

  el.btnShot.addEventListener('click', async () => {
    if (S.hasShot) {
      await stajyer.screen.clear();
      S.hasShot = false;
      el.shotChip.hidden = true;
      refresh();
      return;
    }
    const r = await stajyer.screen.capture();
    if (!r.ok) return notice(r.error, 'warn', r.code === 'SCREEN_PERMISSION' ? { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('screen') } : null);
    S.hasShot = true;
    el.shotImg.src = r.preview;
    el.shotChip.hidden = false;
    flash(el.btnShot);
    el.input.focus();
    refresh();
  });
  $('shot-clear').addEventListener('click', () => el.btnShot.click());

  el.btnEye.addEventListener('click', () => save({ autoScreen: !S.settings.autoScreen }));

  el.btnRight.addEventListener('click', () => {
    if (S.messages.length) newChat();
    else setView(S.view === 'history' ? 'chat' : 'history');
  });
  $('history-close').addEventListener('click', () => setView('chat'));

  // modes popover
  el.btnModes.addEventListener('click', () => (el.modes.hidden ? openModes() : closeModes()));
  el.modeName.addEventListener('click', () => (el.modes.hidden ? openModes() : closeModes()));
  function openModes() {
    const s = S.settings;
    el.modes.innerHTML = '';
    const head = (t) => el.modes.insertAdjacentHTML('beforeend', `<div class="menu-head">${t}</div>`);
    const item = (checked, label, hint, onClick) => {
      const b = document.createElement('button');
      b.className = 'menu-item';
      b.innerHTML = `<span class="check">${checked ? ICONS.check : ''}</span><span></span><span class="hint"></span>`;
      b.children[1].textContent = label;
      b.children[2].textContent = hint || '';
      b.addEventListener('click', onClick);
      el.modes.append(b);
    };
    head('Ajan');
    for (const a of S.agents.filter((x) => x.available)) {
      item(a.id === S.agentId, a.name, a.kind === 'acp' ? 'ACP' : '', async () => {
        closeModes();
        if (a.id === S.agentId) return;
        await save({ agent: a.id });
        await loadAgents();
        newChat();
        notice(`${a.name} ile yeni sohbet`, 'info');
      });
    }
    el.modes.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
    head('Model');
    if (!S.models.length) item(false, 'Ajanın varsayılanı', 'ilk mesajdan sonra listelenir', () => closeModes());
    for (const m of S.models) {
      item(currentModel() === m.id, m.name, m.hint || '', async () => {
        await save(S.agentId === 'claude' ? { model: m.id } : { agentModels: { ...(S.settings.agentModels || {}), [S.agentId]: m.id } });
        closeModes();
      });
    }
    el.modes.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
    head('Bağlam');
    item(!!S.linked, S.linked ? `↪ ${S.linked.title}` : 'Önceki oturuma bağlan…', S.linked ? 'değiştir' : '', () => {
      closeModes();
      setView('sessions');
    });
    if (S.linked) item(false, 'Bağlantıyı kaldır (yeni sohbet)', '⌘ R', () => {
      closeModes();
      newChat();
    });
    el.modes.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
    item(false, 'Etkinlik akışı', 'ekranda yaptıkların', () => {
      closeModes();
      setView('activity');
    });
    el.modes.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
    head('Mod');
    for (const p of s.profiles) {
      item(p.id === s.activeProfileId, p.name, '', async () => {
        await save({ activeProfileId: p.id });
        closeModes();
      });
    }
    el.modes.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
    item(false, 'Talimatları düzenle…', '⌘ ,', () => {
      closeModes();
      openSettings('instructions');
    });
    el.modes.hidden = false;
    refresh();
    // Never taller than the window below it: long agent/model/mode lists scroll instead of being cut off.
    // (measured again once the island has finished growing: its first frame sits higher)
    const fit = () => {
      if (el.modes.hidden) return;
      const top = el.modes.getBoundingClientRect().top;
      el.modes.style.maxHeight = `${Math.max(160, window.innerHeight - top - 12)}px`;
    };
    requestAnimationFrame(fit);
    setTimeout(fit, 450);
  }
  function closeModes() {
    el.modes.hidden = true;
    refresh();
  }

  // ------------------------------------------------------------------ history

  function timeAgo(t) {
    const d = (Date.now() - t) / 1000;
    if (d < 60) return 'şimdi';
    if (d < 3600) return `${Math.floor(d / 60)} dk önce`;
    if (d < 86400) return `${Math.floor(d / 3600)} sa önce`;
    return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  }

  async function renderHistory() {
    const list = await stajyer.history.list();
    const box = $('history-list');
    box.replaceChildren();
    if (!list.length) {
      box.innerHTML = '<div class="empty">Henüz sohbet yok.</div>';
      return;
    }
    for (const item of list) {
      const row = document.createElement('div');
      row.className = 'h-item';
      row.innerHTML = `<div class="h-title"></div><div class="h-meta"></div><button class="icon-btn" title="Sil">${ICONS.trash}</button>`;
      row.querySelector('.h-title').textContent = item.title;
      row.querySelector('.h-meta').textContent = `${timeAgo(item.updatedAt)} · ${Math.ceil(item.count / 2)} soru${item.linked ? ' · bağlı' : ''}`;
      row.addEventListener('click', () => openChat(item.id));
      // Two steps, like deleting a mode in Settings: the bin sits on the row you click to open a
      // chat, and one stray click used to delete it for good.
      const del = row.querySelector('button');
      let armed = null;
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!armed) {
          del.classList.add('armed');
          del.title = 'Silmek için tekrar tıkla';
          armed = setTimeout(() => {
            armed = null;
            del.classList.remove('armed');
            del.title = 'Sil';
          }, 3000);
          return;
        }
        clearTimeout(armed);
        await stajyer.history.remove(item.id);
        renderHistory();
      });
      box.append(row);
    }
  }

  // An assistant message saved with no text means the app closed mid-answer.
  function restoreMessages(list) {
    return list.map((m) =>
      m.role === 'assistant' && !m.text && !m.error ? { ...m, streaming: false, error: 'Yanıt yarıda kaldı (uygulama kapanmıştı). Soruyu tekrar gönderin.' } : { ...m, streaming: false },
    );
  }

  // ------------------------------------------------------------------ Claude Code sessions

  let sessionsTimer = null;
  let sessionsReq = 0;
  async function renderSessions() {
    const box = $('sessions-list');
    const tabs = $('sessions-tabs');
    if (!S.sessionsAgent) S.sessionsAgent = S.agentId;
    tabs.replaceChildren(
      ...S.agents
        .filter((a) => a.available)
        .map((a) => {
          const b = document.createElement('button');
          b.className = `profile-tab${a.id === S.sessionsAgent ? ' sel' : ''}`;
          b.textContent = a.name;
          b.addEventListener('click', () => {
            S.sessionsAgent = a.id;
            renderSessions();
          });
          return b;
        }),
    );
    const req = ++sessionsReq;
    box.innerHTML = '<div class="empty">Yükleniyor…</div>';
    const res = await stajyer.sessions.list($('sessions-query').value, S.sessionsAgent);
    if (req !== sessionsReq) return;
    const list = (res && res.sessions) || [];
    box.replaceChildren();
    if (!list.length) {
      // The error is the agent CLI's own text (paths, <placeholders>…): show it as text, not markup.
      box.innerHTML = `<div class="empty">${res && res.error ? escapeHtml(res.error) : res && res.supported === false ? 'Bu ajan oturum listelemeyi desteklemiyor.' : 'Oturum bulunamadı.'}</div>`;
      return;
    }
    for (const s of list) {
      const row = document.createElement('div');
      row.className = 'h-item';
      row.innerHTML = '<div class="h-title"></div><div class="h-meta"></div>';
      row.querySelector('.h-title').textContent = s.title;
      row.querySelector('.h-meta').textContent = `${s.cwd.replace(/^\/Users\/[^/]+/, '~').split('/').slice(-2).join('/')} · ${timeAgo(s.updatedAt)}`;
      row.title = `${s.cwd}\n${s.lastPrompt || s.firstPrompt || ''}`;
      row.addEventListener('click', () => linkSession({ ...s, agent: S.sessionsAgent }));
      box.append(row);
    }
  }
  $('sessions-query').addEventListener('input', () => {
    clearTimeout(sessionsTimer);
    sessionsTimer = setTimeout(renderSessions, 150);
  });
  $('sessions-close').addEventListener('click', () => setView('chat'));

  async function linkSession(s) {
    const chat = await stajyer.sessions.link(s);
    if (!chat) return;
    S.messages = [];
    S.busy = false;
    S.chatTitle = chat.title;
    S.linked = chat.linked;
    await loadAgents();
    setView('chat');
    renderMessages();
    notice(`Bağlandı: ${s.title}. İlk cevap oturum büyükse biraz uzun sürebilir.`, 'info');
    el.input.focus();
  }

  async function openChat(id) {
    const chat = await stajyer.chat.open(id);
    if (!chat) return;
    S.messages = restoreMessages(chat.messages);
    S.transcript = chat.transcript || [];
    S.chatTitle = chat.title;
    S.linked = chat.linked || null;
    S.busy = false;
    await loadAgents();
    setView(S.messages.length ? 'chat' : 'transcript');
    renderMessages();
  }

  // ------------------------------------------------------------------ transcript / listening

  function fmtClock(t) {
    return new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }

  function renderTranscript() {
    $('session-title').textContent = S.chatTitle || (S.listening ? 'Canlı oturum' : 'Oturum');
    $('session-date').textContent = new Date(S.transcript[0] ? S.transcript[0].at : Date.now()).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    $('session-sources').textContent = S.sources.includes('system') ? 'Ben + karşı taraf' : 'Mikrofon';
    $('session-lang').textContent = `Dil: ${LANG_NAMES[S.settings.language] || S.settings.language}`;
    const box = el.transcript;
    box.replaceChildren();
    for (const seg of S.transcript) {
      const row = document.createElement('div');
      row.className = 't-row';
      row.innerHTML = `<div class="t-time"></div><div><div class="t-who"></div><div class="t-text"></div></div>`;
      row.querySelector('.t-time').textContent = fmtClock(seg.at);
      const who = row.querySelector('.t-who');
      who.textContent = SPEAKER[seg.source] || seg.source;
      who.classList.toggle('me', seg.source === 'mic');
      row.querySelector('.t-text').textContent = seg.text;
      box.append(row);
    }
    if (S.listening) {
      const row = document.createElement('div');
      row.className = 't-row';
      row.innerHTML = `<div class="t-time">Şimdi</div><div><div class="t-who">${S.paused ? 'Duraklatıldı' : 'Dinleniyor'}</div><div class="t-live">${S.paused ? 'Kayıt duraklatıldı' : 'Konuşma bekleniyor…'}</div></div>`;
      box.append(row);
    } else if (!S.transcript.length) {
      box.innerHTML = '<div class="empty">Bu oturumda transkript yok. Dinlemeyi başlatmak için dalga simgesine basın.</div>';
    }
    const b = el.body;
    requestAnimationFrame(() => (b.scrollTop = b.scrollHeight));
  }

  stajyer.audio.onSegment((seg) => {
    S.transcript.push(seg);
    el.captionWho.textContent = SPEAKER[seg.source] || seg.source;
    el.captionText.textContent = seg.text;
    if (S.view === 'transcript') renderTranscript();
    refresh();
  });

  $('copy-transcript').addEventListener('click', (e) => {
    const text = S.transcript.map((s) => `[${fmtClock(s.at)}] ${SPEAKER[s.source] || s.source}: ${s.text}`).join('\n');
    navigator.clipboard.writeText(text);
    flash(e.currentTarget);
  });
  $('session-back').addEventListener('click', () => setView('chat'));
  $('session-lang').addEventListener('click', async () => {
    const order = ['tr', 'en', 'auto'];
    const next = order[(order.indexOf(S.settings.language) + 1) % order.length];
    await save({ language: next });
    renderTranscript();
  });
  $('session-resume').addEventListener('click', () => {
    setView('chat');
    el.input.focus();
  });
  $('session-summary').addEventListener('click', () => {
    el.input.value = 'Bu konuşmanın kısa bir özetini çıkar: konuşulanlar, kararlar, açık sorular ve aksiyon maddeleri.';
    send({ withScreen: false });
  });
  el.recTime.addEventListener('click', () => setView(S.view === 'transcript' ? 'chat' : 'transcript'));
  el.caption.addEventListener('click', () => setView('transcript'));

  async function startListening() {
    el.btnListen.classList.add('live');
    const prep = await stajyer.audio.prepare();
    el.btnListen.classList.remove('live');
    if (!prep.ok) {
      return notice(prep.error, 'warn', prep.code === 'NO_WHISPER' ? { label: 'Ayarlar', run: () => openSettings('meeting') } : { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('microphone') });
    }
    const cap = new AudioCapture({
      onChunk: (source, pcm, startedAt) => stajyer.audio.chunk(source, pcm.buffer, startedAt),
    });
    try {
      S.sources = await cap.start({ system: !!S.settings.captureSystemAudio });
    } catch (err) {
      return notice(`Mikrofon açılamadı: ${err.message}`, 'warn', { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('microphone') });
    }
    if (S.settings.captureSystemAudio && !S.sources.includes('system')) notice('Sistem sesi alınamadı; yalnızca mikrofon dinleniyor.', 'info');
    S.capture = cap;
    S.listening = true;
    stajyer.ui.reportListening(true);
    S.paused = false;
    S.recElapsed = 0;
    let lastTick = Date.now();
    S.recTick = setInterval(() => {
      const now = Date.now();
      if (!S.paused) S.recElapsed += now - lastTick;
      lastTick = now;
      const sec = Math.floor(S.recElapsed / 1000);
      el.recTime.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }, 250);
    el.recTime.textContent = '00:00';
    if (prep.stt && prep.stt.label) notice(`Dinleniyor · ${prep.stt.label}`, 'info');
    setView('transcript');
  }

  async function stopListening() {
    clearInterval(S.recTick);
    if (S.capture) await S.capture.stop();
    S.capture = null;
    S.listening = false;
    stajyer.ui.reportListening(false);
    S.paused = false;
    if (S.view === 'transcript') renderTranscript();
    refresh();
  }

  el.btnListen.addEventListener('click', startListening);
  $('rec-stop').addEventListener('click', stopListening);
  el.recPause.addEventListener('click', () => {
    S.paused = !S.paused;
    if (S.capture) S.capture.setPaused(S.paused);
    if (S.view === 'transcript') renderTranscript();
    refresh();
  });

  // ------------------------------------------------------------------ activity timeline

  function activityRow(e) {
    const row = document.createElement('div');
    row.className = 't-row';
    row.innerHTML = '<div class="t-time"></div><div class="t-text"></div>';
    row.firstChild.style.paddingTop = '0';
    row.firstChild.textContent = new Date(e.t).toLocaleTimeString('tr-TR', { hour12: false });
    row.lastChild.textContent = e.text;
    return row;
  }

  async function renderActivity() {
    const r = await stajyer.activity.list();
    const box = $('activity-list');
    box.replaceChildren();
    if (!r.running) {
      box.innerHTML = '<div class="empty">İzleme kapalı: Ayarlar → İzinler → Erişilebilirlik iznini ver.</div>';
      return;
    }
    if (!r.events.length) box.innerHTML = '<div class="empty">Henüz bir şey yok. Bir uygulamada gezin ya da bir düğmeye tıkla.</div>';
    for (const e of r.events) box.append(activityRow(e));
    el.body.scrollTop = el.body.scrollHeight;
  }

  stajyer.activity.onEvent((e) => {
    if (S.view !== 'activity') return;
    const box = $('activity-list');
    if (box.querySelector('.empty')) box.replaceChildren();
    box.append(activityRow(e));
    el.body.scrollTop = el.body.scrollHeight;
  });
  $('activity-close').addEventListener('click', () => setView('chat'));

  // ------------------------------------------------------------------ agents

  function currentModel() {
    if (S.agentId === 'claude') return S.settings.model;
    return (S.settings.agentModels || {})[S.agentId] || null;
  }

  function agentLabel() {
    const agent = S.agents.find((a) => a.id === S.agentId);
    const m = S.models.find((x) => x.id === currentModel());
    const model = m ? m.name : currentModel();
    if (!agent || agent.id === 'claude') return model || 'Claude Code';
    return model ? `${agent.name} · ${model}` : agent.name;
  }

  async function loadAgents() {
    const r = await stajyer.agents.list();
    S.agents = r.agents;
    S.agentId = r.current;
    S.models = r.models || [];
    refresh();
  }

  stajyer.agents.onModels(({ agent, models }) => {
    if (agent === S.agentId) {
      S.models = models;
      refresh();
    }
  });

  // ------------------------------------------------------------------ settings

  async function save(patch) {
    const r = await stajyer.settings.set(patch);
    S.settings = r.settings;
    S.status = r.status;
    refresh();
  }

  // Changed from the settings window or the menu bar panel.
  stajyer.settings.onChanged(({ settings, status }) => {
    const prev = S.settings || {};
    S.settings = settings;
    if (status) S.status = status;
    const agentKeys = ['agent', 'model', 'agentModels', 'customAgents'];
    if (agentKeys.some((k) => JSON.stringify(prev[k]) !== JSON.stringify(settings[k]))) loadAgents();
    if (S.view === 'transcript') renderTranscript();
    refresh();
  });

  stajyer.audio.onStatus((st) => {
    S.status = { ...S.status, whisper: st };
  });

  // ------------------------------------------------------------------ notices

  let noticeTimer = null;
  function notice(text, kind = 'warn', action = null) {
    clearTimeout(noticeTimer);
    el.notice.className = `notice ${kind}`;
    el.notice.innerHTML = '<span class="grow"></span>';
    el.notice.firstChild.textContent = text || 'Bir şeyler ters gitti.';
    if (action) {
      const b = document.createElement('button');
      b.className = 'pill-btn';
      b.textContent = action.label;
      b.addEventListener('click', () => {
        action.run();
        el.notice.hidden = true;
      });
      el.notice.append(b);
    }
    const x = document.createElement('button');
    x.className = 'icon-btn';
    x.innerHTML = ICONS.x;
    x.addEventListener('click', () => (el.notice.hidden = true));
    el.notice.append(x);
    el.notice.hidden = false;
    noticeTimer = setTimeout(() => (el.notice.hidden = true), kind === 'info' ? 3500 : 9000);
  }

  const NOTICE_ACTIONS = {
    'screen-permission': { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('screen') },
    'input-permission': { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('input') },
    'ax-permission': { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('accessibility') },
    'stt-settings': { label: 'Ayarlar', run: () => openSettings('meeting') },
  };
  stajyer.ui.onNotice((n) => notice(n.text, n.kind, NOTICE_ACTIONS[n.action] || null));
  stajyer.ui.onHideKeyState((state) => {
    S.status = { ...S.status, hideKey: state };
  });

  function flash(node) {
    node.classList.add('flash');
    setTimeout(() => node.classList.remove('flash'), 350);
  }

  // ------------------------------------------------------------------ push-to-talk

  const ptt = new PushToTalk();
  let pttOn = false;
  const PLACEHOLDER = el.input.placeholder;

  function pttUi(state) {
    el.panel.classList.toggle('ptt', state === 'listening');
    el.panel.classList.toggle('ptt-busy', state === 'transcribing');
    el.input.placeholder = state === 'listening' ? 'Dinliyorum… bırakınca gönderirim' : state === 'transcribing' ? 'Yazıya döküyorum…' : PLACEHOLDER;
    if (!state) el.panel.style.removeProperty('--lvl');
  }

  stajyer.voice.onPtt(async (kind) => {
    if (kind === 'start') {
      if (S.busy) stajyer.chat.stop();
      pttOn = true;
      pttUi('listening');
      try {
        await ptt.start((rms) => el.panel.style.setProperty('--lvl', String(Math.min(1, rms * 8))));
      } catch (err) {
        pttOn = false;
        pttUi(null);
        notice(`Mikrofon açılamadı: ${err.message}`, 'warn', { label: 'İzin ver', run: () => stajyer.ui.openPrivacy('microphone') });
      }
    } else if (kind === 'cancel') {
      pttOn = false;
      await ptt.cancel();
      pttUi(null);
    } else if (kind === 'stop') {
      if (!pttOn) return;
      pttOn = false;
      const pcm = await ptt.stop();
      if (!pcm) return pttUi(null);
      pttUi('transcribing');
      const r = await stajyer.voice.transcribe(pcm.buffer);
      pttUi(null);
      if (!r.ok || !r.text) return notice(r.ok ? 'Bir şey duyamadım, tekrar dener misin?' : r.error, 'warn', r.code === 'NO_WHISPER' ? { label: 'Ayarlar', run: () => openSettings('meeting') } : null);
      el.input.value = el.input.value.trim() ? `${el.input.value.trim()} ${r.text}` : r.text;
      send({ withScreen: true, voice: true });
    }
  });

  // ------------------------------------------------------------------ main-process triggers

  stajyer.ui.onAssist(() => send({ withScreen: true }));
  stajyer.ui.onShown(({ focus }) => {
    playEnter();
    if (focus) el.input.focus();
    refresh();
  });
  stajyer.ui.onOpen((view) => (view === 'settings' ? openSettings() : setView(view)));
  // From the menu bar panel.
  stajyer.ui.onCommand((c) => {
    if (!c) return;
    if (c.cmd === 'listen-toggle') S.listening ? stopListening() : startListening();
    else if (c.cmd === 'open-chat' && c.id) openChat(c.id);
  });

  // ------------------------------------------------------------------ boot

  (async function boot() {
    hydrateIcons();
    const r = await stajyer.settings.get();
    S.settings = r.settings;
    S.status = r.status;
    const current = await stajyer.chat.current();
    if (current) S.linked = current.linked || null;
    if (current && current.messages.length) {
      S.messages = restoreMessages(current.messages);
      S.transcript = current.transcript || [];
      S.chatTitle = current.title;
      S.linked = current.linked || null;
    }
    setView('chat');
    renderMessages();
    el.input.focus();
    loadAgents();
  })();
})();
