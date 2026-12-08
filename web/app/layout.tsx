import type { Metadata, Viewport } from 'next';
import './globals.css';

const TITLE = 'Stajyer: ekranını gören stajyer · Mac için yapay zekâ asistanı';
const DESC =
  "Stajyer, Mac'inin üstünde duran ücretsiz ve açık kaynak bir yapay zekâ asistanı. Ekranına bakar, toplantını yerelde yazıya döker, projeni bilir ve gereken düğmeyi gösterir. Claude Code, Codex ve Antigravity ile çalışır; API anahtarı istemez.";
const SHORT = 'Ekranına bakar, toplantını dinler, projeni bilir, gereken düğmeyi gösterir. Claude Code, Codex, Antigravity ile. Açık kaynak, ücretsiz, macOS.';
const OG = { url: '/og.jpg', width: 1200, height: 630, alt: 'Stajyer: ekranını gören stajyer. Mac için yapay zekâ asistanı.' };

export const metadata: Metadata = {
  metadataBase: new URL('https://stajyer.app'),
  title: TITLE,
  description: DESC,
  applicationName: 'Stajyer',
  keywords: [
    'Stajyer', 'yapay zekâ asistanı', 'Mac AI asistanı', 'ekran asistanı', 'toplantı transkript', 'Whisper', 'Claude Code', 'Codex',
    'Antigravity', 'OpenCode', 'ACP', 'macOS overlay', 'AI assistant for Mac', 'screen-aware AI', 'meeting copilot', 'open source',
  ],
  authors: [{ name: 'Stajyer' }],
  creator: 'Stajyer',
  category: 'productivity',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: {
    title: 'Stajyer: ekranını gören stajyer',
    description: SHORT,
    url: 'https://stajyer.app',
    siteName: 'Stajyer',
    locale: 'tr_TR',
    alternateLocale: ['en_US', 'de_DE', 'es_ES', 'fr_FR', 'it_IT', 'pt_BR', 'ja_JP', 'zh_CN'],
    type: 'website',
    images: [OG],
  },
  twitter: { card: 'summary_large_image', title: 'Stajyer: ekranını gören stajyer', description: SHORT, images: [OG.url] },
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='8' fill='none' stroke='%232f6bf5' stroke-width='2.4'/%3E%3Ccircle cx='18.2' cy='5.8' r='2.4' fill='%232f6bf5'/%3E%3C/svg%3E",
        type: 'image/svg+xml',
      },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

/** Structured data for search engines and AI answer engines (what it is, what it costs, where to get it, FAQ). */
const JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://stajyer.app/#app',
      name: 'Stajyer',
      alternateName: 'Stajyer AI',
      url: 'https://stajyer.app',
      description: DESC,
      applicationCategory: 'ProductivityApplication',
      operatingSystem: 'macOS 13 or later (Apple Silicon)',
      softwareVersion: '0.1.0',
      downloadUrl: 'https://stajyer.app/download/Stajyer.dmg',
      image: 'https://stajyer.app/og.jpg',
      codeRepository: 'https://github.com/ibraschwan/stajyer',
      license: 'https://opensource.org/licenses/MIT',
      isAccessibleForFree: true,
      inLanguage: ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ja', 'zh'],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: [
        'Looks at the screen when asked (⌘ Enter) and answers with what is useful right now',
        'Points at the exact button using the macOS Accessibility tree, and detects the click',
        'Push-to-talk with on-device Whisper transcription',
        'Live meeting transcript for Teams, Zoom and Meet, transcribed locally',
        'Works with Claude Code, Codex, Antigravity, OpenCode or any ACP agent; no API key',
        'Can attach to an earlier Claude Code or Codex session to answer with that project context',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://stajyer.app/#site',
      url: 'https://stajyer.app',
      name: 'Stajyer',
      inLanguage: 'tr',
      about: { '@id': 'https://stajyer.app/#app' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        ['Stajyer ücretli mi?', 'Stajyer ücretsiz ve açık kaynak (MIT). Cevapları senin kodlama ajanın ürettiği için o ajanın kendi ücreti geçerli.'],
        ['Stajyer hangi yapay zekâyı kullanır?', 'Kendi modelini getirmez; Mac’indeki Claude Code, Codex, Antigravity, OpenCode ya da ACP konuşan herhangi bir ajanla çalışır. API anahtarı gerekmez.'],
        ['Ses ve ekran görüntüleri nereye gider?', 'Ses bu Mac’te Whisper ile yazıya dökülür ve hiçbir yere gönderilmez. Ekran görüntüsü yalnızca sen sorduğunda alınır ve yalnızca senin ajanına gider. Arada Stajyer’e ait sunucu yok.'],
        ['Hangi izinleri istiyor?', 'Ekran kaydı, mikrofon, giriş izleme ve erişilebilirlik. Hiçbiri olmadan da yazarak kullanılabilir.'],
        ['Windows’ta çalışır mı?', 'Şimdilik yalnızca macOS (Apple Silicon); gösterme ve takip macOS’un Erişilebilirlik altyapısına dayanıyor.'],
        ['Is Stajyer free?', 'Yes. Stajyer is free and open source (MIT). It uses the coding agent already on your Mac (Claude Code, Codex, Antigravity), so that agent’s own pricing applies.'],
      ].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ],
};

export const viewport: Viewport = { themeColor: '#060a1c', width: 'device-width', initialScale: 1 };

const PENDING = `try{if(!/^\\/(index\\.html)?$/.test(location.pathname))throw 0;var d=document.documentElement,s=localStorage.getItem('stajyer.lang'),k=['tr','en','pt','es','de','fr','it','ja','zh'],l=s&&k.indexOf(s)>=0?s:null;if(!l){var n=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language]);for(var i=0;i<n.length&&!l;i++)for(var j=0;j<k.length;j++)if(String(n[i]).toLowerCase().indexOf(k[j])===0){l=k[j];break}}if((l||'en')!=='tr'){d.setAttribute('data-lang-pending','');setTimeout(function(){d.removeAttribute('data-lang-pending')},1500)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        {/* The page is pre-rendered in Turkish. A visitor who'll get another language would see it
            for ~50–250 ms before their strings load; keep the page hidden until then (the same
            choice LangProvider makes; 1.5 s safety net; without JS nothing is hidden). Home page only: the
            404 page has no LangProvider to reveal it, and stayed blank for 1.5 s. */}
        <script dangerouslySetInnerHTML={{ __html: PENDING }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSONLD).replace(/</g, '\\u003c') }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
