'use client';

import { MotionConfig } from 'motion/react';
import { LangProvider } from '@/lib/i18n';
import { About } from './apps';
import { Desktop } from './Desktop';
import { Ring } from './icons';

function Mobile() {
  return (
    <main className="mobile-root">
      {/* Just the brand: there is no island to ask on a phone, so it must not look like a button. */}
      <div className="m-island" aria-hidden>
        <Ring size={14} /> Stajyer
      </div>
      <About />
    </main>
  );
}

export function Site() {
  return (
    <LangProvider>
      {/* "Reduce motion" in the OS: windows and the island snap instead of springing. */}
      <MotionConfig reducedMotion="user">
        {/* Desktop / laptop: the page is a Mac with Stajyer running on it. */}
        <Desktop />
        {/* Phones: a Mac can't be faked on a phone; a calm page instead. */}
        <Mobile />
      </MotionConfig>
    </LangProvider>
  );
}
