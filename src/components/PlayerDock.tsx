import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Loader2,
  Moon,
  Pause,
  Play,
  Share2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StationArtwork } from './StationArtwork';
import { usePlayerStore } from '../store/usePlayerStore';

const SLEEP_OPTIONS = [
  { label: 'Off', minutes: null },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
] as const;

/*
 * DOCU: Formats a number of seconds as m:ss
 * @param {number} totalSec - Seconds remaining
 * @returns {string} - Text such as "14:05"
 *
 */
function formatCountdown(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function PlayerDock() {
  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const streetAmbienceVolume = usePlayerStore((s) => s.streetAmbienceVolume);
  const sleepMinutes = usePlayerStore((s) => s.sleepMinutes);
  const sleepRemainingSec = usePlayerStore((s) => s.sleepRemainingSec);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrev = usePlayerStore((s) => s.playPrev);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setStreetAmbienceVolume = usePlayerStore((s) => s.setStreetAmbienceVolume);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);

  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const sleepMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sleepMenuOpen) return;

    const onPointerDown = (e: MouseEvent) => {
      if (sleepMenuRef.current && !sleepMenuRef.current.contains(e.target as Node)) {
        setSleepMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSleepMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sleepMenuOpen]);

  const volumePct = (isMuted ? 0 : volume) * 100;
  const ambiencePct = streetAmbienceVolume * 100;

  return (
    <div className="fixed bottom-3 sm:bottom-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-[1200px] mx-auto pointer-events-auto rounded-[16px] bg-[#121216] lg:bg-[var(--once-bg-glass)] lg:backdrop-blur-xl border border-[var(--once-border-strong)] shadow-[0_20px_50px_rgba(0,0,0,0.75)] px-3.5 sm:px-5 py-2.5 lg:py-0 lg:h-[72px] flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-5">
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

          {/* Right: desktop rain mixer and radio volume */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div
              className="hidden lg:flex items-center gap-2 pr-1 border-r border-[var(--once-border-hairline)]"
              title="City rain & street ambience"
            >
              <button
                type="button"
                onClick={() => setStreetAmbienceVolume(streetAmbienceVolume > 0 ? 0 : 0.45)}
                aria-label={
                  streetAmbienceVolume > 0 ? 'Mute rain ambience' : 'Enable rain ambience'
                }
                className={`p-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                  streetAmbienceVolume > 0
                    ? 'text-[var(--once-accent)]'
                    : 'text-[var(--once-text-muted)] hover:text-[var(--once-text-primary)]'
                }`}
              >
                <CloudRain className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={streetAmbienceVolume}
                aria-label="Rain ambience volume"
                onChange={(e) => setStreetAmbienceVolume(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, var(--once-accent) ${ambiencePct}%, rgba(255,255,255,0.12) ${ambiencePct}%)`,
                }}
                className="once-range w-16 h-1 rounded-full mr-2"
              />
            </div>

            <div ref={sleepMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setSleepMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={sleepMenuOpen}
                aria-label="Sleep timer"
                className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[10px] border text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                  sleepMinutes
                    ? 'bg-[var(--once-accent-soft)] border-[var(--once-accent)]/40 text-[var(--once-text-primary)]'
                    : 'bg-[#17171D] border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:border-[var(--once-border-strong)]'
                }`}
              >
                <Moon
                  className={`w-3.5 h-3.5 ${sleepMinutes ? 'text-[var(--once-accent)]' : ''}`}
                />
                <span className="font-mono-tabular hidden sm:inline">
                  {sleepMinutes ? formatCountdown(sleepRemainingSec) : 'Sleep'}
                </span>
              </button>

              {sleepMenuOpen && (
                <div
                  role="menu"
                  aria-label="Sleep timer duration"
                  className="absolute right-0 bottom-11 w-36 rounded-[12px] bg-[#121216]/95 backdrop-blur-xl border border-[var(--once-border-strong)] shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-1.5 z-50"
                >
                  <p className="px-2.5 py-1 text-[11px] text-[var(--once-text-muted)]">
                    Fade-Out Timer
                  </p>
                  {SLEEP_OPTIONS.map((opt) => {
                    const selected = sleepMinutes === opt.minutes;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSleepTimer(opt.minutes);
                          setSleepMenuOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[var(--once-accent-soft)] text-[var(--once-text-primary)]'
                            : 'text-[var(--once-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--once-text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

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

            <button
              type="button"
              disabled={!currentStation}
              onClick={() => setShareModalOpen(true)}
              aria-label="Share Station Card"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-[10px] bg-[#1A1A22] hover:bg-[#23232D] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Share Card</span>
            </button>
          </div>
        </div>

        {/* Mobile and tablet mixer strip keeps volume always visible */}
        <div className="flex lg:hidden items-center justify-between gap-3 sm:gap-4 pt-2 mt-2 border-t border-white/[0.06] w-full min-w-0">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setStreetAmbienceVolume(streetAmbienceVolume > 0 ? 0 : 0.45)}
              aria-label={
                streetAmbienceVolume > 0 ? 'Mute rain ambience' : 'Enable rain ambience'
              }
              className={`p-1 rounded-md transition-colors shrink-0 ${
                streetAmbienceVolume > 0
                  ? 'text-[var(--once-accent)]'
                  : 'text-[var(--once-text-muted)] hover:text-[var(--once-text-primary)]'
              }`}
            >
              <CloudRain className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] text-[var(--once-text-muted)] shrink-0">Rain</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={streetAmbienceVolume}
              aria-label="Rain ambience volume"
              onChange={(e) => setStreetAmbienceVolume(Number(e.target.value))}
              style={{
                background: `linear-gradient(to right, var(--once-accent) ${ambiencePct}%, rgba(255,255,255,0.12) ${ambiencePct}%)`,
              }}
              className="once-range flex-1 min-w-0 w-full h-1 rounded-full"
            />
          </div>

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