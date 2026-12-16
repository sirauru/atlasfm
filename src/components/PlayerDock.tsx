import {
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StationArtwork } from './StationArtwork';
import { usePlayerStore } from '../store/usePlayerStore';

export function PlayerDock() {
  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);

  const volumePct = (isMuted ? 0 : volume) * 100;

  return (
    <div className="fixed bottom-3 sm:bottom-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-[1200px] mx-auto pointer-events-auto rounded-[16px] bg-[var(--once-bg-glass)] backdrop-blur-xl border border-[var(--once-border-strong)] shadow-[0_20px_50px_rgba(0,0,0,0.75)] px-3.5 sm:px-5 py-2.5 lg:py-0 lg:h-[72px] flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-5">
        {/* Primary row: station summary, transport and desktop sliders */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-4 w-full">
          {/* Left: current station summary */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial lg:w-[235px] overflow-hidden">
            <StationArtwork
              url={currentStation?.artworkUrl}
              seed={currentStation?.id || 'dock-default'}
              genre={currentStation?.genre || 'vinyl'}
              alt={currentStation ? currentStation.title : 'AtlasFM Radio'}
              minResolution={64}
              className="w-10 h-10 rounded-[8px] border border-[var(--once-border-hairline)] shrink-0"
            />
            <div className="min-w-0 flex-1 overflow-hidden">
              <p className="text-xs sm:text-sm font-medium text-[var(--once-text-primary)] truncate">
                {currentStation ? currentStation.title : 'No station tuned'}
              </p>
              <p className="text-[11px] sm:text-xs text-[var(--once-text-secondary)] truncate">
                {currentStation ? currentStation.artist : 'Choose a station from the dial'}
              </p>
            </div>
          </div>

          {/* Center: transport and live broadcast pulse */}
          <div className="flex items-center lg:flex-col lg:justify-center gap-1.5 lg:flex-1 lg:max-w-[340px]">
            <div className="flex items-center gap-1 sm:gap-2.5">
              <button
                type="button"
                onClick={playPrev}
                disabled={!currentStation}
                aria-label="Previous station"
                className="w-9 h-9 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.06] transition-colors disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={!currentStation}
                aria-label={isPlaying ? 'Pause radio' : 'Play radio'}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--once-text-primary)] text-[#0A0A0C] hover:bg-white transition-transform active:scale-95 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
              >
                {isBuffering && isPlaying ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                )}
              </button>

              <button
                type="button"
                onClick={playNext}
                disabled={!currentStation}
                aria-label="Next station"
                className="w-9 h-9 lg:w-8 lg:h-8 rounded-full flex items-center justify-center text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.06] transition-colors disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="hidden lg:flex items-center justify-center gap-2 w-full text-[11px] font-mono-tabular text-[var(--once-text-secondary)]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPlaying && !isBuffering
                    ? 'bg-[var(--once-accent)] animate-pulse'
                    : 'bg-zinc-600'
                }`}
                aria-hidden="true"
              />
              <span
                className={isPlaying && !isBuffering ? 'text-[var(--once-accent)] font-medium' : ''}
              >
                {isBuffering && isPlaying ? 'BUFFERING' : 'LIVE'}
              </span>
              {currentStation && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentStation.countryCode || 'INTL'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentStation.bitrate || 128} kbps {currentStation.codec}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: desktop radio volume */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="hidden lg:flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute volume' : 'Mute volume'}
                className="p-2 rounded-lg text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                aria-label="Volume"
                onChange={(e) => setVolume(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #F4F4F6 ${volumePct}%, rgba(255,255,255,0.14) ${volumePct}%)`,
                }}
                className="once-range w-20 h-1 rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Mobile and tablet mixer strip keeps volume always visible */}
        <div className="flex lg:hidden items-center justify-between gap-3 sm:gap-4 pt-2 mt-2 border-t border-white/[0.06] w-full min-w-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute radio volume' : 'Mute radio volume'}
              className="p-1 rounded-md text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] transition-colors shrink-0"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <span className="text-[11px] text-[var(--once-text-muted)] shrink-0">Radio</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              aria-label="Radio volume"
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right, #F4F4F6 ${volumePct}%, rgba(255,255,255,0.14) ${volumePct}%)`,
              }}
              className="once-range flex-1 min-w-0 w-full h-1 rounded-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}