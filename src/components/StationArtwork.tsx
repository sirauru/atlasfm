import { useEffect, useState } from 'react';
import {
  FAILED_ARTWORK_URLS,
  VERIFIED_ARTWORK_DIMS,
  getFallbackArtwork,
  isValidStationArtworkUrl,
} from '../lib/artwork';

interface StationArtworkProps {
  url?: string;
  seed: string;
  genre?: string;
  alt: string;
  minResolution?: number;
  className?: string;
}

export function StationArtwork({
  url,
  seed,
  genre = '',
  alt,
  minResolution = 64,
  className = '',
}: StationArtworkProps) {
  const fallbackSrc = getFallbackArtwork(seed, genre);
  const candidateUrl =
    url && isValidStationArtworkUrl(url) && !FAILED_ARTWORK_URLS.has(url) ? url : null;

  const cachedDims = candidateUrl ? VERIFIED_ARTWORK_DIMS.get(candidateUrl) : undefined;
  const cachedValid = Boolean(
    cachedDims && cachedDims.width >= minResolution && cachedDims.height >= minResolution
  );

  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [, setRevision] = useState(0);

  useEffect(() => {
    setLoadedUrl(null);
  }, [candidateUrl]);

  const showExternal = Boolean(candidateUrl && (cachedValid || loadedUrl === candidateUrl));

  return (
    <div className={`relative overflow-hidden bg-[#141418] ${className}`}>
      {/* Local fallback layer prevents flicker or blank frames */}
      <img
        src={fallbackSrc}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-200 ${
          showExternal ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* External artwork fades in only after the load and size check pass */}
      {candidateUrl && (
        <img
          key={candidateUrl}
          src={candidateUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={(e) => {
            const w = e.currentTarget.naturalWidth;
            const h = e.currentTarget.naturalHeight;
            if (w >= minResolution && h >= minResolution) {
              VERIFIED_ARTWORK_DIMS.set(candidateUrl, { width: w, height: h });
              setLoadedUrl(candidateUrl);
            } else {
              FAILED_ARTWORK_URLS.add(candidateUrl);
              setLoadedUrl(null);
              setRevision((n) => n + 1);
            }
          }}
          onError={() => {
            FAILED_ARTWORK_URLS.add(candidateUrl);
            setLoadedUrl(null);
            setRevision((n) => n + 1);
          }}
          className={`absolute inset-0 w-full h-full object-cover bg-[#141418] transition-opacity duration-200 ${
            showExternal ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
    </div>
  );
}