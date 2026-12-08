# Gelişim günlüğü (stajyer.app)

## ☀️ Sabah özeti (8 Aralık: 58 site + 47 uygulama turu; son turlar çoğunlukla kontrol)

**Yayın (9 Aralık):** https://stajyer.app yayında: site ve indirilebilir uygulama Cloudflare R2'de (`stajyer-app` bucket'ı), `stajyer-site` Worker'ı sunuyor; www → stajyer.app. Güncellemek için: `cd web && npx next build`, `bash scripts/build-dist.sh` (uygulama değiştiyse), `bash deploy/upload.sh`. Kalan: GitHub bağlantısı yer tutucu; uygulama Apple onaylı değil (ilk açılışta "Yine de Aç").

**En önemli düzeltmeler**
- **Uygulama · Dağıtım:** Paketleme betiği artık doğru sürümü (0.1.0) yazıyor; simge ve kabuğu yeniden üretme sana soruldu (U39).
- **Uygulama · Hata ve gizlilik:** Bozuk ayar/geçmiş dosyası artık uygulamayı çökertmiyor, dosya yedeklenip varsayılanla açılıyor (U34). Yeni kullanıcının panelinde "null" yazıyordu, düzeldi (U32). Durdur'dan hemen sonra sorulan sorunun cevabı kayboluyordu, düzeldi ve test yakalıyor (U15). Tuş dinleyicisi her Command/Shift/Option basışını diske yazıyordu; artık yazmıyor, eski kayıtlar silindi (U4).
- **Uygulama · İlk açılış (tanıtım):** Hiç ajan ya da Whisper yoksa bunu açıkça söylüyor (U29, U30); "konuşur" diye olmayan bir özelliği vaat etmiyor (U28); ajanlar 2×2, kurulu olanlar önde (U23); izin adımında tek birincil düğme (U24) ve ekrana sığıyor (U2).
- **Uygulama · Ada ve panel:** Ajanda oturum kapalıysa Türkçe "giriş yap" yönergesi (U35); Whisper yoksa bas-konuş konuşmadan önce söylüyor ve Ayarlar’a götürüyor (U31); cevap akarken yazılan ek soru Enter'la gidiyor (U16); kurulu olmayan ajan hatasında "Ajanı seç" düğmesi (U9); mod menüsü kesilmiyor (U10); gösterme etiketi düğmenin yanında (U19); panelin altı tekrar etmiyor, gizleme tuşunu gösteriyor (U20).
- **Uygulama · Ayarlar:** Mod ve sohbet silme iki adımlı (U43–U44); Özel ACP ajanı eklerken her satır için "hazır / bulunamadı / anlaşılmadı" (U42); Aynı kısayol ya da tek tuş iki işe atanamıyor (U40–U41); Bölüm başlıkları, panelin ve adanın küçük yazıları, mavi düğmeler AA kontrastında (U36–U38); Ajan kurulu değilse "bulunamadı" diyor (U33); Ajan listesi sitedeki gibi renkli rozetli (U21); mod açıklamaları Türkçe (U25); İzinler'de "Aç" yalnızca eksik izinde (U27); Whisper satırı sade: tek satır yol, "Hazır · MLX" (U22, U26); "Hareketi azalt" desteği (U13); koyu kaydırma çubukları (U8).
- **Site · Kritik:** Çerez/site verisi engelli tarayıcılarda site hiç açılmıyordu ("This page couldn't load"); düzeldi, testi var (44).
- **Site · Doğruluk:** İndirme penceresi ses için Whisper gerektiğini söylüyor (41).
- **Site · Diller:** Japonca/Çince başlık telefonda kelime ortasından kırılmıyor (56); Açılışta bir an Türkçe görünmüyor (42; 404 sayfasındaki yan etkisi 50’de düzeldi); İngilizce ve diğer dillerde turun cevapları (30) ve sekme başlığı (36) artık Türkçe kalmıyor; Japonca/Çince cevaplar akarak geliyor (31).
- **Site · İlk izlenim:** Tur ürün tanımıyla açılıyor (12) ve dağınık bitmiyor (15); demo ada "ücretsiz mi / Windows?" sorularını SSS cevabıyla yanıtlıyor (37, istemezsen geri alınır); telefonda indirme düğmesi ilk ekranda (19); açılış JS'i %15 küçük (21).
- **Site · Gerçekçilik:** Uzun sorular balona sarılıyor (53); Demo Ayarlar aynı kısayolu iki işe vermiyor (51); Menüler çentiğe girmiyor (3); ada hedefi örtünce küçülüyor (5); etiketler bir sonraki adımı ve adanın cevabını örtmüyor (6, 35); "Tamam ✓" ortada (32); "Hakkında" kutusu büyütülmüyor (45); pencereler adanın altında açılıyor (10–11); toplantı dökümü düzgün ve eski satırlar solarak kayıyor (16–17, 33).
- **Site · Erişilebilirlik:** Ana indirme düğmesi ve tüm küçük yazılar AA kontrastında, testi var (46–48); Klavyeyle ada (22); adsız düğme kalmadı (34); "Hareketi azalt"ta otomatik tur yok, animasyonlar sakin (23–24).

**Test komutları:** `npm run test:site` (15 kontrol: tur, çipler, klavye, arama, durdurma, Control, hareketi azalt, telefon, 9 dilde metin, site verisi engelli tarayıcı, kontrast, 404) — tur 58'de 15/15; `npm run test:bridge` ve `npm run test:stt` tur 58'de geçti; `npm run test:interrupt` U16'da 8/8 + 3/3 (Durdur akışının dosyaları o zamandan beri değişmedi).

**Temizlik:** Testlerden kalan sohbetler Stajyer geçmişinden ve Claude Code/Codex/Antigravity depolarından silindi (OpenCode'da 1 kısa test oturumu kaldı). Uygulama normal açılışla çalışıyor, hata ayıklama portu kapalı.

Her tur: tek bir hata ya da deneyim sorunu → düzeltme → test (tsc, next build, `scripts/shot-tour.js` tur/ui senaryoları) → küçük commit.
Yeni özellik yok; yalnızca düzeltme (37 sınırda: mevcut SSS cevaplarını adaya bağladı). Geri alınanlar da burada.

## Sana sorulacaklar (yeni özellik/içerik, onay bekliyor)
- **⚠️ Pazarlamadan önce şart: GitHub ve indirme bağlantıları hâlâ yer tutucu.** Sitedeki tüm "macOS için indir" ve "GitHub" düğmeleri `https://github.com/` ana sayfasına gidiyor (`web/components/links.ts`). Repo ve sürüm (release/DMG) adreslerini verirsen tek satırda düzeltilir.
- **Bağlantı önizlemesi (OG görseli):** stajyer.app bir yerde paylaşıldığında kartta görsel yok; başlık/açıklama da yalnızca Türkçe. Bir paylaşım görseli (1200×630) ve dil bazlı başlık eklensin mi?
- **Telefonda dil seçimi:** Telefon sayfası tarayıcı diline göre açılıyor ama dili değiştirecek bir menü yok. Eklensin mi?
- **Stajyer sohbetleri Claude Code geçmişine karışıyor:** Uygulama varsayılan çalışma klasörü `~` olduğu için her Stajyer sohbeti `~/.claude/projects/-Users-<ad>/` altında bir Claude Code oturumu açıyor; kullanıcının kendi `claude --resume` listesinde Stajyer'in kısa sohbetleri de görünüyor. Seçenek: Stajyer sohbetleri için ayrı bir klasör (ör. `~/.stajyer/chats`) varsayılan olsun, kod sorularında kullanıcı klasörü seçsin. Değiştirilsin mi?
- **Uygulama yalnızca Türkçe:** Site 9 dilde, ama uygulamanın arayüzü (ada, Ayarlar, panel, tanıtım) yalnızca Türkçe. Yurt dışı pazarlamada indiren kullanıcı Türkçe bir uygulamayla karşılaşır. Uygulamaya da dil desteği (en azından İngilizce) eklensin mi?
- **Uygulama simgesi ve kabuğu yeniden üretmek:** Kurulu Stajyer.app hâlâ Electron'un atom simgesini ve "45.6.1" sürümünü taşıyor (betik artık doğru sürümü yazıyor, U39). Dağıtılacak sürüm için (1) halka logodan bir `.icns` simgesi eklensin mi, (2) kabuk `npm run package -- --rebuild` ile yeniden üretilsin mi? Yeniden üretmek bu Mac'teki ekran/mikrofon/giriş izleme izinlerini bir kez sıfırlar.
- **Telefonda ürün görseli:** Telefon sayfası yalnızca metin; adanın/masaüstünün bir görseli eklensin mi?

## 2026-12-08

### 1. Demo şeridinde açıklama kayboluyordu
- **Sorun:** 1280×720'de tur oynarken alttaki şeritte açıklama metni bazen tamamen görünmez kalıyordu (aynı hata Stajyer panelinin sekmelerinde de olabilirdi). Sebep: `AnimatePresence mode="wait"` ile çıkış animasyonu, metin hızlı değişince takılıp yeni metni opaklık 0'da bırakıyordu.
- **Düzeltme:** Şeritteki açıklama ve panel sekmesi gövdesi artık yalnızca giriş animasyonuyla değişiyor (çıkış yok). Şeridin arka planı daha opak (0.78 → 0.92); arkadaki pencere yazısı okunmayı bozmuyor.
- **Test:** tsc + next build temiz; 1280×720'de tur iki kez baştan sona: 13/13 karede açıklama görünür.
- **Ek:** `shot-tour.js` dil verilince sessionStorage'ı temizliyor (yoksa tur ikinci yüklemede oynamıyordu, test yanıltıyordu) ve `W`/`H` ortam değişkenleriyle ekran boyutu alıyor.

### 2. Tur yarıda kesilince ada gizli ya da yarım cümleyle kalıyordu
- **Sorun:** Ziyaretçi tura "Control ile gizle" sahnesinde dokunursa ada gizli kalıyordu (geri getirmenin yolu Control olduğunu bilmiyor). "Bas-konuş" sahnesinde dokunursa adanın girişinde yarım cümle ("Toplantıda ne…") kalıyordu.
- **Düzeltme:** Tur gerçekten oynarken durdurulursa ada geri gelir ve giriş temizlenir.
- **Test:** tsc + build temiz. Yeni `shot-tour.js … stop` senaryosu: konuşurken durdur → giriş boş ✓; gizliyken durdur → ada görünür ✓. Normal tur baştan sona oynadı.
- **Ayrıca kontrol edildi, sorun yok:** 390 px mobil sayfa; masaüstünde konsol hatası yok.

### 3. Uzun dillerde son menü adanın altına giriyordu
- **Sorun:** 1280 px genişlikte Almanca (ve benzeri uzun dillerde) "Hilfe" menüsü çentikteki adanın altında kalıyor, yarısı görünüp tıklanamıyordu.
- **Düzeltme:** Gerçek çentikli Mac'teki gibi: adaya çarpacak menüler gizlenir. Ölçüm pencere boyutu, dil ve öndeki uygulama adı değişince yenilenir.
- **Test:** tsc + build temiz; Almanca 1280×800'de menü çubuğu "Fenster"de bitiyor, ada temiz; Türkçe 1440'ta tüm menüler görünür.
- **Not (test aracı):** `ui` modunda tur bazen hiç başlamadan "Stajyer çalışıyor" bildirimi çıkıyor; gerçek kullanıcıda görülmedi (durdurma testinde yok). İzlenecek.

### 4. "Ekle ▾" düğmesinin oku nokta gibi görünüyordu
- **Sorun:** Turun ilk gösterdiği düğme olan Tablolar › "Ekle"deki ▾ karakteri 10 px'te nokta gibi çiziliyordu ("Ekle ·").
- **Düzeltme:** Karakter yerine çizgi bir aşağı ok simgesi; düğme içeriği ortalı.
- **Test:** tsc + build temiz; tur baştan sona oynadı, ekran görüntüsünde "Ekle ⌄" net.
- **Test aracı düzeltmesi:** `shot-tour.js` dili sitenin çalışmadığı aynı kökenli bir sayfada ayarlıyor. Önceki yöntemde ilk sayfa geç açılınca tur bayrağını yeniden yazıyordu; tur başlamıyor ve 3. turdaki "bildirim" notu da buradan geliyordu (gerçek kullanıcı sorunu değil). `ui` modu turun başlamasını bekleyip durduruyor, kalan bildirimi kapatıyor.

### 5. Açık ada, gösterilen hedefin üstünü kapatıyordu
- **Sorun:** "Hangi ajanlarla çalışırsın?" sorulunca Ayarlar açılıp ajan kartı gösteriliyor, ama açık ada kartın üst kısmını ve vurgu çerçevesini örtüyordu.
- **Düzeltme:** Bir adım başladığında hedef adanın altında kalıyorsa ada hap haline küçülür (hapta "Adım 1/1" görünmeye devam eder). Hedef açıktaysa ada açık kalır.
- **Test:** tsc + build temiz. Yeni `shot-tour.js … chips` senaryosu dört öneri düğmesini temiz masaüstünden tek tek tıklıyor: dördü de hedefi buluyor, hepsi ekranın içinde (TR ve EN). Tur baştan sona oynadı.
- **Not:** "İndir" etiketinin altındaki "Kaynak kod" bağlantısını biraz örtmesi küçük bir görsel kusur, sonraya kaldı.

### 6. İşaretçi etiketi bir sonraki adımı örtüyordu
- **Sorun:** "2/2 · Grafik" gibi etiketler hedefin altına konuyordu; Ekle menüsünde "Metin kutusu"/"Şekil" öğelerini, İndir penceresinde "Kaynak kod" bağlantısını örtüyordu.
- **Düzeltme:** Etiket hedefin sağına, sığmazsa soluna, o da olmazsa altına konur.
- **Test:** tsc + build temiz; `chips` senaryosu dört hedefi buluyor; tur baştan sona oynadı; ekran görüntülerinde menü öğeleri ve bağlantı açık. (5. turdaki "İndir etiketi" notu bununla kapandı.)

### 7. Küçük ekranlarda demo şeridi tıklanacak düğmeyi örtüyordu
- **Sorun:** 1024×700 gibi kısa ekranlarda pencereler şeridin altına kadar iniyordu; toplantı sahnesinde "Stajyer notları" düğmesi şeridin altında kalıyordu. Şerit daralıp açıklamayı 3–4 satıra bölüyordu.
- **Düzeltme:** Varsayılan pencere konumları ekranın alt 175 px'ini (şerit + Dock) boş bırakır; kısa ekranda pencere yukarı kayar ve gerekirse küçülür. Şerit sabit genişlikte (en fazla 820 px), açıklama esnek.
- **Test:** tsc + build temiz; tur 1024×700 (EN) ve 1440×900 (TR) baştan sona oynadı. 1024'te notlar düğmesi şeridin üstünde, açıklama tek satır.

### 8. Ayarlar'da arama bazı sayfaları hiç bulmuyordu
- **Sorun:** "mikrofon", "erişilebilirlik" → İzinler; "API" → Gizlilik; "Opus" → Ajanlar; profil adları → Talimatlar bulunmuyordu (bu sayfaların içerikleri arama dizininde yoktu). Türkçede "API" küçük harfe "apı" olarak çevrildiği için "api" araması hiç eşleşmiyordu. Ayrıca harf ortası eşleşme "api"yi "yapış" içinde buluyordu.
- **Düzeltme:** Her sayfanın görünen içeriği (izinler, gizlilik maddeleri, ajan/model adları, oturumlar, profiller, sürüm) dizinde. Karşılaştırma dile göre küçük harf + ı/i ve aksan katlamalı; System Settings gibi kelime başından eşleşme (Japonca/Çincede alt dize).
- **Test:** tsc + build temiz. Yeni `shot-tour.js … search` senaryosu: TR mikrofon→İzinler, opus→Ajanlar, api→Gizlilik, kodlama→Ajanlar+Talimatlar, xyzzy→Sonuç yok; JA マイク→権限; EN micro→Permissions. Tur baştan sona oynadı.

### 9. Control+tık (Mac'te sağ tık) adayı gizliyordu
- **Sorun:** "Tek tuşla gizle" yalnızca Control'e tek başına dokunulduğunda çalışmalı. Ama Control basılıyken yapılan tıklama (Mac'te sağ tık), Control+kaydırma (yakınlaştırma) ya da sekme değiştirme de "dokunuş" sayılıp adayı gizliyordu; ziyaretçi neden kaybolduğunu anlamıyordu.
- **Düzeltme:** Control basılıyken bir tıklama, kaydırma ya da pencere odağı kaybı olursa o basış dokunuş sayılmaz.
- **Test:** tsc + build temiz. Yeni `shot-tour.js … ctrl` senaryosu gerçek klavye/fare olaylarıyla: dokun → gizlendi ✓, tekrar dokun → geldi ✓, Control+tık → görünür kaldı ✓. Tur baştan sona oynadı.
- **Ayrıca kontrol edildi, sorun yok:** DE ve PT'de dört öneri düğmesi hedefini buluyor, pencerelerde taşan yazı yok.

### 10. Ada, cevap verirken pencerelerin başlık çubuğunu örtüyordu
- **Sorun:** 1440×900'de ada açıkken (~260 px aşağı iner) Tablolar, Toplantı ve İndir pencerelerinin başlık çubuğu adanın altında kalıyordu; turun neredeyse her karesinde (pazarlama ekran görüntülerinde) dağınık görünüyordu.
- **Düzeltme:** Bu üç pencere yeterince yüksek ekranlarda adanın altından (y ≥ 270) başlar, yüksekliği 460 px. Kısa ekranlarda 7. turdaki sığdırma kuralı geçerli.
- **Test:** tsc + build temiz; tur baştan sona oynadı (toplantı karesinde başlık açık); `chips` senaryosunda dört hedef de ekranda.

### 11. "Nasıl çalışır" penceresi açık adanın altında açılıyordu
- **Sorun:** Adaya "merhaba / kimsin" denince açılan "Nasıl çalışır" penceresinin başlığı ve büyük başlığı ("Ekranını gören stajyer.") açık adanın altında kalıyordu (10. turun bu pencerede kalan hali). "Stajyer hakkında" kutusu da öyleydi.
- **Düzeltme:** İkisi de y ≥ 270'ten açılır; "Nasıl çalışır" varsayılan yüksekliği 455 px (içerik zaten kayıyor). Ada öneri düğmeleriyle uzadığında pencerenin sağ üst köşesi hâlâ adanın altında kalabiliyor; içerik okunuyor.
- **Test:** tsc + build temiz. Yeni `shot-tour.js … keys` senaryosu gerçek tuşlarla: ⌘⏎ → ekrana bakış cevabı ✓, "merhaba" yaz + Enter → Stajyer'in tanıtımı ✓, Esc → ada kapandı ✓. Tur baştan sona oynadı.
- **Ayrıca kontrol edildi:** 1440×900'de animasyonlar akıcı (tur ve boş masaüstünde kare süresi medyan 8,3 ms, uzun kare yok); "Nasıl çalışır" İngilizce baştan sona okunaklı.

## Uygulama (ürün) turları

Kullanıcı isteğiyle döngü artık uygulamayı da kapsıyor; turlar site ve uygulama arasında dönüşümlü.
Uygulama testleri: `npm run test:bridge`, `npm run test:interrupt`, `npm run test:agents`, `npx electron scripts/shot-app.js .context/app` (sahte veriyle ekran görüntüleri), canlı uygulama için `scripts/cdp.js` (uygulama `--remote-debugging-port=9333` ile açılır; tur sonunda normal açılışa dönülür, port açık bırakılmaz).

### U1. "Durdur" yolu hiç sınanmıyordu
- **Sorun:** `test-bridge.js` içindeki kesme adımı aslında hiçbir şeyi kesmiyordu: kısa cevap isteyen sistem talimatı yüzünden model kendi bitiriyordu (`interrupted:false`) ama test yine "OK" diyordu. Adadaki Durdur düğmesinin yolu güvencesizdi.
- **Düzeltme:** Ayrı `scripts/test-interrupt.js` (`npm run test:interrupt`): uzun bir cevabı ~200 karakterde keser, `interrupted:true` bekler, ardından aynı oturumun cevap verdiğini doğrular. Köprü testinden etkisiz adım çıkarıldı.
- **Test:** test:interrupt ✓ (205 karakterde kesildi, sonraki tur "ready"), test:bridge ✓, test:agents ✓ (Codex, Antigravity, OpenCode iki tur). Canlı uygulamada adaya gerçek soru: ilk kelime 0,9 sn, tam cevap 1,5 sn, konsolda hata yok (test sohbeti geçmişten silindi). Gerçek ayarlar penceresi gerçek verilerle doğru.
- **Ürün hatası bulunmadı.** Uygulama normal açılışla yeniden başlatıldı, hata ayıklama portu kapalı.

### 12. İlk 3 saniyede Stajyer'in ne olduğu yazmıyordu
- **Sorun:** Sayfa açılınca ziyaretçi boş bir masaüstü ve altta "Bu Mac canlı…" görüyordu; ürünün ne olduğu ilk karede hiçbir yerde yoktu (1920×1080'de daha da boş görünüyor). Hayalet imleç de tam bu yazının üstünde başlıyordu.
- **Düzeltme:** Turun ilk açıklaması ürünün tek cümlelik tanımıyla başlar, kalın: "**Ekranını gören stajyer.** Bu Mac canlı…" (9 dilde mevcut çevirilerden, yeni metin yok). İlk sahne 3,4 sn. Hayalet imleç ekranın ortasından başlar.
- **Test:** tsc + build temiz; tur TR, EN (1440×900) ve DE (1024×700) baştan sona oynadı; 1920×1080'de düzen ve tur sorunsuz.

### U2. Tanıtımın izin adımında son kart düğmelerin altında kalıyordu
- **Sorun:** İlk açılış tanıtımının 3. adımında ("Birkaç izin lazım") dört izin kartı pencereye sığmıyordu: "Giriş izleme" kartı Geri/Devam düğmelerinin altında kalıyor, altındaki not ("macOS izninden sonra…") düğmelerle çakışıyordu. Pazarlamadan gelen her yeni kullanıcının ilk dakikada gördüğü ekran.
- **Düzeltme:** Yalnızca bu adım için daha sıkı düzen (başlık/alt metin boşlukları, kart iç boşluğu, simge 30 px, açıklama 11,5 px). Metinler aynı.
- **Test:** Canlı uygulamada (CDP) ölçüm: son kart 417 px, not 442 px'te bitiyor, düğmeler 475 px'te başlıyor (önce kart düğmelerin altına giriyordu). Diğer 5 adımın ekran görüntüleri temiz. `npm run test:stt` ✓ (MLX Whisper, cümle 354 ms'de doğru). Paketlendi; tanıtım adımı eski haline (0) döndürüldü, uygulama normal açılışla yeniden başlatıldı, günlükte hata yok, hata ayıklama portu kapalı.

### 13. Telefonda "Stajyer'e sor" hapı düğme gibi görünüp hiçbir şey yapmıyordu
- **Sorun:** Telefon sayfasının en üstündeki siyah ada hapı "Stajyer'e sor" yazıyordu; dokunulabilir görünüyor ama telefonda soru sorulacak bir ada yok, dokununca hiçbir şey olmuyordu.
- **Düzeltme:** Hap yalnızca marka adını gösterir ("Stajyer"), ekran okuyuculardan gizli.
- **Test:** tsc + build temiz; 390 px tam sayfa görüntüsü. Masaüstü değişmedi.

### U3. Ayarlar aramasında "api" hiçbir şey bulmuyordu (uygulama)
- **Sorun:** Sitede 8. turda bulunan Türkçe büyük/küçük harf hatası uygulamanın Ayarlar penceresinde de vardı: metinler Türkçe kurallarla küçültüldüğü için "API" → "apı" oluyor, "api" yazan kullanıcı hiçbir şey bulamıyordu ("API" yazınca bulunuyordu).
- **Düzeltme:** Arama ve dizin aynı `lower()` ile küçültülüyor; artık noktasız ı da i'ye katlanıyor.
- **Test:** Canlı uygulamada (CDP): önce "api" → sonuç yok, "API" → Talimatlar; düzeltmeden sonra ikisi de → Talimatlar; "İzin"/"izin" aynı sonucu veriyor. `node --check` ✓, paketlendi, normal açılışla yeniden başlatıldı, günlükte hata yok, port kapalı.
- **Ayrıca kontrol edildi, sorun yok:** Ayarlar penceresinden "ekran görüntüsü gönder" kapatılınca adaya anında ulaşıyor (önce şüphelendim; test yöntemimden kaynaklıydı). Canlı adada markdown cevabı (liste + kod bloğu) düzgün görünüyor. Test sohbeti geçmişten silindi.

### 14. Kısa ekranlarda eklenen grafik pencerenin altında yarım kalıyordu
- **Sorun:** 1280×800'de (MacBook Air'lerde yaygın tarayıcı yüksekliği) "Grafik"e basınca grafik tablonun altında, pencerenin kenarında yarım çıkıyordu; ay etiketleri kesikti, adımın sonucu görünmüyordu.
- **Düzeltme:** Grafik eklenince tablo alanı yumuşakça en alta kayar; grafik tamamen görünür.
- **Test:** tsc + build temiz. Ölçüm: tablo alanı sona kaydı (33/33 px), grafiğin alt kenarı pencere içinde. Tur ZH ve IT (1280×800) ile TR (1440×900) baştan sona oynadı; CJK ve İtalyanca metinlerde taşma yok.
- **Ayrıca kontrol edildi:** Menü çubuğu panelinin arkasındaki yazı yalnızca açılış animasyonunun ilk karelerinde görünüyor; açıldıktan sonra panel opak (opaklık 1, arka plan 0,94).

### U4. Klavye günlüğü her Command/Shift/Option basışını diske yazıyordu
- **Sorun:** `~/Library/Application Support/Stajyer/stajyer-keys.log` tek tuş dinleyicisinin her olayını (ör. `down:command:left`, `up:shift:right`) zaman damgasıyla yazıyordu; dosya sınırsız büyüyordu (507 satır). Harf içeriği değil ama sitede "yazdıkların kaydedilmez, etkinlik yalnızca bellekte" diyoruz; bu kayıt o sözle çelişiyordu.
- **Düzeltme:** Diske yalnızca dinleyicinin yaşam döngüsü (ready, izin, hata) yazılır; tek tek tuş olayları yalnızca `STAJYER_KEYS_DEBUG=1` ile. Var olan dosyadaki tuş satırları temizlendi (507 → 40 satır, yalnızca ready/izin satırları).
- **Test:** `node --check` ✓; paketlendi, yeniden başlatıldı: günlüğe yalnızca "ready" eklendi, dinleyici çalışıyor, ana günlükte hata yok, port kapalı. (Tuş olayını betikle göndermek macOS izniyle engelli; filtre tek satırlık ve tuşların uygulamaya iletilmesi değişmedi.)
- **Ayrıca kontrol edildi, sorun yok:** Canlı uygulamada ajan Codex'e çevrilip soru soruldu: doğru Türkçe cevap 5,6 sn'de (Codex cevabı tek parça veriyor, akış yok; beklenen). Ayarlar eski haline (Claude Code · Haiku, ekran görüntüsü açık) döndürüldü, test sohbeti silindi.

> Kullanıcı isteğiyle döngüye UI/UX cilası da eklendi: hata avının yanında her turda görsel tutarlılık, netlik ve etkileşim kalitesi. Yeni özellik yine sormadan yok.

### 15. Tur dağınık bir ekranla bitiyordu (UX)
- **Sorun:** "Sıra sende" anında Ayarlar penceresi her şeyin üstündeydi ve açık ada onun başlığını örtüyordu; ziyaretçinin kontrolü aldığı an kalabalık görünüyordu.
- **Düzeltme:** Son sahneden önce hayalet imleç Ayarlar'ı kendi kırmızı düğmesiyle kapatır (gerçek bir kapatma; etkinlik kaydına da düşer), sonra ada önerilerle açılır.
- **Test:** tsc + build temiz; tur baştan sona oynadı, son karede masaüstünde Tablolar + Toplantı ve ada var.
- **Sıradaki (görüldü):** Toplantı penceresinde döküm taşıyor; koyu pencerede beyaz kaydırma çubuğu ve alttan kesilen "Stajyer notları" düğmesi.

### U5. Ayarlar › Genel'de aynı düğmeler iki kez vardı (UI)
- **Sorun:** "Tanıtımı göster" ve "Adayı aç" hem üstteki hazırlık kartında hem hemen alttaki "Başlangıç" bölümünde duruyordu; ilk açılan ayar sayfası kalabalık ve tekrarlı görünüyordu (İzinler sayfasındaki kartta da aynısı).
- **Düzeltme:** Hazırlık kartında yalnızca kartın kendi eylemi kalır: eksik varsa "Eksikleri tamamla", hepsi hazırsa hiç düğme yok. Tanıtım ve ada düğmeleri yalnızca "Başlangıç" bölümünde.
- **Test:** `node --check` ✓; `shot-app.js` ile 23 ekran görüntüsü (Genel ve İzinler temiz); paketlendi, normal açılışla yeniden başlatıldı, günlükte hata yok, port kapalı.

### 16. Koyu pencerelerde beyaz kaydırma çubukları, kesik "Stajyer notları" düğmesi (UI)
- **Sorun:** Toplantı penceresinde döküm taşınca koyu pencerede beyaz bir kaydırma çubuğu çıkıyor, "Stajyer notları" düğmesi döküme dahil olduğu için alttan kesiliyordu. Aynı beyaz kaydırma izi koyu Ayarlar penceresinde (1280×800) de vardı.
- **Düzeltme:** Toplantı: konuşma satırları ayrı kayan bir alanda, en yeni satır her zaman görünür (yumuşak kaydırma); notlar düğmesi altta sabit; video kutuları kısa ekranda küçülür (96–150 px). Koyu Toplantı, Ayarlar ve menü çubuğu paneli `color-scheme: dark` ile koyu kaydırma çubuğu/form denetimleri kullanır.
- **Test:** tsc + build temiz; tur TR 1440×900 ve EN 1280×800 baştan sona oynadı; Toplantı karesinde düğme tam, beyaz çubuk yok; Ayarlar karesinde kaydırma çubuğu koyu.

### U6. Menü çubuğu panelinde kutucukların alt yazıları karışıktı (UX)
- **Sorun:** Alt yazılar bazen eylemi ("Adayı aç", "Durdur"), bazen durumu ("Açık"), bazen kısayolu ("⌘ ↩") anlatıyordu. Alt sıradaki "Gizle / Ada açık" kutucuğu diğer iki anahtarın yanında tek eylemdi; basınca ne olacağı belirsizdi.
- **Düzeltme:** Kural: üst sıra eylemler, alt yazı kısayol ("Sor · ⌥ Space", "Ekrana bak · ⌘ ↩"); alt sıra aç/kapa anahtarları, alt yazı durum ve açıkken vurgulu: "Gösterme · Açık", "Adım takibi · Açık", "Ada · Açık/Gizli". İpucunda gizleme tuşu yazıyor.
- **Test:** `node --check` ✓; `shot-app.js` ile panel görüntüsü; paketlendi, normal açılışla yeniden başlatıldı, günlükte hata yok, port kapalı.
- **Ayrıca kontrol edildi, sorun yok:** Canlı uygulamada gösterme imleci (halka + etiket) ve Ayarlar › Kısayollar sayfası.

### 17. Toplantı dökümü başa sarıp satırlarını siliyordu (UX)
- **Sorun:** Döküm dört satıra ulaşınca tek satıra dönüyordu; ziyaretçi satırların kaybolduğunu, pencerenin bozulduğunu görüyordu (turun son karesi tam bu ana denk geliyordu).
- **Düzeltme:** Satırlar gerçek bir döküm gibi birikir ve sonda kalır; en yeni satır (karşı tarafın sorusu) görünür kalır ve "Söyleyebileceğin" notuyla eşleşir.
- **Test:** tsc + build temiz; tur baştan sona oynadı; son karede dört satır, en yenisi görünür, koyu kaydırma çubuğu.

### U7. Ayarlar › Hakkında'daki tanıtım cümlesi bozuk ve markadan farklıydı (UI metni)
- **Sorun:** "Ekranındaki, bilgisayarındaki ajanlarla çalışan asistan." Hem dil olarak aksak hem sitede/tanıtımda kullanılan marka cümlesinden ("Ekranını gören stajyer.") farklı.
- **Düzeltme:** "Ekranını gören stajyer. Mac'indeki ajanınla düşünür." Uygulamada başka "asistan" kalıbı kalmadı ("Genel asistan" mod adı hariç).
- **Test:** `node --check` ✓; `shot-app.js` 23 görüntü; paketlendi, yeniden başlatıldı, günlükte hata yok.
- **Ayrıca bakıldı:** Toplantı & transkript sayfası tutarlı.

### 18. Aksak Türkçe demo notu; "Stajyer hakkında" kutusunda gri başlık şeridi (UI metni + cila)
- **Sorun:** Adanın altında her etkileşimde görünen not "Bu sayfadaki Stajyer kuralları olan bir demo" ve kurallı cevaptaki "kuralları olan küçük bir demoyum" aksaktı. "Stajyer hakkında" kutusunda gerçek macOS'ta olmayan gri başlık şeridi vardı.
- **Düzeltme:** "Bu sayfadaki Stajyer, kurallarla cevap veren bir demo" / "kurallarla cevap veren küçük bir demoyum". Hakkında kutusunun başlığı gövdeyle bütünleşik (beyaz, çizgisiz).
- **Test:** tsc + build temiz; `keys` senaryosu ✓; hakkında kutusu görüntüsü; tur baştan sona.
- **Test aracı:** Electron'un HTTP önbelleği bir kez eski CSS'i verdi (değişiklik görünmüyordu). `shot-tour.js` ve `shot-site.js` artık her açılışta önbelleği temizliyor; doğrulama hep son derlemeye karşı.

### U8. Uygulamanın koyu yüzeylerinde beyaz kaydırma çubukları (UI)
- **Sorun:** Adanın Geçmiş listesinde (ve uzun cevaplarda) koyu panelin içinde beyaz bir kaydırma çubuğu çıkıyordu; sitede 16. turda düzeltilen kusurun uygulamadaki karşılığı.
- **Düzeltme:** Ortak `tokens.css` içinde `:root { color-scheme: dark }`: ada, Ayarlar, menü çubuğu paneli, tanıtım ve imleç penceresi koyu kaydırma çubuğu ve form denetimleri kullanır.
- **Test:** Canlı uygulamada (CDP) `colorScheme` = dark, Geçmiş görünümünde kaydırma çubuğu koyu. Paketlendi, normal açılışla yeniden başlatıldı, günlükte hata yok, port kapalı.
- **Ayrıca ölçüldü, sorun yok:** Boşta işlemci ~%0 (ana süreç, yardımcılar, tuş/izleme yardımcıları); hızlı cevap için önceden ısıtılan Claude süreci ~240 MB bellek tutuyor (bilinçli).
- **Not:** Canlı sayfada `location.reload()` bazen eski dosyayı kullanıyor; doğrulama için uygulamayı yeniden başlatmak gerekiyor.

### 19. Telefonda ilk ekranda hiçbir eylem yoktu (UX)
- **Sorun:** Telefon sayfasında (ve "Nasıl çalışır" penceresinde) "macOS için indir" ve "GitHub" yalnızca en altta, ~2000 px aşağıdaydı; telefondan gelen ziyaretçi ilk ekranda ne yapacağını görmüyordu.
- **Düzeltme:** Aynı iki düğme tanıtım paragrafının hemen altında da var (yeni metin yok; alttaki de duruyor).
- **Test:** tsc + build temiz; 360 px EN telefon: yatay taşma yok, düğmeler ilk ekranda; masaüstünde "Nasıl çalışır" penceresi görüntüsü.

### U9. Ajan kurulu değilse hata mesajı çıkmaz sokaktı (UX)
- **Sorun:** Seçili ajan Mac'te yoksa (yeni kullanıcıda Claude Code kurulu değilse ilk soruda olacak şey) ada yalnızca "… bulunamadı. Ajanı değiştirin ya da kurun." yazıyordu; nereden değiştirileceği yoktu.
- **Düzeltme:** Ana süreç bu hatayı `NO_AGENT` koduyla döndürür; ada mesajın altına **Ajanı seç** düğmesi koyar, Ayarlar › Ajanlar & modeller sayfasını açar. Metin: "… bulunamadı. Başka bir ajan seçin ya da kurun."
- **Test:** Canlı uygulamada (CDP) ajan geçici olarak kurulu olmayan Gemini CLI'ye çevrildi: mesaj + "Ajanı seç" düğmesi göründü, tıklayınca Ayarlar Ajanlar sayfasında açıldı. Ayarlar eski haline döndürüldü (Claude Code · Haiku, ekran görüntüsü açık); başarısız gönderim geçmişe yazılmıyor. `node --check` ✓, paketlendi, normal açılış, günlükte hata yok, port kapalı.

### 20. Site Ayarlar'ında Genel ve Kısayollar satırları simgesizdi (UI tutarlılığı)
- **Önce:** Önbelleği temizlenmiş araçlarla tüm site senaryoları baştan koşuldu (önceki doğrulamalar önbellekten etkilenmiş olabilirdi): tur 12/12, öneriler 4/4 ekranda, klavye ✓, arama ✓, durdurma ✓, Control ✓. Hepsi geçti.
- **Sorun:** Gerçek uygulamanın Ayarlar'ında her satırın başında renkli bir simge var; sitedeki demo Ayarlar'ın Genel ve Kısayollar sayfalarında yoktu. Site ürünün vitrini; iki yüz birbirine benzemiyordu.
- **Düzeltme:** Genel (Dil, Çalışma klasörü, Ajan araçları) ve Kısayollar (Ekrana bak, Göster/gizle, Bas-konuş, Tek tuşla gizle, Gizleme dokunuşu) satırlarına uygulamadakine benzer renkli simgeler.
- **Test:** tsc + build temiz; `ui` senaryosu ekran görüntüleri.

### U10. Adadaki mod menüsü pencerenin altından taşıp kesiliyordu (UI)
- **Sorun:** Izgara düğmesindeki menü (Ajan + Model + Bağlam + Mod) 18 öğeyle 715 px uzunluğundaydı; ada penceresi 780 px olduğundan alt kenar 860'ta bitiyor, son modlar ("Öğret") ve "Talimatları düzenle…" görünmüyor, tıklanamıyordu. Mod ekledikçe kötüleşir.
- **Düzeltme:** Menü kaydırılabilir; yüksekliği pencerenin kalanına göre ayarlanır (ada büyüme animasyonu bitince yeniden ölçülür).
- **Test:** Canlı uygulamada (CDP): alt kenar 768 ≤ 780, menü kayıyor, en alttaki öğe görünür; ekran görüntüsü. `node --check` ✓, paketlendi, normal açılış, günlükte hata yok, port kapalı. (Mod listesindeki "Toplanti" kullanıcının kendi profili; dokunulmadı.)

### 21. Her ziyaretçi 9 dilin tüm metinlerini indiriyordu (performans / ilk izlenim)
- **Sorun:** Açılışta ~290 KB (gzip) JavaScript iniyordu; bunun ~53 KB'ı ziyaretçinin kullanmayacağı yedi dilin (pt, es, de, fr, it, ja, zh) metinleriydi. Telefondan gelen pazarlama trafiğinde ilk açılışı yavaşlatıyordu.
- **Düzeltme:** Türkçe ve İngilizce sayfayla gelir; diğer yedi dil yalnızca seçildiğinde (tarayıcı dili ya da 🌐 menüsü) ayrı bir dosya olarak yüklenir. Dil, metinleri gelince değişir (yarım çeviri görünmez); yükleme başarısız olursa İngilizce.
- **Test:** tsc + build temiz. İlk JS ~290 → ~248 KB gzip (−%15). JA tur ilk açıklamadan itibaren Japonca; DE öneriler 4/4; menüden 简体中文 seçimi: başlık, `lang`, menü çubuğu ve kayıt Çince. TR tur baştan sona.

### U11. Testlerden kalan oturumlar Claude Code / Codex depolarında duruyordu (temizlik)
- **Bulgu:** "Önceki oturuma bağlan" listesinde (153 ms'de 50 oturum, hızlı) benim canlı testlerimden kalan iki Claude Code oturumu ("Excel'de pivot tablo", "Asistanın kimliği") görünüyordu. Test sohbetlerini Stajyer geçmişinden silmiştim ama ajanların kendi depolarında kalmışlardı; Codex testi de bir oturum dosyası bırakmıştı.
- **Yapılan:** Yalnızca test mesajlarımla başlayan ve zamanı testlerle örtüşen 3 dosya silindi (`~/.claude/projects/-Users-ibrahim/` altında 2, `~/.codex/sessions/2026/12/08/` altında 1). Kod değişikliği yok.
- **Süreç düzeltmesi:** Canlı uygulama testlerinden sonra ajanın oturum deposu da temizlenecek.
- **Ürün sorusu:** Gerçek kullanıcılarda da Stajyer sohbetleri Claude Code geçmişine karışıyor; "Sana sorulacaklar"a eklendi.

### 22. Kapalı ada klavyeyle açılamıyordu (erişilebilirlik)
- **Ön temizlik:** Gecenin başındaki `test:agents` koşusundan kalan test oturumları silindi: Antigravity'de 2 (`~/.gemini/antigravity-cli/brain/…`), Codex'te 1 (`~/.codex/sessions/2026/12/08/…`). OpenCode oturumu kendi SQLite veritabanında; şemasına dokunmamak için silinmedi (1 kısa "favourite colour" test oturumu kalıyor).
- **Sorun:** Kapalı ada `role="button"` ama odaklanamıyordu; Tab ile gezen ziyaretçi adaya ulaşamıyor, Enter/Space ile açamıyordu (yalnızca ⌘⏎ çalışıyordu).
- **Düzeltme:** Kapalıyken `tabIndex=0`, Enter/Space açar, odak halkası (`:focus-visible`) görünür; açılınca giriş kutusu odaklanır.
- **Test:** tsc + build temiz; gerçek tuş olaylarıyla: Tab ile adaya ulaşılıyor ✓, Enter açıyor ✓, giriş kutusu odakta ✓. Tur baştan sona, `keys` senaryosu ✓.

### U12. Gizlilik sayfası ajanın kendi geçmişini söylemiyordu (UX / dürüstlük)
- **Sorun:** Ayarlar › Gizlilik "Ajana gidenler" bölümünde ekran görüntüsü ve transkript vardı ama Stajyer sohbetlerinin ajanın kendi oturum geçmişine de kaydedildiği (U11'de görülen) yazmıyordu.
- **Düzeltme:** Yeni satır "Ajanın kendi geçmişi": sohbetler Claude Code'da `~/.claude/projects`, Codex'te `~/.codex/sessions` altında da durur; "Önceki oturuma bağlan" bunun sayesinde çalışır. Davranış değişmedi (klasör sorusu kullanıcıda).
- **Test:** `node --check` ✓; `shot-app.js` Gizlilik görüntüsü; paketlendi, yeniden başlatıldı, günlükte hata yok. Canlı test yapılmadı (sohbet açılmadı).

### 23. "Hareketi azalt" isteyen ziyaretçiye de tur kendiliğinden oynuyordu (erişilebilirlik)
- **Sorun:** İşletim sisteminde "Hareketi azalt" açık olan ziyaretçilerde de tur otomatik başlıyor; hayalet imleç, pencereler ve tuş görselleri ekranda hareket ediyordu.
- **Düzeltme:** `prefers-reduced-motion: reduce` ise tur kendiliğinden başlamaz; "Stajyer çalışıyor · İzle / Dene" bildirimi çıkar, ziyaretçi isterse başlatır.
- **Test:** tsc + build temiz; Chromium `force-prefers-reduced-motion` ile: tur oynamıyor, bildirim görünür ✓; normalde tur başlıyor ✓; TR tur baştan sona.

### U13. Uygulama macOS "Hareketi azalt" ayarına uymuyordu (erişilebilirlik)
- **Sorun:** Uygulamada hiç `prefers-reduced-motion` kuralı yoktu: adanın giriş/çıkış animasyonları, nabız/dalga/parıltı efektleri, tanıtımdaki süzülen küre ve özellikle ekranda kavis çizerek uçan gösterme imleci, "Hareketi azalt" açık kullanıcıda da hareket ediyordu.
- **Düzeltme:** Ortak `tokens.css`'te hareket azaltıldığında animasyon/geçişler anında biter, döngüler durur. Gösterme imleci uçmak yerine hedefte belirir. Hedef halkası (normalde büyüyüp sönen) sabit ve görünür kalır; tek seferlik animasyon son karesinde görünmez kalmasın diye ayrıca ele alındı.
- **Test:** `node --check` ✓. İmleç sayfası Electron'da `force-prefers-reduced-motion` ile: halka animasyon yok, opaklık 0,85, ölçek 1 (normalde büyüyen animasyon sürüyor). `shot-app.js` 23 görüntü; paketlendi, yeniden başlatıldı, günlükte hata yok.

### 24. Sitedeki yay animasyonları "Hareketi azalt"a uymuyordu (erişilebilirlik)
- **Sorun:** 23. tur yalnızca turun kendiliğinden oynamasını durdurmuştu; pencere açılışları, ada yayları, işaretçi ve hayalet imleç `motion` ile çiziliyor ve sistem tercihini dikkate almıyordu.
- **Düzeltme:** Tüm site `MotionConfig reducedMotion="user"` içinde: hareket azaltılmışsa konum/ölçek animasyonları atlanır, yalnızca opaklık geçişleri kalır.
- **Test:** tsc + build temiz; `force-prefers-reduced-motion` ile Tablolar açılırken 60. ms'de `transform: none` (normalde 0,957 ölçek + kayma); tur kendiliğinden başlamıyor, bildirim görünür; normal modda TR tur baştan sona.

### U14. Tanıtım, ajanı değiştirmenin eski tek yolunu gösteriyordu (UX metni)
- **Sorun:** Tanıtımın "Beynimi seç" adımı "İstediğin zaman alt çubuktaki etiketten değiştirebilirsin" diyordu; o zamandan beri menü çubuğu paneli ve Ayarlar penceresi eklendi, yeni kullanıcı bunları öğrenmiyordu.
- **Düzeltme:** "İstediğin zaman değiştirebilirsin: menü çubuğundaki Stajyer simgesinden, adanın ızgara menüsünden ya da Ayarlar › Ajanlar & modeller'den."
- **Test:** Canlı uygulamada (CDP) tanıtımın 2. adımı: metin 2 satır, 401 px'te bitiyor, düğmeler 475'te (çakışma yok); ekran görüntüsü. Tanıtım adımı eski haline (0) döndürüldü; normal açılış, günlükte hata yok, port kapalı.
- **Ayrıca kontrol edildi, sorun yok:** Panel Esc ile kapanıyor; Ayarlar'da genel odak halkası var, ada/panel düğmeleri varsayılan odak halkasını kullanıyor; Ayarlar en küçük boyutta düzgün.

### 25. Açık ada dışarı tıklayınca kapanmıyordu (UX)
- **Sorun:** Ada açıkken masaüstünün boş yerine tıklamak hiçbir şey yapmıyordu; açık ada menü çubuğundaki bazı menüleri örtmeye devam ediyordu. Web'de ziyaretçi dışarı tıklayınca açılır katmanın kapanmasını bekler.
- **Düzeltme:** Duvar kâğıdına (boş masaüstüne) tıklamak adayı küçültür. Pencerelere tıklamak küçültmez; rehberli adımlarda cevap metni görünür kalır.
- **Test:** tsc + build temiz; gerçek fare olaylarıyla: ada açık → boş masaüstüne tık → kapandı ✓; Tablolar penceresine tık → açık kaldı ✓. Tur baştan sona, öneriler 4/4.

### U15. Durdur'dan hemen sonra sorulan sorunun cevabı kayboluyordu (gerçek hata)
- **Bulgu:** Toplu regresyon kontrolünde (`test:bridge` ✓, `test:stt` ✓, tüm JS sözdizimi ✓) `test:interrupt` aralıklı olarak kaldı (6 denemede 2): kesmeden sonraki soruya boş cevap.
- **Kök neden:** `ClaudeSession.interrupt()` içindeki 2,5 sn'lik yedek zamanlayıcı ("CLI turu bitirmezse öldür") hangi tura ait olduğunu bilmiyordu. Kesilen tur düzgün bitip yeni soru 2,5 sn içinde gönderildiyse, zamanlayıcı yeni turu meşgul görüp boş bir "kesildi" sonucu yayıyor ve Claude sürecini öldürüyordu; yeni sorunun cevabı kayboluyordu. Ham mesaj günlüğüyle doğrulandı (yeni tur için `result` gelmeden `done(interrupted)`).
- **Düzeltme:** Her `send()` bir tur numarası alır; zamanlayıcı yalnızca kesilen tur hâlâ sürüyorsa devreye girer.
- **Test:** `test-interrupt.js` artık kesmeden sonra uzun bir cevap istiyor (zamanlayıcıdan uzun sürsün): eski kodda 2/2 başarısız, yeni kodda 3/3 + önceki sürümle 8/8 başarılı. Paketlendi, yeniden başlatıldı, günlükte hata yok. Codex'in kesmesi tura bağlı süreci yakaladığı için etkilenmiyor.
- **Sorulacaklar'a eklendi:** Uygulama yalnızca Türkçe.

### 26. Tek komutla site testi: `npm run test:site` (araç)
- **Neden:** Gece boyunca 10'dan fazla ayrı senaryo birikti; her turda hepsini elle çalıştırmak yavaş ve atlamaya açık.
- **Ne:** `scripts/test-site.sh` (+ `check-reduced-motion.js`, `check-mobile.js`): tsc, tur baştan sona (TR), öneri düğmeleri (TR/EN/DE), klavye (⌘⏎ / yaz+Enter / Esc), Ayarlar araması, turu yarıda durdurma, Control dokunuşu, "hareketi azalt", telefon taşması. Her biri PASS/FAIL; bir şey kalırsa çıkış kodu 1.
- **Sonuç:** 11/11 PASS. Ayrıca öneri düğmeleri 9 dilin hepsinde (es, fr, it, ja, zh dahil) 4/4 hedefi buluyor.

### U16. Cevap akarken yazılan ek soru Enter'la gönderilmiyordu (UX)
- **Kontrol:** ACP köprüsünde (Antigravity/OpenCode) U15'teki zamanlayıcı yarışı yok: tur `session/prompt` yanıtıyla kapanıyor.
- **Sorun:** Cevap akarken kullanıcı ek bir soru yazıp Enter'a basınca Enter yalnızca mevcut cevabı durduruyordu; yazılan soru gönderilmeden kutuda kalıyordu. Kullanıcı hem cevabı kaybediyor hem sorusu gitmiyordu.
- **Düzeltme:** Kutuda yazı varken Enter: mevcut cevabı durdurur, tur kapanır kapanmaz ek soruyu gönderir (⌘⏎ ise ekranla). Kutu boşken Enter ve Durdur düğmesi eskisi gibi yalnızca durdurur.
- **Test:** Canlı uygulamada (CDP): uzun hikâye akarken ek soru + Enter → ilk cevap `interrupted`, ek soru gönderildi, cevap "Tamam", kutu boş. U15 düzeltmesi sayesinde ek soru güvenilir. Ayar (ekran görüntüsü) geri açıldı; test sohbeti Stajyer geçmişinden ve `~/.claude/projects`'ten silindi. Paketlendi, normal açılış, günlükte hata yok, port kapalı.

### 27. SSS'de tarayıcının ▶ üçgenleri (UI) + sıfırlama kontrolü
- **Kontrol:** Apple menüsü › "Bu demoyu sıfırla" hâlâ tam çalışıyor: 2 pencere + açık ada + Codex + Gösterme kapalı → sıfırlamadan sonra pencere yok, ada kapalı, Gösterme açık, kayıt temiz, "Demo sıfırlandı" bildirimi.
- **Sorun:** "Nasıl çalışır" penceresindeki SSS soruları tarayıcının varsayılan siyah ▶ üçgenleriyle açılıyordu; sayfanın macOS görünümüyle uyumsuz.
- **Düzeltme:** Üçgen kaldırıldı; sağda ince bir aşağı ok, açılınca yumuşakça yukarı döner.
- **Test:** tsc + build temiz; SSS görüntüsü (açık/kapalı); `npm run test:site` 11/11.
- **Sorulacaklar'ın en üstüne:** GitHub ve indirme bağlantıları hâlâ yer tutucu (pazarlamadan önce şart).

### 28. "Stajyer çalışıyor" bildirimi açık menü çubuğu panelini örtüyordu (UI)
- **Sorun:** Geri dönen ziyaretçiye çıkan bildirim sağ üstte duruyor ve z-sırası menü çubuğundan yüksek olduğu için Stajyer panelinin sağ yarısını (sekmeler, durum satırı) örtüyordu (FR/DE ekran görüntüleriyle bulundu). macOS'ta menüler bildirimlerin üstünde açılır.
- **Düzeltme:** Herhangi bir menü çubuğu menüsü ya da panel açılınca bildirim kapanır.
- **Test:** tsc + build temiz; DE panel görüntüsü: bildirim yok, panel tam görünür. Paneldeki 6 sekme FR ve DE'de taşma yok (Almanca "Gesprochene Sprach…" bilinçli üç noktayla kısalıyor). `npm run test:site` 11/11.

### U18. Tanıtım penceresi başka bir sayfaya gidebiliyordu (sağlamlık)
- **Kontrol:** Cevaplardaki bağlantılar tarayıcıda açılıyor, ada/Ayarlar/panel pencereleri sayfa değiştiremiyor ✓. Codex'te Durdur → `exit` → "kesildi" sonucu yayılıyor, U16'daki ek soru akışı Codex'te de çalışır ✓.
- **Sorun:** Tanıtım penceresinde bu koruma yoktu: üstüne bir dosya sürüklenip bırakılırsa (Electron varsayılanı) pencere o dosyaya gidiyor, tanıtım kayboluyordu.
- **Düzeltme:** Tanıtım penceresi de sayfa değişimini engeller; olası bağlantılar tarayıcıda açılır.
- **Test:** Canlı uygulamada (CDP) tanıtım sayfasından başka bir dosyaya gitme denemesi → pencere `onboarding.html`'de kaldı. Tanıtım adımı eski haline (0); `node --check` ✓, paketlendi, normal açılış, günlükte hata yok, port kapalı.

### 29. Yanlış yazılmış adres stilsiz İngilizce 404 gösteriyordu (UX / pazarlama)
- **Sorun:** stajyer.app/yanlis gibi bir adres (paylaşılan linklerde olur) Next.js'in varsayılan, stilsiz "404: This page could not be found." sayfasını gösteriyordu.
- **Düzeltme:** Markaya uygun 404 (`app/not-found.tsx`): ada hapı, "Bu sayfa yok." + İngilizce satır, ana sayfaya düğme. Statik çıktıda `404.html` olarak üretilir (barındırma servisleri bunu otomatik kullanır).
- **Test:** tsc + build temiz; 404 sayfası masaüstü (1280) ve telefon (375) görüntüleri; `npm run test:site` 11/11.

### U19. Gösterme imlecinin etiketi gösterdiği düğmenin üstüne biniyordu (UI)
- **Sorun:** Etiket her zaman noktanın 22 px sağına / 18 px altına konuyordu. Stajyer gerçek bir düğmeye yapıştığında (çerçeve) nokta düğmenin ortası olduğundan, 44 px'ten geniş her düğmede etiket düğmenin sağ alt kısmını örtüyordu (sitede 6. turda düzeltilen kusurun uygulamadaki karşılığı).
- **Düzeltme:** Çerçeve varsa etiket düğmenin yanına, dikey ortalı konur: sağda 330 px yer varsa sağa, yoksa sola. Çerçevesiz (yalnız halka) noktalarda eski yer korunur. Giriş animasyonu yeni konuma uyarlandı.
- **Test:** `node --check` ✓. Sahte API'li imleç sayfasıyla: ortadaki 140 px düğme → etiket sağda, çakışma yok; ekran kenarındaki düğme → etiket solda, çakışma yok; ekran görüntüsü. Paketlendi, yeniden başlatıldı, günlükte hata yok.

### 30. İngilizce turda ada Türkçe cevap veriyordu (hata / ilk izlenim)
- **Sorun:** Tur, dil yüklenmeden önce başlarsa elindeki `ask()` ilk dili (TR) hatırlıyordu: İngilizce ziyaretçi, İngilizce alt yazıların altında "Göster" düğmesi ve Türkçe toplantı cevabı görüyordu (1280×680 İngilizce turda yakalandı). Diğer 7 dilde de aynısı olabiliyordu.
- **Düzeltme:** `ask()` dili çağrıldığı anda bir ref'ten okur (`langRef`), tur hangi anda başlamış olursa olsun cevaplar seçili dilde.
- **Test:** tsc + build temiz; İngilizce tur yeniden çekildi: "Show me" düğmesi ve İngilizce toplantı cevabı ✓; `npm run test:site` 11/11.

### U20. Menü çubuğu panelinin altı kısayolları ikinci kez yazıyordu (UI)
- **Sorun:** Panelin altındaki ipucu satırı "⌥ Space göster/gizle · ⌘ ↩ ekrana bak" diyordu; bu iki kısayol hemen üstteki Sor / Ekrana bak karolarında zaten yazılı (U-turlarında eklendi). İpucu iki satıra taşıyordu, ama gizleme tuşu (Control'e dokunmak) panelin hiçbir yerinde görünmüyordu.
- **Düzeltme:** İpucu satırında yalnızca karolarda olmayan tuşlar kaldı: "Sağ Option basılı: konuş · Control dokun: gizle" (Ayarlar'da "Çift" seçiliyse "iki kez dokun"). Tek satır; panel 18 px kısaldı (yükseklik otomatik).
- **Test:** `node --check` ✓; `scripts/shot-app.js` panel görüntüsü (normal + dinleme) ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 31. Japonca ve Çince cevaplar akmıyor, bir anda beliriyordu (UI / animasyon)
- **Sorun:** Adanın cevabı boşluklardan bölünüp kelime kelime akıyor. Japonca ve Çincede boşluk olmadığı için tüm cevap tek parça kalıyor, ~0,3 sn sonra bir anda beliriyordu. Ada o sırada büyürken metin bir an alt satırın (⌘⏎ · esc) üstüne biniyordu (1440×900 Japonca turda yakalandı).
- **Düzeltme:** Cevap, Latin yazıda kelimelere, CJK'de karakterlere bölünüyor; Japonca/Çince de diğer diller gibi ~1 sn'de akıyor. Ayrıca akış sırasında henüz kapanmamış kalın yazı (`**Q1 Bud…`) yıldızlarla değil, kalın görünüyor (tüm dillerde).
- **Test:** tsc + build temiz; Japonca cevabın akışı 60 ms aralıklarla çekildi: parça parça geliyor, "Q1予算" kalın, yıldız yok, alt satırla çakışma yok. `npm run test:site` 11/11.

### U21. Ayarlar'daki ajan listesinde her ajan aynı gri simgeyle görünüyordu (UI / tutarlılık)
- **Sorun:** "Ajanlar & modeller → Bu Mac'te bulunanlar"da Claude Code, Codex, Antigravity, OpenCode, Gemini… hepsi aynı gri terminal simgesiyle listeleniyordu; ajanlar bir bakışta ayırt edilemiyordu. Sitenin Ayarlar'ında aynı liste renkli harf rozetleriyle gösteriliyor; pazarlama görüntüleriyle gerçek uygulama farklı görünüyordu.
- **Düzeltme:** Uygulamada da sitedeki renklerle harf rozeti (Claude turuncu, Codex siyah, Antigravity mavi, OpenCode koyu gri; diğerleri gri). Kurulu olmayan ajanın rozeti soluk. Koyu kartta siyah Codex rozeti seçilebilsin diye ince kenar.
- **Test:** `node --check` ✓; `scripts/shot-app.js` ajan sayfası görüntüsü ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 32. "Tamam ✓" bildirimi ortada değildi ve pencerelerin altına biniyordu (UI)
- **Sorun:** Adımlar bitince çıkan yeşil "Tamam ✓ / Tüm adımlar tamam ✓" hapı yatayda yarım genişliği kadar sağa kaymıştı: motion'ın `y` animasyonu `transform`'u yönettiği için CSS'teki `translateX(-50%)` siliniyordu (1920×1080 ve 1440×900'de ölçüldü: hapın sol kenarı ekranın ortasındaydı). Ayrıca dikeyde pencerelerin alt kenarının üstüne biniyordu.
- **Düzeltme:** Ortalama `transform` yerine ayrı `translate` özelliğiyle (demo şeridiyle aynı yöntem). Hap, pencerelerin alt sınırı (alttan 175 px) ile demo şeridinin üstü arasına sığacak şekilde konumlandı ve biraz inceltildi.
- **Test:** tsc + build temiz; turda ölçüm: hap merkezi 720 / 1440 ✓, pencereyle ve şeritle çakışmıyor; ekran görüntüsü. `npm run test:site` 11/11.

### U22. Toplantı ayarlarında Whisper yolu kelimenin ortasından bölünüyordu (UI / okunabilirlik)
- **Sorun:** "Toplantı & transkript → Whisper" satırında Python yolu tam haliyle ve iki satıra bölünerek gösteriliyordu: "/Users/…/.stajyer/stt-" / "env/bin/python". Hem kullanıcının ev klasörü adını açıkça gösteriyordu (ekran görüntüsü paylaşılırsa), hem de satırı gereksiz yere uzatıyordu.
- **Düzeltme:** Yol `~/.stajyer/stt-env/bin/python` olarak, tek satırda, eş aralıklı yazıyla; sığmazsa "…" ile kısalır, tamamı imleç üstünde görünür.
- **Test:** `node --check` ✓; `scripts/shot-app.js` toplantı sayfası görüntüsü: tek satır ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 33. Toplantı dökümünün en üst satırı başlığın altında yarıdan kesiliyordu (UI)
- **Kontrol:** Almanca ve Çince turda konsol temiz; "Nasıl çalışır" penceresi sabit (640 px), "Stajyer notları" etiketi tıklamadan sonra 0,6 sn içinde kayboluyor (hata değil).
- **Sorun:** Döküm satırları biriktikçe alan kayıyor; en eski satır "Ürün planlaması" başlığının hemen altında yarım harflerle kesik duruyordu (Japonca/Çince turlarda belirgin).
- **Düzeltme:** Döküm alanının üst kenarına 12 px'lik yumuşak solma (mask). Kayan satırlar artık solarak kayboluyor. Başlığın alt boşluğu, kaydırma yokken ilk satır net görünecek şekilde ayarlandı (toplam boşluk aynı).
- **Test:** tsc + build temiz; Çince turda kaymadan önce/sonra kırpılmış görüntüler ✓; `npm run test:site` 11/11.

### U23. Tanıtımın "Beynimi seç" adımında ajanlar dağınık diziliyordu (UI / ilk izlenim)
- **Kontrol:** `test:bridge` ✓ (Claude oturumu kaydedilmiyor, geçmişte iz yok), `test:stt` ✓. Tanıtımın 6 adımı sahte API ile ekran görüntüsüne çekildi; taşma yok.
- **Sorun:** 4 ajan 3 sütunda 3 + 1 diziliyordu: kurulu olmayan (soluk) Antigravity üst satırda, kurulu OpenCode alt satırda tek başına. Uygulamayı ilk açan kişinin gördüğü ikinci ekran dağınık duruyordu.
- **Düzeltme:** Kurulu ajanlar öne, kurulu olmayanlar sona; 4 ajan 2×2 (diğer sayılarda en fazla 3 sütun).
- **Test:** `node --check` ✓; tanıtım adımı yeniden çekildi: Claude Code · Codex / OpenCode · Antigravity (soluk) ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 34. Apple menüsü düğmesinin erişilebilir adı yoktu (erişilebilirlik)
- **Kontrol:** Turun sonunda adanın bir an boş kutu gibi görünmesi yalnızca açılış animasyonunun ilk ~50 ms'si (ada 0,3 sn'de tam açılıyor, içerik görünür; hata değil). Klavye (Tab) sırası doğru: menüler → Stajyer → dil → ada → masaüstü simgeleri → Dock. Düğmelerde tarayıcının odak halkası kapatılmamış.
- **Sorun:** Tab sırasındaki ilk düğme olan Apple menüsünün başlığı yalnızca bir logo; ekran okuyucu "düğme" diye okuyordu.
- **Düzeltme:** Başlığı yazı olmayan menülere erişilebilir ad (Apple menüsü için macOS'taki gibi "Apple").
- **Test:** tsc + build temiz; ekrandaki tüm düğme/bağlantılarda ad taraması: adsız denetim 0 ✓; `npm run test:site` 11/11.

### U24. Tanıtımın izin adımında iki mavi birincil düğme yarışıyordu (UI / akışın netliği)
- **Sorun:** Bir izin eksikken hem satırdaki "İzin ver" hem de alttaki parlayan "Sonra hallederim" mavi birincil düğmeydi; göz önce izni atlamaya gidiyordu.
- **Düzeltme:** İzin eksikken "Sonra hallederim" ikincil (gri) düğme olur; "İzin ver" tek birincil eylem kalır. Tüm izinler verilince düğme yine mavi "Devam"; diğer adımlar değişmedi.
- **Test:** `node --check` ✓; sahte API'li tanıtım: adım 0–1–3 `primary`, eksik izinli adım 2 `ghost` ✓, ekran görüntüsü. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 35. İşaretçi etiketi açık adanın cevabının üstüne biniyordu (hata / UI)
- **Sorun:** 1280×720'de İspanyolca "¿Cómo añado un gráfico?" çipinde "Insertar" düğmesi adanın hemen solunda kalıyor; etiket ("1/2 · Insertar") düğmenin sağına, yani adanın içine konup cevabın ikinci satırını ("señale.") örtüyordu. Cevap cümlenin ortasında kesilmiş gibi görünüyordu.
- **Düzeltme:** Etiketin yeri seçilirken açık adanın kutusu da hesaba katılıyor (etiket genişliği metinden tahmin ediliyor): sağ boşsa sağ, değilse sol, o da olmazsa alt.
- **Test:** tsc + build temiz; İspanyolca 1280×720'de etiket sola geçti, cevabın tamamı görünüyor ✓; Türkçe 1440×900 çip senaryosu değişmedi (4/4 hedef bulundu, etiket sağda) ✓; `npm run test:site` 11/11.

### U25. Talimatlar sayfasında mod açıklamaları İngilizce/Türkçe karışıktı (UI / tutarlılık)
- **Sorun:** Her modun altında sistem talimatının ilk satırı gösteriliyordu; hazır modların talimatları İngilizce olduğu için Türkçe arayüzde "You are Stajyer, a real-time assistant…", "Meeting copilot.", "Teacher, like a patient friend…", "Coding help." yazıyordu (yalnızca "Toplantı notları" Türkçeydi).
- **Düzeltme:** Hazır 5 mod için ne yaptığını anlatan kısa Türkçe açıklama (ör. Kod: "Ekrandaki kodu ve hatayı okur; önce düzeltmeyi verir."). Kullanıcının eklediği modlar eskisi gibi kendi talimatının ilk satırını gösterir. Talimatların kendisi değişmedi.
- **Test:** `node --check` ✓; `scripts/shot-app.js` Talimatlar sayfası görüntüsü ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 36. İngilizce ziyaretçide tarayıcı sekmesinin başlığı Türkçe kalıyordu (hata / pazarlama)
- **Kontrol:** 1024×700 turu temiz; telefonda (360 px) 9 dilin hiçbirinde yatay taşma yok, `<html lang>` doğru.
- **Sorun:** Sekme başlığı Almanca/Japonca vb.'de değişiyor ama İngilizcede "Stajyer: ekranını gören stajyer" kalıyordu. İngilizce metinler anında hazır olduğu için başlığımız, Next'in statik (Türkçe) `<title>`'ı hidrasyondan sonra geri yazmasından önce konuyor ve eziliyordu. Paylaşılan bağlantıdan gelen İngilizce ziyaretçinin sekmede gördüğü ilk şey buydu.
- **Düzeltme:** Başlık seçili dilde tutulur: `<head>` izlenir, başka biri başlığı değiştirirse seçili dile geri alınır (dil değişince izleyici yenilenir).
- **Test:** tsc + build temiz; tr/en/de/ja yüklemede başlık doğru, tek `<title>`; menüden Fransızcaya geçince sekme "Stajyer : le stagiaire qui voit ton écran" ✓; `npm run test:site` 11/11.
- **Not:** Arama motorlarının ve paylaşım önizlemelerinin gördüğü (statik) başlık hâlâ Türkçe; dil başına sayfa/OG görseli "Sana sorulacaklar"da bekliyor.

### U26. Whisper satırı modeli iki kez yazıyordu (UI)
- **Kontrol:** Günlükteki tek `uncaughtException` (7 Aralık 20:34, Codex kapanırken dinleyicisiz `error`) iki dakika sonra `a89f768` ile düzeltilmiş, tekrar etmemiş. `DevToolsActivePort` dosyası eski bir oturumdan; 9333'te dinleyen yok. Canlı adanın kapalı hali ekran görüntüsüyle kontrol edildi (sohbet gönderilmedi); ayarlar değişmedi, uygulama portsuz yeniden açıldı.
- **Sorun:** "Toplantı & transkript → Whisper" satırının durum sütununda "MLX · whisper-large-v3-turbo" yazıyordu; aynı model hemen alttaki "Model" satırında da seçili. Durum sütunu uzun ve tekrarlı, "Hazır" bilgisi yoktu.
- **Düzeltme:** Durum sütunu yalnızca durum ve motor: "Hazır · MLX" ya da "Hazır · whisper.cpp". Model, Model satırında kalır.
- **Test:** `node --check` ✓; `scripts/shot-app.js` toplantı sayfası ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 37. Demo ada, indirmeden önce en çok sorulan soruları cevaplayamıyordu (UX / pazarlama)
- **Sorun:** Ziyaretçinin yazacağı tipik sorular denendi (EN/DE/FR/JA/TR). "Is it free?", "How much does it cost?", "Does it work on Windows?", "What can you do?" ve karşılıkları "Bu sayfada küçük bir demoyum…" geri dönüşüne düşüyordu; oysa cevapları "Nasıl çalışır"daki SSS'de 9 dilde zaten var.
- **Düzeltme:** Kurallı cevaplara iki niyet eklendi: ücret ve Windows. Cevap metni SSS'nin kendi cevabı (yeni çeviri yok), "Nasıl çalışır" penceresi SSS bölümünde açılır; ücret cevabının altında "Nasıl indiririm?" çipi. "Ne yapabilirsin?" kalıpları tanıtım cevabına bağlandı. Anahtar kelimeler 9 dilde; her dilde TR+EN de arandığı için başka dillerde başka anlama gelen kelimeler (ör. "para") tek başına kullanılmadı.
- **Test:** tsc + build temiz; 27 soru 5 dilde denendi: ücret/Windows/"ne yapabilirsin" doğru cevaba gidiyor, mevcut niyetler (grafik, indir, gizlilik, açık kaynak) değişmedi; `npm run test:site` 11/11 (çipler 9 dilde).
- **Not:** "Seni nasıl gizlerim?" hâlâ genel cevaba düşüyor; kısayollar ayarlarına götürmek istenirse sorulabilir.

### U27. İzinler sayfasında verilmiş izinlerde de "Aç" düğmesi vardı (UI / tutarlılık)
- **Kontrol:** Renderer ve ana süreçte kullanıcıya görünen İngilizce metin taraması: kalıntı yok (yalnızca tuş adları ve bir ACP protokol hatası).
- **Sorun:** İzinler sayfasında dört satırın hepsinde "İzin verildi"nin yanında "Aç" düğmesi duruyordu; eksik olan tek izin (Giriş İzleme) kalabalıkta kayboluyordu. Ekran bağlamı, Gösterme ve Toplantı sayfaları ise düğmeyi yalnızca izin eksikken gösteriyordu.
- **Düzeltme:** İzinler sayfası da diğerleri gibi: "Aç" yalnızca eksik izinde.
- **Test:** `node --check` ✓; `scripts/shot-app.js` İzinler sayfası: verilmiş 3 satır sade, Giriş İzleme'de "Aç" ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 38. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- "Is it free?" cevabı (37): "Nasıl çalışır" SSS bölümünde açılıyor, altında "How do I download it?" çipi ✓.
- Favicon: `layout.tsx`'te data-URI halka simgesi zaten var (yanlışlıkla eklenen `app/icon.svg` geri alındı, commit yok). `/favicon.ico` 404'ü yalnızca eski istemcileri ilgilendiriyor; robots/sitemap/OG görseli yok, bunlar "Sana sorulacaklar"daki meta/OG maddesine dahil.
- Ayarlar araması: sonuç yoksa "No results"; "mic" İzinler'i buluyor (sitenin toplantı sayfasında mikrofon satırı yok, doğru).
- İtalyanca Apple/dil/Pencere menüsü, panel ve Ayarlar 1440×900'de düzgün; Pencere menüsü adları 9 dilde macOS'un kendi adlarıyla uyumlu (İtalyanca "Contrai", Fransızca "Placer dans le Dock", Japonca "しまう").

### U28. Tanıtım "Dinler ve konuşur" diyordu, ama Stajyer artık konuşmuyor (doğruluk)
- **Sorun:** Tanıtımın ilk ekranındaki üç haptan biri "Dinler ve konuşur" idi. Sesli cevaplar 7 Aralık'ta kaldırıldı (`823489b`); Stajyer dinler ve yazıya döker, sesle cevap vermez. Kullanıcının ilk gördüğü ekranda olmayan bir özellik vaat ediliyordu. (Uygulamanın başka yerinde ve sitede böyle bir iddia yok; sitedeki "speaks ACP" protokol anlamında.)
- **Düzeltme:** Hap: "Dinler, yazıya döker".
- **Test:** Tanıtım sahte API ile çekildi, üç hap tek satır ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 39. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- Doğruluk: demodaki ajan/model adları gerçek uygulamayla uyumlu (Codex `gpt-6-luna` gerçekten `codex debug models` listesinde); sitede sesli cevap gibi kaldırılmış bir özellik vaadi yok (U28'in sitedeki karşılığı yok).
- Telefon: gizli masaüstünde tur başlamıyor (pil/işlemci harcamıyor), konsol temiz.
- Japonca klavye akışı: ⌘⏎ ekrana bakıyor, yazı + Enter soruyor (cevap Japonca), Esc kapatıyor ✓.

### U29. Hiç ajan kurulu değilse tanıtım bunu söylemiyordu (UX / ilk izlenim)
- **Kontrol:** Sesli cevap kalıntısı yok (v10 göçü eski TTS ayarlarını ve şifreli anahtarları siliyor; ayar dosyasında iz yok).
- **Sorun:** Claude Code/Codex/Antigravity/OpenCode'dan hiçbiri yoksa "Beynimi seç" adımında dört soluk kart, mavi "Devam" ve "istediğin zaman değiştirebilirsin" ipucu vardı; kurulu olmayan Claude Code kartı bir de "seçili" çerçeveyle görünüyordu. Pazarlamadan gelip bu ajanlardan hiçbiri olmayan kullanıcı, Stajyer'in neden cevap vermeyeceğini öğrenmeden geçiyordu.
- **Düzeltme:** Hiç ajan yoksa ipucunun yerine sarı, açık bir not: "Bu Mac'te bir kodlama ajanı bulamadım… birini kurup giriş yap; kurduğunda burada kendiliğinden belirir. Şimdilik devam edebilirsin." (Tanıtım durumu 1,2 sn'de bir yeniliyor; ajan kurulunca kart ve eski ipucu geri gelir.) Seçili çerçeve yalnızca kurulu ajanda.
- **Test:** `node --check` ✓; sahte API ile iki durum çekildi: ajan yok → not görünür, ipucu gizli; ajan var → tersi ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 40. Sabah özeti yeniden düzenlendi (belge)
- "Uygulama · Akış" maddesi 20 turda tek bir uzun satıra dönüşmüştü; özet konu başlıklarına ayrıldı (uygulama: hata/gizlilik, ilk açılış, ada ve panel, Ayarlar; site: diller, ilk izlenim, gerçekçilik, erişilebilirlik). İçerik aynı, U19 eklendi.
- Test durumu satırı gerçeğe göre düzeltildi: "hepsi şu an geçiyor" yerine her testin en son ne zaman geçtiği (`test:interrupt` U16'da; Durdur akışıyla ilgili dosyalar o commit'ten beri değişmedi, `git log 343e356..HEAD` boş).
- 37. turun yeni davranış eklediği (SSS cevaplarını adaya bağlama) özette açıkça belirtildi.

### U30. Whisper kurulu değilse tanıtım "Ses tanıma aranıyor…" diye sonsuza dek bekliyordu (UX)
- **Sorun:** "Benimle konuş" adımındaki satır iki durumu ayırmıyordu: arama sürerken (`scanning`) de, arama bitip Whisper bulunamayınca da "Ses tanıma aranıyor…" yazıyordu. Whisper'ı olmayan kullanıcı (çoğu yeni kullanıcı) boşuna bekliyor, mikrofona basınca ancak hata görüyordu. (U29'un ses tarafındaki karşılığı.)
- **Düzeltme:** Üç durum: aranıyor / "Yerel ses tanıma: MLX · …" / bulunamadı → sarı not: "Bu Mac'te yerel ses tanıma (Whisper) bulunamadı; yazarak kullanabilirsin. Kurulum: Ayarlar › Toplantı & transkript."
- **Test:** `node --check` ✓; sahte API ile iki durum çekildi (Whisper yok → sarı not; var → model adı) ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 41. Site, ses özellikleri için Whisper gerektiğini hiç söylemiyordu (doğruluk / pazarlama)
- **Sorun:** Site "sesin bu Mac'te yazıya dökülür", "sağ ⌥ basılı tut, konuş" diyor; ama uygulama Whisper'ı kendisi kurmuyor (`stt-discovery.js` yalnızca kurulu MLX Whisper / whisper.cpp'yi arıyor). İndirme penceresindeki gereksinimler yalnızca Apple Silicon ve kodlama ajanını sayıyordu; indiren kişi sesin kutudan çıktığı gibi çalışacağını sanıyordu (U30'un sitedeki karşılığı).
- **Düzeltme:** İndirme penceresine 9 dilde dördüncü satır: "Ses için: MLX Whisper ya da whisper.cpp (isteğe bağlı)". Yazarak kullanım için gerekmediği "isteğe bağlı" ile belli.
- **Test:** tsc + build temiz; en küçük ekranda (1280×720, Almanca en uzun) satır pencereye sığıyor, kaydırma yok ✓, görüntü; `npm run test:site` 11/11.

### U31. Whisper yokken bas-konuş, cümleyi dinleyip sonra yalın bir hata veriyordu (UX)
- **Sorun:** Whisper kurulu değilse kullanıcı sağ ⌥'yi basılı tutup cümlesini söylüyor, bırakınca "Yerel Whisper bulunamadı." uyarısı geliyordu; söylediği boşa gidiyor, uyarıda ne yapacağı yoktu. (Toplantı başlatırken aynı durumda zaten "Ayarlar" düğmesi vardı.)
- **Düzeltme:** Whisper araması bitmiş ve bulunamamışsa, tuş basılı tutulunca kayıt başlamadan ada uyarı verir: "Bas-konuş için yerel Whisper gerekli (MLX Whisper ya da whisper.cpp). Şimdilik yazarak sorabilirsin." + "Ayarlar" (Toplantı & transkript sayfası). Arama sürüyorsa eskisi gibi kaydeder; o yoldaki hata da artık `NO_WHISPER` kodu ve "Ayarlar" düğmesiyle gelir. Tanıtım penceresi kendi notunu (U30) gösterdiği için ona dokunulmadı.
- **Test:** `node --check` ✓ (main, app); `Transcriber.status()` üç durumda: arama öncesi engellemez, bulunamadı engeller, bulundu engellemez ✓; `npm run test:stt` ✓ (Whisper'lı yol). Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı. (Bu Mac'te Whisper kurulu olduğu için uyarı canlı tetiklenemedi.)

### 42. Türkçe olmayan ziyaretçi açılışta bir an Türkçe sayfa görüyordu (ilk izlenim)
- **Kontrol:** Demo varsayılanları (kısayollar, tek tuşlar, gösterme/takip/sistem sesi açık, sürüm 0.1.0) uygulamanın `store.js` varsayılanlarıyla aynı.
- **Sorun:** Sayfa statik olarak Türkçe üretiliyor, dil JS yüklenince değişiyor. Yükleme anı ölçüldü (yalnızca yeni sayfanın karelerinde, `/` yolunda): düzeltme olmadan İngilizce/Almanca/Japonca ziyaretçide ilk görünen dil Türkçe; Almanca gibi sonradan yüklenen dillerde ~200 ms Türkçe menü, ada ve pencereler, sonra ani değişim.
- **Düzeltme:** `<head>`'de küçük bir satır içi betik, LangProvider ile aynı seçimi (kayıtlı dil, yoksa tarayıcı dili, yoksa İngilizce) yapar; seçilen dil Türkçe değilse sayfa, o dilin metinleri gelene kadar gizli kalır (`visibility: hidden`). LangProvider dili uyguladığı anda gösterir; 1,5 sn güvenlik süresi; JS yoksa hiçbir şey gizlenmez. Türkçe ziyaretçide değişiklik yok.
- **Test:** tsc + build temiz. Düzeltmesiz (etiketli stash ile geri alınıp derlendi): ilk görünen dil `tr`. Düzeltmeli: de/ja/en (1440) ve zh (375) için ilk görünen dil ziyaretçinin dili, görünme ~60 ms (önce ~35 ms); tr anında ✓. `npm run test:site` 11/11.

### U32. Yeni kullanıcının menü çubuğu panelinde "null" yazıyordu (hata / ilk izlenim)
- **Sorun:** Panelde "Son sohbetler" kartı, sohbet yokken `null` olarak hesaplanıyordu; `panel.replaceChildren(...)` bunu metin olarak ekleyip mod/ajan kartının altına çıplak bir "null" yazıyordu. Uygulamayı ilk açan herkes (hiç sohbeti yokken) bunu görüyordu; mevcut ekran görüntüleri sahte geçmişle çekildiği için fark edilmemişti.
- **Düzeltme:** Panel parçaları `filter(Boolean)` ile süzülüp ekleniyor. `scripts/shot-app.js`'e "noagent" senaryosu eklendi (ajan yok, sohbet yok: yeni bir Mac); bundan sonra her çekimde bu durum da görülüyor.
- **Test:** `node --check` ✓; "noagent" paneli: "null" yok, başlıkta "Claude Code bulunamadı" ✓; normal panel değişmedi (526 px). Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 43. Metin denetimi kalıcı teste dönüştü (site, test)
- **Kontrol:** U32'deki "null" hatasının sitedeki karşılığı arandı: 9 dilde masaüstü, tüm pencereler, Ayarlar'ın 11 sayfası, panelin 6 sekmesi, Apple menüsü ve ada açıkken görünen bütün metin (title/aria-label/placeholder dahil) tarandı. "undefined/null/NaN/[object" yok; Türkçe olmayan 8 dilde Türkçe kalıntı (ğ/ş/ı/İ) yok.
- **Ekleme:** `scripts/check-text.js` ve `npm run test:site`'a 12. kontrol: "text: no null/undefined, no Turkish in the other 8 languages". Yeni bir çeviri ya da arayüz değişikliği Türkçe metin sızdırırsa ya da boş değer yazdırırsa test düşer.
- **Test:** `npm run test:site` 12/12. Ters deneme: Türkçe denetimi Türkçe sayfaya da uygulanınca ("Yardım", "Stajyer Ayarları", "İndir"…) yakalıyor, yani test gerçekten bakıyor.

### U33. Ajan kurulu değilken Ayarlar "Claude Code · Haiku" gösteriyordu (UX)
- **Kontrol:** "Yeni Mac" senaryosu (U32) Ayarlar'a da uygulandı: `scripts/shot-app.js` artık Genel / Ajanlar / Gizlilik sayfalarını ajan ve sohbet yokken de çekiyor (`app-settings-*-noagent.png`). Ajanlar sayfası ("Claude Code (kurulu değil)", hepsi "Yok") ve hazırlık kartı ("Eksik: … Claude Code") doğru; Gizlilik "0 sohbet kayıtlı" diyor.
- **Sorun:** Kenar çubuğundaki "Stajyer" satırı ve Genel → "Ajan ve model" kurulu olmayan ajan için de "Claude Code · Haiku" yazıyordu; her şey hazırmış gibi görünüyordu.
- **Düzeltme:** Seçili ajan kurulu değilse ikisi de "Claude Code bulunamadı" der; kuruluysa eskisi gibi "Claude Code · Haiku".
- **Test:** `node --check` ✓; iki durum çekildi (yeni Mac: "bulunamadı"; normal: "Claude Code · Haiku") ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 44. Site verisini engelleyen tarayıcılarda site hiç açılmıyordu (kritik hata)
- **Sorun:** `localStorage` / `sessionStorage`, tarayıcı site verisini engellediğinde (Firefox'ta "tüm çerezleri engelle", Brave/kurumsal politikalar) erişimde `SecurityError` fırlatır. Dil seçimi ve tur kaydı bunlara korumasız erişiyordu; React ağacı çöküyor, ziyaretçi yalnızca "This page couldn't load · Reload / Back" görüyordu (masaüstünde ölçüldü: ada yok, 1 yakalanmamış hata).
- **Düzeltme:** `web/lib/storage.ts`: hiç hata fırlatmayan `readStore` / `writeStore`; dil (i18n) ve tur kaydı (Desktop) bunları kullanıyor. Depolama yoksa tercih kaydedilmez, site normal çalışır. (`<head>`'deki dil betiği zaten try/catch içindeydi.)
- **Test:** tsc + build temiz; depolama engelli simülasyonu (erişimde hata fırlatan preload): masaüstünde ada ve tur var, 0 hata; telefonda sayfa açık, 0 hata ✓. Kalıcı kontrol: `scripts/check-nostorage.js` → `npm run test:site` 13. kontrol. `npm run test:site` 12/12 (ekleme öncesi) + yeni kontrol ✓.

### U34. Bozuk bir ayar ya da geçmiş dosyası uygulamayı açılışta/kapanışta çökertiyordu (kritik hata)
- **Sorun:** Store, `settings.json` / `history.json` için yalnızca JSON okuma hatasını yakalıyordu. Geçerli ama beklenmeyen içerikle (yarım yazım, elle düzenleme, eski sürüm) denendi: `settings.json` = `null` → açılışta çökme; `history.json` = `null`, `{}` ya da içinde `null` olan dizi → çökme; `transcript` alanı olmayan bir sohbet → kapanışta (`flush`) ve toplantı başlatınca çökme.
- **Düzeltme:** `readJson` beklenen tipi denetliyor (ayarlar nesne, geçmiş dizi); okunamayan ya da tipi yanlış dosya üzerine yazılmıyor, `<ad>.corrupt-<zaman>` olarak kenara alınıyor (veri kaybolmuyor) ve uygulama varsayılanlarla açılıyor. Geçmişte sohbet olmayan kayıtlar ayıklanıyor, eksik `transcript` boş diziyle tamamlanıyor; `flush` da eksik alana dayanıklı.
- **Test:** `node --check` ✓; 6 bozuk dosya durumu (bozuk JSON, `null`, yanlış tip, bozuk kayıtlar, boş, yok) Store ile denendi: hepsi açılıyor, kapanıyor (`flush`), bozuk dosya yedekleniyor ✓. Gerçek verinin kopyası: 36 sohbet, 6 mod sorunsuz. Paketlendi, yeniden başlatıldı; gerçek dosyalar kenara alınmadı (0 `.corrupt`), günlükte hata yok, port kapalı.

### 45. "Stajyer hakkında" kutusu büyütülebiliyordu (gerçekçilik)
- **Kontrol:** `npm run test:site` 13 kontrolün hepsi birlikte geçti (44'te eklenen dahil). "Bu demoyu sıfırla" rehber adımı sürerken bile temiz: pencereler kapanıyor, ada ve işaretçi sıfırlanıyor, "Demo reset" bildirimi.
- **Sorun:** Apple menüsünden açılan "Hakkında" kutusunda üç trafik ışığı da renkli ve çalışıyordu; yeşile basınca 300×260'lık kutu tüm ekranı kaplıyordu. macOS'ta "Hakkında" panellerinde küçült ve büyüt devre dışıdır (gri).
- **Düzeltme:** Pencereye `fixed` seçeneği; "Hakkında" kutusunda sarı/yeşil gri ve devre dışı. Diğer pencereler değişmedi.
- **Test:** tsc + build temiz; yeşile tıklama sonrası kutu aynı boyutta (300×260), düğmeler `false,true,true`; Ayarlar penceresinde üçü de etkin ✓; görüntü; `npm run test:site` 13/13.

### U35. Ajanda oturum açık değilse ada ham CLI hatası gösteriyordu (UX)
- **Kontrol:** Kaydetme sırasında disk/izin hatası: genel `uncaughtException` işleyicisi günlüğe yazıp uygulamayı ayakta tutuyor. Ana süreçte yakalanmamış promise reddi de çökertmiyor (Electron yalnızca uyarıyor; denendi).
- **Sorun:** Claude Code'a ya da Codex'e giriş yapılmamışsa (yeni kurulum, süresi dolmuş oturum) adada yalnızca CLI'nin ham satırı görünüyordu: "Invalid API key · Please run /login", "Not logged in"… Kullanıcı bunun ne demek olduğunu ve nereye "/login" yazacağını bilmiyor. Metinler, kullanıcının oturumuna dokunmadan CLI dosyalarından çıkarıldı.
- **Düzeltme:** Oturum hataları (`/login`, "not logged in/signed in", `codex login`, "invalid api key", 401, "unauthorized", süresi dolmuş OAuth) Türkçe ve yapılacak işi söyleyen bir mesaja çevriliyor: "Claude Code oturumu açık değil. Terminal'de `claude` yazıp `/login` ile giriş yap, sonra soruyu tekrar gönder." (Codex: `codex login`; ACP ajanları: kendi uygulamalarında giriş). Ham satır parantez içinde altta kalıyor. Diğer hatalar (hız sınırı, 500…) değişmedi; ağ/oturum sonrası yeniden başlatma kuralı aynı şekilde çalışıyor.
- **Test:** `node --check` ✓; dönüştürücü 5 örnekle denendi (Claude/Codex/ACP oturum hataları çevriliyor, hız sınırı ve 500 aynı kalıyor) ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı. (Kullanıcının oturumu kapatılmadığı için canlı tetiklenmedi.)

### 46. İndirme penceresinin küçük yazıları okunabilirlik sınırının altındaydı (erişilebilirlik)
- **Kontrol:** Sonradan yüklenen dil dosyası gelmezse (Almanca parçası engellendi): gizleme hemen kalkıyor, sayfa İngilizceye düşüyor, hata yok ✓.
- **Sorun:** Kontrast ölçümü (WCAG): indirme penceresindeki gereksinimler (12,5 px) ve alt başlık beyaz zeminde 3,94:1, küçük metin için AA eşiği 4,5:1'in altında. Aynı renk (`--muted`, #7b8090) Tablolar penceresinin yan menüsünde, grafik başlığında, SSS oklarında ve "Hakkında" kutusunda da kullanılıyor (hepsi açık zemin).
- **Düzeltme:** `--muted` #6b7080: beyaz zeminde 4,94:1; görünüm aynı tonda, biraz daha koyu.
- **Test:** build temiz; taze önbellekle ölçüm: `.dl-facts` ve `.dl-sub` 4,94:1 ✓; `npm run test:site` 13/13. (Adanın alt satırındaki ⌘⏎ / esc ipuçları 3,95:1 ikincil yardımcı metin olarak bırakıldı.)

### U36. Ayarlar'ın bölüm başlıkları ve panelin küçük yazıları zor okunuyordu (erişilebilirlik)
- **Sorun:** Koyu arayüzde kontrast ölçüldü (stub'lı Ayarlar + panel, her metin öğesi): kenar çubuğu bölüm başlıkları ("Temel", "Yapay zekâ"…, 11 px) 2,8:1; paneldeki "Son sohbetler" ve süreler ("4 dk") 2,9:1. Küçük metin için AA eşiği 4,5:1.
- **Düzeltme:** Üçüncül metin: Ayarlar %32 → %50, panel %35 → %56 beyaz. Hiyerarşi bozulmasın diye ikincil metin de bir adım yukarı (Ayarlar %52 → %60, panel %55 → %64).
- **Test:** Yeniden ölçüm: bölüm başlıkları ve panel metinleri ≥4,5:1 ✓ (mavi zemin üstündeki seçili satır/düğme 3,65 macOS'un kendi vurgu davranışı, bırakıldı). Ekran görüntüsünde başlık › açıklama › bölüm başlığı ayrımı korunuyor. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 47. Sitenin koyu yüzeylerinde de kontrast denetimi; ada alt satırı ve Ayarlar başlıkları düzeldi (erişilebilirlik)
- **Sorun:** Kontrast ölçümü sitenin koyu yüzeylerine yayıldı (masaüstü + demo şeridi, ada, Stajyer paneli, Ayarlar). Masaüstü, şerit ve panel temiz. Takılanlar: adanın alt satırı (⌘⏎ / esc ipuçları ve "On this page Stajyer is a rule-based demo", 11,5 px) 3,95:1; Ayarlar kenar çubuğu bölüm başlıkları ("Basics"…, 11 px) 3,52:1 (U36'nın sitedeki karşılığı).
- **Düzeltme:** Ada alt satırı %42 → %56, Ayarlar bölüm başlıkları %40 → %52 beyaz.
- **Test:** build temiz; dört yüzeyde de "all pass". Kalıcı: `scripts/check-contrast.js` → `npm run test:site` 14. kontrol (düzeltmeden önce aynı ölçüm 3,95 ve 3,52'yi yakalıyordu). `npm run test:site` 14/14.

### U37. Adadaki üçüncül metin (boş durumlar, döküm etiketleri, ipuçları) okunabilirlik sınırının altındaydı (erişilebilirlik)
- **Sorun:** Ortak `--text-tertiary` (%42 beyaz) adanın zemininde 4,00:1. Bu renk adada boş durum mesajlarında, toplantı dökümündeki konuşmacı/saat etiketlerinde, mod çipinde, menü başlıklarında ve tanıtımın ipuçlarında kullanılıyor (20 yer). Sitede 47. turda düzeltilen ada alt satırının uygulamadaki karşılığı.
- **Düzeltme:** `--text-tertiary` %48: ada zemininde 4,79:1, dinleme (mavi) zemininde 4,73:1; ikincil metin (%64) ile arada fark korunuyor.
- **Test:** Hesap: %42 → 4,00, %48 → 4,79 (normal) / 4,73 (dinleme). Tanıtımın 6 adımında her metin ≥4,5:1 ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 48. Ana "Download for macOS" düğmesi ve birkaç küçük yazı AA kontrastının altındaydı (erişilebilirlik / pazarlama)
- **Sorun:** Kontrast ölçümü pencerelere ve telefon sayfasına yayıldı. Gerçek düşükler: **mavi gradyan düğmelerde beyaz yazı** (ana "Download for macOS", Tablolar'daki "Share"; gradyan #5b8efb→#2f6bf5): üstte 3,1, ortada 3,8:1 (14,5 px yazı için 4,5 gerekir). Ayrıca "Open source · macOS" hapı ve Tablolar'daki seçili satır (açık mavi zeminde mavi yazı) 4,16; toplantı dökümündeki saatler 3,82; toplantı notlarındaki küçük başlıklar ("You could say") 4,32. (Ölçüm aracı gradyan zemini görmediği için düğmeler önce yanıltıcı 1,0 çıktı; gradyan uçları ayrıca hesaplandı.)
- **Düzeltme:** `--grad` #3570ee→#2563e6 (ortada 4,84, en açık uçta 4,46; aynı mavi ton). Açık mavi zemin üstündeki mavi yazı #2560e0 (4,94); döküm saatleri %40 → %55, not başlıkları %45 → %58 beyaz.
- **Test:** build temiz; yeniden ölçüm: Toplantı "all pass", hap ve seçili satır geçiyor; düğme görüntüsü (hâlâ canlı mavi). `npm run test:site` 14/14.

### U38. Uygulamanın mavi birincil düğmeleri de AA kontrastının altındaydı (erişilebilirlik)
- **Sorun:** Sitedeki 48. turun karşılığı: uygulama da aynı gradyanı kullanıyordu (`--grad-primary` #5b8efb→#2f6bf5); tanıtımın "Başlayalım / Devam / Bitir", "İzin ver" ve adadaki birincil düğmelerde beyaz yazı 3,1–3,8:1.
- **Düzeltme:** `--grad-primary` #3570ee→#2563e6, sitedekiyle aynı (yazının ortasında 4,84:1). Site ve uygulama artık aynı mavi. Ayarlar'daki macOS sistem mavisine (#0a84ff) dokunulmadı.
- **Test:** Tanıtımda hesaplanan arka plan yeni gradyan ✓, "İzin ver" düğmesi görüntüsü ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 49. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- Kontrast: kalan açık mavi kullanımları tarandı; yazı taşıyanların hepsi ≥4,5:1 (menü vurgusu ve seçili panel çipi #2f6bf5 üstünde beyaz 4,62); `--blue-400` yalnızca yazısız noktalar/çerçeveler.
- Boyut: ilk yükleme 11 JS + 1 CSS, 254 KB gzip (HTML 7 KB); 21. turdaki ~248 KB JS seviyesinde, bu gecenin eklemeleri gerileme yaratmamış.

### U39. Paketlenmiş uygulama macOS'a "Stajyer 45.6.1" olarak görünüyordu (dağıtım)
- **Kontrol:** Boşta işlemci 0 (3 örnek, 12 sn); bellek ~690 MB, bunun 237 MB'ı ilk soruyu hızlandırmak için önceden açılan Claude Code süreci.
- **Sorun:** Kabuk Electron.app kopyalanarak üretiliyor ve `Info.plist`'teki sürüm (CFBundleShortVersionString / CFBundleVersion) Electron'unki kalıyordu: Finder'da "Bilgi Al", macOS izin pencereleri ve sistem listelerinde "45.6.1". (Uygulama içindeki "Hakkında" doğru: 0.1.0.)
- **Düzeltme:** `scripts/package-mac.sh` sürümü `package.json`'dan okuyup `Info.plist`'e ve kabuğun `package.json`'ına yazıyor.
- **Test:** `bash -n` ✓; kurulum adımı çıkarılmış bir deneme kopyasıyla `dist/` içinde kabuk üretildi: CFBundleShortVersionString/CFBundleVersion 0.1.0, imza geçerli ✓. **Kurulu kabuk yeniden üretilmedi**: imza değişince macOS ekran/mikrofon/giriş izleme izinlerini sıfırlar; bu karar sende ("Sana sorulacaklar").

### 50. 404 sayfası Türkçe olmayan ziyaretçiye 1,5 sn boş görünüyordu (42. turun yan etkisi, düzeltildi)
- **Sorun:** 42. turda eklenen "dil yüklenene kadar sayfayı gizle" betiği ortak sayfa düzeninde olduğu için 404 sayfasında da çalışıyordu. 404 sayfasında gizlemeyi kaldıracak dil sağlayıcısı yok; dili Türkçe olmayan ziyaretçi, yanlış yazılmış/eski bir paylaşım bağlantısıyla geldiğinde 1,5 sn'lik güvenlik süresi dolana kadar boş bir sayfa görüyordu (1,2 sn'deki ekran görüntüsü bomboştu). Kontrast denetimi gizli öğeleri atladığı için "all pass" demişti; yakalayan ekran görüntüsü oldu. (Yerel `python http.server` bilinmeyen adreslerde kendi "Error response" sayfasını döndürdüğü için ölçüm `/404.html` üzerinden yapıldı; gerçek barındırıcılar `404.html`'i kullanır.)
- **Düzeltme:** Betik yalnızca ana sayfada (`/` ya da `/index.html`) çalışıyor.
- **Test:** build temiz; Almanca kayıtlı ziyaretçi: 404 sayfası 300 ms'de görünür, başlık yerinde ✓; ana sayfa yine doğrudan Almanca açılıyor (69 ms) ✓. Kalıcı: `scripts/check-404.js` → `npm run test:site` 15. kontrol. `npm run test:site` 15/15.

### U40. Aynı kısayol iki işe atanınca biri sessizce kayboluyordu (UX)
- **Kontrol (gece boyunca yapılan uygulama değişikliklerinin yan etkileri, 50. turdaki dersten sonra):** `test:bridge` ✓, `test:stt` ✓; günlükte yeni hata yok, `.corrupt` dosyası oluşmamış (U34), test oturumu kalıntısı yok. `test:interrupt` yalnızca `claude.js`'i kullanıyor ve o dosya U16'dan beri değişmedi.
- **Sorun:** Kısayollar'da "Göster / gizle"ye "Ekrana bak"ın birleşimi (ör. ⌘⏎) verilebiliyordu. İkinci kayıt `globalShortcut.register` ile başarısız oluyor, uyarı ("Kısayol kaydedilemedi") Ayarlar'da değil adada çıkıyor ve kısayollardan biri çalışmıyordu.
- **Düzeltme:** Kaydedici diğer kısayolun birleşimini kaydetmiyor; düğmede turuncu "“Ekrana bak” bunu kullanıyor" yazar, 1,6 sn sonra "Kısayola basın…"ya döner, kayıt sürer.
- **Test:** `node --check` ✓; sahte API'li Ayarlar: Göster/gizle'ye ⌘⏎ → uyarı, ayar `Alt+Space` olarak kaldı ✓; ardından ⌥K → `Alt+K` kaydedildi ✓; görüntü. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 51. Sitedeki demo Ayarlar'da da aynı kısayol iki işe atanabiliyordu (UX)
- **Sorun:** U40'ın sitedeki karşılığı: demo Ayarlar → Kısayollar'da "Show / hide"a "Look at screen"in birleşimi (⌘ ⏎) verilebiliyordu; masaüstünün klavye işleyicisi ilk eşleşmeyi çalıştırdığı için ikinci kısayol ölü kalıyordu.
- **Düzeltme:** Kaydedici diğer kısayolun birleşimini kaydetmiyor; turuncu "⚠ <diğer kısayolun adı>" gösterip 1,6 sn sonra yeniden kısayol istiyor. Ad, zaten 9 dilde çevrili kısayol adından geliyor (yeni metin yok).
- **Test:** tsc + build temiz; gerçek tuşlarla: ⌘⏎ → "⚠ Look at screen", 1,8 sn sonra "Press shortcut…"; ⌥K → "⌥ K" kaydedildi, diğeri "⌘ ⏎" kaldı ✓. `npm run test:site` 15/15.

### U41. Gizleme tuşu ve bas-konuş tuşu aynı seçilebiliyordu (UX)
- **Sorun:** Kısayollar → Tek tuş'ta gizleme ve bas-konuş için aynı tuş (ya da örtüşen tuşlar: gizleme "Control" = iki taraf, bas-konuş "Sağ Control") seçilebiliyordu. Yerel yardımcıda dokunma ≤400 ms, bas-konuş 220 ms basılı tutunca başlıyor (`stajyer-keys.swift`, `main.js`); aynı tuşta 220–400 ms'lik bir basış hem dinlemeyi başlatıp hem de bırakınca "dokunma" sayılıp adayı gizliyordu.
- **Düzeltme:** İki açılır listede diğerinin kullandığı (ya da onunla örtüşen) tuş devre dışı ve "(bas-konuş kullanıyor)" / "(gizleme kullanıyor)" diye işaretli. Eşleşme kuralı `main.js`'teki `keyMatches` ile aynı (taraf belirtilmemişse iki taraf).
- **Test:** `node --check` ✓; sahte API'li Ayarlar: gizleme=Control, bas-konuş=Sağ Option iken gizleme listesinde iki Option seçeneği, bas-konuş listesinde Sağ Control devre dışı ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 52. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- U41'in sitedeki karşılığı: demo Ayarlar'da gizleme ve bas-konuş listelerinin tek ortak seçeneği "Fn"; demo Fn tuşunu dinlemediği için işlevsel çakışma yok, değişiklik gerekmedi.
- En yaygın Mac görünümü (M2/M3 MacBook Air, Chrome'da ~1470×830) İngilizce tur: açılış, ⌘⏎ cevabı, toplantı, ajan paneli, adım takibi, gizleme kareleri düzgün. Gizleme karesindeki soluk satırlar kapanan Ayarlar penceresinin solma animasyonu (geçici).

### U42. Özel ACP ajanı eklerken hiçbir geri bildirim yoktu; hatalı satır sessizce kayboluyordu (UX)
- **Sorun:** Ajanlar → "Özel ACP ajanları" kutusunda `=` içermeyen satır (ör. "Kimi kimi-acp") sessizce atılıyor, sayfaya dönünce yok oluyordu. Kayıt sessiz olduğu için eklenen ajanın tanınıp tanınmadığı (komut bu Mac'te var mı) hiçbir yerde görünmüyordu. Kimlik yalnızca a–z0–9'dan üretildiği için "Çağrı" gibi adlar `custom--a-r-` olur; Latin harfi olmayan iki ad aynı kimliğe düşer, adı boş satır `custom-` kimliğiyle kaydedilirdi.
- **Düzeltme:** Kutunun altında canlı durum satırı: her ajan için "hazır ✓" ya da "komut bulunamadı"; anlaşılmayan satırlar için turuncu "2. satır anlaşılmadı (Ad = komut)". Kimlik: Türkçe/aksanlı harfler sadeleştirilir (Çağrı → `custom-cagri`), Latin harfi yoksa satır numarası, çakışmada `-2`; adı ya da komutu boş satır kaydedilmez. ASCII adların kimliği eskisiyle aynı (seçili özel ajan geçerli kalır).
- **Test:** `node --check` ✓; sahte API'li Ayarlar: 4 satır → kimlikler `custom-gemini`, `custom-cagri`, `custom-cagri-2`; durum satırı ve uyarı ✓; görüntü. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı; kullanıcının kayıtlı özel ajanlarına dokunulmadı.

### 53. Adaya yapıştırılan uzun soru balondan taşıyordu (UI)
- **Kontrol:** "Bu demoyu sıfırla" ziyaretçinin değiştirdiği demo ayarlarını da (ajan, gösterme…) varsayılana döndürüyor ✓.
- **Sorun:** Uzun bir soru (özellikle boşluksuz bir bağlantı içeren) yazılınca soru balonu metni sığdıramıyor, satırlar balonun sağından kesiliyordu ("möch…", ".../umbrechen/"); `border-radius: 999px` çok satırlı balonun köşelerini de kırpıyordu.
- **Düzeltme:** Soru balonu ve cevap `overflow-wrap: anywhere`; balonun köşesi 16 px (tek satırda yine hap görünümü).
- **Test:** build temiz; 1280×720 Almanca: uzun soru + bağlantı balona sarılıyor (taşma yok, 92 px), kısa soru tek satır hap (28 px) ✓; görüntü. `npm run test:site` 15/15.

### U43. Talimatlar'da bir mod tek tıkla, onaysız siliniyordu (UX)
- **Kontrol:** 53. turun uygulamadaki karşılığı gerekmedi: adanın soru/cevap balonlarında zaten `word-break: break-word`, çok satırda köşe 14 px, kod blokları yatay kaydırılıyor.
- **Sorun:** Talimatlar → bir mod → "Sil" tek tıkla, onaysız ve geri alınamaz şekilde siliyordu. Bir mod uzun, elle yazılmış bir sistem talimatı taşıyabilir; "Talimatları varsayılana döndür" yalnızca hazır modları geri getirir, kullanıcınınkileri değil.
- **Düzeltme:** İki adım: ilk tıklama düğmeyi kırmızı "Emin misin? Sil" yapar (3 sn); ikinci tıklama siler, 3 sn içinde tıklanmazsa "Sil"e döner.
- **Test:** `node --check` ✓; sahte API'li Ayarlar: 1. tıklama → "Emin misin? Sil", mod sayısı 5; 3 sn sonra "Sil", 5; iki tıklama → 4 ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 54. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- U43'ün sitedeki karşılığı gerekmiyor: demo Talimatlar'da mod silme yok (yalnızca seçim).
- İlk açılış bildirimi ("Stajyer çalışıyor · İzle / Dene") 1280×720'de 6 dilde (de, fr, pt, es, it, ja) 360 px kutuya sığıyor; düğmeler kırpılmıyor (Almanca en uzun: 116 px yükseklik).

### U44. Geçmişte bir sohbet tek tıkla siliniyordu (UX)
- **Kontrol:** Diğer geri alınamaz işlemler: "Talimatları varsayılana döndür…" zaten onay soruyor; "Stajyer'den çık" geri alınabilir.
- **Sorun:** Adanın geçmiş listesinde çöp kutusu, sohbeti açmak için tıklanan satırın üstünde duruyor ve tek tıkla, onaysız siliyordu (U43'teki mod silmenin karşılığı).
- **Düzeltme:** İki adım: ilk tıklama simgeyi kırmızı yapar, ipucu "Silmek için tekrar tıkla"; 3 sn içinde ikinci tıklama siler, yoksa eski haline döner.
- **Test:** `node --check` ✓; canlı uygulamada (geçici hata ayıklama portu) yalnızca ilk adım denendi: `armed=true`, 36/36 sohbet duruyor, 3,3 sn sonra `armed=false` ✓ (ikinci tıklama yapılmadı, hiçbir sohbet silinmedi). Uygulama portsuz yeniden açıldı; geçmiş (36 sohbet, aynı kimlikler) ve ayarlar değişmedi, günlükte hata yok.

### 55. Kontrol turu: düzeltilecek sorun bulunmadı (site)
- Statik HTML yapısı (arama motorları ve ekran okuyucular): tek `<h1>` ("Ekranını gören stajyer."), 7 `<h2>`, bir `<main>`; `<img>` yok; `aria-hidden` olmayan 3 SVG'nin hepsi `aria-hidden` kapların içinde (duvar kağıdı, işaretçi ve hayalet imleç katmanları); `target="_blank"` bağlantılarının hepsinde `noopener`.

### U45. Oturum listesinin hata metni HTML olarak basılıyordu (sağlamlık)
- **Kontrol:** Renderer'lardaki tüm `innerHTML` kullanımları tarandı. Ajan cevapları güvenli: Markdown'daki ham HTML kaçışlanıyor (`marked` html renderer'ı → `escapeHtml`), CSP `script-src 'self'` satır içi betiği engelliyor. Ayarlar/panel/tanıtım/işaretçide `innerHTML` ve `html:` yalnızca sabit metin ve simge alıyor.
- **Sorun:** Ada → oturumlar görünümünde ajan CLI'sinin hata metni (`res.error`) kaçışsız `innerHTML`'e yazılıyordu; `<…>` içeren bir yol ya da yer tutucu görüntüyü bozar, metnin bir kısmı kaybolurdu.
- **Düzeltme:** `escapeHtml(res.error)`.
- **Test:** `node --check` ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 56. Telefonda Japonca/Çince ana başlık kelimenin ortasından kırılıyordu (tipografi / ilk izlenim)
- **Sorun:** Telefon sayfasının ilk satırı olan ana başlıkta CJK metin her karakter arasında kırılabildiği için kelime bölünüyordu: Japonca "画面が見えるイン / ターン。" ("インターン" = stajyer ikiye), Çince "能看到你屏幕的实 / 习生。" ("实习生" ikiye).
- **Düzeltme:** "Nasıl çalışır" başlıklarına (h1, h2) `text-wrap: balance`: satırlar eşit uzunlukta dağılıyor, CJK başlık kelime sınırında kırılıyor; Latin dillerde de son satırda tek kelime kalmıyor.
- **Test:** build temiz; 375 px'de başlık satırları ölçüldü: ja "画面が見える / インターン。", zh "能看到你屏幕 / 的实习生。", tr "Ekranını / gören stajyer.", en "The intern that / sees your screen.", de 3 dengeli satır ✓. `npm run test:site` 15/15.

### U46. U41'in yan etkisi: tek tuş seçicileri genişleyip satır metnini ikiye bölüyordu (UI, düzeltildi)
- **Kontrol:** Adanın klavye davranışı doğru (Esc: menüyü kapatır → cevabı durdurur → görünümden çıkar; adayı gizlemez).
- **Sorun:** U41'de devre dışı seçeneklere eklenen "(bas-konuş kullanıyor)" / "(gizleme kullanıyor)" etiketleri, `<select>` en uzun seçeneğe göre genişlediği için Kısayollar → Tek tuş'taki iki açılır listeyi ~160 px'ten ~255 / 225 px'e çıkarmıştı; "Basılı tutup konuş; bırakınca ekranınla birlikte gönderilir." iki satıra düşüyordu. Ekran görüntüsüyle yakalandı.
- **Düzeltme:** Bu iki liste kapalıyken sabit 164 px; açılınca macOS menüsü uzun etiketleri yine tam gösterir.
- **Test:** `node --check` ✓; `scripts/shot-app.js` Kısayollar: iki liste eski genişlikte, açıklama tek satır ✓. Paketlendi, yeniden başlatıldı, günlükte hata yok, port kapalı.

### 57. Kontrol turu: son site değişikliklerinin yan etkisi yok (site)
- U46'daki dersten sonra yakın tarihli site değişiklikleri masaüstünde ekran görüntüsüyle kontrol edildi: 56'daki `text-wrap: balance` "Nasıl çalışır" penceresinde Almanca başlığı iki dengeli satıra bölüyor, Japonca tek satır ✓; 51'deki "⚠ <ad>" kısayol uyarısı Almanca (en uzun) 150 px düğmeye sığıyor, satır açıklaması tek satır kalıyor ✓.

### U47. Kontrol turu: son uygulama değişikliklerinin görsel yan etkisi yok (uygulama)
- U46'dan sonra yakın tarihli Ayarlar değişiklikleri ekran görüntüsüyle kontrol edildi: U43'ün ikinci adımı (kırmızı "Emin misin? Sil") "Etkin yap" ile yan yana sığıyor, karışmıyor ✓; U42'nin özel ajan durum satırı ("Gemini: komut bulunamadı") kutunun altında, kartın içinde ✓. U44 (geçmişte iki adımlı silme) U44'te canlı doğrulanmıştı.

### 58. Sağlık kontrolü ve özet güncellemesi (site + uygulama)
- `npm run test:site` 15/15, `test:bridge` ✓, `test:stt` ✓; çalışma ağacı temiz.
- Sabah özetinin başı güncellendi: tur sayıları, pazarlamadan önce senin kararını bekleyen üç madde (bağlantılar, paylaşım önizlemesi, uygulama simgesi/kabuk) ve her testin en son ne zaman geçtiği.
- Son turlarda (49, 52, 54, 55, 57, U47) yeni sorun çıkmadı; bundan sonra turlar daha seyrek.

## 2026-12-09 · Yayın: Cloudflare R2

- **İndirilebilir uygulama:** `scripts/build-dist.sh` kendi içinde çalışan bir Stajyer.app üretiyor (kod paketin içinde; önceki kurulum kabuğu kodu ~/Library'den okuyordu, başka Mac'te çalışmazdı). Yerel yardımcılar (`stajyer-keys/watch/ax`) önceden derlenip pakete konuyor; uygulama bunları kopyalıyor, swiftc yoksa da çalışıyor (`src/main/prebuilt.js`). Halka logolu simge (`assets/icon.svg`), sürüm 0.1.0, Chromium dil paketleri sitenin 9 diline indirildi, LZMA DMG: **86 MB** (`dist/release/Stajyer.dmg`). DMG'den açılıp 8 sn hatasız çalıştığı denendi.
- **İmza:** Developer ID / noter onayı yok (bu Mac'te yalnızca "Apple Development" sertifikası var); uygulama ad-hoc imzalı. İndiren kişi ilk açılışta Sistem Ayarları › Gizlilik ve Güvenlik › "Yine de Aç" demek zorunda.
- **R2 + Worker:** `stajyer-app` bucket'ına site (`web/out`, 34 dosya) ve `download/Stajyer.dmg` yüklendi (`deploy/upload.sh`). `deploy/worker.js` R2'den sunuyor: `/` → index.html, bilinmeyen adres → 404.html (404), `_next/static` bir yıl önbellek, DMG `attachment` + Range (devam ettirilebilir indirme), www → apex yönlendirme. workers.dev üzerinde denendi: sayfa 200, olmayan sayfa 404, DMG 90 240 531 bayt, Range 206.
- **Site:** "macOS için indir" artık `https://stajyer.app/download/Stajyer.dmg`.
- **Alan adı:** `cf` CLI ile stajyer.app'in Vercel'e giden A kaydı (216.198.79.1, yalnızca DNS) silindi (öncesinde tüm kayıtlar yedeklendi: /tmp/stajyer-dns-backup.json; diğer 12 alt alan kaydına dokunulmadı), ardından `wrangler deploy` stajyer.app ve www.stajyer.app'i Worker'a bağladı. Doğrulama: stajyer.app başlığı "Stajyer: ekranını gören stajyer", sunucu Cloudflare; olmayan sayfa 404; DMG indiriliyor; www → 301 stajyer.app. GitHub bağlantısı hâlâ yer tutucu.

### Yayın 2 · Apple imzası ve onayı (notarization) hazırlığı
- `asc` (App Store Connect CLI, `rundeck` profili) ile Developer ID sertifikası oluşturma denendi: Apple bunu API anahtarına kapatmış ("This operation can only be performed by the Account Holder"). Sertifikayı hesap sahibinin bir kez Xcode'dan oluşturması gerekiyor.
- Notarization kimliği hazır: aynı API anahtarıyla `notarytool` profili `stajyer` anahtarlığa kaydedildi ve Apple doğruladı (geçici .p8 dosyası silindi).
- `scripts/build-dist.sh`: anahtarlıkta "Developer ID Application" varsa uygulamayı içten dışa hardened runtime ile imzalar (`assets/entitlements.mac.plist`: JIT, mikrofon), DMG'yi imzalar, Apple'a gönderir, onayı DMG'ye zımbalar (staple) ve Gatekeeper ile doğrular. Yoksa eskisi gibi ad hoc.

### Yayın 3 · Apple onaylı DMG, SEO/GEO ve paylaşım görseli
- Developer ID Application sertifikası (G6584K8F34) web formundan alındı (Xcode ve API "yalnızca Account Holder" diye reddetti); CSR ve özel anahtar bu Mac'te üretildi.
- İlk gönderim "Invalid": Squirrel.framework içindeki `ShipIt` imzasızdı. `build-dist.sh` artık çatılardaki tüm Mach-O dosyalarını imzalıyor; onay "Accepted" değilse Apple günlüğünü basıp duruyor. İkinci gönderim kabul edildi, onay DMG'ye zımbalandı; indirilen DMG `spctl`: "Notarized Developer ID".
- Site: başlık/açıklama/anahtar kelimeler, canonical, Open Graph ve Twitter kartı (`og.jpg`, 1200×630, `assets/og.html` → `scripts/render-og.js`), apple-touch-icon, `robots.txt`, `sitemap.xml`, JSON-LD (SoftwareApplication + WebSite + FAQPage) ve yapay zekâ arama motorları için `llms.txt`. Hepsi stajyer.app'te canlı; test:site 15/15.

### Yayın 4 · GitHub, yıldız çağrısı ve D1 analitiği
- Kaynak kod herkese açık: github.com/ibraschwan/stajyer (MIT). Aynı adlı eski depo (ajan orkestrasyonu, Mart 2026) silinmedi, `stajyer-orchestrator` adıyla duruyor. README İngilizce + Türkçe, yıldız çağrısı en üstte; eski Türkçe teknik README `docs/DEVELOPMENT.tr.md`.
- Sitede yıldız: menü çubuğunda "★ Yıldızla", İndir penceresinde ve Nasıl çalışır'da İndir'in altında "GitHub'da yıldız ver" düğmesi (9 dil). Yıldız sayısı 10'u geçince görünür; worker `/api/stars` GitHub'dan 10 dakikada bir alır.
- Analitik: Cloudflare D1 `stajyer-analytics`. Çerez yok, IP saklanmaz; ziyaretçi, günlük değişen tuzlu bir özetle sayılır. Sayfa görüntüleme ve DMG indirmeleri worker'da, İndir/Yıldız tıklamaları `/api/e` ile kaydedilir; botlar ve önizleme istekleri (WhatsApp, Telegram vb.) sayılmaz. Okumak için: `bash scripts/stats.sh [gün]`. Gruplara atılan linke `?ref=grupadi` eklenirse kaynak olarak görünür.
- test:site 15/15 (ilk çalıştırmada bir test bir kez düştü, iki tekrarda geçti).
