import Link from 'next/link';

// A mistyped stajyer.app link lands here: on brand, both languages, one way home.
export default function NotFound() {
  return (
    <main className="nf">
      <div className="nf-island">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="18.2" cy="5.8" r="2.4" fill="currentColor" />
        </svg>
        Stajyer
      </div>
      <h1>Bu sayfa yok.</h1>
      <p>Aradığın sayfayı bulamadım. Stajyer ana sayfada, canlı bir Mac’in üstünde çalışıyor.</p>
      <p className="nf-en">This page doesn’t exist. Stajyer is waiting on the home page.</p>
      <Link className="dl-btn" href="/">
        stajyer.app
      </Link>
    </main>
  );
}
