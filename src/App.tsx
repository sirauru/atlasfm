import { Suspense, lazy, useEffect } from 'react';
import { Shuffle } from 'lucide-react';
import { AudioEngine } from './components/AudioEngine';
import { DiscoveryCratePanel } from './components/DiscoveryCratePanel';
import { PlayerDock } from './components/PlayerDock';
import { ShareVinylModal } from './components/ShareVinylModal';
import { SplashScreen } from './components/SplashScreen';
import { TurntableDeck } from './components/TurntableDeck';
import { Card, SegmentedControl, SkeletonBlock } from './components/once/OncePrimitives';
import { WORLD_REGIONS, usePlayerStore } from './store/usePlayerStore';
import { ViewMode } from './types/music';

const SignalGlobe = lazy(() => import('./components/SignalGlobe'));

const VIEW_MODE_OPTIONS: Array<{ value: ViewMode; label: string }> = [
  { value: 'deck', label: 'Deck View' },
  { value: 'globe', label: 'Globe View' },
];

function GlobeLoadingFallback() {
  return (
    <Card className="flex flex-col items-center justify-center h-full min-h-[460px] sm:min-h-[540px] lg:h-[680px] gap-4">
      <SkeletonBlock className="w-56 h-56 rounded-full" />
      <p className="text-xs text-[var(--once-text-muted)]">Initializing 3D signal globe...</p>
    </Card>
  );
}

export default function App() {
  const viewMode = usePlayerStore((s) => s.viewMode);
  const stations = usePlayerStore((s) => s.stations);
  const countryCode = usePlayerStore((s) => s.countryCode);
  const ambientRgb = usePlayerStore((s) => s.ambientRgb);
  const weather = usePlayerStore((s) => s.weather);
  const setViewMode = usePlayerStore((s) => s.setViewMode);
  const fetchStations = usePlayerStore((s) => s.fetchStations);
  const fetchGlobalStations = usePlayerStore((s) => s.fetchGlobalStations);
  const loadCountryCapitals = usePlayerStore((s) => s.loadCountryCapitals);
  const playStation = usePlayerStore((s) => s.playStation);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCountry = params.get('country');
    const urlQuery = params.get('q');

    if (urlCountry) {
      usePlayerStore.setState({ countryCode: urlCountry.toUpperCase() });
    }
    if (urlQuery) {
      usePlayerStore.setState({ searchQuery: urlQuery });
    }

    void fetchStations(true);
    void fetchGlobalStations();
    void loadCountryCapitals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRandomTune = () => {
    if (stations.length === 0) return;
    const randomIndex = Math.floor(Math.random() * stations.length);
    playStation(stations[randomIndex], true);
  };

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

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <SegmentedControl
              options={VIEW_MODE_OPTIONS}
              value={viewMode}
              onChange={setViewMode}
              ariaLabel="Stage view mode"
              size="sm"
            />

            <button
              type="button"
              onClick={handleRandomTune}
              disabled={stations.length === 0}
              aria-label="Random Tune"
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-[10px] bg-[#18181F] hover:bg-[#22222B] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Random Tune</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7">
        <div className="pb-5 sm:pb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--once-text-primary)] text-balance break-words">
            Live Global Vinyl &amp; Discovery Radio
          </h1>
          <p className="mt-1.5 text-sm text-[var(--once-text-secondary)] break-words">
            {viewMode === 'globe'
              ? 'Spin the 3D signal globe to explore live broadcasts around the world.'
              : `Tuning into ${activeRegion.toLowerCase()} broadcasters across Tokyo, Manila, London, Berlin, Paris, Seoul, New York, and beyond.`}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch w-full min-w-0">
          <section
            aria-label={viewMode === 'globe' ? 'Interactive 3D signal globe' : 'Turntable player'}
            className={`${
              viewMode === 'globe' ? 'lg:col-span-7' : 'lg:col-span-5'
            } flex flex-col min-w-0 max-w-full`}
          >
            {viewMode === 'globe' ? (
              <Suspense fallback={<GlobeLoadingFallback />}>
                <SignalGlobe />
              </Suspense>
            ) : (
              <TurntableDeck />
            )}
          </section>

          <section
            aria-label="Global radio directory"
            className={`${
              viewMode === 'globe' ? 'lg:col-span-5' : 'lg:col-span-7'
            } flex flex-col min-w-0 max-w-full`}
          >
            <DiscoveryCratePanel />
          </section>
        </div>
      </main>

      <footer className="relative z-10 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 mt-8 sm:mt-10">
        <div className="pt-5 pb-2 border-t border-[var(--once-border-hairline)] flex items-center justify-between gap-4 text-xs text-[var(--once-text-muted)]">
          <span>© 2026 JCS</span>
          <a
            href="https://github.com/sirauru"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            className="p-2 -mr-2 rounded-lg text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          </a>
        </div>
      </footer>

      <PlayerDock />
      <ShareVinylModal />
      <AudioEngine />
      <SplashScreen />
    </div>
  );
}