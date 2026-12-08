/* global stajyer, SF */
// Menu bar panel: quick actions, toggles and pickers. State comes from main (tray:state).
(function () {
  const api = window.stajyer;
  const panel = document.getElementById('panel');
  let T = null;

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }

  function timeAgo(t) {
    const d = (Date.now() - t) / 1000;
    if (d < 60) return 'şimdi';
    if (d < 3600) return `${Math.floor(d / 60)} dk`;
    if (d < 86400) return `${Math.floor(d / 3600)} sa`;
    return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  }

  function popup(options, value, onchange, cls = '') {
    const sel = h('select', { class: `popup ${cls}`, onchange: (e) => onchange(e.target.value) }, options.map(([v, l]) => h('option', { value: v }, l)));
    sel.value = value;
    if (sel.selectedIndex < 0 && options.length) sel.selectedIndex = 0;
    return sel;
  }

  const tile = ({ icon, label, sub, on, rec, title, onclick }) =>
    h('button', { class: `tile${on ? ' on' : ''}${rec ? ' rec' : ''}`, title: title || label, onclick }, h('span', { class: 'ic', html: SF[icon] }), h('span', { class: 'lbl' }, label), h('span', { class: 'st' }, sub));

  const act = (name, arg) => api.tray.action(name, arg);
  const set = (patch) => api.settings.set(patch);

  function render() {
    if (!T) return;
    const s = T.settings;
    const agent = T.agents.find((a) => a.id === T.current);
    const ready = !!(agent && agent.available);
    const watch = { running: 'Açık', starting: 'Açılıyor…', 'needs-permission': 'İzin gerekli', off: 'Kapalı' }[T.watcher] || 'Kapalı';
    const modelId = T.current === 'claude' ? s.model : (s.agentModels || {})[T.current] || '';
    const models = T.models.map((m) => [m.id, m.name]);
    if (T.current !== 'claude') models.unshift(['', 'Varsayılan']);

    // Conditional blocks are null when absent (e.g. no recent chats yet); replaceChildren would
    // print them as the text "null", which every first-run user saw in this panel.
    const parts = [
      h(
        'div',
        { class: 'head' },
        h('span', { class: 'logo', html: SF.ring }),
        h(
          'div',
          { class: 'head-text' },
          h('div', { class: 'name' }, 'Stajyer'),
          h(
            'div',
            { class: 'sub' },
            h('span', { class: `dot ${T.listening ? 'rec' : ready ? 'ok' : ''}` }),
            T.listening ? 'Toplantı dinleniyor' : ready ? `${agent.name} · ${T.modelName}` : `${agent ? agent.name : 'Ajan'} bulunamadı`,
          ),
        ),
        h('button', { class: 'head-btn', title: 'Yeni sohbet', html: SF.plus, onclick: () => act('new-chat') }),
      ),
      h(
        'div',
        { class: 'tiles' },
        // Top row: actions (sub = their shortcut). Bottom row: switches (sub = state, lit when on).
        tile({ icon: 'chat', label: 'Sor', sub: T.keys.toggle || 'Adayı aç', title: 'Adayı aç ve yaz', onclick: () => act('ask') }),
        tile({ icon: 'camera', label: 'Ekrana bak', sub: T.keys.assist || 'Yardım et', title: 'Ekrana bak ve yardım et', onclick: () => act('look') }),
        tile({ icon: T.listening ? 'stop' : 'wave', label: 'Toplantı', sub: T.listening ? 'Durdur' : 'Dinlemeyi başlat', rec: T.listening, onclick: () => act('meeting') }),
        tile({ icon: 'pointer', label: 'Gösterme', sub: s.pointing !== false ? 'Açık' : 'Kapalı', on: s.pointing !== false, onclick: () => set({ pointing: s.pointing === false }) }),
        tile({ icon: 'steps', label: 'Adım takibi', sub: watch, on: s.activityWatch !== false, onclick: () => set({ activityWatch: s.activityWatch === false }) }),
        tile({
          icon: 'eye',
          label: 'Ada',
          sub: T.overlayVisible ? 'Açık' : 'Gizli',
          on: T.overlayVisible,
          title: T.keys.hide ? `Göster / gizle · ${T.keys.hide} tuşuna dokunarak da` : 'Göster / gizle',
          onclick: () => act('overlay'),
        }),
      ),
      h(
        'div',
        { class: 'card' },
        h('div', { class: 'prow' }, h('span', { class: 'k' }, 'Mod'), popup(s.profiles.map((p) => [p.id, p.name || 'Adsız']), s.activeProfileId, (v) => set({ activeProfileId: v }))),
        h(
          'div',
          { class: 'prow' },
          h('span', { class: 'k' }, 'Ajan'),
          popup(
            T.agents.filter((a) => a.available || a.id === T.current).map((a) => [a.id, a.name]),
            T.current,
            (v) => api.agents.switch(v),
          ),
          models.length
            ? popup(models, modelId, (v) => set(T.current === 'claude' ? { model: v } : { agentModels: { ...(s.agentModels || {}), [T.current]: v } }), 'model')
            : null,
        ),
      ),
      T.recent.length
        ? h(
            'div',
            { class: 'card' },
            h('div', { class: 'card-head' }, 'Son sohbetler'),
            T.recent.map((c) =>
              h(
                'button',
                { class: 'recent', title: 'Sohbete devam et', onclick: () => act('resume', c.id) },
                h('span', { class: 'ri', html: SF.chat }),
                h('span', { class: 'rt' }, c.title || 'Sohbet'),
                h('span', { class: 'rm' }, timeAgo(c.updatedAt)),
              ),
            ),
          )
        : null,
      h(
        'div',
        { class: 'hints' },
        // Only the keys the tiles don't already show (⌥Space and ⌘⏎ are under Sor / Ekrana bak).
        T.keys.ptt ? h('span', {}, h('b', {}, T.keys.ptt), ' basılı: konuş') : null,
        T.keys.hide ? h('span', {}, h('b', {}, T.keys.hide), s.hideTapMode === 'double' ? ' iki kez dokun: gizle' : ' dokun: gizle') : null,
      ),
      h(
        'div',
        { class: 'foot' },
        h('button', { onclick: () => act('settings') }, h('span', { html: SF.gear }), 'Ayarlar…'),
        h('button', { class: 'quit', onclick: () => act('quit') }, h('span', { html: SF.power }), 'Çık'),
      ),
    ];
    panel.replaceChildren(...parts.filter(Boolean));
    requestAnimationFrame(() => api.tray.resize(panel.offsetHeight));
  }

  api.tray.onState((st) => {
    T = st;
    render();
  });
  api.agents.onModels(async () => {
    T = await api.tray.state();
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') act('close');
    else if ((e.metaKey || e.ctrlKey) && e.key === ',') act('settings');
  });

  (async function boot() {
    T = await api.tray.state();
    render();
  })();
})();
