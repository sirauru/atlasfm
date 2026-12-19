import { Suspense, lazy, useEffect } from 'react';
import { AudioEngine } from './components/AudioEngine';
import { DiscoveryCratePanel } from './components/DiscoveryCratePanel';
import { PlayerDock } from './components/PlayerDock';
import { ShareVinylModal } from './components/ShareVinylModal';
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
  const countryCode = usePlayerStore((s) => s.countryCode);
  const ambientRgb = usePlayerStore((s) => s.ambientRgb);
  const weather = usePlayerStore((s) => s.weather);
  const setViewMode = usePlayerStore((s) => s.setViewMode);
  const fetchStations = usePlayerStore((s) => s.fetchStations);
  const fetchGlobalStations = usePlayerStore((s) => s.fetchGlobalStations);
  const loadCountryCapitals = usePlayerStore((s) => s.loadCountryCapitals);

  useEffect(() => {
    void fetchStations(true);
    void fetchGlobalStations();
    void loadCountryCapitals();
  }, [fetchStations, fetchGlobalStations, loadCountryCapitals]);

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

      <PlayerDock />
      <ShareVinylModal />
      <AudioEngine />
    </div>
  );
}