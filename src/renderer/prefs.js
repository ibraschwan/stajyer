/* global stajyer, SF */
// "Stajyer Ayarları": System Settings-style window. Every change is saved immediately through settings:set.
(function () {
  const api = window.stajyer;
  const $ = (id) => document.getElementById(id);

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  // Turkish lower-case, then fold the dotless ı so "API" (→ "apı") and a typed "api" match.
  const lower = (t) => String(t || '').toLocaleLowerCase('tr').replace(/ı/g, 'i');

  // ------------------------------------------------------------------ state

  const S = {
    settings: null,
    status: {},
    agents: [],
    agentId: 'claude',
    models: [],
    info: {},
    page: 'general',
    back: [],
    fwd: [],
    query: '',
    editing: null, // profile id open in the instructions editor
    stale: false, // a change arrived while the user was typing
  };

  async function save(patch, opts = {}) {
    const r = await api.settings.set(patch);
    S.settings = r.settings;
    S.status = r.status || S.status;
    if (!opts.silent) render();
    return r;
  }

  async function loadAgents() {
    try {
      const r = await api.agents.list();
      S.agents = r.agents || [];
      S.agentId = r.current;
      S.models = r.models || [];
    } catch {
      /* keep what we have */
    }
  }

  async function switchAgent(id) {
    const r = await api.agents.switch(id);
    S.agents = r.agents || S.agents;
    S.agentId = r.current;
    S.models = r.models || [];
    const g = await api.settings.get();
    S.settings = g.settings;
    S.status = g.status;
    render();
  }

  // ------------------------------------------------------------------ controls

  const icon = (name, color, size = 28) => h('span', { class: `ico s${size}`, style: `background:${color}`, html: SF[name] || '' });

  function sw(on, onchange, disabled) {
    return h('button', {
      class: `switch${on ? ' on' : ''}`,
      role: 'switch',
      'aria-checked': on ? 'true' : 'false',
      disabled: !!disabled,
      onclick: () => onchange(!on),
    });
  }

  function popup(options, value, onchange, extra = {}) {
    const sel = h(
      'select',
      { class: 'popup', onchange: (e) => onchange(e.target.value), ...extra },
      options.map(([v, label, disabled]) => h('option', { value: v, disabled: !!disabled }, label)),
    );
    sel.value = value;
    if (sel.selectedIndex < 0 && options.length) sel.selectedIndex = 0;
    return sel;
  }

  function seg(options, value, onchange, disabled) {
    return h(
      'div',
      { class: `seg${disabled ? ' disabled' : ''}` },
      options.map(([v, label]) => h('button', { class: v === value ? 'sel' : '', onclick: () => v !== value && onchange(v) }, label)),
    );
  }

  const btn = (label, onclick, cls = '') => h('button', { class: `btn ${cls}`, onclick }, label);
  const statusText = (kind, text) => h('span', { class: `status ${kind}`, title: text }, h('i', { class: 'd' }), h('span', { class: 'st-t' }, text));
  const chev = () => h('span', { class: 'chevron', html: SF.chevR });
  const badge = (text, cls = 'exp') => h('span', { class: `badge ${cls}` }, text);
  const value = (text) => h('span', { class: 'value', title: text }, text);

  function field(val, placeholder, onchange, width) {
    return h('input', {
      class: 'field',
      value: val || '',
      placeholder: placeholder || '',
      spellcheck: 'false',
      style: width ? `width:${width}px` : null,
      onchange: (e) => onchange(e.target.value.trim()),
    });
  }

  function area(val, placeholder, oninput, cls = '') {
    let t = null;
    const el = h('textarea', {
      class: `area ${cls}`,
      spellcheck: 'false',
      placeholder: placeholder || '',
      oninput: (e) => {
        clearTimeout(t);
        const v = e.target.value;
        t = setTimeout(() => oninput(v), 400);
      },
    });
    el.value = val || '';
    return el;
  }

  // ---- shortcut recorder: press the combination instead of typing accelerator names
  const CODE_KEYS = {
    Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete',
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Home: 'Home', End: 'End',
    PageUp: 'PageUp', PageDown: 'PageDown', Backslash: '\\', Slash: '/', Period: '.', Comma: ',',
    Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`',
  };
  function accelFromEvent(e) {
    let key = null;
    if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3);
    else if (/^Digit\d$/.test(e.code)) key = e.code.slice(5);
    else if (/^F\d{1,2}$/.test(e.code)) key = e.code;
    else if (e.code in CODE_KEYS) key = CODE_KEYS[e.code];
    if (!key) return null;
    const mods = [];
    if (e.metaKey) mods.push('CommandOrControl');
    if (e.ctrlKey) mods.push('Control');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    if (!mods.length && !/^F\d/.test(key)) return null; // a global shortcut needs a modifier
    return [...mods, key].join('+');
  }
  const PRETTY = { CommandOrControl: '⌘', Command: '⌘', Control: '⌃', Ctrl: '⌃', Alt: '⌥', Option: '⌥', Shift: '⇧', Enter: '↩', Space: 'Space', Up: '↑', Down: '↓', Left: '←', Right: '→' };
  const keyParts = (accel) => (accel ? accel.split('+').map((p) => PRETTY[p] || p) : []);
  const keycaps = (parts, cls = 'keys') => h('span', { class: cls }, parts.length ? parts.map((p) => h('span', { class: 'k' }, p)) : h('span', { class: 'value' }, 'Yok'));

  // `taken`: the other shortcut's accelerator and name. Saving the same combination twice made the
  // second one fail to register; the warning went to the island and the shortcut was silently lost.
  function recorder(accel, onchange, taken = null) {
    const b = h('button', { class: 'keys', title: 'Değiştirmek için tıklayıp yeni kombinasyona basın' });
    const show = (a) => b.replaceChildren(...keyParts(a).map((p) => h('span', { class: 'k' }, p)));
    show(accel);
    let stop = null;
    b.addEventListener('click', () => {
      if (stop) return stop();
      b.classList.add('recording');
      b.textContent = 'Kısayola basın…';
      api.settings.pauseShortcuts(true);
      const onKey = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') return stop();
        const a = accelFromEvent(e);
        if (a && taken && taken.accel === a) {
          b.textContent = `“${taken.name}” bunu kullanıyor`;
          b.classList.add('taken');
          setTimeout(() => {
            b.classList.remove('taken');
            if (stop) b.textContent = 'Kısayola basın…'; // still recording: ask again
          }, 1600);
          return;
        }
        if (a) {
          stop(a);
          onchange(a);
        }
      };
      stop = (a) => {
        window.removeEventListener('keydown', onKey, true);
        b.removeEventListener('blur', onBlur);
        b.classList.remove('recording');
        show(a || accel);
        api.settings.pauseShortcuts(false);
        stop = null;
      };
      const onBlur = () => stop && stop();
      b.addEventListener('blur', onBlur);
      window.addEventListener('keydown', onKey, true);
    });
    return b;
  }

  // ------------------------------------------------------------------ layout pieces

  /**
   * One settings row: [icon] title / description ...... control
   * opts: { icon: [name, color], title, desc, ctrl, badge, onclick, cls, keys (extra search words) }
   */
  function row(o) {
    const el = h(
      'div',
      { class: `row${o.icon || o.avatar ? '' : ' no-icon'}${o.onclick ? ' clickable' : ''}${o.cls ? ` ${o.cls}` : ''}`, onclick: o.onclick || null },
      o.avatar || (o.icon ? icon(o.icon[0], o.icon[1]) : null),
      h('div', { class: 'row-text' }, h('div', { class: 'row-title' }, o.title, o.badge || null), o.desc ? h('div', { class: 'row-desc' }, o.desc) : null),
      o.ctrl ? h('div', { class: 'row-ctrl' }, o.ctrl) : null,
    );
    el.dataset.search = lower(`${o.title} ${typeof o.desc === 'string' ? o.desc : ''} ${o.keys || ''}`);
    return el;
  }

  // A full-width row (text areas, editors). `search` is what the search box matches.
  function block(search, ...children) {
    const el = h('div', { class: 'row block' }, ...children);
    el.dataset.search = lower(search);
    return el;
  }

  function group(title, rows, note, titleExtra) {
    return h(
      'section',
      { class: 'group' },
      title ? h('div', { class: 'group-title' }, title, titleExtra || null) : null,
      h('div', { class: 'card' }, rows.filter(Boolean)),
      note ? h('div', { class: 'group-note' }, note) : null,
    );
  }

  // ------------------------------------------------------------------ helpers over state

  const HIDE_KEYS = [
    ['control', 'Control'],
    ['control-right', 'Sağ Control'],
    ['option-right', 'Sağ Option ⌥'],
    ['option', 'Option ⌥'],
    ['command-right', 'Sağ Command ⌘'],
    ['shift-right', 'Sağ Shift ⇧'],
    ['fn', 'Fn / 🌐'],
    ['off', 'Kapalı'],
  ];
  const PTT_KEYS = [
    ['option-right', 'Sağ Option ⌥'],
    ['command-right', 'Sağ Command ⌘'],
    ['control-right', 'Sağ Control'],
    ['shift-right', 'Sağ Shift ⇧'],
    ['fn', 'Fn / 🌐'],
    ['off', 'Kapalı'],
  ];
  const keyName = (list, k) => (list.find(([v]) => v === k) || [k, k])[1];
  // The hide key and the push-to-talk key must differ: on the same key a 220–400 ms press both
  // starts listening (hold) and counts as a tap (hide). "control" (either side) also clashes with
  // "control-right", as main.js matches a sideless setting on both sides.
  const keysClash = (a, b) => {
    if (!a || !b || a === 'off' || b === 'off') return false;
    const [ka, sa] = a.split('-');
    const [kb, sb] = b.split('-');
    return ka === kb && (!sa || !sb || sa === sb);
  };
  const keyOptions = (list, other, otherName) => list.map(([v, label]) => (keysClash(v, other) ? [v, `${label} (${otherName} kullanıyor)`, true] : [v, label]));
  const EFFORTS = [
    ['default', 'Varsayılan'],
    ['low', 'Düşük'],
    ['medium', 'Orta'],
    ['high', 'Yüksek'],
    ['xhigh', 'Çok yüksek'],
    ['max', 'Maksimum'],
  ];
  const LANGS = [
    ['tr', 'Türkçe'],
    ['en', 'English'],
    ['de', 'Deutsch'],
    ['fr', 'Français'],
    ['es', 'Español'],
    ['auto', 'Otomatik (kısa parçalarda hatalı)'],
  ];

  const currentAgent = () => S.agents.find((a) => a.id === S.agentId) || null;
  function currentModelId() {
    const s = S.settings;
    return S.agentId === 'claude' ? s.model : (s.agentModels || {})[S.agentId] || '';
  }
  function agentLine() {
    const a = currentAgent();
    const m = S.models.find((x) => x.id === currentModelId());
    const model = m ? m.name : currentModelId() || 'varsayılan model';
    // An agent that isn't installed has no model to speak of: say it's missing (General page, sidebar).
    if (a && !a.available) return `${a.name} bulunamadı`;
    return `${a ? a.name : 'Ajan yok'} · ${model}`;
  }

  const granted = (v) => v === 'granted';
  function perms() {
    const st = S.status || {};
    return [
      { id: 'screen', label: 'Ekran kaydı', ok: granted(st.screen), state: st.screen },
      { id: 'microphone', label: 'Mikrofon', ok: granted(st.microphone), state: st.microphone },
      { id: 'accessibility', label: 'Erişilebilirlik', ok: granted(st.accessibility), state: st.accessibility },
      // Input Monitoring is only needed while a single-key feature is on ('off' = nothing to listen for).
      { id: 'input', label: 'Giriş İzleme', ok: st.hideKey === 'ready' || st.hideKey === 'off', state: st.hideKey },
    ];
  }
  function readiness() {
    const a = currentAgent();
    const w = (S.status && S.status.whisper) || {};
    return [
      ...perms().map((p) => ({ ...p, kind: 'perm' })),
      { id: 'agent', label: a ? a.name : 'Ajan', ok: !!(a && a.available), kind: 'agent' },
      { id: 'stt', label: 'Whisper', ok: !!w.available, kind: 'stt' },
    ];
  }

  function permStatus(p) {
    if (p.id === 'input') {
      const map = { ready: ['ok', 'Açık'], off: ['', 'Gerekmiyor'], building: ['warn', 'Hazırlanıyor…'], 'waiting-permission': ['warn', 'İzin gerekli'], error: ['bad', 'Başlatılamadı'] };
      const [k, t] = map[p.state] || ['warn', 'İzin gerekli'];
      return statusText(k, t);
    }
    if (p.ok) return statusText('ok', 'İzin verildi');
    if (p.state === 'not-determined') return statusText('warn', 'Sorulmadı');
    return statusText('warn', 'İzin gerekli');
  }

  function summaryCard() {
    const items = readiness();
    const ok = items.filter((i) => i.ok).length;
    const missing = items.filter((i) => !i.ok);
    const card = h(
      'div',
      { class: 'card' },
      h(
        'div',
        { class: 'summary' },
        h('div', { class: 'big', html: SF.ring }),
        h(
          'div',
          { class: 'sum-body' },
          h('div', { class: 'sum-title' }, ok === items.length ? 'Stajyer hazır' : `Hazırlık: ${ok}/${items.length} izin ve bileşen hazır`),
          h('div', { class: 'sum-sub' }, ok === items.length ? 'Tüm izinler verildi, ajan ve yerel Whisper bulundu.' : `Eksik: ${missing.map((m) => m.label).join(', ')}.`),
          h('div', { class: `bar${ok === items.length ? '' : ' partial'}` }, h('i', { style: `width:${Math.round((ok / items.length) * 100)}%` })),
          h(
            'div',
            { class: 'chips' },
            items.map((i) => h('span', { class: `chip ${i.ok ? 'ok' : 'warn'}` }, h('span', { html: i.ok ? SF.check : SF.x }), i.label)),
          ),
          // Only the card's own action; "Show the tour" / "Open the island" live in the Başlangıç group below.
          missing.length
            ? h(
                'div',
                { class: 'pills' },
                h('button', { class: 'pill primary', onclick: () => go(missing[0].kind === 'perm' ? 'permissions' : missing[0].kind === 'agent' ? 'agents' : 'meeting') }, 'Eksikleri tamamla'),
              )
            : null,
        ),
      ),
    );
    card.dataset.search = lower('hazırlık izin bileşen eksik tanıtım');
    return h('section', { class: 'group' }, card);
  }

  // ------------------------------------------------------------------ pages

  const AGENT_COLORS = { claude: '#d97757', codex: '#1f1f22', antigravity: '#4285f4', opencode: '#3a3a3c' };
  const C = {
    grey: '#8e8e93',
    blue: '#0a84ff',
    indigo: '#5e5ce6',
    purple: '#bf5af2',
    orange: '#ff9f0a',
    teal: '#30b0c7',
    pink: '#ff375f',
    green: '#30d158',
    red: '#ff453a',
    yellow: '#ffd60a',
    graphite: '#636366',
  };

  const PAGES = [
    {
      id: 'general',
      group: 'Temel',
      title: 'Genel',
      icon: 'gear',
      color: C.grey,
      desc: 'Hazırlık durumu, etkin mod ve ajan.',
      render() {
        const s = S.settings;
        return [
          summaryCard(),
          group('Kullanım', [
            row({
              icon: ['doc', C.blue],
              title: 'Etkin mod',
              desc: 'Cevapları belirleyen talimat seti. Adadaki ızgara menüsünden de değişir.',
              ctrl: popup(s.profiles.map((p) => [p.id, p.name || 'Adsız']), s.activeProfileId, (v) => save({ activeProfileId: v })),
              keys: 'profil talimat',
            }),
            row({ icon: ['bot', C.orange], title: 'Ajan ve model', ctrl: [value(agentLine()), chev()], onclick: () => go('agents'), keys: 'claude codex model' }),
            row({ icon: ['keyboard', C.graphite], title: 'Kısayollar', ctrl: [value(keyParts(s.toggleShortcut).join(' ')), chev()], onclick: () => go('shortcuts') }),
          ]),
          group('Başlangıç', [
            row({ icon: ['sparkle', C.purple], title: 'Tanıtım', desc: 'Karşılama, izinler, bas-konuş ve gösterme denemesi.', ctrl: btn('Tanıtımı göster', () => api.ui.openOnboarding()) }),
            row({ icon: ['island', C.indigo], title: 'Ada', desc: 'Çentikten sarkan Stajyer paneli.', ctrl: btn('Adayı aç', () => api.ui.showOverlay()) }),
          ]),
        ];
      },
    },
    {
      id: 'shortcuts',
      group: 'Temel',
      title: 'Kısayollar',
      icon: 'keyboard',
      color: C.graphite,
      desc: 'Her yerden çalışan kısayollar ve tek tuş eylemleri.',
      render() {
        const s = S.settings;
        const hk = S.status.hideKey;
        const hideDesc =
          s.hideKey === 'off'
            ? 'Kapalı.'
            : {
                ready: 'Çalışıyor. Tuşa tek başına dokunup bırakın; kombinasyonlar etkilemez.',
                'waiting-permission': 'Giriş İzleme izni bekleniyor.',
                building: 'Hazırlanıyor…',
                error: 'Başlatılamadı.',
              }[hk] || 'Bir tuşa tek başına dokununca ada gizlenir / geri gelir.';
        return [
          group(
            'Her yerde',
            [
              row({ icon: ['camera', C.blue], title: 'Ekrana bak ve yardım et', desc: 'Ekranı ve konuşmayı görüp yardım eder; kutuda yazı varsa onu sorar.', ctrl: recorder(s.assistShortcut, (v) => save({ assistShortcut: v }), { accel: s.toggleShortcut, name: 'Göster / gizle' }), keys: 'kısayol assist' }),
              row({ icon: ['island', C.indigo], title: 'Göster / gizle', desc: 'Adayı açar ya da kapatır.', ctrl: recorder(s.toggleShortcut, (v) => save({ toggleShortcut: v }), { accel: s.assistShortcut, name: 'Ekrana bak' }), keys: 'kısayol toggle' }),
            ],
            'Değiştirmek için kutuya tıklayıp yeni kombinasyona basın. Esc iptal eder.',
          ),
          group(
            'Tek tuş',
            [
              row({
                icon: ['eyeOff', C.graphite],
                title: 'Gizleme tuşu',
                desc: hideDesc,
                ctrl: popup(keyOptions(HIDE_KEYS, s.pttKey || 'option-right', 'bas-konuş'), s.hideKey, (v) => save({ hideKey: v }), { class: 'popup keysel' }),
                keys: 'gizle göster control fn',
              }),
              row({
                icon: ['hand', C.graphite],
                title: 'Dokunuş',
                desc: 'Gizleme tuşuna kaç kez dokunulacağı.',
                ctrl: seg(
                  [
                    ['single', 'Tek'],
                    ['double', 'Çift'],
                  ],
                  s.hideTapMode || 'single',
                  (v) => save({ hideTapMode: v }),
                  s.hideKey === 'off',
                ),
                cls: s.hideKey === 'off' ? 'disabled' : '',
              }),
              row({
                icon: ['mic', C.red],
                title: 'Bas-konuş tuşu',
                desc: 'Basılı tutup konuş; bırakınca ekranınla birlikte gönderilir.',
                ctrl: popup(keyOptions(PTT_KEYS, s.hideKey, 'gizleme'), s.pttKey || 'option-right', (v) => save({ pttKey: v }), { class: 'popup keysel' }),
                keys: 'ptt konuş mikrofon',
              }),
            ],
            s.hideKey === 'fn' || s.pttKey === 'fn'
              ? 'Fn için: Sistem Ayarları → Klavye → “🌐 tuşuna basınca” = “Hiçbir şey yapma”, yoksa macOS da tepki verir. Tek tuş eylemleri Giriş İzleme izni ister.'
              : 'Tek tuş eylemleri Giriş İzleme izni ister; tuş vuruşları kaydedilmez.',
          ),
          group('Ada odaktayken', [
            row({ title: 'Gönder', ctrl: keycaps(['↩'], 'kbd-static') }),
            row({ title: 'Ekranla birlikte gönder', ctrl: keycaps(['⌘', '↩'], 'kbd-static') }),
            row({ title: 'Yeni sohbet', ctrl: keycaps(['⌘', 'R'], 'kbd-static') }),
            row({ title: 'Durdur / geri', desc: 'Adayı gizlemez.', ctrl: keycaps(['Esc'], 'kbd-static') }),
            row({ title: 'Ayarlar', ctrl: keycaps(['⌘', ','], 'kbd-static') }),
          ]),
        ];
      },
    },
    {
      id: 'appearance',
      group: 'Temel',
      title: 'Görünüm',
      icon: 'island',
      color: C.indigo,
      desc: 'Ada ve menü çubuğu simgesi nasıl davranır.',
      keys: 'ada island tema',
      render() {
        return [
          group('Ada', [
            row({ icon: ['pin', C.indigo], title: 'Konum', desc: 'Boştayken küçük bir kapsül; yazınca, cevap gelirken ya da dinlerken aşağı doğru açılır.', ctrl: value('Üst orta, çentikte') }),
            row({ icon: ['display', C.teal], title: 'Ekran', desc: 'Birden çok ekranda ada imlecin olduğu ekranda açılır.', ctrl: value('İmlecin olduğu ekran') }),
            row({ icon: ['moon', C.graphite], title: 'Görünüm', ctrl: value('Koyu') }),
            row({
              icon: ['eye', C.blue],
              title: 'Ada',
              desc: 'Odağı çalmadan aç ya da kapat.',
              ctrl: [btn('Gizle', () => api.ui.hideOverlay()), btn('Göster', () => api.ui.showOverlay())],
              keys: 'göster gizle',
            }),
          ]),
          group(
            'Menü çubuğu',
            [
              row({ icon: ['ring', C.blue], title: 'Stajyer simgesi', desc: 'Sol tık: hızlı panel (sor, toplantı, mod, ajan). Sağ tık ya da Control-tık: menü.', keys: 'tray panel menü' }),
            ],
          ),
        ];
      },
    },
    {
      id: 'agents',
      group: 'Yapay zekâ',
      title: 'Ajanlar & modeller',
      icon: 'bot',
      color: C.orange,
      desc: 'Cevapları hangi kodlama ajanı ve model versin.',
      keys: 'claude codex antigravity opencode gemini acp model efor',
      render() {
        const s = S.settings;
        const a = currentAgent();
        const kind = a ? a.kind : null;
        const modelOptions = S.models.map((m) => [m.id, m.hint ? `${m.name} · ${m.hint}` : m.name]);
        if (S.agentId !== 'claude') modelOptions.unshift(['', 'Ajanın varsayılanı']);
        const customText = (s.customAgents || []).map((x) => `${x.name} = ${x.command}`).join('\n');
        return [
          group('Etkin ajan', [
            row({
              icon: ['bot', C.orange],
              title: 'Ajan',
              desc: 'Değiştirince yeni bir sohbet başlar.',
              ctrl: popup(
                S.agents.map((x) => [x.id, x.available ? x.name : `${x.name} (kurulu değil)`]),
                S.agentId,
                (v) => switchAgent(v),
              ),
            }),
            row({
              icon: ['sparkle', C.purple],
              title: 'Model',
              desc: S.models.length ? null : 'Bu ajanın modelleri ilk mesajdan sonra listelenir.',
              ctrl: S.models.length
                ? popup(modelOptions, currentModelId(), (v) => save(S.agentId === 'claude' ? { model: v } : { agentModels: { ...(s.agentModels || {}), [S.agentId]: v } }))
                : value('Varsayılan'),
            }),
            kind === 'acp'
              ? null
              : row({ icon: ['bolt', C.yellow], title: 'Düşünme eforu', desc: 'Yüksek efor daha iyi ama daha yavaş cevap verir.', ctrl: popup(EFFORTS, s.effort || 'default', (v) => save({ effort: v })), keys: 'effort' }),
          ]),
          group(
            'Bu Mac’te bulunanlar',
            S.agents.map((x) =>
              row({
                // A letter in the agent's colour, like the agent list on stajyer.app; dimmed when not installed.
                avatar: h('span', { class: `ico s28 letter${x.available ? '' : ' off'}`, style: `background:${AGENT_COLORS[x.id] || '#48484a'}` }, x.name.trim()[0] || '·'),
                title: x.name,
                badge: x.kind === 'acp' ? badge('ACP', 'blue') : null,
                desc: x.available ? (x.id === S.agentId ? 'Etkin ajan' : 'Kurulu') : 'Bulunamadı',
                ctrl: x.available ? (x.id === S.agentId ? statusText('ok', 'Etkin') : btn('Kullan', () => switchAgent(x.id))) : statusText('', 'Yok'),
              }),
            ),
            'Claude Code, Codex, Antigravity ve OpenCode otomatik bulunur. Her ajan kendi girişini kullanır; API anahtarı gerekmez.',
          ),
          group(
            'Özel ACP ajanları',
            [
              (() => {
                // Live feedback under the box: each line is either understood (and then found or not on this
                // Mac) or not understood. Before, a line without "=" was dropped silently and nothing said
                // whether an added agent was picked up.
                const note = h('div', { class: 'area-note' });
                const parse = (v) => {
                  const seen = new Set();
                  const agents = [];
                  const bad = [];
                  v.split('\n').forEach((raw, i) => {
                    const l = raw.trim();
                    if (!l) return;
                    const at = l.indexOf('=');
                    const name = at > 0 ? l.slice(0, at).trim() : '';
                    const command = at > 0 ? l.slice(at + 1).trim() : '';
                    if (!name || !command) return bad.push(i + 1);
                    // ASCII slug (Turkish/accented letters folded); names with no Latin letters get their line number.
                    const slug = name.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `agent-${i + 1}`;
                    let id = `custom-${slug}`;
                    for (let n = 2; seen.has(id); n++) id = `custom-${slug}-${n}`;
                    seen.add(id);
                    agents.push({ id, name, command });
                  });
                  return { agents, bad };
                };
                const show = ({ agents, bad }) => {
                  const parts = agents.map((a) => {
                    const found = S.agents.find((x) => x.id === a.id);
                    return `${a.name}: ${found && found.available ? 'hazır ✓' : 'komut bulunamadı'}`;
                  });
                  if (bad.length) parts.push(`${bad.join(', ')}. satır anlaşılmadı (Ad = komut)`);
                  note.textContent = parts.join(' · ');
                  note.classList.toggle('warn', bad.length > 0);
                };
                const box = area(customText, 'Her satıra bir ajan: Ad = komut\nör. Gemini = gemini --experimental-acp', async (v) => {
                  const parsed = parse(v);
                  await save({ customAgents: parsed.agents }, { silent: true });
                  await loadAgents();
                  show(parsed);
                });
                show(parse(customText));
                return block('özel acp ajan komut gemini', box, note);
              })(),
            ],
            'ACP konuşan başka bir ajan (ör. Gemini CLI) ekleyebilirsin.',
          ),
          group(
            'Claude Code',
            [
              row({
                icon: ['plug', C.orange],
                title: 'Claude Code ayarlarımı yükle',
                desc: 'CLAUDE.md, MCP sunucuları, eklentiler ve hook’lar. Kapalıyken çok daha hızlı başlar.',
                ctrl: sw(s.loadUserSettings, (v) => save({ loadUserSettings: v })),
                keys: 'mcp claude.md hook',
              }),
              row({
                icon: ['search', C.blue],
                title: 'Salt okunur araçlar',
                desc: 'Read, Grep, Glob, WebSearch, WebFetch. Dosya yazma ve komut çalıştırma her zaman kapalı.',
                ctrl: sw(s.allowTools, (v) => save({ allowTools: v })),
                keys: 'tools',
              }),
              row({ icon: ['folder', C.blue], title: 'Çalışma klasörü', ctrl: field(s.cwd, '', (v) => save({ cwd: v }), 220), keys: 'cwd' }),
              row({
                icon: ['terminal', C.graphite],
                title: 'claude yolu',
                desc: S.status.claudeBinary ? `Bulunan: ${S.status.claudeBinary}` : 'claude bulunamadı.',
                ctrl: field(s.claudePath, 'Otomatik', (v) => save({ claudePath: v }), 220),
                keys: 'binary path',
              }),
            ],
          ),
        ];
      },
    },
    {
      id: 'instructions',
      group: 'Yapay zekâ',
      title: 'Talimatlar',
      icon: 'doc',
      color: C.blue,
      desc: 'Modlar: her biri ayrı bir sistem talimatı (system prompt).',
      keys: 'mod profil sistem prompt talimat',
      render() {
        const s = S.settings;
        if (!S.editing || !s.profiles.some((p) => p.id === S.editing)) S.editing = s.activeProfileId;
        const prof = s.profiles.find((p) => p.id === S.editing);
        const updateProfile = (patch, opts) => save({ profiles: S.settings.profiles.map((p) => (p.id === S.editing ? { ...p, ...patch } : p)) }, opts);
        // Most built-in prompts share the same opening rules; their "Mode:" line is what tells them apart.
        // Built-in modes get a Turkish line about what they do (their prompts are English, and the first
        // line read "You are Stajyer, a real-time…" / "Coding help."); custom modes show their own prompt.
        const MODE_DESC = {
          general: 'Ekranına bakar; kısa ve işe yarar cevaplar verir.',
          meeting: 'Sana soru sorulunca söyleyebileceğin cümleyi verir; sıradaki adımı önerir.',
          'meeting-notes': 'Toplantı boyunca not tutar: konular, kararlar, rakamlar, yapılacaklar.',
          teach: 'Adım adım öğretir; her adımda düğmeyi gösterir, sonra denemeni bekler.',
          coding: 'Ekrandaki kodu ve hatayı okur; önce düzeltmeyi verir.',
        };
        const snippet = (t) => {
          const text = String(t || '');
          const mode = text.match(/^Mode:\s*(.+)$/m);
          const line = mode ? mode[1] : text.split('\n').find((l) => l.trim() && !/^#/.test(l.trim())) || '';
          const out = line.replace(/\s+/g, ' ').trim().slice(0, 110);
          return out ? out[0].toLocaleUpperCase('tr') + out.slice(1) : 'Boş talimat';
        };
        return [
          group(
            'Modlar',
            [
              ...s.profiles.map((p) =>
                row({
                  icon: ['doc', p.id === s.activeProfileId ? C.blue : C.graphite],
                  title: p.name || 'Adsız',
                  desc: MODE_DESC[p.id] || snippet(p.prompt),
                  ctrl: p.id === s.activeProfileId ? badge('Etkin', 'on') : chev(),
                  cls: p.id === S.editing ? 'sel' : '',
                  onclick: () => {
                    S.editing = p.id;
                    render();
                  },
                  keys: p.prompt,
                }),
              ),
              row({
                icon: ['plus', C.green],
                title: 'Yeni mod',
                desc: 'Boş bir talimat seti ekler.',
                onclick: async () => {
                  const id = `p-${Date.now().toString(36)}`;
                  S.editing = id;
                  await save({ profiles: [...S.settings.profiles, { id, name: 'Yeni mod', prompt: '' }] });
                },
              }),
            ],
          ),
          group(
            `Düzenle: ${prof.name || 'Adsız'}`,
            [
              row({
                title: 'Ad',
                ctrl: field(prof.name, 'Mod adı', (v) => updateProfile({ name: v || 'Adsız' }), 240),
                keys: 'isim',
              }),
              block(
                'sistem talimatı prompt',
                area(prof.prompt, 'Sistem talimatı… (ör. "Sen bir satış koçusun. Müşterinin itirazlarına kısa, ikna edici cevaplar öner.")', (v) => updateProfile({ prompt: v }, { silent: true }), 'prompt'),
              ),
              row({
                title: 'Talimat biçimi',
                desc: 'Claude Code’un kendi sistem talimatının yerine mi geçsin, ona mı eklensin? Tüm modlar için geçerli.',
                ctrl: seg(
                  [
                    ['replace', 'Yalnız bu'],
                    ['append', 'Ekle'],
                  ],
                  s.promptMode,
                  (v) => save({ promptMode: v }),
                ),
                keys: 'replace append prompt mode',
              }),
              row({
                title: prof.id === s.activeProfileId ? 'Bu mod etkin' : 'Bu modu kullan',
                ctrl: [
                  s.profiles.length > 1
                    ? (() => {
                        // Two steps: a mode can hold a long hand-written prompt and "reset to defaults" only
                        // brings back the built-in ones, so one stray click used to lose it for good.
                        let armed = null;
                        const b = btn('Sil', () => {
                          if (!armed) {
                            b.textContent = 'Emin misin? Sil';
                            b.classList.add('armed');
                            armed = setTimeout(() => {
                              armed = null;
                              b.textContent = 'Sil';
                              b.classList.remove('armed');
                            }, 3000);
                            return;
                          }
                          clearTimeout(armed);
                          const profiles = S.settings.profiles.filter((p) => p.id !== S.editing);
                          const patch = { profiles };
                          if (S.settings.activeProfileId === S.editing) patch.activeProfileId = profiles[0].id;
                          S.editing = null;
                          save(patch);
                        }, 'danger');
                        return b;
                      })()
                    : null,
                  prof.id === s.activeProfileId ? statusText('ok', 'Etkin') : btn('Etkin yap', () => save({ activeProfileId: prof.id }), 'primary'),
                ],
              }),
            ],
            'Değişiklikler sonraki mesajdan itibaren geçerli olur; açık sohbet aynı oturumda devam eder.',
          ),
          group('', [
            row({
              icon: ['reset', C.graphite],
              title: 'Talimatları varsayılana döndür',
              desc: 'Hazır modlar (Genel asistan, Toplantı, Toplantı notları, Öğret, Kod) geri gelir; eklediklerin silinir.',
              ctrl: btn('Döndür…', async () => {
                if (!window.confirm('Tüm modlar varsayılana dönsün mü? Eklediğin modlar silinir.')) return;
                const r = await api.settings.resetProfiles();
                S.settings = r.settings;
                S.editing = null;
                render();
              }),
              keys: 'reset sıfırla',
            }),
          ]),
        ];
      },
    },
    {
      id: 'context',
      group: 'Yapay zekâ',
      title: 'Ekran bağlamı',
      icon: 'display',
      color: C.teal,
      desc: 'Her soruyla ajana ne gönderilsin.',
      keys: 'ekran görüntüsü transkript bağlam',
      render() {
        const s = S.settings;
        const scr = perms()[0];
        return [
          group('Sorulara eklenenler', [
            row({ icon: ['camera', C.teal], title: 'Her soruda ekranı gör', desc: 'Soru gönderilince ekranın görüntüsü otomatik eklenir. Adadaki göz simgesiyle de açılıp kapanır.', ctrl: sw(s.autoScreen, (v) => save({ autoScreen: v })), keys: 'screenshot göz' }),
            row({ icon: ['wave', C.red], title: 'Canlı transkripti ekle', desc: 'Son mesajdan bu yana konuşulanlar soruya eklenir.', ctrl: sw(s.includeTranscript, (v) => save({ includeTranscript: v })), keys: 'toplantı' }),
            row({ icon: ['steps', C.green], title: 'Etkinlik bilgisi', desc: 'Önde ne olduğu ve son tıklamalar (Adım takibi açıksa).', ctrl: [value(s.activityWatch === false ? 'Kapalı' : 'Açık'), chev()], onclick: () => go('steps') }),
          ]),
          group('İzin', [row({ icon: ['display', C.blue], title: 'Ekran kaydı', desc: 'Ekran görüntüsü için gerekir.', ctrl: [permStatus(scr), scr.ok ? null : btn('Aç', () => api.ui.openPrivacy('screen'))] })]),
        ];
      },
    },
    {
      id: 'pointing',
      group: 'Yardım',
      title: 'Gösterme',
      icon: 'pointer',
      color: C.pink,
      desc: 'Ajan bir yeri anlatırken imleç oraya uçar ve işaretler.',
      keys: 'imleç pointer işaret',
      render() {
        const s = S.settings;
        const ax = perms()[2];
        return [
          group('Gösterme', [
            row({ icon: ['pointer', C.pink], title: 'Ekranda göster', desc: 'Cevap bir düğmeyi ya da alanı anlatıyorsa, imleç oraya gider ve etiketiyle işaretler (en fazla 3 nokta).', ctrl: sw(s.pointing !== false, (v) => save({ pointing: v })) }),
            row({
              icon: ['target', C.blue],
              title: 'Tam isabet',
              desc: 'Erişilebilirlik izniyle nokta gerçek kontrolün üstüne oturur. Hiçbir şeye tıklanmaz; yalnızca kontrollerin yeri okunur.',
              ctrl: [permStatus(ax), ax.ok ? null : btn('Aç', () => api.ui.openPrivacy('accessibility'))],
              keys: 'erişilebilirlik accessibility',
            }),
          ]),
          group('İpucu', [
            row({ icon: ['chat', C.graphite], title: 'Nasıl denenir?', desc: '“Öğret” modunu seç ve “bunu nasıl yaparım?” diye sor; adımları tek tek gösterir. Adım takibi açıksa tıkladığın adım işaretlenir.' }),
          ]),
        ];
      },
    },
    {
      id: 'steps',
      group: 'Yardım',
      title: 'Adım takibi',
      icon: 'steps',
      color: C.green,
      desc: 'Ne yaptığını macOS’tan okuyup adımları sırayla takip eder.',
      badge: true,
      keys: 'etkinlik activity watcher izleme',
      render() {
        const s = S.settings;
        const ax = perms()[2];
        const w = S.status.watcher;
        const st = {
          running: ['ok', 'Çalışıyor'],
          starting: ['warn', 'Başlatılıyor…'],
          'needs-permission': ['warn', 'Erişilebilirlik izni gerekli'],
          off: ['', 'Kapalı'],
        }[w] || ['', '—'];
        return [
          group(
            'Adım takibi',
            [
              row({
                icon: ['steps', C.green],
                title: 'Adım takibi',
                badge: badge('Deneysel'),
                desc: 'Uygulama, pencere, adres ve tıkladığın kontrol yapay zekâ olmadan, doğrudan macOS’tan okunur. Gösterilen adımlar sen tıkladıkça işaretlenir.',
                ctrl: sw(s.activityWatch !== false, (v) => save({ activityWatch: v })),
              }),
              row({ icon: ['clock', C.graphite], title: 'Durum', ctrl: statusText(st[0], st[1]) }),
              row({
                icon: ['target', C.blue],
                title: 'Erişilebilirlik',
                desc: 'Adım takibi bu izinle çalışır.',
                ctrl: [permStatus(ax), ax.ok ? null : btn('Aç', () => api.ui.openPrivacy('accessibility'))],
              }),
            ],
            'Yazdıkların kaydedilmez. Akış yalnızca bellekte tutulur ve son 15 dakikayla sınırlıdır; kapatınca silinir. Adadaki menüden “Etkinlik akışı” ile görülebilir.',
          ),
        ];
      },
    },
    {
      id: 'meeting',
      group: 'Yardım',
      title: 'Toplantı & transkript',
      icon: 'wave',
      color: C.red,
      desc: 'Konuşma bu Mac’te, yerel Whisper ile yazıya dökülür.',
      keys: 'whisper stt ses dil sözlük mikrofon',
      render() {
        const s = S.settings;
        const stt = S.status.whisper || {};
        const c = stt.candidates || {};
        const models = stt.backend === 'whispercpp' ? c.ggmlModels || [] : c.mlxModels || [];
        const mic = perms()[1];
        return [
          group(
            'Ses → yazı (yerel Whisper)',
            [
              row({
                icon: ['wave', C.red],
                title: 'Whisper',
                desc: stt.scanning
                  ? 'Taranıyor…'
                  : stt.available
                    ? // The runtime path on one line, home as "~" (it used to break mid-word: "stt-" / "env/bin/python").
                      h('span', { class: 'path', title: stt.runtime || stt.label }, String(stt.runtime || stt.label).replace(/^\/Users\/[^/]+/, '~'))
                    : 'MLX Whisper (pip install mlx-whisper) ya da whisper.cpp (brew install whisper-cpp) ve bir model kuruluysa otomatik bulunur.',
                ctrl: [
                  stt.scanning
                    ? statusText('warn', 'Taranıyor')
                    : stt.available
                      ? // The state and the engine; the model itself is the "Model" row right below.
                        statusText('ok', /^MLX/i.test(stt.label || '') ? 'Hazır · MLX' : /whisper\.cpp|cpp/i.test(stt.label || '') ? 'Hazır · whisper.cpp' : 'Hazır')
                      : statusText('bad', 'Bulunamadı'),
                  btn('Yeniden tara', rescan),
                ],
                keys: 'mlx whisper.cpp',
              }),
              row({
                icon: ['gear', C.graphite],
                title: 'Motor',
                ctrl: popup(
                  [
                    ['auto', 'Otomatik'],
                    ['mlx', 'MLX Whisper'],
                    ['whispercpp', 'whisper.cpp'],
                  ],
                  s.sttBackend,
                  (v) => save({ sttBackend: v, sttModel: '' }),
                ),
                keys: 'backend',
              }),
              models.length > 1 || s.sttModel
                ? row({
                    icon: ['sparkle', C.purple],
                    title: 'Model',
                    ctrl: popup(
                      models.map((m) => [m.path, m.label]),
                      s.sttModel || stt.model,
                      (v) => save({ sttModel: v, sttBackend: stt.backend || s.sttBackend }),
                    ),
                  })
                : null,
              row({
                icon: ['globe', C.blue],
                title: 'Konuşma dili',
                desc: 'Toplantıda konuşulan dil. Cevapların dilini mod talimatı belirler.',
                ctrl: popup(LANGS, s.language, (v) => save({ language: v })),
                keys: 'language türkçe english',
              }),
            ],
          ),
          group(
            'Kaynaklar',
            [
              row({
                icon: ['speaker', C.orange],
                title: 'Bilgisayar sesini de dinle',
                desc: 'Teams, Zoom, Meet’teki karşı tarafı doğrudan bilgisayardan alır (“Karşı taraf”). Kulaklık kullanın; hoparlörde satırlar çift düşer.',
                ctrl: sw(s.captureSystemAudio, (v) => save({ captureSystemAudio: v })),
                keys: 'system audio loopback',
              }),
              row({ icon: ['mic', C.red], title: 'Mikrofon', desc: '“Ben” olarak etiketlenir.', ctrl: [permStatus(mic), mic.ok ? null : btn('Aç', () => api.ui.openPrivacy('microphone'))] }),
            ],
          ),
          group(
            'Sözlük',
            [
              block(
                'sözlük glossary isim terim',
                area(s.sttGlossary, 'ör. Ayşe Yılmaz, Mehmet, HubSpot, Salesforce, OKR, sprint, Q1 bütçesi', (v) => save({ sttGlossary: v }, { silent: true })),
              ),
            ],
            'Toplantıda geçecek isimler, şirketler, terimler. Whisper bunları doğru yazmaya çalışır.',
          ),
        ];
      },
    },
    {
      id: 'permissions',
      group: 'Sistem',
      title: 'İzinler',
      icon: 'shield',
      color: C.blue,
      desc: 'macOS izinleri ve gerekli bileşenler.',
      keys: 'permission ekran kaydı mikrofon erişilebilirlik giriş izleme',
      render() {
        const ps = perms();
        const meta = {
          screen: ['display', C.blue, 'Ekranı görmek için.'],
          microphone: ['mic', C.red, 'Bas-konuş ve toplantı transkripti için.'],
          accessibility: ['target', C.indigo, 'İsabetli gösterme ve adım takibi için. Hiçbir şeye tıklanmaz.'],
          input: ['keyboard', C.graphite, 'Tek tuşla gizleme ve bas-konuş için. Tuş vuruşu kaydedilmez.'],
        };
        return [
          summaryCard(),
          group(
            'macOS izinleri',
            ps.map((p) =>
              row({
                icon: [meta[p.id][0], meta[p.id][1]],
                title: p.label,
                desc: meta[p.id][2],
                // Like the other pages: "Aç" only where something is still missing (granted rows read cleanly).
                ctrl: [permStatus(p), p.ok ? null : btn('Aç', () => api.ui.openPrivacy(p.id))],
              }),
            ),
            'İzin verdikten sonra bu pencereye dönünce durum yenilenir. Bazı izinler uygulamanın yeniden açılmasını gerektirebilir.',
          ),
        ];
      },
    },
    {
      id: 'privacy',
      group: 'Sistem',
      title: 'Gizlilik',
      icon: 'hand',
      color: C.blue,
      desc: 'Neyin bu Mac’te kaldığı, neyin ajana gittiği.',
      keys: 'privacy veri',
      render() {
        const s = S.settings;
        return [
          group(
            'Bu Mac’te kalanlar',
            [
              row({ icon: ['wave', C.red], title: 'Ses', desc: 'Yerel Whisper ile yazıya dökülür; ses dosyası saklanmaz.', ctrl: value('Yerel') }),
              row({ icon: ['steps', C.green], title: 'Etkinlik akışı', desc: 'Yalnızca bellekte, son 15 dakika.', ctrl: [value(s.activityWatch === false ? 'Kapalı' : 'Açık'), chev()], onclick: () => go('steps') }),
              row({
                icon: ['folder', C.blue],
                title: 'Sohbet geçmişi ve ayarlar',
                desc: S.info.chats != null ? `${S.info.chats} sohbet kayıtlı. Son 200 sohbet tutulur.` : 'Son 200 sohbet tutulur.',
                ctrl: btn('Klasörü göster', () => api.ui.revealData()),
                keys: 'history',
              }),
            ],
          ),
          group(
            'Ajana gidenler',
            [
              row({ icon: ['camera', C.teal], title: 'Ekran görüntüsü', desc: s.autoScreen ? 'Her soruyla gönderilir.' : 'Yalnızca istediğinde gönderilir.', ctrl: chev(), onclick: () => go('context') }),
              row({ icon: ['wave', C.red], title: 'Transkript', desc: s.includeTranscript ? 'Son mesajdan bu yana konuşulanlar eklenir.' : 'Eklenmez.', ctrl: chev(), onclick: () => go('context') }),
              // Honest about the agent's own history: Stajyer's chats are its sessions too.
              row({ icon: ['folder', C.grey], title: 'Ajanın kendi geçmişi', desc: 'Sohbetler ajanın oturum geçmişinde de durur (Claude Code: ~/.claude/projects, Codex: ~/.codex/sessions). Önceki oturuma bağlanmak bu sayede mümkün.', keys: 'oturum geçmiş claude codex session' }),
            ],
            'Stajyer’in kendi sunucusu yoktur. Sorular yalnızca seçtiğin ajana (Claude Code, Codex…) onun kendi girişiyle gider.',
          ),
        ];
      },
    },
    {
      id: 'about',
      group: 'Sistem',
      title: 'Hakkında',
      icon: 'info',
      color: C.grey,
      desc: 'Sürüm, bağlantılar ve sıfırlama.',
      keys: 'version sürüm çık quit',
      noHero: true,
      render() {
        const i = S.info;
        const aboutCard = h(
          'section',
          { class: 'group' },
          h('div', { class: 'card about' }, h('div', { class: 'big', html: SF.ring }), h('h2', {}, 'Stajyer'), h('p', {}, `Sürüm ${i.version || '—'}`), h('p', {}, 'Ekranını gören stajyer. Mac’indeki ajanınla düşünür.')),
        );
        aboutCard.dataset.search = 'stajyer sürüm';
        return [
          aboutCard,
          group('', [
            row({ title: 'Sürüm', ctrl: value(i.version || '—') }),
            row({ title: 'macOS', ctrl: value(i.macos ? `${i.macos} · ${i.arch}` : '—') }),
            row({ title: 'Electron', ctrl: value(i.electron || '—') }),
            row({ title: 'Veri klasörü', desc: i.dataDir || '', ctrl: btn('Göster', () => api.ui.revealData()) }),
            row({ title: 'Web sitesi', ctrl: [value('stajyer.app'), chev()], onclick: () => api.ui.openExternal('https://stajyer.app') }),
          ]),
          group('', [
            row({ icon: ['sparkle', C.purple], title: 'Tanıtımı göster', ctrl: btn('Göster', () => api.ui.openOnboarding()) }),
            row({
              icon: ['reset', C.graphite],
              title: 'Talimatları varsayılana döndür',
              ctrl: btn('Döndür…', async () => {
                if (!window.confirm('Tüm modlar varsayılana dönsün mü? Eklediğin modlar silinir.')) return;
                const r = await api.settings.resetProfiles();
                S.settings = r.settings;
                render();
              }),
            }),
            row({ icon: ['power', C.red], title: 'Stajyer’den çık', ctrl: btn('Çık', () => api.ui.quit(), 'danger'), keys: 'quit' }),
          ]),
        ];
      },
    },
  ];
  const GROUPS = ['Temel', 'Yapay zekâ', 'Yardım', 'Sistem'];
  const ALIASES = { settings: 'general', profiles: 'instructions', stt: 'meeting', whisper: 'meeting', activity: 'steps' };
  const pageById = (id) => PAGES.find((p) => p.id === (ALIASES[id] || id));

  async function rescan() {
    S.status = { ...S.status, whisper: { scanning: true } };
    render();
    S.status = await api.audio.rescan();
    render();
  }

  // ------------------------------------------------------------------ search

  function pageMatches(p, q) {
    if (!q) return { page: true, any: true };
    const head = lower(`${p.title} ${p.desc} ${p.keys || ''} ${p.group}`).includes(q);
    if (head) return { page: true, any: true };
    let any = false;
    try {
      const tmp = h('div', {}, p.render());
      any = [...tmp.querySelectorAll('[data-search]')].some((el) => el.dataset.search.includes(q));
    } catch {
      any = false;
    }
    return { page: false, any };
  }

  // Hide rows that do not match; hide groups left empty.
  function filterContent(q) {
    for (const el of $('content').querySelectorAll('[data-search]')) el.hidden = !el.dataset.search.includes(q);
    for (const g of $('content').querySelectorAll('.group')) {
      const items = [...g.querySelectorAll('[data-search]')];
      if (items.length) g.hidden = items.every((el) => el.hidden);
    }
  }

  // ------------------------------------------------------------------ render

  function renderNav(matches) {
    const nav = $('nav');
    const scroll = nav.scrollTop;
    nav.replaceChildren();
    if (!S.query) {
      nav.append(
        h(
          'button',
          { class: 'nav-me', onclick: () => go('agents'), title: 'Ajan ve model' },
          h('span', { class: 'avatar', html: SF.ring }),
          h('div', {}, h('div', { class: 't1' }, 'Stajyer'), h('div', { class: 't2' }, S.settings ? agentLine() : '')),
        ),
      );
    }
    let shown = 0;
    for (const g of GROUPS) {
      const items = PAGES.filter((p) => p.group === g && (!matches || matches[p.id].any));
      if (!items.length) continue;
      shown += items.length;
      nav.append(
        h(
          'div',
          { class: 'nav-group' },
          h('div', { class: 'nav-head' }, g),
          items.map((p) =>
            h(
              'button',
              { class: `nav-item${p.id === S.page ? ' sel' : ''}`, onclick: () => go(p.id) },
              icon(p.icon, p.color, 20),
              h('span', { class: 'lbl' }, p.title),
              p.id === 'permissions' && perms().some((x) => !x.ok) ? h('span', { class: 'dot', title: 'Eksik izin var' }) : null,
            ),
          ),
        ),
      );
    }
    if (!shown) nav.append(h('div', { class: 'nav-empty' }, 'Sonuç yok'));
    nav.scrollTop = scroll;
  }

  function render() {
    if (!S.settings) return;
    const q = lower(S.query.trim());
    const matches = q ? Object.fromEntries(PAGES.map((p) => [p.id, pageMatches(p, q)])) : null;
    if (matches && !matches[S.page].any) {
      const first = PAGES.find((p) => matches[p.id].any);
      if (first) S.page = first.id;
    }
    renderNav(matches);

    const page = pageById(S.page) || PAGES[0];
    const content = $('content');
    const scroller = $('scroll');
    const keepScroll = content.dataset.page === page.id ? scroller.scrollTop : 0;
    content.dataset.page = page.id;
    $('pane-title').textContent = page.title;
    $('back').disabled = !S.back.length;
    $('fwd').disabled = !S.fwd.length;

    if (matches && !Object.values(matches).some((m) => m.any)) {
      content.replaceChildren(h('div', { class: 'empty' }, h('b', {}, `“${S.query.trim()}” için sonuç yok`), 'Başka bir kelime deneyin.'));
      return;
    }

    const heroEl = page.noHero
      ? null
      : h(
          'div',
          { class: 'hero' },
          icon(page.icon, page.color, 44),
          h('div', {}, h('h1', {}, page.title, page.badge ? badge('Deneysel') : null), h('p', {}, page.desc)),
        );
    let body;
    try {
      body = page.render();
    } catch (err) {
      body = [h('div', { class: 'empty' }, h('b', {}, 'Bu sayfa açılamadı'), String(err && err.message))];
    }
    content.replaceChildren(...[heroEl, ...body].filter(Boolean));
    if (matches && !matches[page.id].page) filterContent(q);
    scroller.scrollTop = keepScroll;
    $('scroll').dispatchEvent(new Event('scroll'));
  }

  function go(id, { record = true } = {}) {
    const p = pageById(id);
    if (!p) return;
    // Choosing a page from the search results keeps the filter; jumping to a page outside them clears it.
    if (S.query && !pageMatches(p, lower(S.query.trim())).any) {
      S.query = '';
      $('search').value = '';
      $('search-clear').hidden = true;
    }
    if (p.id !== S.page && record) {
      S.back.push(S.page);
      S.fwd = [];
    }
    S.page = p.id;
    if (p.id !== 'instructions') S.editing = null;
    render();
  }

  // ------------------------------------------------------------------ events

  $('search-ico').innerHTML = SF.search;
  $('search-clear').innerHTML = SF.x;
  $('back').innerHTML = SF.chevL;
  $('fwd').innerHTML = SF.chevR;

  $('search').addEventListener('input', (e) => {
    S.query = e.target.value;
    $('search-clear').hidden = !S.query;
    render();
  });
  $('search-clear').addEventListener('click', (e) => {
    e.preventDefault();
    S.query = '';
    $('search').value = '';
    $('search-clear').hidden = true;
    render();
    $('search').focus();
  });
  $('back').addEventListener('click', () => {
    if (!S.back.length) return;
    S.fwd.push(S.page);
    go(S.back.pop(), { record: false });
  });
  $('fwd').addEventListener('click', () => {
    if (!S.fwd.length) return;
    S.back.push(S.page);
    go(S.fwd.pop(), { record: false });
  });
  $('scroll').addEventListener('scroll', () => $('scroll').previousElementSibling.classList.toggle('scrolled', $('scroll').scrollTop > 4));

  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      $('search').focus();
      $('search').select();
    } else if (mod && e.key === '[') {
      e.preventDefault();
      $('back').click();
    } else if (mod && e.key === ']') {
      e.preventDefault();
      $('fwd').click();
    } else if (e.key === 'Escape' && document.activeElement === $('search') && S.query) {
      $('search-clear').click();
    }
  });

  // Changes from the overlay or the menu bar panel. Don't re-render under the user's typing.
  const typing = () => {
    const a = document.activeElement;
    return a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.id !== 'search'));
  };
  function renderSoon() {
    if (typing()) S.stale = true;
    else render();
  }
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (S.stale && !typing()) {
        S.stale = false;
        render();
      }
    }, 0),
  );

  api.settings.onChanged(async ({ settings, status }) => {
    const prev = S.settings || {};
    S.settings = settings;
    if (status) S.status = status;
    if (['agent', 'customAgents', 'model', 'agentModels'].some((k) => JSON.stringify(prev[k]) !== JSON.stringify(settings[k]))) await loadAgents();
    renderSoon();
  });
  api.agents.onModels(({ agent, models }) => {
    if (agent !== S.agentId) return;
    S.models = models;
    renderSoon();
  });
  api.audio.onStatus((st) => {
    S.status = { ...S.status, whisper: st };
    renderSoon();
  });
  api.ui.onHideKeyState((state) => {
    S.status = { ...S.status, hideKey: state };
    renderSoon();
  });
  api.ui.onNavigate((page) => go(page));

  // Back from System Settings: permissions may have changed.
  window.addEventListener('focus', async () => {
    const r = await api.settings.get();
    S.settings = r.settings;
    S.status = r.status;
    renderSoon();
  });

  // ------------------------------------------------------------------ boot

  (async function boot() {
    const params = new URLSearchParams(location.search);
    const start = pageById(params.get('page') || 'general');
    if (start) S.page = start.id;
    const [r, info] = await Promise.all([api.settings.get(), api.app.info().catch(() => ({}))]);
    S.settings = r.settings;
    S.status = r.status;
    S.info = info || {};
    await loadAgents();
    render();
  })();

  // For the screenshot script.
  window.__prefs = { go, setQuery: (q) => { S.query = q; $('search').value = q; $('search-clear').hidden = !q; render(); } };
})();
