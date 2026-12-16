import type { ReactNode } from 'react';
import { RefreshCw, Volume2 } from 'lucide-react';
import { Card, SkeletonBlock } from './once/OncePrimitives';
import { StationArtwork } from './StationArtwork';
import { usePlayerStore } from '../store/usePlayerStore';
import { RadioStationItem } from '../types/music';

function StationThumbnail({ station }: { station: RadioStationItem }) {
  return (
    <StationArtwork
      url={station.artworkUrl}
      seed={station.id}
      genre={station.genre}
      alt={station.title}
      minResolution={64}
      className="w-11 h-11 rounded-[8px] border border-[var(--once-border-hairline)] shrink-0"
    />
  );
}

export function DiscoveryCratePanel() {
  const stations = usePlayerStore((s) => s.stations);
  const loadingFeed = usePlayerStore((s) => s.loadingFeed);
  const feedError = usePlayerStore((s) => s.feedError);
  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const fetchStations = usePlayerStore((s) => s.fetchStations);
  const playStation = usePlayerStore((s) => s.playStation);

  let listContent: ReactNode;

  if (loadingFeed) {
    listContent = (
      <div className="space-y-3 py-2">
        {Array.from({ length: 7 }).map((_, i) => (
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
    listContent = (
      <div className="py-12 text-center space-y-3">
        <p className="text-sm text-[var(--once-text-secondary)]">{feedError}</p>
        <button
          type="button"
          onClick={() => void fetchStations(false)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#1A1A22] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] hover:bg-[#22222C] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Feed</span>
        </button>
      </div>
    );
  } else if (stations.length === 0) {
    listContent = (
      <div className="py-12 text-center space-y-2">
        <p className="text-sm font-medium text-[var(--once-text-primary)]">
          No matching stations found
        </p>
        <p className="text-xs text-[var(--once-text-muted)] max-w-xs mx-auto">
          Try again in a moment.
        </p>
      </div>
    );
  } else {
    listContent = stations.map((station) => {
      const isActive = currentStation?.id === station.id;

      return (
        <div
          key={station.id}
          className={`flex items-center gap-2.5 sm:gap-3 py-2.5 px-2 rounded-[10px] min-w-0 transition-colors ${
            isActive ? 'bg-white/[0.05]' : 'hover:bg-white/[0.03]'
          }`}
        >
          <button
            type="button"
            onClick={() => playStation(station, true)}
            className="flex items-center gap-3 flex-1 min-w-0 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] rounded-[8px]"
          >
            <div className="relative shrink-0">
              <StationThumbnail station={station} />
              {isActive && isPlaying && (
                <span
                  className="absolute inset-0 rounded-[8px] bg-black/45 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <Volume2 className="w-4 h-4 text-[var(--once-accent)]" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 overflow-hidden">
              <p
                className={`text-sm font-medium truncate ${
                  isActive ? 'text-[var(--once-accent)]' : 'text-[var(--once-text-primary)]'
                }`}
              >
                {station.title}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--once-text-muted)] min-w-0 overflow-hidden">
                <span className="truncate text-[var(--once-text-secondary)] min-w-0">
                  {station.artist}
                </span>
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="truncate max-w-[96px] sm:max-w-[140px]">{station.genre}</span>
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="font-mono-tabular shrink-0">{station.bitrate || 128}k</span>
              </div>
            </div>
          </button>

          <span className="hidden sm:inline-block font-mono-tabular text-xs text-[var(--once-text-muted)] shrink-0 pr-1">
            {station.countryCode || 'INTL'}
          </span>
        </div>
      );
    });
  }

  return (
    <Card className="flex flex-col h-full min-h-[500px] lg:max-h-[680px]">
      <div className="flex flex-col flex-1 min-h-0 min-w-0 w-full max-w-full overflow-hidden">
        <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto overflow-x-hidden pr-1 once-scroll divide-y divide-[var(--once-border-hairline)]">
          {listContent}
        </div>
      </div>
    </Card>
  );
}