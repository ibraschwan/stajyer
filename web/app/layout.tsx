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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
