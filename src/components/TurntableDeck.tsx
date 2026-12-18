import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Heart,
  Loader2,
  Moon,
  Pause,
  Play,
  Radio,
  Share2,
  Sun,
} from 'lucide-react';
import { Card, Flex } from './once/OncePrimitives';
import { StationArtwork } from './StationArtwork';
import { usePlayerStore } from '../store/usePlayerStore';
import { webAudioFx } from '../lib/webAudioFx';
import { StationWeather } from '../types/music';

function WeatherIcon({ weather }: { weather: StationWeather }) {
  if (weather.weatherMood === 'rain') {
    return <CloudRain className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />;
  }
  if (weather.weatherMood === 'storm') {
    return <CloudLightning className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />;
  }
  if (weather.weatherMood === 'snow') {
    return <CloudSnow className="w-3.5 h-3.5 text-blue-200 shrink-0" aria-hidden="true" />;
  }
  if (weather.weatherMood === 'clear') {
    if (weather.isDay) {
      return <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />;
    }
    return <Moon className="w-3.5 h-3.5 text-indigo-300 shrink-0" aria-hidden="true" />;
  }
  return (
    <Cloud
      className="w-3.5 h-3.5 text-[var(--once-text-secondary)] shrink-0"
      aria-hidden="true"
    />
  );
}

function LiveFrequencyCanvas({ active, buffering }: { active: boolean; buffering: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const barCount = 20;
    const smoothed = new Array<number>(barCount).fill(0.12);
    let rafId = 0;
    let phase = 0;

    const render = () => {
      phase += 0.06;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const fftBins = active && !buffering ? webAudioFx.sampleAnalyserBins(barCount) : [];
      const barWidth = 3;
      const gap = (w - barCount * barWidth) / (barCount - 1);

      for (let i = 0; i < barCount; i += 1) {
        let target = 0.1;

        if (active && !buffering) {
          const fftVal = fftBins[i] || 0;
          const harmonic =
            0.22 +
            0.34 * Math.abs(Math.sin(phase * (1.1 + i * 0.08) + i * 0.65)) +
            0.22 * Math.abs(Math.cos(phase * 0.7 - i * 0.4));
          target = Math.min(1, Math.max(fftVal * 1.4, harmonic));
        }

        smoothed[i] += (target - smoothed[i]) * 0.22;
        const barH = Math.max(3, smoothed[i] * (h - 4));
        const x = i * (barWidth + gap);
        const y = h - barH;

        ctx.fillStyle = active && !buffering ? '#E07A3F' : 'rgba(113, 113, 122, 0.45)';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 1.5);
        ctx.fill();
      }

      if (active) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active, buffering]);

  return (
    <div
      className="hidden sm:flex items-center px-2.5 py-1.5 rounded-lg bg-[#0D0D10] border border-[var(--once-border-hairline)] shrink-0"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} width={96} height={28} className="block" />
    </div>
  );
}

export function TurntableDeck() {
  const currentStation = usePlayerStore((s) => s.currentStation);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const favorites = usePlayerStore((s) => s.favorites);
  const streamNotice = usePlayerStore((s) => s.streamNotice);
  const weather = usePlayerStore((s) => s.weather);
  const loadingWeather = usePlayerStore((s) => s.loadingWeather);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);
  const clearStreamNotice = usePlayerStore((s) => s.clearStreamNotice);

  const isSaved = currentStation ? favorites.some((f) => f.id === currentStation.id) : false;
  const activeSpin = Boolean(currentStation && isPlaying);

  let weatherInfo: ReactNode;

  if (weather) {
    weatherInfo = (
      <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[var(--once-text-secondary)] min-w-0 overflow-hidden">
        <WeatherIcon weather={weather} />
        <span className="font-mono-tabular text-[var(--once-text-primary)] shrink-0">
          {weather.localTime || (weather.isDay ? 'Day' : 'Night')}
        </span>
        {weather.temperatureC !== null && (
          <>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="font-mono-tabular shrink-0">{weather.temperatureC}°C</span>
          </>
        )}
        <span aria-hidden="true" className="shrink-0">·</span>
        <span className="truncate min-w-0">{weather.weatherLabel}</span>
      </div>
    );
  } else if (loadingWeather && currentStation) {
    weatherInfo = (
      <span className="text-xs text-[var(--once-text-muted)] truncate">
        Syncing local atmosphere...
      </span>
    );
  } else {
    weatherInfo = (
      <span className="text-xs font-medium text-[var(--once-text-secondary)] tracking-wide truncate">
        Live Broadcast Deck
      </span>
    );
  }

  return (
    <Card className="relative overflow-hidden flex flex-col justify-between h-full">
      {/* Top deck info and on-air status */}
      <Flex
        align="center"
        justify="between"
        gap="sm"
        className="pb-4 border-b border-[var(--once-border-hairline)]"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          {weatherInfo}
        </div>

        {currentStation && isPlaying && !isBuffering ? (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--once-accent)] shrink-0">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--once-accent)] animate-pulse"
              aria-hidden="true"
            />
            On Air
          </span>
        ) : (
          <span className="font-mono-tabular text-xs text-[var(--once-text-muted)] shrink-0">
            {isBuffering && isPlaying ? 'Tuning...' : 'Standby'}
          </span>
        )}
      </Flex>

      {/* Stream recovery notice */}
      {streamNotice && (
        <div
          role="status"
          className="mt-3 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white/[0.04] border border-[var(--once-border-hairline)] text-xs text-[var(--once-text-secondary)]"
        >
          <span className="truncate">{streamNotice}</span>
          <button
            type="button"
            onClick={clearStreamNotice}
            className="text-[var(--once-text-primary)] hover:underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tablet horizontal split (md), vertical stack on desktop and mobile */}
      <div className="flex flex-col md:flex-row lg:flex-col items-center md:items-stretch justify-between gap-6 md:gap-8 lg:gap-0 flex-1 min-w-0">
        {/* Vinyl platter and pivoting tonearm */}
        <div className="relative flex items-center justify-center py-6 md:py-5 lg:py-8 my-auto shrink-0 max-w-full">
          <div className="relative w-[224px] h-[224px] sm:w-[272px] sm:h-[272px] md:w-[244px] md:h-[244px] lg:w-[300px] lg:h-[300px] select-none">
            <div
              className="absolute inset-0 rounded-full bg-[#16161B] border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
              aria-hidden="true"
            />
            <div
              className="absolute inset-[6px] rounded-full border border-dashed border-white/[0.09]"
              aria-hidden="true"
            />

            <div
              className={`absolute inset-[14px] rounded-full bg-[#09090B] vinyl-grooves shadow-[inset_0_0_20px_rgba(0,0,0,0.9)] flex items-center justify-center ${
                activeSpin ? 'vinyl-disc-spinning' : 'vinyl-disc-paused'
              }`}
            >
              <div className="absolute inset-0 rounded-full border border-white/[0.08] pointer-events-none" />

              <div className="relative w-[42%] h-[42%] rounded-full overflow-hidden border-[3px] border-[#1B1B22] shadow-[0_0_24px_rgba(0,0,0,0.85)] bg-[#141418]">
                <StationArtwork
                  url={currentStation?.artworkUrl}
                  seed={currentStation?.id || 'atlasfm-default'}
                  genre={currentStation?.genre || 'vinyl'}
                  alt={
                    currentStation
                      ? `${currentStation.title} station badge`
                      : 'Turntable album label'
                  }
                  minResolution={64}
                  className="w-full h-full"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/10 pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              <div
                className="absolute w-3.5 h-3.5 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-500 border border-black/60 shadow-inner"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!currentStation}
              aria-label={isPlaying ? 'Pause radio stream' : 'Play radio stream'}
              className="group absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center bg-black/55 hover:bg-black/75 border border-white/20 text-white backdrop-blur-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] disabled:opacity-40"
            >
              {isBuffering && isPlaying ? (
                <Loader2 className="w-5 h-5 animate-spin text-[var(--once-accent)]" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current translate-x-0.5" />
              )}
            </button>

            {/* Pivoting tonearm assembly */}
            <div
              className="pointer-events-none absolute -top-2 right-0 w-24 h-44"
              aria-hidden="true"
            >
              <div className="absolute top-2 right-2 w-12 h-12 rounded-full bg-gradient-to-b from-[#2A2A32] to-[#17171C] border border-white/15 shadow-lg flex items-center justify-center">
                <div className="w-6 h-6 rounded-full bg-[#101014] border border-white/10" />
              </div>

              <div
                className="absolute top-8 right-8 origin-top-right transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  transform: activeSpin ? 'rotate(18deg)' : 'rotate(-14deg)',
                }}
              >
                <div className="absolute -top-5 -right-1 w-4 h-6 rounded-sm bg-gradient-to-r from-zinc-500 to-zinc-700 border border-white/15" />
                <div className="w-[4px] h-28 sm:h-32 lg:h-36 rounded-full bg-gradient-to-r from-zinc-300 via-zinc-400 to-zinc-600 shadow-[2px_4px_10px_rgba(0,0,0,0.65)]" />
                <div className="absolute -bottom-3 -left-2 w-4 h-7 rounded-[3px] bg-[#1E1E26] border border-white/20 rotate-[18deg] shadow-md">
                  <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[var(--once-accent)]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Station info and deck actions */}
        <div className="w-full min-w-0 flex-1 flex flex-col justify-center lg:justify-end pt-4 md:pt-0 lg:pt-4 border-t md:border-t-0 lg:border-t border-[var(--once-border-hairline)] space-y-4">
          <div className="flex items-end justify-between gap-4 w-full min-w-0">
            <div className="min-w-0 flex-1 overflow-hidden">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--once-text-primary)] leading-tight truncate">
                {currentStation ? currentStation.title : 'Select a station from the world dial'}
              </h2>
              <p className="mt-1 text-sm text-[var(--once-text-secondary)] truncate">
                {currentStation ? currentStation.artist : 'Global Community Radio'}
              </p>
              {currentStation && (
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--once-text-muted)] font-mono-tabular">
                  <span>{currentStation.countryCode || 'INTL'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[140px]">{currentStation.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentStation.bitrate || 128} kbps</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentStation.codec}</span>
                </div>
              )}
            </div>

            <LiveFrequencyCanvas active={activeSpin} buffering={isBuffering} />
          </div>

          <Flex align="center" justify="between" gap="sm" wrap className="pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!currentStation}
                onClick={() => currentStation && toggleFavorite(currentStation)}
                className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] disabled:opacity-40 ${
                  isSaved
                    ? 'bg-[var(--once-accent-soft)] border-[var(--once-accent)]/40 text-[var(--once-text-primary)]'
                    : 'bg-[#17171D] border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:border-[var(--once-border-strong)]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    isSaved ? 'fill-[var(--once-accent)] text-[var(--once-accent)]' : ''
                  }`}
                />
                <span>{isSaved ? 'Saved in Crate' : 'Save Station'}</span>
              </button>

              <button
                type="button"
                disabled={!currentStation}
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-medium bg-[#17171D] border border-[var(--once-border-hairline)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:border-[var(--once-border-strong)] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] disabled:opacity-40"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Card</span>
              </button>
            </div>

            {currentStation?.homepage && (
              <a
                href={currentStation.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--once-text-muted)] hover:text-[var(--once-text-primary)] transition-colors whitespace-nowrap shrink-0"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Station Site</span>
              </a>
            )}
          </Flex>
        </div>
      </div>
    </Card>
  );
}