import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  ExternalLink,
  Globe,
  Heart,
  Info,
  Radio,
  RefreshCw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { Card, SkeletonBlock } from './once/OncePrimitives';
import { RegionDropdown } from './RegionDropdown';
import { StationArtwork } from './StationArtwork';
import { RADIO_TAGS, usePlayerStore } from '../store/usePlayerStore';
import { RadioStationItem } from '../types/music';
import { formatCompactCount } from '../lib/artwork';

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
  const viewMode = usePlayerStore((s) => s.viewMode);
  const activeTab = usePlayerStore((s) => s.activeTab);
  const radioTag = usePlayerStore((s) => s.radioTag);
  const countryCode = usePlayerStore((s) => s.countryCode);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const showFavoritesOnly = usePlayerStore((s) => s.showFavoritesOnly);
  const favorites = usePlayerStore((s) => s.favorites);
  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const setRadioTag = usePlayerStore((s) => s.setRadioTag);
  const setCountryCode = usePlayerStore((s) => s.setCountryCode);
  const setSearchQuery = usePlayerStore((s) => s.setSearchQuery);
  const setShowFavoritesOnly = usePlayerStore((s) => s.setShowFavoritesOnly);
  const fetchStations = usePlayerStore((s) => s.fetchStations);
  const playStation = usePlayerStore((s) => s.playStation);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);

  const [draftSearch, setDraftSearch] = useState(searchQuery);

  useEffect(() => {
    setDraftSearch(searchQuery);
  }, [searchQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setShowFavoritesOnly(false);
    setSearchQuery(draftSearch);
    void fetchStations(false);
  };

  const handleClearSearch = () => {
    setDraftSearch('');
    setSearchQuery('');
    void fetchStations(false);
  };

  const displayedStations = showFavoritesOnly
    ? favorites.filter((f) => {
        if (!draftSearch.trim()) return true;
        const q = draftSearch.toLowerCase();
        return (
          f.title.toLowerCase().includes(q) ||
          f.artist.toLowerCase().includes(q) ||
          f.genre.toLowerCase().includes(q)
        );
      })
    : stations;

  const handleSavedClick = () => {
    if (activeTab === 'info') {
      setActiveTab('stations');
      setShowFavoritesOnly(true);
      return;
    }
    setShowFavoritesOnly(!showFavoritesOnly);
  };

  const handleStationInfoToggle = () => {
    setActiveTab(activeTab === 'info' ? 'stations' : 'info');
  };

  let listContent: ReactNode;

  if (loadingFeed && !showFavoritesOnly) {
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
  } else if (feedError && !showFavoritesOnly) {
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
  } else if (displayedStations.length === 0) {
    listContent = (
      <div className="py-12 text-center space-y-2">
        <p className="text-sm font-medium text-[var(--once-text-primary)]">
          {showFavoritesOnly ? 'Your saved crate is empty' : 'No matching stations found'}
        </p>
        <p className="text-xs text-[var(--once-text-muted)] max-w-xs mx-auto">
          {showFavoritesOnly
            ? 'Heart any live station while listening to bookmark it here.'
            : 'Try switching back to All World or choosing another genre tag above.'}
        </p>
      </div>
    );
  } else {
    listContent = displayedStations.map((station) => {
      const isActive = currentStation?.id === station.id;
      const saved = favorites.some((f) => f.id === station.id);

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

          <button
            type="button"
            onClick={() => toggleFavorite(station)}
            aria-label={
              saved ? `Remove ${station.title} from crate` : `Save ${station.title} to crate`
            }
            className="p-2 rounded-lg text-[var(--once-text-muted)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.04] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
          >
            <Heart
              className={`w-4 h-4 ${
                saved ? 'fill-[var(--once-accent)] text-[var(--once-accent)]' : ''
              }`}
            />
          </button>
        </div>
      );
    });
  }

  return (
    <Card className="flex flex-col h-full min-h-[500px] lg:max-h-[680px]">
      <div className="pb-4 border-b border-[var(--once-border-hairline)]">
        <div
          className={`flex flex-col ${
            viewMode === 'globe' ? '' : 'lg:flex-row lg:items-center'
          } items-stretch gap-2.5`}
        >
          <form
            onSubmit={(e) => {
              setActiveTab('stations');
              handleSearchSubmit(e);
            }}
            className="relative flex-1 min-w-0"
          >
            <Search
              className="w-4 h-4 text-[var(--once-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              placeholder="Search stations worldwide..."
              aria-label="Search radio stations"
              className="w-full h-10 pl-9 pr-9 rounded-[10px] bg-[#0D0D10] border border-[var(--once-border-hairline)] text-sm text-[var(--once-text-primary)] placeholder:text-[var(--once-text-muted)] focus:outline-none focus:border-[var(--once-accent)]/70 transition-colors"
            />
            {draftSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--once-text-muted)] hover:text-[var(--once-text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {!showFavoritesOnly && (
              <RegionDropdown value={countryCode} onChange={setCountryCode} />
            )}

            <button
              type="button"
              onClick={handleSavedClick}
              className={`inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-[10px] text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                activeTab === 'stations' && showFavoritesOnly
                  ? 'bg-[var(--once-accent-soft)] border-[var(--once-accent)]/50 text-[var(--once-text-primary)]'
                  : 'bg-[#0D0D10] border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:border-[var(--once-border-strong)]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  activeTab === 'stations' && showFavoritesOnly
                    ? 'fill-[var(--once-accent)] text-[var(--once-accent)]'
                    : ''
                }`}
              />
              <span>Saved ({favorites.length})</span>
            </button>

            <button
              type="button"
              onClick={handleStationInfoToggle}
              aria-pressed={activeTab === 'info'}
              className={`inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-[10px] text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                activeTab === 'info'
                  ? 'bg-[#1D1D24] border-[var(--once-border-strong)] text-[var(--once-text-primary)]'
                  : 'bg-[#0D0D10] border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:border-[var(--once-border-strong)]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Station Info</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'stations' && (
        <div className="flex flex-col flex-1 min-h-0 min-w-0 w-full max-w-full overflow-hidden pt-3">
          {!showFavoritesOnly && (
            <div
              role="group"
              aria-label="Filter stations by genre tag"
              className="mt-3 flex items-center gap-1.5 w-full max-w-full overflow-x-auto pb-1 once-scroll"
            >
              {RADIO_TAGS.map((tag) => {
                const isSelected = radioTag.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setRadioTag(tag)}
                    className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-[8px] text-xs font-medium border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                      isSelected
                        ? 'bg-[#1D1D24] border-[var(--once-border-strong)] text-[var(--once-text-primary)]'
                        : 'bg-transparent border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.03]'
                    }`}
                  >
                    {tag === 'all' ? 'All Vibes' : `#${tag}`}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-3 flex-1 min-h-0 min-w-0 w-full overflow-y-auto overflow-x-hidden pr-1 once-scroll divide-y divide-[var(--once-border-hairline)]">
            {listContent}
          </div>
        </div>
      )}

      {activeTab === 'info' && (
        <div className="flex-1 min-h-0 overflow-y-auto pt-5 pr-2 once-scroll">
          {!currentStation ? (
            <div className="py-12 text-center text-sm text-[var(--once-text-muted)]">
              Select a live station to inspect its broadcast profile.
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[var(--once-text-muted)]">
                      Live Global Broadcast Profile
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[var(--once-text-primary)] mt-1 break-words">
                      {currentStation.title}
                    </h3>
                    <p className="text-sm text-[var(--once-text-secondary)] mt-1 break-words">
                      {currentStation.artist}
                    </p>
                  </div>

                  {currentStation.homepage && (
                    <a
                      href={currentStation.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--once-accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Website</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {currentStation.tags.length > 0 && (
                  <p className="mt-3 text-xs text-[var(--once-text-muted)] leading-relaxed">
                    {currentStation.tags.join('  ·  ')}
                  </p>
                )}
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-[var(--once-border-hairline)]">
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">Country</dt>
                  <dd className="mt-1 text-sm font-medium text-[var(--once-text-primary)] truncate">
                    {currentStation.country}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">Audio Stream</dt>
                  <dd className="mt-1 text-sm font-mono-tabular text-[var(--once-text-primary)] truncate">
                    {currentStation.bitrate || 128} kbps · {currentStation.codec}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">Language</dt>
                  <dd className="mt-1 text-sm font-medium text-[var(--once-text-primary)] truncate capitalize">
                    {currentStation.language || 'Multilingual'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">City / Region</dt>
                  <dd className="mt-1 text-sm font-medium text-[var(--once-text-primary)] truncate">
                    {currentStation.state || 'National'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">Community Votes</dt>
                  <dd className="mt-1 text-sm font-mono-tabular text-[var(--once-text-primary)]">
                    {formatCompactCount(currentStation.votes || 0)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--once-text-muted)]">Plays Logged</dt>
                  <dd className="mt-1 text-sm font-mono-tabular text-[var(--once-text-primary)]">
                    {formatCompactCount(currentStation.clickCount || 0)}
                  </dd>
                </div>
              </dl>

              {currentStation.countryCode && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCountryCode(currentStation.countryCode)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#18181F] hover:bg-[#22222B] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5 text-[var(--once-accent)]" />
                    <span>Explore More from {currentStation.country}</span>
                  </button>

                  {currentStation.homepage && (
                    <a
                      href={currentStation.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-transparent hover:bg-white/[0.04] border border-[var(--once-border-hairline)] text-xs font-medium text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] transition-colors"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>Open Broadcaster Site</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}