import { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { StationArtwork } from './StationArtwork';
import { usePlayerStore } from '../store/usePlayerStore';
import { getFallbackArtwork, resolveSafeArtwork } from '../lib/artwork';

/*
 * DOCU: Loads an image so it can be drawn on a canvas
 * @param {string} src - Image address
 * @param {boolean} useCors - Sets anonymous cross-origin loading when true
 * @returns {Promise<HTMLImageElement>} - Loaded image element
 * @throws {Event} - Image load error
 *
 */
function loadImage(src: string, useCors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (useCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function ShareVinylModal() {
  const open = usePlayerStore((s) => s.shareModalOpen);
  const currentStation = usePlayerStore((s) => s.currentStation);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);

  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, setShareModalOpen]);

  if (!open || !currentStation) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?q=${encodeURIComponent(currentStation.title)}${
          currentStation.countryCode
            ? `&country=${encodeURIComponent(currentStation.countryCode)}`
            : ''
        }`
      : 'https://atlasfm.app';

  const qrSrc = `/api/qr?data=${encodeURIComponent(shareUrl)}`;
  const fallbackArt = getFallbackArtwork(currentStation.id, currentStation.genre);
  const coverSrc = resolveSafeArtwork(
    currentStation.artworkUrl,
    currentStation.id,
    currentStation.genre
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadCard = async () => {
    setDownloading(true);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0A0A0C';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#121216';
      ctx.beginPath();
      ctx.roundRect(40, 40, 820, 1000, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#E07A3F';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('LIVE ON ATLASFM WORLD RADIO', 88, 108);

      let coverImg: HTMLImageElement;
      try {
        coverImg = await loadImage(coverSrc, true);
      } catch {
        coverImg = await loadImage(fallbackArt, false);
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(640, 390, 195, 0, Math.PI * 2);
      ctx.fillStyle = '#070709';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(88, 150, 480, 480, 18);
      ctx.clip();
      ctx.drawImage(coverImg, 88, 150, 480, 480);
      ctx.restore();

      ctx.fillStyle = '#F4F4F6';
      ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
      const titleText =
        currentStation.title.length > 28
          ? `${currentStation.title.slice(0, 27)}…`
          : currentStation.title;
      ctx.fillText(titleText, 88, 708);

      ctx.fillStyle = '#A1A1AA';
      ctx.font = '500 26px "DM Sans", sans-serif';
      const originText =
        currentStation.artist.length > 36
          ? `${currentStation.artist.slice(0, 35)}…`
          : currentStation.artist;
      ctx.fillText(originText, 88, 756);

      ctx.fillStyle = '#71717A';
      ctx.font = '400 20px "JetBrains Mono", monospace';
      ctx.fillText(
        `${currentStation.countryCode || 'INTL'} · ${currentStation.genre} · ${
          currentStation.bitrate || 128
        } kbps ${currentStation.codec}`,
        88,
        804
      );

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(88, 845);
      ctx.lineTo(812, 845);
      ctx.stroke();

      try {
        const qrImg = await loadImage(qrSrc, false);
        ctx.fillStyle = '#F4F4F6';
        ctx.beginPath();
        ctx.roundRect(88, 875, 128, 128, 12);
        ctx.fill();
        ctx.drawImage(qrImg, 94, 881, 116, 116);
      } catch {
        // Skip the QR code when offline
      }

      ctx.fillStyle = '#F4F4F6';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Scan to Tune In Live', 240, 926);
      ctx.fillStyle = '#71717A';
      ctx.font = '400 18px "DM Sans", sans-serif';
      ctx.fillText('AtlasFM — Global Vinyl Discovery Radio', 240, 960);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `atlasfm-${currentStation.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32)}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShareModalOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md overscroll-contain overflow-hidden"
    >
      <div className="relative w-full max-w-[420px] rounded-[20px] bg-[var(--once-bg-surface)] border border-[var(--once-border-strong)] shadow-[0_32px_90px_rgba(0,0,0,0.85)] p-3.5 sm:p-5">
        <div className="flex items-center justify-between pb-2.5 sm:pb-3 border-b border-[var(--once-border-hairline)]">
          <h2
            id="share-card-heading"
            className="font-display text-sm sm:text-base font-semibold text-[var(--once-text-primary)]"
          >
            Share Live Station Card
          </h2>
          <button
            type="button"
            onClick={() => setShareModalOpen(false)}
            aria-label="Close share modal"
            className="p-1.5 rounded-lg text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 sm:mt-4 rounded-[14px] bg-[#0B0B0E] border border-[var(--once-border-hairline)] p-3.5 sm:p-4 space-y-3 sm:space-y-3.5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs">
            <span className="font-medium text-[var(--once-accent)]">On Air Now</span>
            <span className="font-mono-tabular text-[var(--once-text-muted)]">
              LIVE RADIO · {currentStation.countryCode || 'INTL'}
            </span>
          </div>

          <div className="relative flex items-center pr-8 sm:pr-10 overflow-hidden">
            <div className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 rounded-[12px] overflow-hidden border border-white/15 shadow-2xl bg-[#16161C] shrink-0">
              <StationArtwork
                url={currentStation.artworkUrl}
                seed={currentStation.id}
                genre={currentStation.genre}
                alt={currentStation.title}
                minResolution={64}
                className="w-full h-full"
              />
            </div>

            <div
              aria-hidden="true"
              className="absolute right-3 sm:right-5 w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-[#09090B] vinyl-grooves border border-white/10 shadow-xl flex items-center justify-center"
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1C1C24] border border-white/15 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-[#0A0A0C]" />
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--once-text-primary)] truncate">
              {currentStation.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--once-text-secondary)] truncate mt-0.5">
              {currentStation.artist}
            </p>
            <p className="mt-1 font-mono-tabular text-[11px] sm:text-xs text-[var(--once-text-muted)] truncate">
              {currentStation.genre} · {currentStation.bitrate || 128} kbps {currentStation.codec}
            </p>
          </div>

          <div className="pt-2.5 sm:pt-3 border-t border-[var(--once-border-hairline)] flex items-center gap-3">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-[8px] bg-[#F4F4F6] p-1 shrink-0 overflow-hidden">
              <img
                src={qrSrc}
                alt="QR code to tune in"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--once-text-primary)]">
                Scan to Tune In Live
              </p>
              <p className="text-[11px] text-[var(--once-text-muted)] truncate mt-0.5">
                {shareUrl}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 sm:mt-4 flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-[10px] bg-[#18181F] hover:bg-[#22222B] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCard}
            disabled={downloading}
            className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-3.5 rounded-[10px] bg-[var(--once-text-primary)] hover:bg-white text-xs font-semibold text-[#0A0A0C] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Rendering...' : 'Download PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}