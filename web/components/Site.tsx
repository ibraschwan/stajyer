'use client';

import { LangProvider, useLang } from '@/lib/i18n';
import { About } from './apps';
import { Desktop } from './Desktop';
import { Ring } from './icons';

function Mobile() {
  const { t } = useLang();
  return (
    <main className="mobile-root">
      <div className="m-island">
        <Ring size={14} /> {t.mobile.ask}
      </div>
      <About />
    </main>
  );
}

export function Site() {
  return (
    <LangProvider>
      {/* Desktop / laptop: the page is a Mac with Stajyer running on it. */}
      <Desktop />
      {/* Phones: a Mac can't be faked on a phone; a calm page instead. */}
      <Mobile />
    </LangProvider>
  );
}
