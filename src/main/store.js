// Settings + chat history persisted as JSON under the app's userData dir.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const BASE_RULES = `You are Stajyer, a real-time assistant that lives in a small floating overlay on top of the user's screen.
You may receive a screenshot of the user's screen and a live transcript of the conversation happening around them (lines labelled "Ben" are the user, "Karşı taraf" is everyone else).
- Lead with the direct answer. No preamble, no restating the question.
- Keep it short enough to read at a glance: a sentence or two, or a few tight bullets.
- When the user is in a live conversation and asks what to say, give them words they can say out loud.
- Use markdown sparingly (bold for key terms, fenced code for code).
- Reply in the language the user writes in; if they send no text, use the language of the transcript or screen.`;

const MEETING_NOTES = fs.readFileSync(path.join(__dirname, 'prompts', 'meeting-notes.md'), 'utf8').trim();

const TEACH = `${BASE_RULES}

Mode: teacher, like a patient friend sitting next to the user.
- The user wants to learn how to do something in the app on screen. Teach one step at a time.
- For each step, say what to do in one short sentence and point at the exact control on the screen with a [POINT:x,y:label] tag.
- After at most 3 steps, stop and let the user try; they will ask for the next part.
- Explain why a step matters only when it is not obvious. Encourage, never lecture.`;

const DEFAULT_PROFILES = [
  {
    id: 'general',
    name: 'Genel asistan',
    prompt: BASE_RULES,
  },
  {
    id: 'meeting',
    name: 'Toplantı',
    prompt: `${BASE_RULES}

Mode: meeting copilot.
- If someone just asked the user a question, answer it first, phrased the way the user could say it.
- Otherwise point out the one thing worth saying or asking next.
- When asked for a recap, give decisions, open questions and action items (with owners if known).`,
  },
  {
    id: 'meeting-notes',
    name: 'Toplantı notları',
    prompt: MEETING_NOTES,
  },
  {
    id: 'teach',
    name: 'Öğret',
    prompt: TEACH,
  },
  {
    id: 'coding',
    name: 'Kod',
    prompt: `${BASE_RULES}

Mode: coding help.
- Read code, errors and terminals on the screen carefully before answering.
- Give the fix first as a minimal code block, then one line on why.
- Prefer the language, framework and style already visible on screen.`,
  },
];

const DEFAULT_SETTINGS = {
  activeProfileId: 'general',
  profiles: DEFAULT_PROFILES,
  promptMode: 'replace', // 'replace' = only these instructions; 'append' = Claude Code's default prompt + these
  agent: 'claude', // which coding agent answers: claude | codex | antigravity | opencode | gemini | custom id
  model: 'haiku', // Claude Code model; fastest; switchable from the toolbar
  agentModels: {}, // other agents' chosen model: { codex: 'gpt-6-luna', antigravity: '…' }
  agentModelLists: {}, // models learned from ACP agents
  customAgents: [], // extra ACP agents: [{ id, name, command }]
  effort: 'default',
  cwd: os.homedir(),
  claudePath: '',
  loadUserSettings: false,
  allowTools: false,
  autoScreen: true,
  includeTranscript: true,
  pointing: true, // fly the pointer to what the answer points at ([POINT:x,y:label])
  activityWatch: true, // "Adım takibi": deterministic activity timeline + step-by-step follow-through (needs Accessibility)
  // Speech-to-text: auto-detected from what's already installed (MLX Whisper / whisper.cpp).
  sttBackend: 'auto', // 'auto' | 'mlx' | 'whispercpp'
  sttPython: '', // override: python with mlx_whisper
  sttModel: '', // override: model dir (mlx) or .bin/.gguf (whisper.cpp)
  whisperPath: '', // override: whisper-cli binary
  sttCache: null, // last setup found ({ backend, python, binary, model }); Spotlight can't see protected folders from every app
  language: 'tr', // spoken language for transcription; 'auto' re-detects per clip and is unreliable on short clips
  sttGlossary: '', // names / terms that help Whisper spell things right
  captureSystemAudio: true, // other participants in Teams/Zoom/Meet (ScreenCaptureKit loopback)
  assistShortcut: 'CommandOrControl+Enter',
  toggleShortcut: 'Alt+Space', // ⌥ Space: same key on every keyboard layout (⌘\ needs ⌥ on Turkish Q)
  hideKey: 'control', // tap hides/shows the overlay: 'control' | 'control-right' | 'option-right' | … | 'fn' | 'off'
  hideTapMode: 'single', // 'single' | 'double'
  pttKey: 'option-right', // hold to talk: same key names as hideKey, or 'off'
  onboarded: false,
  onboardingStep: 0,
  bounds: null,
  settingsVersion: 10,
};

class Store {
  constructor(dir) {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true });
    this.settingsFile = path.join(dir, 'settings.json');
    this.historyFile = path.join(dir, 'history.json');
    const saved = readJson(this.settingsFile, {});
    const savedVersion = saved.settingsVersion;
    if ((saved.settingsVersion || 1) < 2) {
      // v2: Haiku became the default model.
      if (!saved.model || saved.model === 'default') saved.model = 'haiku';
      saved.settingsVersion = 2;
    }
    if (saved.settingsVersion < 3) {
      // v3: added the "Toplantı notları" profile.
      if (Array.isArray(saved.profiles) && !saved.profiles.some((p) => p.id === 'meeting-notes')) {
        saved.profiles.splice(2, 0, { id: 'meeting-notes', name: 'Toplantı notları', prompt: MEETING_NOTES });
      }
      saved.settingsVersion = 3;
    }
    if (saved.settingsVersion < 4) {
      // v4: per-clip auto language detection mangled Turkish; default to Turkish.
      if (!saved.language || saved.language === 'auto') saved.language = 'tr';
      saved.settingsVersion = 4;
    }
    if (saved.settingsVersion < 5) {
      // v5: system-audio capture verified working; on by default so online meetings hear the other side.
      saved.captureSystemAudio = true;
      saved.settingsVersion = 5;
    }
    if (saved.settingsVersion < 6) {
      // v6: ⌘\ can't be typed on Turkish layouts, so a hidden overlay couldn't be brought back.
      if (!saved.toggleShortcut || saved.toggleShortcut === 'CommandOrControl+\\') saved.toggleShortcut = 'Alt+Space';
      saved.settingsVersion = 6;
    }
    if (saved.settingsVersion < 7) {
      // v7: renamed Halo -> Stajyer (prompts, Whisper env folder).
      if (Array.isArray(saved.profiles)) {
        saved.profiles = saved.profiles.map((p) => ({
          ...p,
          prompt: String(p.prompt || '').replace(/Halo(['’])sun/g, 'Stajyer$1sin').replace(/\bHalo\b/g, 'Stajyer'),
        }));
      }
      if (saved.sttCache && saved.sttCache.python) saved.sttCache.python = saved.sttCache.python.replace('/.halo/', '/.stajyer/');
      saved.settingsVersion = 7;
    }
    if (saved.settingsVersion < 8) {
      // v8: "Öğret" (teach) mode next to the others.
      if (Array.isArray(saved.profiles) && !saved.profiles.some((p) => p.id === 'teach')) {
        saved.profiles.push({ id: 'teach', name: 'Öğret', prompt: TEACH });
      }
      saved.settingsVersion = 8;
    }
    if (saved.settingsVersion < 9) {
      // v9: answers are spoken by default (like Clicky); the old default only spoke for voice questions.
      if (!saved.speakReplies || saved.speakReplies === 'voice') saved.speakReplies = 'always';
      saved.settingsVersion = 9;
    }
    if (saved.settingsVersion < 10) {
      // v10: spoken replies removed; drop their settings (incl. encrypted API keys).
      for (const k of ['speakReplies', 'ttsProvider', 'localVoice', 'localRate', 'ttsKeys', 'elevenVoice', 'elevenModel', 'openaiVoice', 'openaiTtsModel']) delete saved[k];
      saved.settingsVersion = 10;
    }
    this.settings = { ...DEFAULT_SETTINGS, ...saved };
    if (fs.existsSync(this.settingsFile) && savedVersion !== this.settings.settingsVersion) writeJson(this.settingsFile, this.settings);
    if (!Array.isArray(this.settings.profiles) || this.settings.profiles.length === 0) {
      this.settings.profiles = DEFAULT_PROFILES;
    }
    if (!this.settings.profiles.some((p) => p.id === this.settings.activeProfileId)) {
      this.settings.activeProfileId = this.settings.profiles[0].id;
    }
    // Drop entries that aren't chats (hand edits, partial writes) instead of failing on them later.
    this.history = readJson(this.historyFile, [])
      .filter((c) => c && typeof c === 'object' && c.id != null && Array.isArray(c.messages))
      .map((c) => (Array.isArray(c.transcript) ? c : { ...c, transcript: [] })); // main.js slices/pushes it
    this.saveTimer = null;
  }

  getSettings() {
    return this.settings;
  }

  setSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    writeJson(this.settingsFile, this.settings);
    return this.settings;
  }

  activeProfile() {
    const s = this.settings;
    return s.profiles.find((p) => p.id === s.activeProfileId) || s.profiles[0];
  }

  defaults() {
    return DEFAULT_SETTINGS;
  }

  listHistory() {
    return this.history
      .map(({ id, title, updatedAt, profileId, messages, linked }) => ({
        id,
        title,
        updatedAt,
        profileId,
        linked: linked ? linked.title : null,
        count: messages.length,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  getChat(id) {
    return this.history.find((c) => c.id === id) || null;
  }

  createChat(profileId, linked = null, agent = 'claude') {
    const chat = {
      agent,
      linked, // { id, cwd, title } of a Claude Code session this chat continues from
      id: crypto.randomUUID(),
      sessionId: null,
      title: 'Yeni sohbet',
      profileId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      transcript: [],
    };
    this.history.push(chat);
    return chat;
  }

  touch(chat) {
    chat.updatedAt = Date.now();
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 400);
  }

  deleteChat(id) {
    this.history = this.history.filter((c) => c.id !== id);
    this.flush();
  }

  flush() {
    clearTimeout(this.saveTimer);
    // Drop empty chats and cap history size.
    const kept = this.history.filter((c) => c.messages.length > 0 || (c.transcript || []).length > 0);
    kept.sort((a, b) => b.updatedAt - a.updatedAt);
    writeJson(this.historyFile, kept.slice(0, 200));
  }
}

// A missing file is normal. A file that doesn't parse, or holds the wrong shape (`null`, `{}` for the
// history, …), used to crash the app at launch; now it's set aside as <name>.corrupt-<time> (never
// silently overwritten) and the app starts from the fallback.
function readJson(file, fallback) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return fallback;
  }
  try {
    const v = JSON.parse(text);
    const ok = Array.isArray(fallback) ? Array.isArray(v) : v && typeof v === 'object' && !Array.isArray(v);
    if (ok) return v;
  } catch {
    /* fall through */
  }
  if (text.trim()) {
    try {
      fs.renameSync(file, `${file}.corrupt-${Date.now()}`);
    } catch {
      /* best effort */
    }
  }
  return fallback;
}

function writeJson(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

module.exports = { Store, DEFAULT_PROFILES, BASE_RULES };
