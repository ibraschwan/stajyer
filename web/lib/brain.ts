// The demo's "brain": rule-based, on purpose. The real Stajyer thinks with your own agent
// (Claude Code, Codex, Antigravity…) and looks at your real screen; this page can't, so it
// matches a few intents and says so when it doesn't know.

export type AppId = 'sheets' | 'meeting' | 'about' | 'download' | 'settings';

export type Step = { target: string; label: string };

export type Reply = {
  text: string; // **bold** allowed
  open?: AppId[];
  steps?: Step[];
  chips?: string[];
  scrollTo?: string; // section id inside the About window
};

export const SUGGESTIONS = ['Tabloya grafik nasıl eklerim?', 'Toplantıda ne yaparsın?', 'Hangi ajanlarla çalışırsın?', 'Nasıl indiririm?'];

const norm = (s: string) => s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}\s]/gu, ' ');
const has = (t: string, ...words: string[]) => words.some((w) => t.includes(w));

export function think(input: string, openApps: AppId[]): Reply {
  const t = norm(input);

  if (!t.trim()) {
    // ⌘⏎ with nothing typed: "look at the screen"
    if (openApps.includes('sheets')) {
      return {
        text: `Ekranında **Q1 Bütçesi** açık, ama tabloda grafik yok. Rakamlar mart ayında yükseliyor; bunu bir grafikle göstermek işe yarar. İstersen adım adım gösteririm.`,
        chips: ['Göster'],
      };
    }
    if (openApps.includes('meeting')) {
      return {
        text: `Toplantıda lansman tarihi konuşuluyor. Az önce sana bir soru soruldu: söyleyebileceğin cümle **“Elif'in takvimi uyarsa 28 Mart'ı hedefleyelim.”** Notlar için “Stajyer notları”na bas.`,
        steps: [{ target: 'notlar', label: 'Stajyer notları' }],
      };
    }
    return {
      text: `Masaüstün boş görünüyor. Bir uygulama aç ya da bana bir şey sor; gerçek Stajyer bu anda senin ekranına bakar.`,
      chips: SUGGESTIONS,
    };
  }

  if (has(t, 'göster') && openApps.includes('sheets')) return chartGuide();

  if (has(t, 'grafik', 'chart', 'tablo', 'excel', 'bütçe')) return chartGuide();

  if (has(t, 'toplant', 'meeting', 'teams', 'zoom', 'transkript', 'not ')) {
    return {
      text: `Toplantıyı bu Mac'te yazıya dökerim; konuları gruplar, rakamları ve kararları toplarım. Sana soru sorulunca söyleyeceğin cümleyi veririm. Notları görmek için şuraya bas:`,
      open: ['meeting'],
      steps: [{ target: 'notlar', label: 'Stajyer notları' }],
    };
  }

  if (has(t, 'indir', 'kur', 'download', 'yükle', 'install')) {
    return {
      text: `Apple Silicon Mac'ler için. İndir'e bas, Stajyer'i Uygulamalar'a sürükle, aç: bir dakikalık tanıtım gerisini gösterir.`,
      open: ['download'],
      steps: [{ target: 'indir-btn', label: 'İndir' }],
    };
  }

  if (has(t, 'ajan', 'claude', 'codex', 'antigravity', 'opencode', 'model', 'gemini', 'beyin')) {
    return {
      text: `Kendi modelimi getirmem; senin kodlama ajanınla düşünürüm: **Claude Code, Codex, Antigravity, OpenCode** ya da ACP konuşan herhangi biri. API anahtarı gerekmez. Ajanı buradan seçersin:`,
      open: ['settings'],
      steps: [{ target: 'ajan-secici', label: 'Ajan seç' }],
    };
  }

  if (has(t, 'github', 'kaynak', 'açık kaynak', 'open source', 'kod')) {
    return {
      text: `Açık kaynağım; ne yaptığımı görmek için kodumu okuyabilirsin. GitHub şurada:`,
      steps: [{ target: 'icon-github', label: 'GitHub' }],
    };
  }

  if (has(t, 'gizli', 'kayıt', 'kaydet', 'privacy', 'veri', 'güven', 'izin')) {
    return {
      text: `Ekrana yalnızca sen sorunca bakarım. Ses bu Mac'te yazıya dökülür. Ne yaptığını takip ederken yazdığın metni kaydetmem; her şey bellekte, 15 dakika. Ayrıntılar:`,
      open: ['about'],
      scrollTo: 'gizlilik',
    };
  }

  if (has(t, 'beğen', 'like', 'nasıl gösterir', 'gösterme', 'işaret', 'imleç', 'pointer')) {
    return {
      ...chartGuide(),
      text: `Bir yeri gösterirken imleci tahminle değil, macOS Erişilebilirlik ağacındaki gerçek düğmenin üstüne koyarım. Sen tıklayınca bunu da ölçerim: ✓ koyar, sonraki adıma geçerim. Dene:`,
    };
  }

  if (has(t, 'kimsin', 'nedir', 'stajyer', 'ne yap', 'merhaba', 'selam', 'nasıl çalış')) {
    return {
      text: `Ben **Stajyer**: Mac'inin üstünde, çentiğin altında duran bir yardımcıyım. Ekranına bakarım, toplantını dinlerim, projeni bilirim ve gereken düğmeyi gösteririm. Bu sayfa canlı bir demo; aşağıdakilerden birini dene.`,
      open: ['about'],
      chips: SUGGESTIONS,
    };
  }

  return {
    text: `Bu sayfada ben kuralları olan küçük bir demoyum; gerçek Stajyer senin ajanınla düşünür ve senin ekranına bakar, bu soruyu da cevaplardı. Şunları deneyebilirsin:`,
    chips: SUGGESTIONS,
  };
}

function chartGuide(): Reply {
  return {
    text: `Önce **Ekle** menüsünü aç, sonra **Grafik**'i seç. Gösteriyorum; gösterdiğim yere tıkla.`,
    open: ['sheets'],
    steps: [
      { target: 'ekle', label: 'Ekle' },
      { target: 'grafik', label: 'Grafik' },
    ],
  };
}
