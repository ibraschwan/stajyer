// Settings view: instruction profiles (system prompts), model, context, speech, shortcuts.
(function () {
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }

  const EFFORTS = [
    ['default', 'Varsayılan efor'],
    ['low', 'Düşük'],
    ['medium', 'Orta'],
    ['high', 'Yüksek'],
    ['xhigh', 'Çok yüksek'],
    ['max', 'Maksimum'],
  ];
  const LANGS = [
    ['tr', 'Konuşma dili: Türkçe'],
    ['auto', 'Konuşma dili: otomatik (kısa parçalarda hatalı)'],
    ['en', 'Konuşma dili: English'],
    ['de', 'Konuşma dili: Deutsch'],
    ['fr', 'Konuşma dili: Français'],
    ['es', 'Konuşma dili: Español'],
  ];

  let selected = null; // profile id being edited
  const ttsCache = {}; // provider -> { voices, models, error } fetched from the service

  // ---- shortcut recorder: press the combination instead of typing accelerator names
  const CODE_KEYS = {
    Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Escape: null,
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
  const PRETTY = { CommandOrControl: '⌘', Command: '⌘', Control: '⌃', Ctrl: '⌃', Alt: '⌥', Option: '⌥', Shift: '⇧', Enter: '⏎', Space: 'Space' };
  const pretty = (accel) => (accel ? accel.split('+').map((p) => PRETTY[p] || p).join(' ') : 'Yok');

  function recorder(value, onchange, api) {
    const btn = h('button', { class: 'pill-btn recorder' }, pretty(value));
    let stop = null;
    btn.addEventListener('click', () => {
      if (stop) return stop();
      btn.textContent = 'Tuşlara basın… (Esc iptal)';
      btn.classList.add('recording');
      api.pauseShortcuts(true);
      const onKey = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') return stop();
        const accel = accelFromEvent(e);
        if (accel) {
          stop(accel);
          onchange(accel);
        }
      };
      stop = (accel) => {
        window.removeEventListener('keydown', onKey, true);
        btn.classList.remove('recording');
        btn.textContent = pretty(accel || value);
        api.pauseShortcuts(false);
        stop = null;
      };
      window.addEventListener('keydown', onKey, true);
    });
    return btn;
  }
  let promptTimer = null;

  function select(options, value, onchange) {
    return h(
      'select',
      { class: 'select', onchange: (e) => onchange(e.target.value) },
      options.map(([v, label]) => h('option', { value: v, selected: v === value }, label)),
    );
  }

  function toggle(on, onchange) {
    return h('button', { class: `toggle${on ? ' on' : ''}`, onclick: () => onchange(!on) });
  }

  function row(title, desc, control) {
    return h('div', { class: 'set-row' }, h('div', { class: 'grow' }, h('div', { class: 'set-title' }, title), desc ? h('div', { class: 'set-desc' }, desc) : null), control);
  }

  function badge(ok, text) {
    return h('span', { class: `badge ${ok ? 'ok' : 'bad'}` }, text);
  }

  function render(container, state, api) {
    const { settings: s, status } = state;
    const save = (patch, opts) => api.save(patch, opts);
    if (!selected || !s.profiles.some((p) => p.id === selected)) selected = s.activeProfileId;
    const prof = s.profiles.find((p) => p.id === selected);

    // Read the latest settings at call time: the prompt is saved silently (no re-render) while typing.
    const updateProfile = (patch, opts) => {
      const cur = api.current();
      const profiles = cur.profiles.map((p) => (p.id === selected ? { ...p, ...patch } : p));
      return save({ profiles }, opts);
    };

    container.replaceChildren();

    // ---------------- instructions
    const tabs = h(
      'div',
      { class: 'profile-tabs' },
      s.profiles.map((p) =>
        h(
          'button',
          {
            class: `profile-tab${p.id === selected ? ' sel' : ''}${p.id === s.activeProfileId ? ' active-mark' : ''}`,
            title: p.id === s.activeProfileId ? 'Aktif mod' : '',
            onclick: () => {
              selected = p.id;
              render(container, state, api);
            },
          },
          p.name || 'Adsız',
        ),
      ),
      h(
        'button',
        {
          class: 'profile-tab',
          title: 'Yeni talimat seti',
          onclick: async () => {
            const id = `p-${Date.now().toString(36)}`;
            selected = id;
            await save({ profiles: [...api.current().profiles, { id, name: 'Yeni mod', prompt: '' }] });
          },
        },
        '+ Yeni',
      ),
    );

    const prompt = h('textarea', {
      class: 'prompt',
      spellcheck: 'false',
      placeholder: 'Sistem talimatı… (ör. "Sen bir satış koçusun. Müşterinin itirazlarına kısa, ikna edici cevaplar öner.")',
      oninput: (e) => {
        clearTimeout(promptTimer);
        const v = e.target.value;
        promptTimer = setTimeout(() => updateProfile({ prompt: v }, { silent: true }), 400);
      },
    });
    prompt.value = prof.prompt || '';

    const name = h('input', {
      class: 'field',
      value: prof.name,
      placeholder: 'Mod adı',
      onchange: (e) => updateProfile({ name: e.target.value.trim() || 'Adsız' }),
    });

    container.append(
      h(
        'div',
        { class: 'set-group' },
        h('div', { class: 'section-head' }, h('span', { class: 'label' }, 'Sistem talimatları'), h('button', { class: 'ghost-btn', onclick: () => api.close() }, h('span', { html: ICONS.back }), 'Kapat')),
        tabs,
        h('div', { class: 'set-row' }, name),
        prompt,
        h(
          'div',
          { class: 'set-row' },
          h(
            'div',
            { class: 'segmented', title: 'Talimatlar Claude Code’un kendi sistem prompt’unun yerine mi geçsin, ona mı eklensin?' },
            h('button', { class: s.promptMode === 'replace' ? 'sel' : '', onclick: () => save({ promptMode: 'replace' }) }, 'Sadece bu talimat'),
            h('button', { class: s.promptMode === 'append' ? 'sel' : '', onclick: () => save({ promptMode: 'append' }) }, 'Claude Code prompt’una ekle'),
          ),
          h('div', { class: 'grow' }),
          selected !== s.activeProfileId ? h('button', { class: 'pill-btn primary', onclick: () => save({ activeProfileId: selected }) }, 'Aktif yap') : h('span', { class: 'badge ok' }, 'Aktif'),
          s.profiles.length > 1
            ? h(
                'button',
                {
                  class: 'ghost-btn danger',
                  title: 'Bu modu sil',
                  onclick: () => {
                    const profiles = api.current().profiles.filter((p) => p.id !== selected);
                    const patch = { profiles };
                    if (s.activeProfileId === selected) patch.activeProfileId = profiles[0].id;
                    selected = null;
                    save(patch);
                  },
                },
                h('span', { html: ICONS.trash }),
              )
            : null,
        ),
        h('div', { class: 'set-desc' }, 'Değişiklikler sonraki mesajdan itibaren geçerli olur; açık sohbet aynı Claude Code oturumunda devam eder.'),
      ),
    );

    // ---------------- agent + model
    const agentId = state.agentId || 'claude';
    const agentKind = ((state.agents || []).find((a) => a.id === agentId) || {}).kind;
    const curModel = agentId === 'claude' ? s.model : (s.agentModels || {})[agentId] || '';
    const modelOptions = (state.models || []).map((m) => [m.id, m.name]);
    if (agentId !== 'claude') modelOptions.unshift(['', 'Ajanın varsayılanı']);
    const customText = (s.customAgents || []).map((a) => `${a.name} = ${a.command}`).join('\n');
    const customBox = h('textarea', {
      class: 'prompt',
      style: 'min-height:52px',
      placeholder: 'Her satıra bir ajan: Ad = komut\nör. Gemini = gemini --experimental-acp',
      onchange: (e) => {
        const customAgents = e.target.value
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.includes('='))
          .map((l) => {
            const [name, ...rest] = l.split('=');
            const n = name.trim();
            return { id: `custom-${n.toLocaleLowerCase('tr').replace(/[^a-z0-9]+/g, '-')}`, name: n, command: rest.join('=').trim() };
          });
        save({ customAgents });
      },
    });
    customBox.value = customText;
    container.append(
      h(
        'div',
        { class: 'set-group' },
        h('span', { class: 'label' }, 'Ajan ve model'),
        h(
          'div',
          { class: 'set-row' },
          select(
            (state.agents || []).map((a) => [a.id, a.available ? a.name : `${a.name} (kurulu değil)`]),
            agentId,
            (v) => api.switchAgent(v),
          ),
          modelOptions.length
            ? select(modelOptions, curModel, (v) => save(agentId === 'claude' ? { model: v } : { agentModels: { ...(s.agentModels || {}), [agentId]: v } }))
            : h('span', { class: 'set-desc' }, 'Modeller ilk mesajdan sonra listelenir.'),
          agentKind === 'acp' ? null : select(EFFORTS, s.effort, (v) => save({ effort: v })),
        ),
        h('div', { class: 'set-desc' }, 'Claude Code, Codex, Antigravity ve OpenCode otomatik bulunur. ACP konuşan başka bir ajanı (ör. Gemini CLI) aşağıya ekleyebilirsin.'),
        customBox,
      ),
    );

    // ---------------- context
    container.append(
      h(
        'div',
        { class: 'set-group' },
        h('span', { class: 'label' }, 'Bağlam'),
        row('Her soruda ekranı gör', 'Soru gönderildiğinde ekranın görüntüsü otomatik eklenir.', toggle(s.autoScreen, (v) => save({ autoScreen: v }))),
        row('Ekranda göster', 'Ajan bir yeri anlatırken imleç oraya uçar ve işaretler.', toggle(s.pointing !== false, (v) => save({ pointing: v }))),
        row('Canlı transkripti ekle', 'Son mesajdan bu yana konuşulanlar soruya eklenir.', toggle(s.includeTranscript, (v) => save({ includeTranscript: v }))),
        row(
          'Claude Code ayarlarımı yükle',
          'CLAUDE.md, MCP sunucuları, eklentiler ve hook’lar. Kapalıyken çok daha hızlı başlar.',
          toggle(s.loadUserSettings, (v) => save({ loadUserSettings: v })),
        ),
        row('Salt okunur araçlar', 'Read, Grep, Glob, WebSearch, WebFetch. Dosya yazma ve komut çalıştırma her zaman kapalı.', toggle(s.allowTools, (v) => save({ allowTools: v }))),
      ),
    );

    // ---------------- speech
    const stt = status.whisper || {};
    const c = stt.candidates || {};
    const modelList = stt.backend === 'whispercpp' ? c.ggmlModels || [] : c.mlxModels || [];
    container.append(
      h(
        'div',
        { class: 'set-group' },
        h(
          'div',
          { class: 'section-head' },
          h('span', { class: 'label' }, 'Ses → yazı (yerel Whisper)'),
          h('button', { class: 'ghost-btn', onclick: () => api.rescan() }, 'Yeniden tara'),
        ),
        h(
          'div',
          { class: 'set-row' },
          stt.scanning ? h('span', { class: 'badge' }, 'Taranıyor…') : badge(stt.available, stt.available ? stt.label : 'Yerel Whisper bulunamadı'),
        ),
        stt.runtime ? h('div', { class: 'mono' }, stt.runtime) : null,
        h(
          'div',
          { class: 'set-row' },
          select(
            [
              ['auto', 'Otomatik'],
              ['mlx', 'MLX Whisper'],
              ['whispercpp', 'whisper.cpp'],
            ],
            s.sttBackend,
            (v) => save({ sttBackend: v, sttModel: '' }),
          ),
          modelList.length > 1 || s.sttModel
            ? select(
                modelList.map((m) => [m.path, m.label]),
                s.sttModel || stt.model,
                (v) => save({ sttModel: v, sttBackend: stt.backend || s.sttBackend }),
              )
            : null,
          select(LANGS, s.language, (v) => save({ language: v })),
        ),
        h('div', { class: 'set-desc' }, 'Konuşma dili, toplantıda konuşulan dildir (Whisper’a söylenir). Cevapların dili ayrıdır; onu mod talimatı belirler.'),
        h('div', { class: 'set-title' }, 'Sözlük'),
        h('div', { class: 'set-desc' }, 'Toplantıda geçecek isimler, şirketler, terimler. Whisper bunları doğru yazmaya çalışır.'),
        (() => {
          const t = h('textarea', {
            class: 'prompt',
            style: 'min-height:60px',
            placeholder: 'ör. Ayşe Yılmaz, Mehmet, HubSpot, Salesforce, OKR, sprint, Q1 bütçesi',
            onchange: (e) => save({ sttGlossary: e.target.value }, { silent: true }),
          });
          t.value = s.sttGlossary || '';
          return t;
        })(),
        row('Bilgisayar sesini de dinle', 'Teams, Zoom, Meet gibi uygulamalardaki karşı tarafın sesini doğrudan bilgisayardan alır (“Karşı taraf”). Kulaklık kullanın; hoparlörde ses mikrofona da girer ve satırlar çift düşer.', toggle(s.captureSystemAudio, (v) => save({ captureSystemAudio: v }))),
        !stt.available && !stt.scanning
          ? h('div', { class: 'set-desc' }, 'MLX Whisper (pip install mlx-whisper) ya da whisper.cpp (brew install whisper-cpp) ve bir Whisper modeli kuruluysa otomatik bulunur.')
          : null,
      ),
    );

    // ---------------- spoken voice
    const provider = s.ttsProvider || 'macos';
    const keys = status.ttsKeys || {};
    const cache = ttsCache[provider];
    if (!cache && (provider === 'macos' || provider === 'local' || keys[provider])) {
      ttsCache[provider] = { loading: true, voices: [], models: [] };
      api.ttsOptions(provider).then((r) => {
        ttsCache[provider] = r;
        if (r && r.settings) api.applySettings(r.settings);
        api.rerender();
      });
    }
    const KEY_URLS = { elevenlabs: 'https://elevenlabs.io/app/settings/api-keys', openai: 'https://platform.openai.com/api-keys' };
    const voiceGroup = h(
      'div',
      { class: 'set-group' },
      h('div', { class: 'section-head' }, h('span', { class: 'label' }, 'Konuşma sesi'), h('button', { class: 'ghost-btn', onclick: () => api.ttsTest() }, h('span', { html: ICONS.play }), 'Dinle')),
      h(
        'div',
        { class: 'set-row' },
        select(
          [
            ['local', 'Yerel (açık kaynak, Piper): ücretsiz, çevrimdışı'],
            ['elevenlabs', 'ElevenLabs (bulut): en doğal insan sesi'],
            ['openai', 'OpenAI (bulut): doğal, ucuz'],
            ['macos', 'macOS sesi'],
          ],
          provider,
          (v) => save({ ttsProvider: v }),
        ),
      ),
    );
    if (provider === 'local') {
      if (!status.localVoice) {
        voiceGroup.append(
          h(
            'div',
            { class: 'set-row' },
            h(
              'button',
              {
                class: 'pill-btn primary',
                onclick: async (e) => {
                  e.target.disabled = true;
                  e.target.textContent = 'Kuruluyor…';
                  const r = await api.installLocalVoice();
                  delete ttsCache.local;
                  api.applySettings(api.current(), r.status);
                  api.rerender();
                },
              },
              'Yerel sesi kur (~70 MB)',
            ),
            h('span', { class: 'set-desc' }, 'Piper + Türkçe ses indirilir; sonrası tamamen çevrimdışı.'),
          ),
        );
      } else if (cache && cache.voices && cache.voices.length) {
        voiceGroup.append(h('div', { class: 'set-row' }, select(cache.voices.map((v) => [v.id, v.name]), s.localVoice || cache.voices[0].id, (v) => save({ localVoice: v })), badge(true, 'Kurulu')));
      }
    }
    if (provider !== 'macos' && provider !== 'local') {
      const keyInput = h('input', { class: 'field', type: 'password', style: 'width:260px', placeholder: keys[provider] ? '•••••••• (kayıtlı, değiştirmek için yapıştır)' : 'API anahtarını yapıştır' });
      voiceGroup.append(
        h(
          'div',
          { class: 'set-row' },
          keyInput,
          h(
            'button',
            {
              class: 'pill-btn primary',
              onclick: async () => {
                const r = await api.setTtsKey(provider, keyInput.value);
                delete ttsCache[provider];
                api.applySettings(r.settings, r.status);
                api.rerender();
              },
            },
            'Kaydet',
          ),
          badge(!!keys[provider], keys[provider] ? 'Anahtar kayıtlı' : 'Anahtar yok'),
          h('button', { class: 'ghost-btn', onclick: () => api.openExternal(KEY_URLS[provider]) }, 'Anahtar al'),
        ),
      );
    }
    if (cache && cache.error) voiceGroup.append(h('div', { class: 'set-desc', style: 'color:#ffb3b3' }, `Servise bağlanılamadı: ${cache.error}`));
    if (cache && cache.loading) voiceGroup.append(h('div', { class: 'set-desc' }, 'Sesler yükleniyor…'));
    if (cache && !cache.loading && !cache.error && provider !== 'macos' && provider !== 'local') {
      const voiceKey = provider === 'elevenlabs' ? 'elevenVoice' : 'openaiVoice';
      const modelKey = provider === 'elevenlabs' ? 'elevenModel' : 'openaiTtsModel';
      voiceGroup.append(
        h(
          'div',
          { class: 'set-row' },
          cache.voices.length ? select(cache.voices.map((v) => [v.id, v.hint ? `${v.name} (${v.hint})` : v.name]), s[voiceKey], (v) => save({ [voiceKey]: v })) : h('span', { class: 'set-desc' }, 'Hesapta ses yok.'),
          cache.models.length ? select(cache.models.map((m) => [m.id, m.name]), s[modelKey], (v) => save({ [modelKey]: v })) : null,
        ),
      );
    }
    voiceGroup.append(
      h(
        'div',
        { class: 'set-desc' },
        provider === 'local'
          ? 'Açık kaynak Piper sesi bu Mac’te çalışır; metin hiçbir yere gönderilmez. Daha doğal ses istersen ElevenLabs’i seç.'
          : provider === 'macos'
          ? 'Daha iyi bir macOS sesi için: Sistem Ayarları → Erişilebilirlik → Okuma ve Konuşma → Sistem sesi → Sesleri yönet → Türkçe → Yelda (Gelişmiş). Kuruluysa otomatik seçilir.'
          : 'Sesli cevaplarda cevap metni bu servise gönderilir; ses dosyası yalnızca çalınır, saklanmaz. Anahtar macOS anahtar zinciriyle şifrelenir. Bir sorun olursa macOS sesine geçilir.',
      ),
    );
    container.append(voiceGroup);

    // ---------------- claude code
    container.append(
      h(
        'div',
        { class: 'set-group' },
        h('span', { class: 'label' }, 'Claude Code'),
        h('div', { class: 'set-row' }, badge(!!status.claudeBinary, status.claudeBinary ? 'Yerel oturum hazır' : 'claude bulunamadı')),
        status.claudeBinary ? h('div', { class: 'mono' }, status.claudeBinary) : null,
        row(
          'Çalışma klasörü',
          null,
          h('input', { class: 'field', style: 'width:300px', value: s.cwd, onchange: (e) => save({ cwd: e.target.value.trim() }) }),
        ),
        row(
          'claude yolu',
          'Boş bırakın: otomatik bulunur.',
          h('input', { class: 'field', style: 'width:300px', value: s.claudePath, placeholder: status.claudeBinary || '', onchange: (e) => save({ claudePath: e.target.value.trim() }) }),
        ),
      ),
    );

    // ---------------- shortcuts + permissions
    container.append(
      h(
        'div',
        { class: 'set-group' },
        h('span', { class: 'label' }, 'Kısayollar'),
        row('Ekrana bak ve yardım et', null, recorder(s.assistShortcut, (v) => save({ assistShortcut: v }), api)),
        row(
          'Tek tuşla gizle / göster',
          {
            ready: 'Çalışıyor. Tuşa tek başına dokunup bırakın; Ctrl+C gibi kombinasyonlar etkilemez.',
            'waiting-permission': 'Giriş İzleme izni bekleniyor (aşağıdaki İzinler).',
            building: 'Hazırlanıyor…',
            error: 'Başlatılamadı.',
          }[status.hideKey] || 'Kapalı.',
          h(
            'div',
            { class: 'set-row' },
            select(
              [
                ['control', 'Control'],
                ['control-right', 'Sağ Control'],
                ['option-right', 'Sağ Option ⌥'],
                ['option', 'Option ⌥'],
                ['command-right', 'Sağ Command ⌘'],
                ['shift-right', 'Sağ Shift ⇧'],
                ['fn', 'Fn / 🌐'],
                ['off', 'Kapalı'],
              ],
              s.hideKey,
              (v) => save({ hideKey: v }),
            ),
            s.hideKey !== 'off'
              ? select(
                  [
                    ['single', 'Tek dokunuş'],
                    ['double', 'Çift dokunuş'],
                  ],
                  s.hideTapMode || 'single',
                  (v) => save({ hideTapMode: v }),
                )
              : null,
          ),
        ),
        s.hideKey === 'fn'
          ? h('div', { class: 'set-desc' }, 'Fn için: Sistem Ayarları → Klavye → “🌐 tuşuna basınca” = “Hiçbir şey yapma”, yoksa macOS da tepki verir.')
          : null,
        row(
          'Bas-konuş tuşu',
          'Basılı tutup konuş, bırakınca ekranınla birlikte gönderilir.',
          select(
            [
              ['option-right', 'Sağ Option ⌥'],
              ['command-right', 'Sağ Command ⌘'],
              ['control-right', 'Sağ Control'],
              ['shift-right', 'Sağ Shift ⇧'],
              ['fn', 'Fn / 🌐'],
              ['off', 'Kapalı'],
            ],
            s.pttKey || 'option-right',
            (v) => save({ pttKey: v }),
          ),
        ),
        row(
          'Sesli cevap',
          'macOS sesiyle (Türkçe: Yelda) okunur. Esc susturur.',
          select(
            [
              ['always', 'Her zaman'],
              ['voice', 'Sesli sorunca'],
              ['off', 'Kapalı'],
            ],
            s.speakReplies || 'always',
            (v) => save({ speakReplies: v }),
          ),
        ),
        row('Göster / gizle (kombinasyon)', null, recorder(s.toggleShortcut, (v) => save({ toggleShortcut: v }), api)),
        h('div', { class: 'set-desc' }, 'Değiştirmek için düğmeye basıp yeni kombinasyona basın. Pencere odaktayken: Enter gönder, ⌘R yeni sohbet, Esc durdur/geri.'),
      ),
      h(
        'div',
        { class: 'set-group' },
        h('span', { class: 'label' }, 'İzinler'),
        row('Ekran kaydı', null, h('div', { class: 'set-row' }, badge(status.screen === 'granted', status.screen), h('button', { class: 'ghost-btn', onclick: () => api.openPrivacy('screen') }, 'Aç'))),
        row('Giriş İzleme (tek tuş)', null, h('div', { class: 'set-row' }, badge(status.hideKey === 'ready', status.hideKey === 'ready' ? 'granted' : status.hideKey === 'off' ? 'kapalı' : 'gerekli'), h('button', { class: 'ghost-btn', onclick: () => api.openPrivacy('input') }, 'Aç'))),
        row('Mikrofon', null, h('div', { class: 'set-row' }, badge(status.microphone === 'granted', status.microphone), h('button', { class: 'ghost-btn', onclick: () => api.openPrivacy('microphone') }, 'Aç'))),
      ),
      h(
        'div',
        { class: 'set-row' },
        h('button', { class: 'ghost-btn', onclick: () => api.resetProfiles() }, 'Talimatları varsayılana döndür'),
        h('button', { class: 'ghost-btn', onclick: () => api.openOnboarding() }, 'Tanıtımı tekrar göster'),
        h('div', { class: 'grow' }),
        h('button', { class: 'ghost-btn danger', onclick: () => api.quit() }, 'Stajyer’den çık'),
      ),
    );
  }

  window.SettingsView = { render, h };
})();
