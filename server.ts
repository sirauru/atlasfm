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
const weatherCache = new Map<string, CacheEntry<unknown>>();
const geoCache = new Map<string, CacheEntry<{ lat: number; lon: number; label: string }>>();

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
  geoLat: number | null;
  geoLong: number | null;
}

const COUNTRY_COORDS: Record<string, { lat: number; lon: number; label: string }> = {
  PH: { lat: 14.5995, lon: 120.9842, label: 'Manila, Philippines' },
  JP: { lat: 35.6762, lon: 139.6503, label: 'Tokyo, Japan' },
  GB: { lat: 51.5072, lon: -0.1276, label: 'London, UK' },
  DE: { lat: 52.52, lon: 13.405, label: 'Berlin, Germany' },
  US: { lat: 40.7128, lon: -74.006, label: 'New York, USA' },
  FR: { lat: 48.8566, lon: 2.3522, label: 'Paris, France' },
  BR: { lat: -23.5505, lon: -46.6333, label: 'São Paulo, Brazil' },
  KR: { lat: 37.5665, lon: 126.978, label: 'Seoul, South Korea' },
  NL: { lat: 52.3676, lon: 4.9041, label: 'Amsterdam, Netherlands' },
  IT: { lat: 45.4642, lon: 9.19, label: 'Milan, Italy' },
  CA: { lat: 43.6532, lon: -79.3832, label: 'Toronto, Canada' },
  AU: { lat: -37.8136, lon: 144.9631, label: 'Melbourne, Australia' },
  ES: { lat: 40.4168, lon: -3.7038, label: 'Madrid, Spain' },
  SE: { lat: 59.3293, lon: 18.0686, label: 'Stockholm, Sweden' },
  MX: { lat: 19.4326, lon: -99.1332, label: 'Mexico City, Mexico' },
  IN: { lat: 19.076, lon: 72.8777, label: 'Mumbai, India' },
  CH: { lat: 47.3769, lon: 8.5417, label: 'Zurich, Switzerland' },
  FI: { lat: 60.1699, lon: 24.9384, label: 'Helsinki, Finland' },
  TR: { lat: 41.0082, lon: 28.9784, label: 'Istanbul, Turkey' },
  AT: { lat: 48.2082, lon: 16.3738, label: 'Vienna, Austria' },
  PL: { lat: 52.2297, lon: 21.0122, label: 'Warsaw, Poland' },
  RU: { lat: 55.7558, lon: 37.6173, label: 'Moscow, Russia' },
  CN: { lat: 31.2304, lon: 121.4737, label: 'Shanghai, China' },
};

/*
 * DOCU: Converts a WMO weather code into a readable label and a simple mood
 * @param {number} code - WMO weather code from Open-Meteo
 * @param {boolean} isDay - True during daylight at the location
 * @returns {{ label: string, mood: string }} - Display label and mood used by the UI
 *
 */
function decodeWmoWeather(
  code: number,
  isDay: boolean
): { label: string; mood: 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' } {
  if (code === 0) return { label: isDay ? 'Clear Sky' : 'Clear Night', mood: 'clear' };
  if (code <= 2) return { label: isDay ? 'Partly Cloudy' : 'Partly Clear', mood: 'cloudy' };
  if (code === 3) return { label: 'Overcast', mood: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Misty Fog', mood: 'cloudy' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: code >= 63 ? 'Rain' : 'Light Rain', mood: 'rain' };
  }
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { label: 'Snowfall', mood: 'snow' };
  }
  if (code >= 95) return { label: 'Thunderstorm', mood: 'storm' };
  return { label: isDay ? 'Mild Air' : 'Night Air', mood: 'cloudy' };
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

const HARD_BLOCKED_TITLE_RE =
  /\b(podcast|podcasts|talk\s*radio|talksport|news\s*radio|newsradio|all\s*news|world\s*service|public\s*radio|bbc\s*radio\s*4|bbc\s*radio\s*5|npr|cnn|fox\s*news|msnbc|cnbc|al\s*jazeera|al\s*arabiya|sky\s*news|bloomberg|espn|sports\s*radio|weather\s*radio|noaa|atc|liveatc|scanner|police|dispatch|traffic\s*radio|audiobook|audio\s*book|storytelling|sermon|quran|koran|coran|qur'an|bible\s*study|torah|church\s*radio|catholic\s*radio|christian\s*talk|educational|distance\s*learning|parliament|senate|government|noticias|notícias|nieuwsradio|info\s*talk|todo\s*noticias|deutschlandfunk|dlf\s*kultur|france\s*info|france\s*inter|france\s*culture|rtl\s*info|rmc\s*info|cadena\s*ser|ondacero|dzrh|dzbb|dzmm|dzxl|dzec|dwiz|dzar|dyhp|dyab|dxdc|rmn|bombo\s*radyo|radyo\s*pilipinas|brigada\s*news|teleradyo)\b|新聞|新闻|电台知讯|中国之声|القرآن|الإخبارية|أخبار/i;

const NON_MUSIC_TAG_RE =
  /\b(talk|podcast|podcasts|speech|spoken|spoken word|discussion|debate|politics|political|journalism|information|info|business|finance|economy|sports|sport|football|soccer|cricket|baseball|basketball|religion|religious|islam|islamic|quran|koran|coran|recitation|christian|catholic|sermon|bible|preaching|buddhist|hindu|jewish|education|educational|distance learning|language learning|comedy|standup|drama|radio drama|audiobook|fiction|weather|traffic|scanner|atc|aviation|police|ham radio|government|parliament|public radio|public service|local programming|news|news talk|world news|business news|sports news|national news|cultural news|noticias|notícias|desporto|nachrichten|wort|aktuelle informationen)\b/i;

const STRONG_MUSIC_TAG_RE =
  /\b(music|pop|rock|jazz|lofi|lo-fi|chill|chillout|ambient|electronic|dance|edm|house|techno|trance|deep house|hiphop|hip-hop|rap|rnb|r&b|soul|funk|disco|blues|classical|opera|indie|alternative|folk|country|reggae|dub|ska|latin|salsa|bossa|samba|metal|punk|emo|hardcore|acoustic|instrumental|soundtrack|anime|kpop|k-pop|jpop|j-pop|opm|hits|top 40|top40|oldies|80s|90s|70s|60s|00s|easy listening|lounge|synthwave|vaporwave|downtempo|trip-hop|world music|afrobeat|celtic|club|remix|party|love songs|ballads|smooth jazz|vinyl|retro|groove)\b/i;

/*
 * DOCU: Decides whether a station plays music, using its title and tags
 * @param {string} title - Station name
 * @param {string[]} tags - Station tags from the directory
 * @returns {boolean} - True when the station should stay in the list
 *
 */
function isMusicOnlyStation(title: string, tags: string[]): boolean {
  if (HARD_BLOCKED_TITLE_RE.test(title)) {
    return false;
  }

  if (/\b(?:am\s*\d{3,4}|\d{3,4}\s*am)\b/i.test(title)) {
    const hasExplicitMusic = tags.some((t) => STRONG_MUSIC_TAG_RE.test(t));
    if (!hasExplicitMusic) return false;
  }

  if (tags.length > 0) {
    const hasNonMusicTag = tags.some((t) => NON_MUSIC_TAG_RE.test(t));
    if (hasNonMusicTag) {
      const strictSpeechTag = tags.some((t) =>
        /\b(talk|podcast|podcasts|speech|spoken|discussion|politics|journalism|information|info|business|sports|sport|religion|religious|islam|quran|koran|coran|recitation|christian|catholic|sermon|bible|education|educational|distance learning|comedy|drama|audiobook|weather|traffic|scanner|government|public radio|public service|local programming|notícias|desporto|news talk|world news|business news|sports news|national news)\b/i.test(
          t
        )
      );
      if (strictSpeechTag) return false;

      const pureMusicTags = tags.filter((t) => STRONG_MUSIC_TAG_RE.test(t));
      if (pureMusicTags.length < 2) return false;
    }
  }

  return true;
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

    const tagsRaw = typeof st.tags === 'string' ? st.tags : '';
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    if (!isMusicOnlyStation(title, tags)) continue;

    const normUrl = resolved.toLowerCase();
    const normName = title.toLowerCase();
    if (seenUrls.has(normUrl) || seenNames.has(normName)) continue;
    seenUrls.add(normUrl);
    seenNames.add(normName);

    const country = typeof st.country === 'string' ? st.country.trim() : '';
    const state = typeof st.state === 'string' ? st.state.trim() : '';
    const countryCode =
      typeof st.countrycode === 'string' ? st.countrycode.trim().toUpperCase() : '';

    const originParts = [state, country].filter(Boolean);
    const artistLabel = originParts.length > 0 ? originParts.join(', ') : 'Global Broadcast';

    const rawLat = st.geo_lat !== null && st.geo_lat !== '' ? Number(st.geo_lat) : NaN;
    const rawLon = st.geo_long !== null && st.geo_long !== '' ? Number(st.geo_long) : NaN;
    const hasValidGeo =
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLon) &&
      Math.abs(rawLat) <= 90 &&
      Math.abs(rawLon) <= 180 &&
      (Math.abs(rawLat) > 0.01 || Math.abs(rawLon) > 0.01);

    const displayGenre =
      tags.find((t) => STRONG_MUSIC_TAG_RE.test(t)) ||
      tags[0] ||
      (safeTag !== 'all' ? safeTag : 'music');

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
      genre: displayGenre,
      tags: tags.slice(0, 6),
      artworkUrl: sanitizeStationArtworkUrl(st.favicon),
      streamUrl: resolved,
      homepage:
        typeof st.homepage === 'string' && st.homepage.startsWith('http') ? st.homepage : '',
      votes: typeof st.votes === 'number' ? st.votes : 0,
      clickCount: typeof st.clickcount === 'number' ? st.clickcount : 0,
      geoLat: hasValidGeo ? rawLat : null,
      geoLong: hasValidGeo ? rawLon : null,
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
      chunk.map(async (url) => {
        const res = await fetch(url, {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'AtlasFM/1.0 (hello@atlasfm.app)',
          },
          signal: AbortSignal.timeout(timeoutMs * 2),
        });
        return res.ok ? ((await res.json()) as Array<Record<string, unknown>>) : [];
      })
    );
    for (const r of settled) {
      if (r.status === 'fulfilled' && Array.isArray(r.value)) raw.push(...r.value);
    }
  }
  return raw;
}

const GUARANTEED_GLOBE_COUNTRIES = [
  'PH', 'JP', 'KR', 'SG', 'TH', 'ID', 'MY', 'VN', 'TW', 'HK',
  'IN', 'AU', 'NZ', 'GB', 'IE', 'FR', 'DE', 'NL', 'BE', 'IT',
  'ES', 'PT', 'SE', 'NO', 'FI', 'DK', 'CH', 'AT', 'PL', 'CZ',
  'GR', 'UA', 'RO', 'HU', 'TR', 'US', 'CA', 'MX', 'BR', 'AR',
  'CL', 'CO', 'PE', 'ZA', 'EG', 'NG', 'KE', 'MA', 'AE', 'IL',
];

const MULTI_CITY_GEO_COUNTRIES = [
  'PH', 'JP', 'KR', 'ID', 'TH', 'IN', 'AU', 'NZ', 'GB', 'FR', 'DE', 'ES',
  'IT', 'PL', 'SE', 'NO', 'US', 'CA', 'MX', 'BR', 'AR', 'CO', 'ZA', 'TR',
];

/*
 * DOCU: Puts stations with a distinct city position first, so one country shows many cities
 * @param {NormalizedStation[]} list - Stations from one country
 * @returns {NormalizedStation[]} - Same stations, one per city bucket first
 *
 */
function orderBucketByCityDiversity(list: NormalizedStation[]): NormalizedStation[] {
  const picked: NormalizedStation[] = [];
  const rest: NormalizedStation[] = [];
  const seenCityBuckets = new Set<string>();

  const geoFirst = [...list].sort((a, b) => {
    const aHas = a.geoLat !== null ? 1 : 0;
    const bHas = b.geoLat !== null ? 1 : 0;
    if (aHas !== bHas) return bHas - aHas;
    return (b.clickCount || 0) - (a.clickCount || 0);
  });

  for (const st of geoFirst) {
    if (st.geoLat !== null && st.geoLong !== null) {
      const bucket = `${Math.round(st.geoLat / 0.55)}:${Math.round(st.geoLong / 0.55)}`;
      if (!seenCityBuckets.has(bucket)) {
        seenCityBuckets.add(bucket);
        picked.push(st);
        continue;
      }
    }
    rest.push(st);
  }

  return [...picked, ...rest];
}

/*
 * DOCU: Picks stations round-robin across countries, so no single country fills the list
 * @param {NormalizedStation[]} stations - Stations to choose from
 * @param {number} targetCount - Number of stations wanted
 * @returns {NormalizedStation[]} - Mixed station list
 *
 */
function diversifyByCountry(stations: NormalizedStation[], targetCount = 72): NormalizedStation[] {
  const buckets = new Map<string, NormalizedStation[]>();
  for (const st of stations) {
    const code = st.countryCode || 'INTL';
    const list = buckets.get(code) ?? [];
    list.push(st);
    buckets.set(code, list);
  }

  for (const [code, list] of buckets.entries()) {
    buckets.set(code, orderBucketByCityDiversity(list));
  }

  const result: NormalizedStation[] = [];
  const keys = Array.from(buckets.keys());
  let round = 0;

  while (result.length < targetCount) {
    let addedInRound = false;
    for (const key of keys) {
      const list = buckets.get(key);
      if (list && round < list.length) {
        result.push(list[round]);
        addedInRound = true;
        if (result.length >= targetCount) break;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return result;
}

let inFlightGlobeBuild: Promise<{ stations: NormalizedStation[] } | null> | null = null;
let lastGoodGlobePayload: { stations: NormalizedStation[] } | null = null;

/*
 * DOCU: Returns the worldwide station set for the globe. Uses the cache first, shares one
 * build between callers, and falls back to the last good result when upstream fails
 * @returns {Promise<{ stations: NormalizedStation[] } | null>} - Station set, or null when nothing was ever built
 *
 */
async function getOrBuildGlobePayload(): Promise<{ stations: NormalizedStation[] } | null> {
  const cacheKey = 'globe::all::all::';
  const cached = radioCache.get(cacheKey) as
    | CacheEntry<{ stations: NormalizedStation[] }>
    | undefined;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  if (inFlightGlobeBuild) {
    return inFlightGlobeBuild;
  }

  inFlightGlobeBuild = (async () => {
    for (const mirror of RADIO_MIRRORS) {
      try {
        const buildUrl = (opts: {
          limit: string;
          order: string;
          hasGeo?: boolean;
          country?: string;
          offset?: number;
        }) => {
          const params = new URLSearchParams({
            limit: opts.limit,
            hidebroken: 'true',
            order: opts.order,
            reverse: 'true',
          });
          if (opts.country) params.set('countrycode', opts.country);
          if (opts.hasGeo) params.set('has_geo_info', 'true');
          if (opts.offset) params.set('offset', String(opts.offset));
          return `${mirror}/json/stations/search?${params.toString()}`;
        };

        const urls = [
          buildUrl({ limit: '500', order: 'clickcount' }),
          buildUrl({ limit: '350', order: 'votes' }),
          buildUrl({ limit: '500', order: 'clickcount', hasGeo: true }),
          ...GUARANTEED_GLOBE_COUNTRIES.map((cc) =>
            buildUrl({ limit: '40', order: 'clickcount', country: cc })
          ),
          ...MULTI_CITY_GEO_COUNTRIES.map((cc) =>
            buildUrl({ limit: '250', order: 'clickcount', country: cc, hasGeo: true })
          ),
          ...MULTI_CITY_GEO_COUNTRIES.map((cc) =>
            buildUrl({
              limit: '250',
              order: 'clickcount',
              country: cc,
              hasGeo: true,
              offset: 250,
            })
          ),
          ...MULTI_CITY_GEO_COUNTRIES.map((cc) =>
            buildUrl({ limit: '100', order: 'votes', country: cc, hasGeo: true })
          ),
        ];

        const raw = await fetchJsonInBatches(urls, 8, 9000);
        if (raw.length === 0) continue;

        const normalized = normalizeStationsList(raw, 'all');
        const finalStations = diversifyByCountry(normalized, 1600);
        if (finalStations.length === 0) continue;

        const payload = { stations: finalStations };
        lastGoodGlobePayload = payload;
        radioCache.set(cacheKey, {
          data: payload,
          expiresAt: Date.now() + 1000 * 60 * 25,
        });
        radioCache.set('list::all::all::', {
          data: { stations: diversifyByCountry(finalStations, 260) },
          expiresAt: Date.now() + 1000 * 60 * 25,
        });
        return payload;
      } catch {
        // Try the next mirror
      }
    }
    return lastGoodGlobePayload;
  })().finally(() => {
    inFlightGlobeBuild = null;
  });

  return inFlightGlobeBuild;
}

app.get('/api/radio/stations', async (req, res) => {
  const rawTag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : 'all';
  const rawCountry =
    typeof req.query.country === 'string' ? req.query.country.trim().toUpperCase() : 'ALL';
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const isGlobeScope = req.query.scope === 'globe';
  if (isGlobeScope) {
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
  }

  const safeTag = rawTag.replace(/[^a-z0-9\- ]/g, '').slice(0, 32) || 'all';
  const safeCountry = rawCountry.replace(/[^A-Z]/g, '').slice(0, 3) || 'ALL';
  const safeQuery = rawQuery.slice(0, 60);

  const isGlobalAll = safeCountry === 'ALL' && safeTag === 'all' && !safeQuery;
  const cacheKey = `${isGlobeScope ? 'globe' : 'list'}::${safeTag}::${safeCountry}::${safeQuery.toLowerCase()}`;
  const cached = radioCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.data);
    return;
  }

  if (isGlobalAll) {
    const globePayload = isGlobeScope ? await getOrBuildGlobePayload() : lastGoodGlobePayload;
    if (globePayload) {
      if (isGlobeScope) {
        res.json(globePayload);
        return;
      }
      const listPayload = { stations: diversifyByCountry(globePayload.stations, 260) };
      radioCache.set(cacheKey, { data: listPayload, expiresAt: Date.now() + 1000 * 60 * 25 });
      res.json(listPayload);
      return;
    }

    if (isGlobeScope) {
      res.status(503).json({ error: 'Globe list is not ready.' });
      return;
    }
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

      const normalized = normalizeStationsList(raw, safeTag);
      const finalStations =
        safeCountry === 'ALL' && !safeQuery
          ? diversifyByCountry(normalized, 96)
          : normalized.slice(0, 96);

      const payload = { stations: finalStations };
      radioCache.set(cacheKey, { data: payload, expiresAt: Date.now() + 1000 * 60 * 5 });
      res.json(payload);
      return;
    } catch {
      // Try next mirror
    }
  }

  res.status(502).json({ error: 'Global radio directory mirrors temporarily unreachable.' });
});

const capitalsCache: {
  data: Record<string, { lat: number; lon: number; capital: string; country: string }>;
  expiresAt: number;
} = { data: {}, expiresAt: 0 };

app.get('/api/geo/capitals', async (_req, res) => {
  if (capitalsCache.expiresAt > Date.now() && Object.keys(capitalsCache.data).length > 0) {
    res.json({ capitals: capitalsCache.data });
    return;
  }

  const merged: Record<string, { lat: number; lon: number; capital: string; country: string }> =
    {};

  for (const [code, info] of Object.entries(COUNTRY_COORDS)) {
    const [capitalPart, ...countryParts] = info.label.split(',');
    merged[code] = {
      lat: info.lat,
      lon: info.lon,
      capital: capitalPart?.trim() || info.label,
      country: countryParts.join(',').trim() || info.label,
    };
  }

  try {
    const upstream = await fetchWithTimeout(
      'https://restcountries.com/v3.1/all?fields=cca2,capital,capitalInfo,latlng,name',
      { headers: { Accept: 'application/json' } },
      7000
    );

    if (upstream.ok) {
      const rows = (await upstream.json()) as Array<{
        cca2?: string;
        capital?: string[];
        capitalInfo?: { latlng?: number[] };
        latlng?: number[];
        name?: { common?: string };
      }>;

      if (Array.isArray(rows)) {
        for (const row of rows) {
          const code = typeof row.cca2 === 'string' ? row.cca2.trim().toUpperCase() : '';
          if (!code) continue;

          const capLatLng = row.capitalInfo?.latlng;
          const fallbackLatLng = row.latlng;
          const pair =
            Array.isArray(capLatLng) && capLatLng.length === 2
              ? capLatLng
              : Array.isArray(fallbackLatLng) && fallbackLatLng.length === 2
                ? fallbackLatLng
                : null;
          if (!pair) continue;

          const [lat, lon] = pair;
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

          merged[code] = {
            lat,
            lon,
            capital: row.capital?.[0] || row.name?.common || code,
            country: row.name?.common || code,
          };
        }
      }
    }
  } catch {
    // Serve the static table when REST Countries times out
  }

  capitalsCache.data = merged;
  capitalsCache.expiresAt = Date.now() + 1000 * 60 * 60 * 24;
  res.json({ capitals: merged });
});

app.get('/api/weather', async (req, res) => {
  const latParam = typeof req.query.lat === 'string' ? Number(req.query.lat) : NaN;
  const lonParam = typeof req.query.lon === 'string' ? Number(req.query.lon) : NaN;
  const city = typeof req.query.city === 'string' ? req.query.city.trim().slice(0, 60) : '';
  const country =
    typeof req.query.country === 'string' ? req.query.country.trim().slice(0, 60) : '';
  const countryCode =
    typeof req.query.countryCode === 'string'
      ? req.query.countryCode.trim().toUpperCase().slice(0, 3)
      : '';

  let coords: { lat: number; lon: number; label: string } | null = null;

  if (
    Number.isFinite(latParam) &&
    Number.isFinite(lonParam) &&
    Math.abs(latParam) <= 90 &&
    Math.abs(lonParam) <= 180
  ) {
    coords = {
      lat: latParam,
      lon: lonParam,
      label: [city, country].filter(Boolean).join(', ') || 'Local Station',
    };
  }

  if (!coords && (city || country)) {
    const geoQuery = city || country;
    const geoKey = `${geoQuery.toLowerCase()}::${countryCode}`;
    const cachedGeo = geoCache.get(geoKey);

    if (cachedGeo && cachedGeo.expiresAt > Date.now()) {
      coords = cachedGeo.data;
    } else {
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          geoQuery
        )}&count=3&language=en&format=json`;
        const geoRes = await fetchWithTimeout(
          geoUrl,
          { headers: { Accept: 'application/json' } },
          5000
        );
        if (geoRes.ok) {
          const geoJson = (await geoRes.json()) as {
            results?: Array<{
              latitude: number;
              longitude: number;
              name: string;
              country?: string;
              country_code?: string;
            }>;
          };
          const match = geoJson.results?.find(
            (r) => !countryCode || r.country_code?.toUpperCase() === countryCode
          );
          if (match) {
            coords = {
              lat: match.latitude,
              lon: match.longitude,
              label: [match.name, match.country].filter(Boolean).join(', '),
            };
            geoCache.set(geoKey, { data: coords, expiresAt: Date.now() + 1000 * 60 * 60 * 12 });
          }
        }
      } catch {
        // Fall back to the country table below
      }
    }
  }

  if (!coords && countryCode && COUNTRY_COORDS[countryCode]) {
    coords = COUNTRY_COORDS[countryCode];
  }

  if (!coords) {
    res.json({ available: false, weather: null });
    return;
  }

  const cacheKey = `${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}`;
  const cachedWeather = weatherCache.get(cacheKey);
  if (cachedWeather && cachedWeather.expiresAt > Date.now()) {
    res.json(cachedWeather.data);
    return;
  }

  try {
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const upstream = await fetchWithTimeout(
      forecastUrl,
      { headers: { Accept: 'application/json' } },
      6000
    );

    if (!upstream.ok) {
      res.json({ available: false, weather: null });
      return;
    }

    const json = (await upstream.json()) as {
      timezone?: string;
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
      };
    };

    const temp = json.current?.temperature_2m;
    const code = typeof json.current?.weather_code === 'number' ? json.current.weather_code : 0;
    const isDay = json.current?.is_day === 1;
    const decoded = decodeWmoWeather(code, isDay);

    let localTime = '';
    if (json.timezone) {
      try {
        localTime = new Intl.DateTimeFormat('en-GB', {
          timeZone: json.timezone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date());
      } catch {
        localTime = '';
      }
    }

    const payload = {
      available: true,
      weather: {
        temperatureC: typeof temp === 'number' ? Math.round(temp) : null,
        weatherCode: code,
        weatherLabel: decoded.label,
        weatherMood: decoded.mood,
        isDay,
        localTime,
        locationLabel: coords.label,
      },
    };

    weatherCache.set(cacheKey, { data: payload, expiresAt: Date.now() + 1000 * 60 * 15 });
    res.json(payload);
  } catch {
    res.json({ available: false, weather: null });
  }
});

app.get('/api/qr', async (req, res) => {
  const data = typeof req.query.data === 'string' ? req.query.data.trim() : '';
  if (!data || data.length > 512) {
    res.status(400).send('Invalid QR payload');
    return;
  }

  try {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&color=0A0A0C&bgcolor=F4F4F6&data=${encodeURIComponent(
      data
    )}`;
    const upstream = await fetchWithTimeout(qrUrl, {}, 6000);
    if (!upstream.ok) {
      res.status(502).send('QR service unavailable');
      return;
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(buf);
  } catch {
    res.status(502).send('QR proxy error');
  }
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
    void getOrBuildGlobePayload();
    setInterval(() => {
      void getOrBuildGlobePayload();
    }, 1000 * 60 * 20);
  });
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;