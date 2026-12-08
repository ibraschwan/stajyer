<div align="center">

<img src="assets/icon.svg" width="96" alt="Stajyer icon" />

# Stajyer

**The intern that sees your screen.**<br />
An open-source AI assistant for macOS that sits on top of your screen, listens to your meetings,<br />knows your project and points at the button you need. It thinks with the coding agent already on your Mac.

[**⬇ Download for macOS**](https://stajyer.app/download/Stajyer.dmg) · [**Try the live demo**](https://stajyer.app) · [Türkçe](#türkçe)

[![GitHub stars](https://img.shields.io/github/stars/ibraschwan/stajyer?style=social)](https://github.com/ibraschwan/stajyer/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f6bf5)](LICENSE)
![macOS 13+ · Apple Silicon](https://img.shields.io/badge/macOS-13%2B%20·%20Apple%20Silicon-111)
![Notarized by Apple](https://img.shields.io/badge/notarized-Apple-111)

<a href="https://stajyer.app"><img src="docs/site.png" alt="stajyer.app: a live Mac in the browser where you can try Stajyer" width="860" /></a>

### ⭐ If Stajyer saves you a minute, [star the repo](https://github.com/ibraschwan/stajyer). It's how other people find it.

</div>

## What it does

| | |
| --- | --- |
| **⌘ Enter: look at the screen** | Takes a screenshot only when you ask and tells you the most useful thing right now. |
| **Points, doesn't guess** | The model names a rough spot; Stajyer snaps it to the real control in the macOS Accessibility tree, frames it and flies the cursor there. When you click it, Stajyer notices, ticks it off and moves to the next step. No AI in that part, just measurement. |
| **Hold right ⌥ and talk** | Push-to-talk. Your voice is transcribed on your Mac with Whisper and sent along with the screen. |
| **In your meetings** | Live transcript of Teams, Zoom and Meet (mic + system audio), grouped by topic, numbers and decisions collected. When someone asks you something, it hands you the sentence. |
| **Knows what you did** | Reads app switches, window titles, URLs and the controls you clicked from macOS, not from screenshots. Typing and password fields are never recorded; activity lives in memory for 15 minutes. |
| **Your agent, your context** | Attach to an earlier Claude Code or Codex session and it answers knowing everything said there, looking at the project's code if needed. |
| **Control: hide** | One tap hides it, one tap brings it back. |

## Bring your own agent

Stajyer has no model of its own and needs **no API key**. It uses the login of an agent CLI you already have:

| Agent | Connection |
| --- | --- |
| Claude Code | `claude -p` stream-json, one long-lived process per chat |
| Codex | `codex exec --json`, resume / fork |
| Antigravity, OpenCode, Gemini CLI | ACP |
| Anything else that speaks ACP | Settings → Agents & models → `Name = command` |

Agents run read-only: file writes and shell commands are denied.

## Privacy

- **No server in between.** Requests go from your Mac straight to your own agent.
- **Audio stays on your Mac.** Transcription is local; audio files go nowhere.
- **Screen only when you ask.** Screenshots go only to your agent.
- **Typing isn't recorded.** Activity tracking is in memory and forgotten after 15 minutes.

## Install

1. [Download Stajyer.dmg](https://stajyer.app/download/Stajyer.dmg) (macOS 13+, Apple Silicon; signed and notarized).
2. Drag Stajyer to Applications and open it. A one-minute tour walks you through permissions and shortcuts.
3. Have at least one agent installed and logged in (`claude`, `codex`, `antigravity`, `opencode`…).

**Voice (optional):** Stajyer uses a Whisper already on your Mac. Either `pip install mlx-whisper` (fastest on Apple Silicon) or `brew install whisper-cpp` plus a ggml model. Without one you can still type.

## Build from source

```bash
git clone https://github.com/ibraschwan/stajyer && cd stajyer
npm install
npm start                      # run with Electron
npm run package                # ~/Applications/Stajyer.app for daily use
bash scripts/build-dist.sh     # self-contained, signed DMG in dist/release
```

The website (a live macOS desktop in the browser, 9 languages) lives in [`web/`](web): `npm run web:dev` → http://localhost:4174.
Architecture and internals (in Turkish): [`docs/DEVELOPMENT.tr.md`](docs/DEVELOPMENT.tr.md).

## Contributing

Issues and pull requests are welcome. Good first areas: more ACP agents, translations, Whisper setup on first launch, Intel builds.

---

## Türkçe

**Ekranını gören stajyer.** Mac'inin üstünde duran, açık kaynak ve ücretsiz bir yapay zekâ asistanı. Ekranına bakar, toplantını dinler, projeni bilir, gereken düğmeyi gösterir. Kendi modeli yok; Mac'indeki Claude Code, Codex, Antigravity ya da OpenCode ile düşünür, API anahtarı istemez.

- **İndir:** [stajyer.app/download/Stajyer.dmg](https://stajyer.app/download/Stajyer.dmg) (macOS 13+, Apple Silicon, Apple onaylı)
- **Dene:** [stajyer.app](https://stajyer.app) tarayıcıda çalışan canlı bir Mac; adaya bir şey sor, gösterdiği yere tıkla.
- **Kısayollar:** `⌘ Enter` ekrana bak · sağ `⌥` basılı tut ve konuş · `Control` gizle/göster
- **Gizlilik:** Ses bu Mac'te yazıya dökülür; ekran yalnızca sen sorunca ve yalnızca senin ajanına gider; yazdıkların kaydedilmez.
- **Ses (isteğe bağlı):** `pip install mlx-whisper` ya da `brew install whisper-cpp` + bir model. Yoksa yazarak kullanılır.

⭐ İşine yaradıysa [yıldız ver](https://github.com/ibraschwan/stajyer); başkalarının bulmasını sağlayan bu.

Geliştirici notları: [`docs/DEVELOPMENT.tr.md`](docs/DEVELOPMENT.tr.md) · Lisans: [MIT](LICENSE)
