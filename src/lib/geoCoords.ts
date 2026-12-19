import {
  BeaconColorVariant,
  CountryCapitalInfo,
  RadioStationItem,
  SignalHub,
} from '../types/music';

export const FALLBACK_CAPITALS: Record<string, CountryCapitalInfo> = {
  PH: { lat: 14.5995, lon: 120.9842, capital: 'Manila', country: 'Philippines' },
  JP: { lat: 35.6762, lon: 139.6503, capital: 'Tokyo', country: 'Japan' },
  GB: { lat: 51.5072, lon: -0.1276, capital: 'London', country: 'United Kingdom' },
  DE: { lat: 52.52, lon: 13.405, capital: 'Berlin', country: 'Germany' },
  US: { lat: 40.7128, lon: -74.006, capital: 'New York', country: 'United States' },
  FR: { lat: 48.8566, lon: 2.3522, capital: 'Paris', country: 'France' },
  BR: { lat: -23.5505, lon: -46.6333, capital: 'São Paulo', country: 'Brazil' },
  KR: { lat: 37.5665, lon: 126.978, capital: 'Seoul', country: 'South Korea' },
  NL: { lat: 52.3676, lon: 4.9041, capital: 'Amsterdam', country: 'Netherlands' },
  IT: { lat: 41.9028, lon: 12.4964, capital: 'Rome', country: 'Italy' },
  CA: { lat: 45.4215, lon: -75.6972, capital: 'Ottawa', country: 'Canada' },
  AU: { lat: -35.2809, lon: 149.13, capital: 'Canberra', country: 'Australia' },
  ES: { lat: 40.4168, lon: -3.7038, capital: 'Madrid', country: 'Spain' },
  SE: { lat: 59.3293, lon: 18.0686, capital: 'Stockholm', country: 'Sweden' },
  MX: { lat: 19.4326, lon: -99.1332, capital: 'Mexico City', country: 'Mexico' },
  IN: { lat: 28.6139, lon: 77.209, capital: 'New Delhi', country: 'India' },
  CH: { lat: 46.948, lon: 7.4474, capital: 'Bern', country: 'Switzerland' },
  FI: { lat: 60.1699, lon: 24.9384, capital: 'Helsinki', country: 'Finland' },
  TR: { lat: 39.9334, lon: 32.8597, capital: 'Ankara', country: 'Turkey' },
  AT: { lat: 48.2082, lon: 16.3738, capital: 'Vienna', country: 'Austria' },
  PL: { lat: 52.2297, lon: 21.0122, capital: 'Warsaw', country: 'Poland' },
  RU: { lat: 55.7558, lon: 37.6173, capital: 'Moscow', country: 'Russia' },
  CN: { lat: 39.9042, lon: 116.4074, capital: 'Beijing', country: 'China' },
  AR: { lat: -34.6037, lon: -58.3816, capital: 'Buenos Aires', country: 'Argentina' },
  CL: { lat: -33.4489, lon: -70.6693, capital: 'Santiago', country: 'Chile' },
  CO: { lat: 4.711, lon: -74.0721, capital: 'Bogotá', country: 'Colombia' },
  PT: { lat: 38.7223, lon: -9.1393, capital: 'Lisbon', country: 'Portugal' },
  IE: { lat: 53.3498, lon: -6.2603, capital: 'Dublin', country: 'Ireland' },
  NO: { lat: 59.9139, lon: 10.7522, capital: 'Oslo', country: 'Norway' },
  DK: { lat: 55.6761, lon: 12.5683, capital: 'Copenhagen', country: 'Denmark' },
  BE: { lat: 50.8503, lon: 4.3517, capital: 'Brussels', country: 'Belgium' },
  GR: { lat: 37.9838, lon: 23.7275, capital: 'Athens', country: 'Greece' },
  CZ: { lat: 50.0755, lon: 14.4378, capital: 'Prague', country: 'Czechia' },
  UA: { lat: 50.4501, lon: 30.5234, capital: 'Kyiv', country: 'Ukraine' },
  RO: { lat: 44.4268, lon: 26.1025, capital: 'Bucharest', country: 'Romania' },
  HU: { lat: 47.4979, lon: 19.0402, capital: 'Budapest', country: 'Hungary' },
  SG: { lat: 1.3521, lon: 103.8198, capital: 'Singapore', country: 'Singapore' },
  TH: { lat: 13.7563, lon: 100.5018, capital: 'Bangkok', country: 'Thailand' },
  ID: { lat: -6.2088, lon: 106.8456, capital: 'Jakarta', country: 'Indonesia' },
  MY: { lat: 3.139, lon: 101.6869, capital: 'Kuala Lumpur', country: 'Malaysia' },
  VN: { lat: 21.0278, lon: 105.8342, capital: 'Hanoi', country: 'Vietnam' },
  TW: { lat: 25.033, lon: 121.5654, capital: 'Taipei', country: 'Taiwan' },
  HK: { lat: 22.3193, lon: 114.1694, capital: 'Hong Kong', country: 'Hong Kong' },
  NZ: { lat: -41.2865, lon: 174.7762, capital: 'Wellington', country: 'New Zealand' },
  ZA: { lat: -25.7479, lon: 28.2293, capital: 'Pretoria', country: 'South Africa' },
  EG: { lat: 30.0444, lon: 31.2357, capital: 'Cairo', country: 'Egypt' },
  NG: { lat: 9.0765, lon: 7.3986, capital: 'Abuja', country: 'Nigeria' },
  KE: { lat: -1.2921, lon: 36.8219, capital: 'Nairobi', country: 'Kenya' },
  MA: { lat: 34.0209, lon: -6.8416, capital: 'Rabat', country: 'Morocco' },
  AE: { lat: 24.4539, lon: 54.3773, capital: 'Abu Dhabi', country: 'United Arab Emirates' },
  IL: { lat: 31.7683, lon: 35.2137, capital: 'Jerusalem', country: 'Israel' },
  PE: { lat: -12.0464, lon: -77.0428, capital: 'Lima', country: 'Peru' },
};

const COUNTRY_TIMEZONES: Record<string, string> = {
  PH: 'Asia/Manila',
  JP: 'Asia/Tokyo',
  GB: 'Europe/London',
  DE: 'Europe/Berlin',
  FR: 'Europe/Paris',
  KR: 'Asia/Seoul',
  NL: 'Europe/Amsterdam',
  IT: 'Europe/Rome',
  ES: 'Europe/Madrid',
  SE: 'Europe/Stockholm',
  CH: 'Europe/Zurich',
  FI: 'Europe/Helsinki',
  TR: 'Europe/Istanbul',
  AT: 'Europe/Vienna',
  PL: 'Europe/Warsaw',
  PT: 'Europe/Lisbon',
  IE: 'Europe/Dublin',
  NO: 'Europe/Oslo',
  DK: 'Europe/Copenhagen',
  BE: 'Europe/Brussels',
  GR: 'Europe/Athens',
  CZ: 'Europe/Prague',
  UA: 'Europe/Kyiv',
  RO: 'Europe/Bucharest',
  HU: 'Europe/Budapest',
  IN: 'Asia/Kolkata',
  SG: 'Asia/Singapore',
  TH: 'Asia/Bangkok',
  MY: 'Asia/Kuala_Lumpur',
  VN: 'Asia/Ho_Chi_Minh',
  TW: 'Asia/Taipei',
  HK: 'Asia/Hong_Kong',
  CN: 'Asia/Shanghai',
  NZ: 'Pacific/Auckland',
  ZA: 'Africa/Johannesburg',
  EG: 'Africa/Cairo',
  NG: 'Africa/Lagos',
  KE: 'Africa/Nairobi',
  AE: 'Asia/Dubai',
  IL: 'Asia/Jerusalem',
  AR: 'America/Argentina/Buenos_Aires',
  CL: 'America/Santiago',
  CO: 'America/Bogota',
  PE: 'America/Lima',
  BR: 'America/Sao_Paulo',
  MX: 'America/Mexico_City',
};

let capitalsCache: Record<string, CountryCapitalInfo> | null = null;

/*
 * DOCU: Loads capital coordinates from the server, falling back to the built-in table
 * @returns {Promise<Record<string, CountryCapitalInfo>>} - Capitals keyed by country code
 *
 */
export async function fetchCountryCapitals(): Promise<Record<string, CountryCapitalInfo>> {
  if (capitalsCache) return capitalsCache;

  try {
    const res = await fetch('/api/geo/capitals');
    if (res.ok) {
      const data = (await res.json()) as { capitals?: Record<string, CountryCapitalInfo> };
      if (data.capitals && Object.keys(data.capitals).length > 0) {
        capitalsCache = { ...FALLBACK_CAPITALS, ...data.capitals };
        return capitalsCache;
      }
    }
  } catch {
    // Use the static table below
  }

  capitalsCache = { ...FALLBACK_CAPITALS };
  return capitalsCache;
}

const DEFAULT_MAX_COORD_DISTANCE_KM = 2200;

const MAX_COORD_DISTANCE_KM: Record<string, number> = {
  US: 9000,
  CA: 6500,
  RU: 9000,
  CN: 4500,
  BR: 4500,
  AU: 4500,
  IN: 3000,
  ID: 4800,
  AR: 3500,
  CL: 4500,
  MX: 3000,
  KZ: 3500,
  DK: 4000,
  FR: 20000,
};

/*
 * DOCU: Measures the straight line distance between two points on the earth
 * @param {number} latA - Latitude of the first point
 * @param {number} lonA - Longitude of the first point
 * @param {number} latB - Latitude of the second point
 * @param {number} lonB - Longitude of the second point
 * @returns {number} - Distance in kilometers
 *
 */
function distanceKm(latA: number, lonA: number, latB: number, lonB: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(latB - latA);
  const dLon = toRad(lonB - lonA);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(latA)) * Math.cos(toRad(latB)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/*
 * DOCU: Checks that station coordinates sit near the country the station claims to be from
 * @param {number} lat - Station latitude
 * @param {number} lon - Station longitude
 * @param {string} countryCode - Two letter country code of the station
 * @param {CountryCapitalInfo | undefined} cap - Capital of that country, when known
 * @returns {boolean} - True when the coordinates are believable
 *
 */
function isCoordsNearCountry(
  lat: number,
  lon: number,
  countryCode: string,
  cap: CountryCapitalInfo | undefined
): boolean {
  if (!cap) return true;
  const limit = MAX_COORD_DISTANCE_KM[countryCode] ?? DEFAULT_MAX_COORD_DISTANCE_KM;
  return distanceKm(lat, lon, cap.lat, cap.lon) <= limit;
}

/*
 * DOCU: Finds where a station sits on the map, using exact coordinates first and the capital second
 * @param {RadioStationItem} station - Station to place
 * @param {Record<string, CountryCapitalInfo>} capitalsMap - Capitals keyed by country code
 * @returns {{ lat: number, lon: number, hasExactCoords: boolean, cityLabel: string } | null} - Position and label, or null when nothing matches
 *
 */
export function resolveStationCoords(
  station: RadioStationItem,
  capitalsMap: Record<string, CountryCapitalInfo>
): { lat: number; lon: number; hasExactCoords: boolean; cityLabel: string } | null {
  const cc = (station.countryCode || '').toUpperCase();
  const cap = cc ? capitalsMap[cc] || FALLBACK_CAPITALS[cc] : undefined;

  const cleanState =
    station.state && !/^\d+$/.test(station.state.trim())
      ? station.state.split(',')[0].trim()
      : '';

  if (
    typeof station.geoLat === 'number' &&
    typeof station.geoLong === 'number' &&
    Number.isFinite(station.geoLat) &&
    Number.isFinite(station.geoLong) &&
    (Math.abs(station.geoLat) > 0.01 || Math.abs(station.geoLong) > 0.01) &&
    isCoordsNearCountry(station.geoLat, station.geoLong, cc, cap)
  ) {
    return {
      lat: station.geoLat,
      lon: station.geoLong,
      hasExactCoords: true,
      cityLabel: cleanState || cap?.capital || station.country || 'Broadcast Hub',
    };
  }

  if (cap) {
    return {
      lat: cap.lat,
      lon: cap.lon,
      hasExactCoords: false,
      cityLabel: cap.capital || cleanState || station.country || 'Capital Hub',
    };
  }

  return null;
}

/*
 * DOCU: Picks a beacon color from the station genre and how many stations share the hub
 * @param {RadioStationItem} station - Main station of the hub
 * @param {number} count - Number of stations in the hub
 * @returns {BeaconColorVariant} - Color name used by the globe
 *
 */
function classifyBeaconColor(station: RadioStationItem, count: number): BeaconColorVariant {
  const g = `${station.genre} ${station.tags.join(' ')}`.toLowerCase();

  if (
    count >= 4 ||
    g.includes('jazz') ||
    g.includes('soul') ||
    g.includes('vinyl') ||
    g.includes('lofi')
  ) {
    return 'amber';
  }
  if (
    g.includes('ambient') ||
    g.includes('chill') ||
    g.includes('world') ||
    g.includes('classical')
  ) {
    return 'emerald';
  }
  return 'cyan';
}

/*
 * DOCU: Groups stations into city hubs. Nearby coordinates share one hub, and stations without
 * coordinates share one capital hub per country
 * @param {RadioStationItem[]} stations - Stations to group
 * @param {Record<string, CountryCapitalInfo>} capitalsMap - Capitals keyed by country code
 * @returns {SignalHub[]} - One hub per city or capital
 *
 */
export function buildCitySignalHubs(
  stations: RadioStationItem[],
  capitalsMap: Record<string, CountryCapitalInfo>
): SignalHub[] {
  const hubMap = new Map<
    string,
    {
      city: string;
      country: string;
      countryCode: string;
      latSum: number;
      lonSum: number;
      count: number;
      hasExactCoords: boolean;
      stations: RadioStationItem[];
    }
  >();

  for (const st of stations) {
    const resolved = resolveStationCoords(st, capitalsMap);
    if (!resolved) continue;

    const cc = (st.countryCode || 'INTL').toUpperCase();
    const bucketLat = Math.round(resolved.lat / 0.55) * 0.55;
    const bucketLon = Math.round(resolved.lon / 0.55) * 0.55;
    const key = resolved.hasExactCoords
      ? `${cc}:${bucketLat.toFixed(1)},${bucketLon.toFixed(1)}`
      : `${cc}:CAPITAL`;

    const existing = hubMap.get(key);
    if (existing) {
      existing.stations.push(st);
      existing.latSum += resolved.lat;
      existing.lonSum += resolved.lon;
      existing.count += 1;
      if (resolved.hasExactCoords) existing.hasExactCoords = true;
      if (st.state && existing.city === existing.country) {
        existing.city = resolved.cityLabel;
      }
    } else {
      hubMap.set(key, {
        city: resolved.cityLabel,
        country: st.country || capitalsMap[cc]?.country || 'International',
        countryCode: cc,
        latSum: resolved.lat,
        lonSum: resolved.lon,
        count: 1,
        hasExactCoords: resolved.hasExactCoords,
        stations: [st],
      });
    }
  }

  const hubs: SignalHub[] = [];
  for (const [id, entry] of hubMap.entries()) {
    const sortedStations = [...entry.stations].sort(
      (a, b) => (b.clickCount || 0) - (a.clickCount || 0)
    );
    const primaryStation = sortedStations[0];

    hubs.push({
      id,
      city: entry.city,
      country: entry.country,
      countryCode: entry.countryCode,
      lat: entry.latSum / entry.count,
      lon: entry.lonSum / entry.count,
      stationCount: sortedStations.length,
      stations: sortedStations,
      primaryStation,
      colorVariant: classifyBeaconColor(primaryStation, sortedStations.length),
      hasExactCoords: entry.hasExactCoords,
    });
  }

  return hubs;
}

/*
 * DOCU: Gives the current local time of a hub as HH:mm, using the country timezone
 * or a rough offset from longitude when the country is unknown
 * @param {string} countryCode - Two letter country code
 * @param {number} lon - Longitude of the hub
 * @returns {string} - Time text such as "14:32"
 *
 */
export function estimateHubLocalTime(countryCode: string, lon: number): string {
  const cc = countryCode.toUpperCase();
  const tz = COUNTRY_TIMEZONES[cc];

  if (tz) {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
    } catch {
      // Use the longitude estimate below
    }
  }

  const offsetHours = Math.round(lon / 15);
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const target = new Date(utcMs + offsetHours * 3600000);
  const hh = target.getHours().toString().padStart(2, '0');
  const mm = target.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}