import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
const S = ({ size = 16, children, ...p }: P & { children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
    {children}
  </svg>
);

export const Ring = ({ size = 16, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}>
    <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="18.2" cy="5.8" r="2.4" fill="currentColor" />
  </svg>
);

export const Apple = ({ size = 15, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}>
    <path
      fill="currentColor"
      d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8ZM14.2 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.3Z"
    />
  </svg>
);

export const GitHub = ({ size = 16, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}>
    <path
      fill="currentColor"
      d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
    />
  </svg>
);

export const Wifi = (p: P) => (
  <S {...p}>
    <path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0" />
    <circle cx="12" cy="19.2" r="1.1" fill="currentColor" stroke="none" />
  </S>
);

export const Battery = ({ size = 22, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 28 24" aria-hidden {...p}>
    <rect x="1.5" y="6.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
    <rect x="3.4" y="8.4" width="15" height="7.2" rx="1.8" fill="currentColor" />
    <path d="M25 10v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
  </svg>
);

export const Enter = (p: P) => (
  <S {...p}>
    <path d="M19 5v6.5a3 3 0 0 1-3 3H6" />
    <path d="M9.5 11 6 14.5 9.5 18" />
  </S>
);

export const Gear = (p: P) => (
  <S {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
  </S>
);

export const Arrow = (p: P) => (
  <S {...p}>
    <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" />
  </S>
);

export const Doc = (p: P) => (
  <S {...p}>
    <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10Z" />
    <path d="M14 3.5v5h5M8.5 13h7M8.5 16.5h5" />
  </S>
);

export const Grid = (p: P) => (
  <S {...p}>
    <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
    <path d="M3.5 9.5h17M3.5 15h17M9.5 4v16" />
  </S>
);

export const Video = (p: P) => (
  <S {...p}>
    <rect x="3" y="6" width="13" height="12" rx="2.5" />
    <path d="m16 10.5 5-3v9l-5-3" />
  </S>
);

export const Check = (p: P) => (
  <S {...p} strokeWidth={3}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </S>
);

export const Sparkle = ({ size = 14, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden {...p}>
    <path
      fill="currentColor"
      d="M12 2.5c.4 3.9 1.9 6.3 4.6 7.6 1.2.6 2.6.9 4.4 1.1-3.9.4-6.3 1.9-7.6 4.6-.6 1.2-.9 2.6-1.1 4.4-.4-3.9-1.9-6.3-4.6-7.6-1.2-.6-2.6-.9-4.4-1.1 3.9-.4 6.3-1.9 7.6-4.6.6-1.2.9-2.6 1.1-4.4Z"
    />
  </svg>
);

export const Wave = (p: P) => (
  <S {...p}>
    <path d="M4 10v4M8 7.5v9M12 4.5v15M16 7.5v9M20 10v4" />
  </S>
);
