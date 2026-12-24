import { useEffect, useState } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';

const BAR_SPEEDS = ['0.7s', '1s', '0.6s', '0.9s', '0.75s'];

export function SplashScreen() {
  const loadingFeed = usePlayerStore((s) => s.loadingFeed);
  const [minTimeDone, setMinTimeDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    const minId = window.setTimeout(() => setMinTimeDone(true), 1200);
    const maxId = window.setTimeout(() => setTimedOut(true), 8000);
    return () => {
      window.clearTimeout(minId);
      window.clearTimeout(maxId);
    };
  }, []);

  if (removed) return null;

  const ready = timedOut || (minTimeDone && !loadingFeed);

  return (
    <div
      role="status"
      onTransitionEnd={() => ready && setRemoved(true)}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-[var(--once-bg-page)] transition-opacity duration-500 ${
        ready ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="w-36 h-36 rounded-full bg-[#09090B] vinyl-grooves border border-white/10 flex items-center justify-center animate-spin [animation-duration:2s] motion-reduce:animate-none"
      >
        <div className="w-14 h-14 rounded-full bg-[var(--once-accent)] flex items-start justify-center pt-2">
          <div className="w-2 h-2 rounded-full bg-[#0A0A0C]" />
        </div>
      </div>

      <p className="font-display text-xl font-bold">AtlasFM</p>

      <div aria-hidden="true" className="flex items-end gap-1 h-6">
        {BAR_SPEEDS.map((speed) => (
          <span
            key={speed}
            className="eq-bar-active w-1 h-full rounded-full bg-[var(--once-accent)]"
            style={{ '--eq-speed': speed } as React.CSSProperties}
          />
        ))}
      </div>

      <p className="text-xs text-[var(--once-text-muted)]">Tuning the world dial...</p>
    </div>
  );
}