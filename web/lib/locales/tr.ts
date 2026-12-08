// Turkish: the source language. Every other locale is typed against this file.

export const tr = {
  locale: 'tr-TR',
  short: 'TR',
  meta: { title: 'Stajyer: ekranını gören stajyer' },

  titles: { sheets: 'Tablolar — Q1 Bütçesi', meeting: 'Toplantı — Ürün planlama', about: 'Nasıl çalışır', download: 'Stajyer’i indir', settings: 'Stajyer Ayarları', info: '' },
  appName: { finder: 'Finder', sheets: 'Tablolar', meeting: 'Toplantı', stajyer: 'Stajyer' },

  menu: {
    file: 'Dosya', edit: 'Düzen', view: 'Görüntü', go: 'Git', window: 'Pencere', help: 'Yardım',
    newWindow: 'Yeni pencere', closeWindow: 'Pencereyi kapat',
    undo: 'Geri al', cut: 'Kes', copy: 'Kopyala', paste: 'Yapıştır', selectAll: 'Tümünü seç',
    fullscreen: 'Tam ekrana geç', exitFullscreen: 'Tam ekrandan çık', hideDock: 'Dock’u gizle', showDock: 'Dock’u göster',
    minimize: 'Küçült', zoom: 'Büyüt', bringAll: 'Tümünü öne getir', noWindows: 'Açık pencere yok',
    askStajyer: 'Stajyer’e sor', helpSearch: 'Ara',
    about: 'Stajyer hakkında', settings: 'Stajyer Ayarları…', download: 'Stajyer’i indir', watch: 'Demoyu izle',
    language: 'Dil', reset: 'Bu demoyu sıfırla', github: 'GitHub’da aç',
  },

  island: {
    ask: 'Stajyer’e sor', step: 'Adım', placeholder: 'Bir şey sor… (ör. Tabloya grafik nasıl eklerim?)',
    look: 'Ekrana bak', lookKey: 'ekrana bak', close: 'kapat', demo: 'Bu sayfadaki Stajyer, kurallarla cevap veren bir demo',
    listening: 'Dinliyorum…', send: 'Gönder',
  },

  notif: {
    title: 'Stajyer çalışıyor', body: 'Bu Mac canlı bir demo. Adaya bir şey sor; gösterdiği yere tıkla.', watch: 'İzle', try: 'Dene', close: 'Kapat',
    endTitle: 'Sıra sende', endBody: 'Adaya bir şey sor ya da gösterdiği yere tıkla. Her şey gerçekten çalışıyor.', again: 'Tekrar izle',
  },
  toast: { all: 'Tüm adımlar tamam ✓', one: 'Tamam ✓', reset: 'Demo sıfırlandı' },
  pointerFirst: 'Önce',

  dock: { stajyer: 'Stajyer', sheets: 'Tablolar', meeting: 'Toplantı', settings: 'Ayarlar', about: 'Nasıl çalışır', download: 'İndir', github: 'GitHub' },
  icons: { download: 'Stajyer’i indir', github: 'GitHub', about: 'Nasıl çalışır', settings: 'Stajyer Ayarları' },

  sheets: {
    insert: 'Ekle', format: 'Biçim', sort: 'Sırala', filter: 'Filtre', share: 'Paylaş',
    table: 'Tablo', chart: 'Grafik', text: 'Metin kutusu', shape: 'Şekil',
    tabs: ['Q1 Bütçesi', 'Q2 Plan', 'Ekip', 'Satış'],
    head: ['Kalem', 'Ocak', 'Şubat', 'Mart'],
    rows: [
      ['Bulut', '42.100', '44.800', '47.300'],
      ['Maaşlar', '310.000', '310.000', '325.000'],
      ['Pazarlama', '58.000', '61.500', '72.000'],
      ['Ofis', '24.000', '24.000', '24.000'],
    ],
    total: ['Toplam', '434.100', '440.300', '468.300'],
    chartTitle: 'Toplam gider', months: ['Oca', 'Şub', 'Mar'],
  },

  meeting: {
    title: 'Ürün planlama', live: 'Dinleniyor', me: 'Ben', them: 'Karşı taraf', notes: 'Stajyer notları',
    lines: [
      ['14:03', 'them', 'Lansmanı mart sonuna çekebilir miyiz? Satış ekibi ilk çeyrekte görmek istiyor.'],
      ['14:04', 'me', 'Test süresini iki haftaya indirirsek olur, ama ödeme ekranı riskli.'],
      ['14:05', 'them', 'Ödeme kısmını Elif’e verelim. Pazarlamaya 72 bin ayırmıştık, o değişmiyor.'],
      ['14:05', 'them', 'Sen ne dersin, 28 Mart olur mu?'],
    ] as [string, 'me' | 'them', string][],
    n: [
      ['Konular', 'Lansman tarihi · Ödeme ekranı riski · Pazarlama bütçesi'],
      ['Kararlar', 'Lansman hedefi 28 Mart, test süresi iki hafta.'],
      ['Veriler', '72.000 pazarlama bütçesi · 2 hafta test'],
      ['Aksiyonlar', '☐ Ödeme ekranı testleri · Elif · 14 Mart'],
    ],
    sayTitle: 'Söyleyebileceğin',
    say: '“Elif’in takvimi uyarsa 28 Mart’ı hedefleyelim; ödeme testlerini öne alalım.”',
  },

  download: {
    sub: 'Ekranını gören stajyer. Açık kaynak, ücretsiz.', btn: 'macOS için indir', source: 'Kaynak kod',
    facts: ['Apple Silicon Mac', 'Claude Code, Codex, Antigravity ya da OpenCode kurulu olmalı', 'İlk açılışta bir dakikalık tanıtım'],
  },

  aboutBox: { version: 'Sürüm 0.1.0 (demo)', line: 'Ekranını gören stajyer.', license: 'Açık kaynak · MIT', site: 'stajyer.app' },

  about: {
    pill: 'Açık kaynak · macOS',
    h1: 'Ekranını gören stajyer.',
    lead: 'Toplantını dinler, projeni bilir, gereken düğmeyi gösterir. Mac’indeki Claude Code, Codex ya da Antigravity ile çalışır, API anahtarı istemez.',
    movesTitle: 'Üç hareket yeter',
    moves: [
      [['⌘', '⏎'], '**Ekrana bak.** Ne gördüğüne bakar, o an en işe yarar şeyi söyler; gerekirse yerini gösterir.'],
      [['sağ ⌥'], '**Konuş.** Basılı tut, sorunu söyle, bırak. Sesin bu Mac’te yazıya dökülür.'],
      [['control'], '**Gizle.** Bir dokunuşla kaybolur, bir dokunuşla döner.'],
    ] as [string[], string][],
    sections: [
      ['gosterme', 'Tahmin etmez, gösterir', 'Yapay zekâ ekranda bir yeri kabaca söyler. Stajyer o noktanın çevresindeki gerçek düğmeyi macOS’un Erişilebilirlik ağacından bulur ve imleci tam üstüne koyar. Sen tıkladığında bunu da kendisi anlar: onay koyar, sıradaki adıma geçer. Bu kısımda yapay zekâ yok, ölçüm var.'],
      ['toplanti', 'Toplantıda yanında', 'Konuşulanı Whisper ile bu Mac’te yazıya döker; Teams, Zoom ve Meet sesini bilgisayardan ayrıca alır. Konuları gruplar, rakamları ve kararları toplar. Sana soru sorulunca söyleyeceğin cümleyi verir.'],
      ['ajanlar', 'Beynini sen seç', 'Claude Code, Codex, Antigravity, OpenCode ya da ACP konuşan herhangi bir ajan. Zaten ödediğin aboneliği kullanır. Önceki bir Claude Code ya da Codex oturumuna bağlanabilirsin: o oturumda konuşulan her şeyi bilerek cevap verir, gerekirse projenin koduna bakar.'],
      ['takip', 'Ne yaptığını bilir', 'Hangi uygulamaya geçtin, hangi sayfadasın, hangi düğmeye bastın ve sonucunda ne değişti: bunları ekran görüntüsünden yorumlamaz, macOS’tan okur. “Beğendim mi?” sorusunun cevabı tahmin değil, ölçümdür.'],
    ] as [string, string, string][],
    tryHere: ' Bu sayfadaki Tablolar penceresinde dene.',
    privacyTitle: 'Senin Mac’inde kalır',
    privacy: [
      '**API anahtarı yok.** Kurulu ajanının girişini kullanır; arada bize ait sunucu yok.',
      '**Ses bu Mac’te.** Konuşmalar yerelde yazıya dökülür; ses dosyası hiçbir yere gitmez.',
      '**Ekran yalnızca sorunca.** Görüntü sen sorduğunda alınır, yalnızca senin ajanına gider.',
      '**Yazdıkların kaydedilmez.** Etkinlik takibi bellekte durur, 15 dakika sonra unutulur.',
    ],
    faqTitle: 'Sık sorulanlar',
    faq: [
      ['Ücretli mi?', 'Stajyer ücretsiz ve açık kaynak. Cevapları senin ajanın ürettiği için o ajanın kendi ücreti geçerli.'],
      ['Hangi izinleri istiyor?', 'Ekran kaydı, mikrofon, giriş izleme ve erişilebilirlik. Hiçbiri olmadan da yazarak kullanabilirsin.'],
      ['Windows var mı?', 'Şimdilik yalnızca macOS; gösterme ve takip macOS’un Erişilebilirlik altyapısına dayanıyor.'],
      ['Neden “Stajyer”?', 'Çünkü işi senin yerine yapmaz. Yanında oturur, takıldığın yeri gösterir. Gerisi sende.'],
    ],
  },

  // ---- menu bar panel (the Stajyer status item)
  panel: {
    ready: 'Hazır', hidden: 'Gizli', tabs: { ask: 'Sor', meeting: 'Toplantı', pointing: 'Gösterme', tracking: 'Takip', agent: 'Ajan', keys: 'Kısayollar' },
    lookNow: 'Ekrana bak ve yardım et', openIsland: 'Adayı aç', meetingOff: 'Toplantı dinlenmiyor', meetingOn: 'Toplantı dinleniyor',
    meetingHint: 'Konuşulanı bu Mac’te yazıya döker. Teams, Zoom ve Meet sesini de alır.', openNotes: 'Notları aç',
    pointingOn: 'Gösterme açık', pointingOff: 'Gösterme kapalı', pointingHint: 'Bir yeri anlatırken imleci gerçek düğmenin üstüne koyar.',
    trackingOn: 'Adım takibi açık', trackingOff: 'Adım takibi kapalı', trackingEmpty: 'Henüz bir şey yapmadın. Bir pencere aç ya da bir düğmeye bas.',
    agentHint: 'Stajyer senin ajanınla düşünür; API anahtarı gerekmez.', model: 'Model',
    settings: 'Ayarlar', hide: 'Gizle', show: 'Göster',
  },
  keys: { look: 'Ekrana bak', ptt: 'Basılı tut, konuş', hide: 'Dokun, gizle', toggle: 'Göster / gizle', rightOpt: 'sağ ⌥' },

  // ---- activity log (deterministic tracking, shown in the panel and in Settings)
  act: {
    opened: (a: string) => `${a} açıldı`,
    focused: (a: string) => `${a} öne geldi`,
    closed: (a: string) => `${a} kapandı`,
    clicked: (l: string, a: string) => `“${l}” tıklandı · ${a}`,
    asked: (q: string) => (q ? `Soruldu: “${q}”` : 'Ekrana bakıldı (⌘⏎)'),
    step: (l: string) => `Adım tamam: ${l} ✓`,
    hidden: 'Ada gizlendi', shown: 'Ada geri geldi', desktop: 'Masaüstü', menubar: 'Menü çubuğu',
  },

  // ---- Settings window
  set: {
    search: 'Ara', noResults: 'Sonuç yok',
    card: { name: 'Stajyer', sub: (agent: string, model: string) => `${agent} · ${model}` },
    groups: { basics: 'Temel', ai: 'Yapay zekâ', help: 'Yardım', system: 'Sistem' },
    pages: {
      general: ['Genel', 'Dil, çalışma klasörü ve ajanın neye dokunabileceği.'],
      shortcuts: ['Kısayollar', 'Üç hareket: bak, konuş, gizle. Kısayola tıkla, yenisine bas.'],
      agents: ['Ajanlar ve modeller', 'Stajyer kendi modelini getirmez; Mac’indeki kodlama ajanıyla düşünür.'],
      instructions: ['Talimatlar', 'Her profil bir sistem talimatıdır. Toplantıda başka, kod yazarken başka davranır.'],
      screen: ['Ekran bağlamı', 'Sorunla birlikte ajanına ne gideceği.'],
      pointing: ['Gösterme', 'Bir yeri anlatırken imleci gerçek düğmenin üstüne koyar.'],
      tracking: ['Adım takibi', 'Ne yaptığını macOS’tan okur: uygulama, sayfa, tıklanan düğme. Tahmin değil, ölçüm.'],
      meeting: ['Toplantı ve ses', 'Konuşulanı bu Mac’te Whisper ile yazıya döker.'],
      permissions: ['İzinler', 'Hiçbiri zorunlu değil; her biri bir özelliği açar.'],
      privacy: ['Gizlilik', 'Neyin nerede kaldığı.'],
      about: ['Hakkında', ''],
    } as Record<string, [string, string]>,
    on: 'Açık', off: 'Kapalı',
    rows: {
      language: ['Dil', 'Arayüzün dili. Cevaplar sorduğun dilde gelir.'],
      cwd: ['Çalışma klasörü', 'Ajan bu klasörde çalışır; kod sorularında buraya bakar.'],
      tools: ['Ajan araç kullanabilsin', 'Dosya okuma, komut çalıştırma. Kapalıyken yalnızca konuşur.'],
      look: ['Ekrana bak ve yardım et', 'Ekran görüntüsü alır, ne gördüğünü söyler.'],
      toggle: ['Göster / gizle', 'Adayı aç ya da kapat.'],
      ptt: ['Bas-konuş tuşu', 'Basılı tut, konuş, bırak.'],
      hideKey: ['Tek tuşla gizle', 'Tuşa tek başına dokununca ada kaybolur, tekrar dokununca döner.'],
      tapMode: ['Gizleme dokunuşu', 'Yanlışlıkla gizlenmesin istersen çift dokunuş.'],
      tapOpts: ['Tek', 'Çift'],
      keyNames: { 'right-option': 'Sağ Option', 'right-command': 'Sağ Command', control: 'Control', fn: 'Fn', off: 'Kapalı' } as Record<string, string>,
      record: 'Kısayolu bas…',
      agent: 'Ajan', model: ['Model', 'Ajanın sunduğu modeller.'], effort: ['Düşünme eforu', 'Yüksek efor daha yavaş ama daha dikkatli.'],
      effortOpts: ['Varsayılan', 'Düşük', 'Orta', 'Yüksek'],
      resume: ['Önceki oturuma bağlan', 'Bir Claude Code ya da Codex oturumu seç; o konuşmayı bilerek cevap verir.'],
      sessions: [['stajyer · pointer düzeltmeleri', '2 sa önce'], ['bütçe-raporu · Q1 tabloları', 'dün'], ['site · Next.js geçişi', '3 gün önce']] as [string, string][],
      newSession: 'Yeni oturum', defaultModel: 'Varsayılan',
      installed: 'Kurulu', notInstalled: 'Bulunamadı', active: 'Etkin', anyAcp: 'Başka bir ACP ajanı',
      profiles: 'Profiller', prompt: 'Sistem talimatı',
      promptMode: ['Talimat nasıl uygulansın', 'Ajanın kendi talimatının yerine mi, sonuna mı.'],
      promptModeOpts: ['Yerine', 'Sonuna ekle'],
      shot: ['Soruyla ekran görüntüsü gönder', 'Yalnızca sen sorduğunda, yalnızca senin ajanına.'],
      transcript: ['Toplantı dökümünü ekle', 'Son konuşulanlar da soruyla birlikte gider.'],
      pointing: ['Gösterme', 'Kapalıyken yalnızca yazıyla anlatır.'],
      snap: ['Gerçek düğmeye yapış', 'Erişilebilirlik ağacından en yakın düğmeyi bulur.'],
      guide: ['Adım adım takip', 'Gösterdiği yere tıklayınca ✓ koyar, sıradakini gösterir.'],
      auto: 'Otomatik',
      tracking: ['Adım takibi', 'Kapalıyken yalnızca sorduğun an ekrana bakar.'],
      reads: ['Okunanlar', 'Uygulama, pencere, sayfa adresi, tıklanan düğme.'],
      keep: ['Saklama', 'Yalnızca bellekte; diske yazılmaz.'],
      keepVal: '15 dk',
      liveLog: 'Canlı kayıt: bu sayfada yaptıkların',
      lang: ['Konuşma dili', 'Kısa parçalarda dili sabitlemek daha doğru.'],
      langOpts: ['Türkçe', 'English', 'Otomatik'],
      whisper: ['Yazıya dökme', 'MLX Whisper · bu Mac’te bulundu'],
      sysAudio: ['Toplantı sesini de al', 'Teams, Zoom, Meet: karşı tarafın sesi.'],
      glossary: ['Sözlük', 'Whisper’ın doğru yazması için isimler ve terimler.'],
      glossaryPh: 'Elif, Stajyer, Q1, ödeme ekranı…',
      perm: {
        screen: ['Ekran kaydı', '⌘⏎ ile ekrana bakmak için.'],
        mic: ['Mikrofon', 'Bas-konuş ve toplantı için.'],
        ax: ['Erişilebilirlik', 'Gerçek düğmeyi bulmak ve tıklamayı okumak için.'],
        input: ['Giriş izleme', 'Tek tuşla gizle ve bas-konuş tuşu için.'],
      } as Record<string, [string, string]>,
      granted: 'İzin verildi', grant: 'İzin ver', ready: (n: number, of: number) => `${n}/${of} izin hazır`, permsBtn: 'İzinler',
      privacy: [
        ['API anahtarı yok', 'Kurulu ajanının girişini kullanır; arada bize ait sunucu yok.'],
        ['Ses bu Mac’te', 'Yerelde yazıya dökülür; ses dosyası hiçbir yere gitmez.'],
        ['Ekran yalnızca sorunca', 'Görüntü yalnızca senin ajanına gider.'],
        ['Yazdıkların kaydedilmez', 'Etkinlik bellekte durur, sonra unutulur.'],
      ],
      tour: 'Tanıtımı göster', source: 'Kaynak kod',
      experimental: 'DENEYSEL',
    },
    profiles: [
      ['Genel', 'Kısa ve net cevap ver. Ekranda bir yeri tarif edeceksen göster.'],
      ['Toplantı', 'Toplantıyı dinle. Bana soru sorulursa söyleyebileceğim tek cümleyi ver.'],
      ['Toplantı notları', 'Konuları grupla; kararları, rakamları ve aksiyonları kimin ne zaman yapacağıyla topla.'],
      ['Öğret', 'Bana cevabı verme; adım adım göster, ben yapayım.'],
      ['Kodlama', 'Projenin koduna bak; değişiklik önerirken dosya ve satır söyle.'],
    ],
  },

  // ---- the guided tour (plays by itself; any touch hands control back)
  tour: {
    playing: 'Demo oynuyor', stop: 'Durdur', touch: 'Dokun, kontrol sende',
    caps: {
      intro: 'Bu Mac canlı. Stajyer’le bir dakika: izle ya da istediğin an dokun.',
      open: 'Bir tablo açtın. Grafik eklemek istiyorsun ama yerini bilmiyorsun.',
      look: '⌘⏎: Stajyer ekrana bakar, ne gördüğünü söyler.',
      guide: 'Gösterir, sen tıklarsın. Tıkladığını kendisi anlar, sıradaki adıma geçer.',
      talk: 'Sağ ⌥ basılı tut, konuş. Sesin bu Mac’te yazıya dökülür.',
      meeting: 'Toplantıyı dinler: konuları, kararları, rakamları toplar; söyleyeceğin cümleyi verir.',
      agent: 'Beynini sen seçersin: Claude Code, Codex, Antigravity, OpenCode…',
      track: 'Ne yaptığını macOS’tan okur, tahmin etmez. Az önceki her tıklama burada.',
      hide: 'Control’e dokun: kaybolur. Bir daha dokun: geri gelir.',
      end: 'Sıra sende. Adaya bir şey sor.',
    },
    held: 'basılı',
    spoken: 'Toplantıda ne konuşuldu, notları çıkar',
  },

  mobile: { ask: 'Stajyer’e sor' },

  // ---- the island's rule-based answers (lib/brain.ts) and the words that trigger them
  brain: {
    suggestions: ['Tabloya grafik nasıl eklerim?', 'Toplantıda ne yaparsın?', 'Hangi ajanlarla çalışırsın?', 'Nasıl indiririm?'],
    show: 'Göster',
    lookSheets: `Ekranında **Q1 Bütçesi** açık, ama tabloda grafik yok. Rakamlar mart ayında yükseliyor; bunu bir grafikle göstermek işe yarar. İstersen adım adım gösteririm.`,
    lookMeeting: `Toplantıda lansman tarihi konuşuluyor. Az önce sana bir soru soruldu: söyleyebileceğin cümle **“Elif’in takvimi uyarsa 28 Mart’ı hedefleyelim.”** Notlar için “Stajyer notları”na bas.`,
    lookEmpty: `Masaüstün boş görünüyor. Bir uygulama aç ya da bana bir şey sor; gerçek Stajyer bu anda senin ekranına bakar.`,
    meeting: `Toplantıyı bu Mac’te yazıya dökerim; konuları gruplar, rakamları ve kararları toplarım. Sana soru sorulunca söyleyeceğin cümleyi veririm. Notları görmek için şuraya bas:`,
    download: `Apple Silicon Mac’ler için. İndir’e bas, Stajyer’i Uygulamalar’a sürükle, aç: bir dakikalık tanıtım gerisini gösterir.`,
    agents: `Kendi modelimi getirmem; senin kodlama ajanınla düşünürüm: **Claude Code, Codex, Antigravity, OpenCode** ya da ACP konuşan herhangi biri. API anahtarı gerekmez. Ajanı buradan seçersin:`,
    github: `Açık kaynağım; ne yaptığımı görmek için kodumu okuyabilirsin. GitHub şurada:`,
    privacy: `Ekrana yalnızca sen sorunca bakarım. Ses bu Mac’te yazıya dökülür. Ne yaptığını takip ederken yazdığın metni kaydetmem; her şey bellekte, 15 dakika. Ayrıntılar:`,
    pointing: `Bir yeri gösterirken imleci tahminle değil, macOS Erişilebilirlik ağacındaki gerçek düğmenin üstüne koyarım. Sen tıklayınca bunu da ölçerim: ✓ koyar, sonraki adıma geçerim. Dene:`,
    tracking: `Ne yaptığını tahmin etmem, macOS’tan okurum: hangi uygulama, hangi sayfa, hangi düğme. Bu sayfada yaptıkların da kayıtta; bak:`,
    settings: `Ayarlarım macOS Ayarları gibi: kısayollar, ajan, gösterme, takip, izinler. Buradan açılır:`,
    whoami: `Ben **Stajyer**: Mac’inin üstünde, çentiğin altında duran bir yardımcıyım. Ekranına bakarım, toplantını dinlerim, projeni bilirim ve gereken düğmeyi gösteririm. Bu sayfa canlı bir demo; aşağıdakilerden birini dene.`,
    fallback: `Bu sayfada ben kurallarla cevap veren küçük bir demoyum; gerçek Stajyer senin ajanınla düşünür ve senin ekranına bakar, bu soruyu da cevaplardı. Şunları deneyebilirsin:`,
    chart: `Önce **Ekle** menüsünü aç, sonra **Grafik**’i seç. Gösteriyorum; gösterdiğim yere tıkla.`,
    labels: { ekle: 'Ekle', grafik: 'Grafik', notlar: 'Stajyer notları', indir: 'İndir', ajan: 'Ajan seç', github: 'GitHub', log: 'Canlı kayıt' },
    // lower-case fragments; a question containing any of them triggers the intent
    kw: {
      show: ['göster'],
      chart: ['grafik', 'tablo', 'excel', 'bütçe'],
      meeting: ['toplant', 'transkript', 'not '],
      download: ['indir', 'kurulum', 'kurar', 'kurmak', 'yükle'],
      agents: ['ajan', 'model', 'beyin'],
      github: ['kaynak', 'kod'],
      privacy: ['gizli', 'kayıt', 'kaydet', 'veri', 'güven', 'izin'],
      tracking: ['takip', 'ne yaptı', 'etkinlik'],
      settings: ['ayar', 'kısayol', 'tuş'],
      pointing: ['beğen', 'gösterme', 'işaret', 'imleç'],
      whoami: ['kimsin', 'nedir', 'ne yap', 'merhaba', 'selam', 'nasıl çalış'],
    },
  },
};

export type Strings = typeof tr;
