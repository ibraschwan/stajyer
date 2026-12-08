import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://stajyer.app'),
  title: 'Stajyer: ekranını gören stajyer',
  description:
    "Stajyer, Mac'inin üstünde duran açık kaynak bir yardımcı. Ekranına bakar, toplantını dinler, projeni bilir ve gereken düğmeyi gösterir. Claude Code, Codex ve Antigravity ile çalışır.",
  openGraph: {
    title: 'Stajyer: ekranını gören stajyer',
    description: 'Ekranına bakar, toplantını dinler, projeni bilir, gereken düğmeyi gösterir. Açık kaynak, macOS.',
    url: 'https://stajyer.app',
    siteName: 'Stajyer',
    locale: 'tr_TR',
    type: 'website',
  },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='8' fill='none' stroke='%232f6bf5' stroke-width='2.4'/%3E%3Ccircle cx='18.2' cy='5.8' r='2.4' fill='%232f6bf5'/%3E%3C/svg%3E",
  },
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
      </head>
      <body>{children}</body>
    </html>
  );
}
