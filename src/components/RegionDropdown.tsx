import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { WORLD_REGIONS } from '../store/usePlayerStore';

interface RegionDropdownProps {
  value: string;
  onChange: (code: string) => void;
}

export function RegionDropdown({ value, onChange }: RegionDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected = WORLD_REGIONS.find((r) => r.code === value) || WORLD_REGIONS[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Filter by region"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-3 h-10 w-full sm:w-auto sm:min-w-[164px] px-3.5 rounded-[10px] bg-[#0D0D10] border text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
          open
            ? 'border-[var(--once-accent)]/70 text-[var(--once-text-primary)]'
            : 'border-[var(--once-border-hairline)] hover:border-[var(--once-border-strong)] text-[var(--once-text-primary)]'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Globe
            className="w-3.5 h-3.5 text-[var(--once-text-muted)] shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{selected.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--once-text-secondary)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--once-text-primary)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="World regions"
          className="absolute left-0 mt-2 z-30 w-[240px] sm:w-[256px] max-w-[calc(100vw-2rem)] rounded-[12px] bg-[#121216]/95 backdrop-blur-xl border border-[var(--once-border-strong)] shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-1.5 max-h-[296px] overflow-y-auto once-scroll"
        >
          {WORLD_REGIONS.map((region) => {
            const active = region.code === value;
            return (
              <button
                key={region.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(region.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] text-left transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)] ${
                  active
                    ? 'bg-[var(--once-accent-soft)] text-[var(--once-text-primary)]'
                    : 'text-[var(--once-text-secondary)] hover:bg-white/[0.05] hover:text-[var(--once-text-primary)]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--once-text-primary)] truncate">
                    {region.label}
                  </p>
                  <p className="text-[11px] text-[var(--once-text-muted)] truncate">
                    {region.cityHint}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-[11px] text-[var(--once-text-muted)]">
                    {region.code}
                  </span>
                  {active && (
                    <Check
                      className="w-3.5 h-3.5 text-[var(--once-accent)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}