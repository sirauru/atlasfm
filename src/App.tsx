import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Card, SkeletonBlock } from './components/once/OncePrimitives';
import { usePlayerStore } from './store/usePlayerStore';

export default function App() {
  const stations = usePlayerStore((s) => s.stations);
  const loadingFeed = usePlayerStore((s) => s.loadingFeed);
  const feedError = usePlayerStore((s) => s.feedError);
  const fetchStations = usePlayerStore((s) => s.fetchStations);

  useEffect(() => {
    void fetchStations(true);
  }, [fetchStations]);

  let stationList: ReactNode;

  if (loadingFeed) {
    stationList = (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <SkeletonBlock className="w-11 h-11 rounded-[8px] shrink-0" />
            <div className="flex-1 space-y-2">
              <SkeletonBlock className="h-3.5 w-3/5" />
              <SkeletonBlock className="h-3 w-2/5" />
            </div>
            <SkeletonBlock className="h-4 w-10 shrink-0" />
          </div>
        ))}
      </div>
    );
  } else if (feedError) {
    stationList = (
      <p className="text-sm text-[var(--once-text-secondary)]">{feedError}</p>
    );
  } else {
    stationList = (
      <ul className="divide-y divide-[var(--once-border-hairline)]">
        {stations.map((station) => (
          <li key={station.id} className="py-2.5">
            <p className="text-sm font-medium text-[var(--once-text-primary)] truncate">
              {station.title}
            </p>
            <p className="text-xs text-[var(--once-text-muted)] truncate">
              {station.artist}
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="relative min-h-screen w-full max-w-full bg-[var(--once-bg-page)] text-[var(--once-text-primary)] overflow-x-clip">
      <header className="relative z-10 w-full border-b border-[var(--once-border-hairline)]">
        <div className="max-w-[1200px] w-full mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
          <a
            href="/"
            className="font-display text-lg font-bold tracking-tight text-[var(--once-text-primary)] whitespace-nowrap shrink-0"
          >
            AtlasFM
          </a>
        </div>
      </header>

      <main className="relative z-10 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--once-text-primary)] text-balance break-words">
          Live Global Vinyl &amp; Discovery Radio
        </h1>
        <p className="mt-1.5 text-sm text-[var(--once-text-secondary)] break-words">
          Tuning into live broadcasters from around the world.
        </p>

        <div className="mt-6">
          <Card>
            {stationList}
          </Card>
        </div>
      </main>
    </div>
  );
}