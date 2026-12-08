# Stajyer · geliştirici notları

**stajyer.app** — ekranın üstünde duran, bilgisayarındaki kodlama ajanlarıyla çalışan AI asistanı. Ekranını görür, toplantıyı yerelde yazıya döker, soruna anında cevap verir. API anahtarı gerekmez: kurulu ajanların kendi girişleri kullanılır.

```bash
npm install
npm run package    # ~/Applications/Stajyer.app (Spotlight'tan açılır, dock'ta görünmez)
npm start          # geliştirme: Electron ile doğrudan
npm run dev        # DevTools açık
```

`npm run package` yalnızca kodu `~/Library/Application Support/Stajyer/app` klasörüne senkronlar; uygulama kabuğu değişmediği için macOS izinleri (ekran, mikrofon, giriş izleme) korunur. Kabuğu yeniden kurmak için `npm run package -- --rebuild`.

## Göster, sor, öğret

- **Ekranda gösterme:** ekran görüntüsüyle (en uzun kenar 1280) giden sorularda ajana `[POINT:x,y:etiket]` yazabileceği söylenir. Modelin noktası yaklaşıktır; Stajyer onu macOS Erişilebilirlik ağacında o noktanın çevresinde etiketi eşleşen gerçek kontrole oturtur (`src/native/stajyer-ax.swift`; Chrome'un web içeriği dahil, kendi pencereleri atlanır) ve kontrolün etrafına çerçeve çizer. İmleç fareden oraya kavisle uçar. Erişilebilirlik izni yoksa modelin noktası kullanılır.
- **Bas-konuş:** sağ Option (ayarlanabilir) basılı tutulunca mikrofon dinlenir, bırakınca yerel Whisper ile yazıya dökülüp ekranla birlikte gönderilir. Tuşla birlikte başka bir tuşa basılırsa iptal olur.

- **Etkinlik takibi (deterministik):** `src/native/stajyer-watch.swift` ekranda yapılanları yapay zekâ olmadan macOS'tan okur: uygulama geçişleri, pencere başlıkları, tarayıcı adresi, tıklanan kontrol ve durumunun değişimi (ör. "Beğen: kapalı → açık"). Yazılan metin, şifre alanları ve Stajyer'in kendi pencereleri kaydedilmez; yalnızca bellekte, son 15 dakika. Menü → *Etkinlik akışı*'ndan canlı izlenir. Her soruya saatli bir `<ekran_bilgisi>` bloğu (şu an öndeki uygulama/pencere/adres + son etkinlikler) eklenir; durum soruları tahminle değil bu kesin bilgiyle cevaplanır.
- **Adım adım takip:** ajan birden çok yer gösterirse adımlar sırayla gösterilir; kullanıcı gösterilen kontrole tıkladığında bu deterministik olarak algılanır, ✓ gösterilir ve sonraki adıma geçilir.
- **Öğret modu:** adım adım, her adımda ilgili kontrolü göstererek öğretir.
- **Tanıtım:** ilk açılışta karşılama → ajan seçimi → canlı izin durumları → bas-konuş denemesi → kısayol alıştırması → imleç gösterisi. macOS izin sonrası uygulamayı yeniden başlatsa da kalınan adımdan devam eder. Menü çubuğundaki sağ tık menüsünden ya da Ayarlar → Genel / Hakkında'dan tekrar açılır.

## Ajanlar

| Ajan | Bağlantı | Önceki oturumlar |
| --- | --- | --- |
| Claude Code | `claude -p` stream-json, uzun ömürlü süreç | `~/.claude/projects`, `--fork-session` ile kopyalanır |
| Codex | tur başına `codex exec --json`, `resume`/`fork` | `~/.codex/sessions`, `fork` ile kopyalanır |
| Antigravity | ACP (`antigravity acp`) | ACP `session/list` + `session/load` (aynı oturuma eklenir) |
| OpenCode | ACP (`opencode acp`) | ACP |
| Gemini CLI ve diğerleri | ACP; Ayarlar → *Ajanlar & modeller* → `Ad = komut` | ACP |

Ajanlar PATH'te ya da Conductor'ın paketlediği konumlarda otomatik bulunur. Ajan ve model alt çubuktaki etiketten (ya da ızgara menüsünden) seçilir; her sohbet kendi ajanını hatırlar. Ajanlar salt okunur çalışır: dosya yazma ve komut çalıştırma izinleri reddedilir.

## Kısayollar

| Kısayol | İş |
| --- | --- |
| `⌘ Enter` (her yerde) | Ekrana + konuşmaya bak, yardım et (kutuda yazı varsa onu sorar) |
| `⌥ Space` (her yerde) | Göster / gizle |
| `Control`'e tek dokunuş (her yerde) | Gizle / göster (odağı çalmaz) |

Ayarlar → Kısayollar: kombinasyonlar "bas ve kaydet" ile değiştirilir; gizleme tuşu Control, sağ Control, (sağ) Option, sağ Command, sağ Shift veya Fn olabilir, tek ya da çift dokunuşla.
| `Enter` | Gönder (`Shift+Enter` yeni satır) |
| `⌘ R` | Yeni sohbet |
| `⌘ ,` | Ayarlar / sistem talimatları |
| `Esc` | Durdur → geri (gizlemez) |

Global kısayollar Ayarlar'dan değiştirilebilir. Panel, imlecin olduğu ekranın üst ortasında çentikten sarkan bir "ada"dır: boştayken küçük bir kapsül, üzerine gelince, yazınca, cevap gelirken ya da dinlerken aşağı doğru açılır. Sürüklenmez; hep aynı yerdedir.

## Araç çubuğu

- **Halka** – ayarlar · **Haiku · Mod** – model ve mod seçici
- **Görsel** – bir sonraki soruya ekran görüntüsü iliştir · **Göz** – her soruda ekranı otomatik ekle
- **Izgara** – model / mod menüsü · **Dalga** – dinlemeyi başlat (duraklat, bitir, süre → transkript)

## Ayarlar ve menü çubuğu

Ayarlar adanın içinde değil, macOS Sistem Ayarları gibi ayrı bir pencerededir (**Stajyer Ayarları**; `⌘ ,`, adadaki halka ya da menü çubuğu panelindeki *Ayarlar…*). Açıkken Dock'ta görünür, ada etkilenmez. Solda aranabilir kenar çubuğu, sağda gruplanmış kartlar; her değişiklik anında kaydedilir (Kaydet düğmesi yok).

| Grup | Sayfa | İçerik |
| --- | --- | --- |
| Temel | Genel | Hazırlık özeti (izinler + ajan + Whisper), etkin mod, tanıtım |
| | Kısayollar | Global kısayollar (bas ve kaydet), gizleme tuşu + tek/çift dokunuş, bas-konuş tuşu |
| | Görünüm | Adanın konumu, göster/gizle, menü çubuğu simgesi |
| Yapay zekâ | Ajanlar & modeller | Ajan, model, efor, bulunan ajanlar, özel ACP ajanları, Claude Code seçenekleri |
| | Talimatlar | Modlar (sistem talimatları) düzenleyicisi, talimat biçimi, varsayılana döndür |
| | Ekran bağlamı | Her soruda ekran görüntüsü, canlı transkript |
| Yardım | Gösterme | İmleçle gösterme, Erişilebilirlik ile tam isabet |
| | Adım takibi | Etkinlik akışı + adım adım takip (aç/kapat; kapatınca bellekteki akış silinir) |
| | Toplantı & transkript | Yerel Whisper, motor/model, konuşma dili, bilgisayar sesi, sözlük |
| Sistem | İzinler · Gizlilik · Hakkında | İzin durumları ve *Aç* düğmeleri, neyin yerelde kaldığı, sürüm ve sıfırlama |

Menü çubuğundaki Stajyer simgesine **sol tık** bir kontrol paneli açar: etkin ajan ve model, *Sor*, *Ekrana bak*, *Toplantı* (dinlemeyi başlat/durdur), *Gösterme* ve *Adım takibi* anahtarları, adayı gizle/göster, mod / ajan / model seçicileri, son üç sohbet (tıklayınca kaldığı yerden açılır) ve kısayol ipuçları. **Sağ tık** (ya da Control-tık) eski menüyü açar.

## Önceki bir oturumdan devam

Menü → *Önceki oturuma bağlan…* her ajanın oturumlarını sekmelerle listeler. Claude Code ve Codex oturumları kopyalanır (orijinal değişmez), ACP ajanlarında aynı oturuma eklenir. Stajyer o oturumda konuşulan her şeyi bilir ve projenin klasöründe salt okunur araçlarla koda bakarak cevap verir. Büyük oturumlarda ilk cevap 20–30 sn sürebilir, sonrakiler önbellekten hızlı gelir.

## Sistem talimatları (modlar)

Ayarlar → *Talimatlar*. İstediğin kadar mod ekle; her biri ayrı bir sistem prompt'u. Hazır gelenler: Genel asistan, Toplantı, Toplantı notları (konuları gruplar, verileri/kararları/aksiyonları toplar; "özet" yazınca tam kaydı verir), Kod.

- **Sadece bu talimat**: Claude Code'un kendi sistem prompt'u yerine bu kullanılır (`--system-prompt`).
- **Claude Code prompt'una ekle**: varsayılanın sonuna eklenir (`--append-system-prompt`).

Talimat ya da model değişince açık sohbet aynı Claude Code oturumundan (`--resume`) yeni ayarlarla devam eder.

## Nasıl çalışır

- **Claude Code köprüsü** (`src/main/claude.js`): sohbet başına tek, uzun ömürlü `claude -p --input-format stream-json --output-format stream-json` süreci. Mesajlar (metin + ekran görüntüsü) stdin'e yazılır, yanıt token token akar, Durdur `interrupt` kontrol isteği gönderir. Varsayılan olarak araçlar kapalı ve kullanıcı ayarları/MCP yüklenmez (hızlı başlangıç); ikisi de Ayarlar'dan açılabilir (araçlar yalnızca salt okunur).
- **Ses → yazı** (`src/main/transcriber.js`, `stt-discovery.js`): makinede zaten kurulu Whisper'ı bulur, hiçbir şey indirmez. Öncelik MLX Whisper (Apple Silicon, model bellekte kalan Python worker'ı), sonra `whisper-cli` + ggml/gguf model. Ses cümle aralarından bölünüp yerelde yazıya dökülür; her soruda son mesajdan bu yana konuşulanlar Claude'a eklenir. Mikrofon "Ben", bilgisayar sesi (Teams/Zoom/Meet, ScreenCaptureKit loopback) "Karşı taraf" olarak etiketlenir. Konuşma dili varsayılan Türkçe; Ayarlar'daki *Sözlük* isim ve terimlerin doğru yazılmasına yardım eder.
- **Ekran**: imlecin olduğu ekranın görüntüsü alınır (overlay o an gizlenir), en uzun kenar 1568 px JPEG.
- **Geçmiş**: `~/Library/Application Support/Stajyer/history.json`; geçmişten açılan sohbet aynı Claude Code oturumunda sürer.

## İzinler (macOS)

İsabetli gösterme için **Erişilebilirlik** izni gerekir (hiçbir şeye tıklanmaz, yalnızca kontrollerin yeri okunur). Tek tuşla gizleme için **Giriş İzleme** izni gerekir (`src/native/stajyer-keys.swift`, ilk kullanımda `swiftc` ile derlenir; klavyeyi yalnızca dinler, tuş vuruşu kaydetmez, sadece Control/Fn'e tek başına dokunulduğunu bildirir). İlk kullanımda **Ekran Kaydı** ve **Mikrofon** izni istenir (geliştirme modunda izin "Electron" adına görünür). Ayarlar → İzinler'den sistem ayarlarına gidilebilir.

## Testler

```bash
npm run test:bridge   # gerçek Claude Code ile metin, görsel, takip sorusu
npm run test:stt      # yerel Whisper bulma + Türkçe ses örneğini yazıya dökme
```

## Tasarım

Token'lar `src/renderer/styles/tokens.css` içinde: koyu cam panel, açık giriş satırı, koyu araç çubuğu, mavi gradyan CTA + glow, dinlerken lacivert ton, transkript görünümünde etiket aralıklı büyük harf başlıklar.

## Web sitesi (stajyer.app)

`web/` bir Next.js (React, TypeScript, `motion`) uygulamasıdır ve statik olarak dışa aktarılır (`web/out`, her yerde barındırılabilir). Sayfa bir tanıtım sayfası değil, tarayıcıda çalışan bir Mac masaüstüdür: menü çubuğu, çentikteki Stajyer adası, masaüstü simgeleri, Dock ve sürüklenebilir pencereler (Tablolar, Toplantı, Ayarlar, Nasıl çalışır, İndir). Adaya yazılan soru kurallı bir demo "beyni" (`web/lib/brain.ts`) ile cevaplanır; gösterilen adımlar gerçekten tıklanınca deterministik olarak işaretlenir (uygulamadaki adım takibiyle aynı). Telefonlarda sade bir sayfa gösterilir.

- **Gerçekçi macOS:** Apple menüsü (Stajyer hakkında, Ayarlar, Demoyu izle, Dil, Demoyu sıfırla), odaktaki uygulamanın menüleri (bir menü açıkken diğerlerinin üstüne gelince geçer), Pencere menüsünde açık pencereler, küçült/büyüt düğmeleri, Dock'u gizle, tam ekran.
- **Stajyer Ayarları:** macOS Sistem Ayarları düzeninde; uygulamanın gerçek ayarlarını gösterir. "Adım takibi" sayfasında bu sayfada yapılan her tıklamanın canlı kaydı var.
- **Menü çubuğu paneli:** Sor, Toplantı, Gösterme, Takip, Ajan ve Kısayollar sekmeleri.
- **Kendi kendine oynayan tur:** ilk ziyarette bir dakikalık tur gerçek arayüzü gerçek tıklamalarla kullanır (tablo → ⌘⏎ → gösterme → bas-konuş → toplantı notları → ajan → takip kaydı → Control ile gizleme). Ziyaretçi herhangi bir yere dokununca tur durur. Kod: `web/components/tour.ts`.
- **Diller:** Türkçe, English, Português (Brasil), Español, Deutsch, Français, Italiano, 日本語, 简体中文. Metinler `web/lib/locales/` altında; Türkçe kaynak, diğerleri ona göre tiplenir (eksik anahtar derleme hatası verir). Dil tarayıcıdan seçilir, menü çubuğundaki 🌐 menüsünden değişir.

```bash
npm run web:dev     # http://localhost:4174
npm run web:build   # web/out
electron scripts/shot-tour.js http://localhost:4174/ .context/tour tour [dil]   # turun ekran görüntüleri
electron scripts/shot-tour.js http://localhost:4174/ .context/ui ui [dil]       # menüler, panel, ayarlar
```

GitHub ve indirme bağlantıları `web/components/links.ts` içindedir ; dağıtım `scripts/build-dist.sh` + `deploy/upload.sh` (Cloudflare R2 + worker).
