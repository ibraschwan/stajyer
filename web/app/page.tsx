import { About } from '@/components/apps';
import { Desktop } from '@/components/Desktop';
import { Ring } from '@/components/icons';

export default function Page() {
  return (
    <>
      {/* Desktop / laptop: the page is a Mac with Stajyer running on it. */}
      <Desktop />

      {/* Phones: a Mac can't be faked on a phone; a calm page instead. */}
      <main className="mobile-root">
        <div className="m-island">
          <Ring size={14} /> Stajyer’e sor
        </div>
        <About />
      </main>
    </>
  );
}
