import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const radioCache = new Map<string, CacheEntry<unknown>>();

/*
 * DOCU: Runs fetch and aborts the request when the time limit is reached
 * @param {string} url - Request address
 * @param {RequestInit} options - Standard fetch options
 * @param {number} timeoutMs - Time limit in milliseconds
 * @returns {Promise<Response>} - Fetch response
 *
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

interface NormalizedStation {
  id: string;
  kind: 'radio';
  title: string;
  artist: string;
  country: string;
  state: string;
  countryCode: string;
  language: string;
  bitrate: number;
  codec: string;
  genre: string;
  tags: string[];
  artworkUrl: string;
  streamUrl: string;
  homepage: string;
  votes: number;
  clickCount: number;
}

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
 * DOCU: Returns a clean https artwork url, or an empty string when the url is blocked or unusable
 * @param {unknown} raw - Favicon value from the upstream API
 * @returns {string} - Safe artwork url or empty string
 *
 */
function sanitizeStationArtworkUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (
      BLOCKED_ARTWORK_HOSTS.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
      )
    ) {
      return '';
    }
    if (
      (host.includes('google.') && pathLower.includes('/s2/favicons')) ||
      pathLower.includes('faviconv2')
    ) {
      return '';
    }
    if (pathLower.endsWith('.ico')) {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

const RADIO_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
];

/*
 * DOCU: Converts raw Radio Browser rows into app station objects and removes duplicates
 * @param {Array<Record<string, unknown>>} raw - Rows from the upstream API
 * @param {string} safeTag - Active genre tag, used as the genre fallback
 * @returns {NormalizedStation[]} - Clean station list
 *
 */
function normalizeStationsList(
  raw: Array<Record<string, unknown>>,
  safeTag: string
): NormalizedStation[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();
  const normalized: NormalizedStation[] = [];

  for (const st of raw) {
    const resolved = typeof st.url_resolved === 'string' ? st.url_resolved.trim() : '';
    if (!resolved.startsWith('https://')) continue;

    const title = String(st.name || 'Live Station').trim();
    if (!title) continue;

    const normUrl = resolved.toLowerCase();
    const normName = title.toLowerCase();
    if (seenUrls.has(normUrl) || seenNames.has(normName)) continue;
    seenUrls.add(normUrl);
    seenNames.add(normName);

    const tagsRaw = typeof st.tags === 'string' ? st.tags : '';
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    const country = typeof st.country === 'string' ? st.country.trim() : '';
    const state = typeof st.state === 'string' ? st.state.trim() : '';
    const countryCode =
      typeof st.countrycode === 'string' ? st.countrycode.trim().toUpperCase() : '';

    const originParts = [state, country].filter(Boolean);
    const artistLabel = originParts.length > 0 ? originParts.join(', ') : 'Global Broadcast';

    normalized.push({
      id: String(st.stationuuid || resolved),
      kind: 'radio',
      title,
      artist: artistLabel,
      country: country || 'International',
      state,
      countryCode,
      language: typeof st.language === 'string' ? st.language.trim() : '',
      bitrate: typeof st.bitrate === 'number' ? st.bitrate : 128,
      codec: typeof st.codec === 'string' && st.codec ? st.codec.toUpperCase() : 'MP3',
      genre: tags[0] || (safeTag !== 'all' ? safeTag : 'music'),
      tags: tags.slice(0, 6),
      artworkUrl: sanitizeStationArtworkUrl(st.favicon),
      streamUrl: resolved,
      homepage:
        typeof st.homepage === 'string' && st.homepage.startsWith('http') ? st.homepage : '',
      votes: typeof st.votes === 'number' ? st.votes : 0,
      clickCount: typeof st.clickcount === 'number' ? st.clickcount : 0,
    });
  }

  return normalized;
}

/*
 * DOCU: Fetches several JSON urls in small parallel batches and merges the rows
 * @param {string[]} urls - Request addresses
 * @param {number} batchSize - Requests sent at the same time
 * @param {number} timeoutMs - Time limit per request in milliseconds
 * @returns {Promise<Array<Record<string, unknown>>>} - Merged rows from every successful response
 *
 */
async function fetchJsonInBatches(
  urls: string[],
  batchSize = 8,
  timeoutMs = 9000
): Promise<Array<Record<string, unknown>>> {
  const raw: Array<Record<string, unknown>> = [];
  for (let i = 0; i < urls.length; i += batchSize) {
    const chunk = urls.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      chunk.map((url) =>
        fetchWithTimeout(
          url,
          {
            headers: {
              Accept: 'application/json',
              'User-Agent': 'AtlasFM/1.0 (hello@atlasfm.app)',
            },
          },
          timeoutMs
        )
      )
    );
    for (const r of settled) {
      if (r.status !== 'fulfilled' || !r.value.ok) continue;
      try {
        const json = (await r.value.json()) as Array<Record<string, unknown>>;
        if (Array.isArray(json)) raw.push(...json);
      } catch {
        // Ignore malformed upstream chunk
      }
    }
  }
  return raw;
}

app.get('/api/radio/stations', async (req, res) => {
  const rawTag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : 'all';
  const rawCountry =
    typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : 'ALL';
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  const safeTag = rawTag.replace(/[^a-z0-9\- ]/g, '').slice(0, 32) || 'all';
  const safeCountry = rawCountry.replace(/[^A-Z]/g, '').slice(0, 3) || 'ALL';
  const safeQuery = rawQuery.slice(0, 60);

  const cacheKey = `list::${safeTag}::${safeCountry}::${safeQuery.toLowerCase()}`;
  const cached = radioCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.data);
    return;
  }

  for (const mirror of RADIO_MIRRORS) {
    try {
      const params = new URLSearchParams({
        limit: '160',
        hidebroken: 'true',
        order: 'clickcount',
        reverse: 'true',
      });
      if (safeTag !== 'all') params.set('tag', safeTag);
      if (safeCountry !== 'ALL' && safeCountry.length === 2) {
        params.set('countrycode', safeCountry);
      }
      if (safeQuery) params.set('name', safeQuery);

      const url = `${mirror}/json/stations/search?${params.toString()}`;
      const raw = await fetchJsonInBatches([url], 1, 9000);
      if (raw.length === 0) continue;

      const payload = { stations: normalizeStationsList(raw, safeTag).slice(0, 96) };
      radioCache.set(cacheKey, { data: payload, expiresAt: Date.now() + 1000 * 60 * 5 });
      res.json(payload);
      return;
    } catch {
      // Try next mirror
    }
  }

  res.status(502).json({ error: 'Global radio directory mirrors temporarily unreachable.' });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VibeCrate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();