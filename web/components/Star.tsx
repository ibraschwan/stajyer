'use client';

import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { starCount, track } from '@/lib/track';
import { GitHub } from './icons';
import { GITHUB_URL } from './links';

const StarIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path fill="currentColor" d="M12 2.8l2.75 5.9 6.45.72-4.8 4.38 1.33 6.36L12 16.93l-5.73 3.23 1.33-6.36-4.8-4.38 6.45-.72z" />
  </svg>
);

/** Shown only once there are enough stars to be worth showing. */
const MIN_SHOWN = 10;
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

function useStars() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    starCount().then((v) => live && setN(v));
    return () => {
      live = false;
    };
  }, []);
  return n !== null && n >= MIN_SHOWN ? fmt(n) : null;
}

/**
 * "Star on GitHub". `menubar`: a compact item in the fake macOS menu bar; `pill`: a secondary button next to
 * Download (download window, How it works, the phone page).
 */
export function StarButton({ variant, where }: { variant: 'menubar' | 'pill'; where: string }) {
  const { t } = useLang();
  const n = useStars();
  const onClick = () => track('star', where);
  if (variant === 'menubar')
    return (
      <a className="mb-star" href={GITHUB_URL} target="_blank" rel="noopener" title={t.star.title} onClick={onClick} data-target="menubar-star">
        <StarIcon size={13} /> {t.star.short}
        {n && <span className="mb-star-n">{n}</span>}
      </a>
    );
  return (
    <a className="star-pill" href={GITHUB_URL} target="_blank" rel="noopener" title={t.star.title} onClick={onClick}>
      <GitHub size={15} />
      <span>{t.star.cta}</span>
      <span className="star-pill-n">
        <StarIcon size={12} />
        {n}
      </span>
    </a>
  );
}
