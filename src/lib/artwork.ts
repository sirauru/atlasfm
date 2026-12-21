import obsidianCover from '../assets/images/vinyl_cover_obsidian.webp';
import jazzNoirCover from '../assets/images/vinyl_cover_jazz_noir.webp';
import lofiTapeCover from '../assets/images/vinyl_cover_lofi_tape.webp';

const FALLBACK_COVERS = [obsidianCover, jazzNoirCover, lofiTapeCover];

export const FAILED_ARTWORK_URLS = new Set<string>();
export const VERIFIED_ARTWORK_DIMS = new Map<string, { width: number; height: number }>();

const BLOCKED_ARTWORK_HOSTS = [
  'facebook.com',
  'fb.com',
  'fbcdn.net',
  'fbsbx.com',
  'messenger.com',
  'play.google.com',
  'play-lh.googleusercontent.com',
  'market.android.com',
  'apps.apple.com',
  'itunes.apple.com',
  'instagram.com',
  'cdninstagram.com',
  'twitter.com',
  'x.com',
  't.co',
  'twimg.com',
  'youtube.com',
  'youtu.be',
  'ytimg.com',
  'tiktok.com',
  'tiktokcdn.com',
  'whatsapp.com',
  'wa.me',
  't.me',
  'telegram.org',
  'telegram.me',
  'discord.com',
  'discord.gg',
  'discordapp.com',
  'linkedin.com',
  'licdn.com',
  'spotify.com',
  'scdn.co',
  'twitch.tv',
  'pinterest.com',
  'reddit.com',
  'vimeo.com',
  'github.com',
  'githubusercontent.com',
  'gstatic.com',
  'linktr.ee',
  'bit.ly',
  'tinyurl.com',
];

/*
 * DOCU: Checks that an artwork url is safe to load and is not a social icon or favicon
 * @param {string} url - Artwork address from the station directory
 * @returns {boolean} - True when the url can be used
 *
 */
export function isValidStationArtworkUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  if (!trimmed.startsWith('https://')) return false;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (
      BLOCKED_ARTWORK_HOSTS.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
      )
    ) {
      return false;
    }
    if (
      (host.includes('google.') && pathLower.includes('/s2/favicons')) ||
      pathLower.includes('faviconv2')
    ) {
      return false;
    }
    if (pathLower.endsWith('.ico')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/*
 * DOCU: Picks a local cover by genre, or by a hash of the seed when the genre has no match
 * @param {string} seed - Stable value such as the station id
 * @param {string} genre - Station genre
 * @returns {string} - Image path of the fallback cover
 *
 */
export function getFallbackArtwork(seed: string, genre = ''): string {
  const g = genre.toLowerCase();
  if (g.includes('jazz') || g.includes('soul') || g.includes('blues')) {
    return jazzNoirCover;
  }
  if (g.includes('lofi') || g.includes('lo-fi') || g.includes('chill') || g.includes('ambient')) {
    return lofiTapeCover;
  }
  if (g.includes('electronic') || g.includes('techno') || g.includes('vinyl')) {
    return obsidianCover;
  }

  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COVERS[hash % FALLBACK_COVERS.length];
}

/*
 * DOCU: Returns the station artwork when usable, otherwise the fallback cover
 * @param {string | undefined} url - Artwork address from the station directory
 * @param {string} seed - Stable value such as the station id
 * @param {string} genre - Station genre
 * @returns {string} - Image path or url
 *
 */
export function resolveSafeArtwork(
  url: string | undefined,
  seed: string,
  genre?: string
): string {
  if (url && isValidStationArtworkUrl(url) && !FAILED_ARTWORK_URLS.has(url)) {
    return url;
  }
  return getFallbackArtwork(seed, genre);
}

/*
 * DOCU: Picks a warm accent color for a station from its genre, or from a hash of the seed
 * @param {string} seed - Stable value such as the station id
 * @param {string} genre - Station genre
 * @returns {string} - RGB values as "r, g, b"
 *
 */
export function getAmbientColorPalette(seed: string, genre = ''): string {
  const g = genre.toLowerCase();
  if (g.includes('jazz')) return '212, 138, 72';
  if (g.includes('lofi') || g.includes('chill')) return '198, 114, 78';
  if (g.includes('ambient') || g.includes('electronic')) return '96, 134, 178';
  if (g.includes('rock') || g.includes('indie')) return '204, 102, 74';

  const palettes = ['224, 122, 63', '112, 142, 184', '194, 138, 84', '142, 124, 176'];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 33 + seed.charCodeAt(i)) >>> 0;
  }
  return palettes[hash % palettes.length];
}

/*
 * DOCU: Formats a number of seconds as m:ss
 * @param {number} seconds - Length in seconds
 * @returns {string} - Text such as "3:07", or "0:00" for invalid input
 *
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/*
 * DOCU: Shortens a large count, for example 12400 becomes 12.4k
 * @param {number} count - Number to shorten
 * @returns {string} - Short text, or "0" for invalid input
 *
 */
export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}