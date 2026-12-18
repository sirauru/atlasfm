import { useEffect } from 'react';
import { AudioEngine } from './components/AudioEngine';
import { DiscoveryCratePanel } from './components/DiscoveryCratePanel';
import { PlayerDock } from './components/PlayerDock';
import { ShareVinylModal } from './components/ShareVinylModal';
import { TurntableDeck } from './components/TurntableDeck';
import { WORLD_REGIONS, usePlayerStore } from './store/usePlayerStore';

export default function App() {
  const countryCode = usePlayerStore((s) => s.countryCode);
  const ambientRgb = usePlayerStore((s) => s.ambientRgb);
  const weather = usePlayerStore((s) => s.weather);
  const fetchStations = usePlayerStore((s) => s.fetchStations);

  useEffect(() => {
    void fetchStations(true);
  }, [fetchStations]);

  const activeRegion =
    WORLD_REGIONS.find((r) => r.code === countryCode)?.label || 'Global Broadcasts';

  return (
    <div className="relative min-h-screen w-full max-w-full bg-[var(--once-bg-page)] text-[var(--once-text-primary)] pb-36 lg:pb-32 overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-all duration-1000"
        style={{
          background: `radial-gradient(62% 48% at 28% 22%, rgba(${ambientRgb}, ${
            weather?.isDay ? '0.17' : '0.13'
          }) 0%, rgba(10, 10, 12, 0) 70%)`,
        }}
      />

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
        <div className="pb-5 sm:pb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--once-text-primary)] text-balance break-words">
            Live Global Vinyl &amp; Discovery Radio
          </h1>
          <p className="mt-1.5 text-sm text-[var(--once-text-secondary)] break-words">
            {`Tuning into ${activeRegion.toLowerCase()} broadcasters across Tokyo, Manila, London, Berlin, Paris, Seoul, New York, and beyond.`}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch w-full min-w-0">
          <section
            aria-label="Turntable player"
            className="lg:col-span-5 flex flex-col min-w-0 max-w-full"
          >
            <TurntableDeck />
          </section>

          <section
            aria-label="Global radio directory"
            className="lg:col-span-7 flex flex-col min-w-0 max-w-full"
          >
            <DiscoveryCratePanel />
          </section>
        </div>
      </main>

      <PlayerDock />
      <ShareVinylModal />
      <AudioEngine />
    </div>
  );
}