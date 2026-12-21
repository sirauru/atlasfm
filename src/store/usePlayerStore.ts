import { create } from 'zustand';
import {
  CountryCapitalInfo,
  RadioStationItem,
  RightPanelTab,
  StationWeather,
  ViewMode,
} from '../types/music';
import { getAmbientColorPalette } from '../lib/artwork';
import {
  FALLBACK_CAPITALS,
  fetchCountryCapitals,
  resolveStationCoords,
} from '../lib/geoCoords';

const FAVORITES_STORAGE_KEY = 'atlasfm:radio-favorites:v1';

function loadSavedFavorites(): RadioStationItem[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && item.kind === 'radio' && typeof item.streamUrl === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveFavorites(items: RadioStationItem[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

export const RADIO_TAGS = [
  'all',
  'lofi',
  'jazz',
  'vinyl',
  'electronic',
  'chill',
  'ambient',
  'soul',
  'indie',
  'world',
  'classical',
  'hiphop',
] as const;

export interface WorldRegionOption {
  code: string;
  label: string;
  cityHint: string;
}

export const WORLD_REGIONS: WorldRegionOption[] = [
  { code: 'ALL', label: 'All World', cityHint: 'Global Mix' },
  { code: 'AR', label: 'Argentina', cityHint: 'Buenos Aires' },
  { code: 'AU', label: 'Australia', cityHint: 'Melbourne · Sydney' },
  { code: 'BR', label: 'Brazil', cityHint: 'São Paulo · Rio' },
  { code: 'CA', label: 'Canada', cityHint: 'Toronto · Montreal' },
  { code: 'EG', label: 'Egypt', cityHint: 'Cairo' },
  { code: 'FI', label: 'Finland', cityHint: 'Helsinki' },
  { code: 'FR', label: 'France', cityHint: 'Paris · Lyon' },
  { code: 'DE', label: 'Germany', cityHint: 'Berlin · Munich' },
  { code: 'IN', label: 'India', cityHint: 'Mumbai · Bengaluru' },
  { code: 'ID', label: 'Indonesia', cityHint: 'Jakarta · Bali' },
  { code: 'IE', label: 'Ireland', cityHint: 'Dublin · Cork' },
  { code: 'IT', label: 'Italy', cityHint: 'Milan · Rome' },
  { code: 'JP', label: 'Japan', cityHint: 'Tokyo · Osaka' },
  { code: 'MX', label: 'Mexico', cityHint: 'Mexico City' },
  { code: 'NL', label: 'Netherlands', cityHint: 'Amsterdam' },
  { code: 'NZ', label: 'New Zealand', cityHint: 'Auckland · Wellington' },
  { code: 'NO', label: 'Norway', cityHint: 'Oslo · Bergen' },
  { code: 'PH', label: 'Philippines', cityHint: 'Manila · Cebu' },
  { code: 'PL', label: 'Poland', cityHint: 'Warsaw · Kraków' },
  { code: 'PT', label: 'Portugal', cityHint: 'Lisbon · Porto' },
  { code: 'SG', label: 'Singapore', cityHint: 'Singapore' },
  { code: 'ZA', label: 'South Africa', cityHint: 'Johannesburg · Cape Town' },
  { code: 'KR', label: 'South Korea', cityHint: 'Seoul · Busan' },
  { code: 'ES', label: 'Spain', cityHint: 'Madrid · Barcelona' },
  { code: 'SE', label: 'Sweden', cityHint: 'Stockholm' },
  { code: 'CH', label: 'Switzerland', cityHint: 'Zurich · Geneva' },
  { code: 'TW', label: 'Taiwan', cityHint: 'Taipei' },
  { code: 'TH', label: 'Thailand', cityHint: 'Bangkok' },
  { code: 'TR', label: 'Turkey', cityHint: 'Istanbul · Ankara' },
  { code: 'AE', label: 'United Arab Emirates', cityHint: 'Dubai · Abu Dhabi' },
  { code: 'GB', label: 'United Kingdom', cityHint: 'London · Bristol' },
  { code: 'US', label: 'United States', cityHint: 'New York · LA' },
];

interface PlayerState {
  viewMode: ViewMode;
  activeTab: RightPanelTab;
  radioTag: string;
  countryCode: string;
  searchQuery: string;
  showFavoritesOnly: boolean;

  stations: RadioStationItem[];
  globalStations: RadioStationItem[];
  favorites: RadioStationItem[];
  countryCapitals: Record<string, CountryCapitalInfo>;
  loadingFeed: boolean;
  feedError: string | null;

  currentStation: RadioStationItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;
  streetAmbienceVolume: number;
  ambientRgb: string;

  weather: StationWeather | null;
  loadingWeather: boolean;

  sleepMinutes: number | null;
  sleepRemainingSec: number;

  streamNotice: string | null;
  consecutiveErrors: number;
  shareModalOpen: boolean;

  setViewMode: (mode: ViewMode) => void;
  setActiveTab: (tab: RightPanelTab) => void;
  loadCountryCapitals: () => Promise<void>;

  setRadioTag: (tag: string) => void;
  setCountryCode: (code: string) => void;
  setSearchQuery: (q: string) => void;
  setShowFavoritesOnly: (show: boolean) => void;
  setShareModalOpen: (open: boolean) => void;

  setSleepTimer: (minutes: number | null) => void;
  tickSleepTimer: () => void;

  fetchStations: (autoSelectFirst?: boolean) => Promise<void>;
  fetchGlobalStations: () => Promise<void>;
  fetchWeather: (station: RadioStationItem) => Promise<void>;
  playStation: (station: RadioStationItem, autoPlay?: boolean) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  toggleFavorite: (station: RadioStationItem) => void;

  setVolume: (vol: number) => void;
  setStreetAmbienceVolume: (vol: number) => void;
  toggleMute: () => void;
  setBuffering: (buffering: boolean) => void;
  setPlayingState: (playing: boolean) => void;
  clearStreamNotice: () => void;
  handleStreamError: (reason?: string) => void;
  resetConsecutiveErrors: () => void;
}

/*
 * DOCU: Chooses the ambient glow color from the weather, or from the station when weather is unknown
 * @param {RadioStationItem | null} station - Active station
 * @param {StationWeather | null} weather - Weather at the station location
 * @returns {string} - RGB values as "r, g, b"
 *
 */
export function computeAmbientRgb(
  station: RadioStationItem | null,
  weather: StationWeather | null
): string {
  if (weather) {
    if (weather.weatherMood === 'rain' || weather.weatherMood === 'storm') {
      return weather.isDay ? '74, 128, 178' : '64, 102, 162';
    }
    if (weather.weatherMood === 'snow') {
      return '138, 168, 206';
    }
    if (weather.weatherMood === 'clear') {
      return weather.isDay ? '228, 146, 72' : '116, 108, 184';
    }
    return weather.isDay ? '184, 134, 92' : '92, 114, 152';
  }
  if (!station) return '224, 122, 63';
  return getAmbientColorPalette(station.id, station.genre);
}

let activeWeatherRequestId = 0;

export const usePlayerStore = create<PlayerState>((set, get) => ({
  viewMode: 'deck',
  activeTab: 'stations',
  radioTag: 'all',
  countryCode: 'ALL',
  searchQuery: '',
  showFavoritesOnly: false,

  stations: [],
  globalStations: [],
  favorites: loadSavedFavorites(),
  countryCapitals: FALLBACK_CAPITALS,
  loadingFeed: true,
  feedError: null,

  currentStation: null,
  isPlaying: false,
  isBuffering: false,
  volume: 0.8,
  isMuted: false,
  streetAmbienceVolume: 0,
  ambientRgb: '224, 122, 63',

  weather: null,
  loadingWeather: false,

  sleepMinutes: null,
  sleepRemainingSec: 0,

  streamNotice: null,
  consecutiveErrors: 0,
  shareModalOpen: false,

  setViewMode: (viewMode) => set({ viewMode }),

  setActiveTab: (activeTab) => set({ activeTab }),

  loadCountryCapitals: async () => {
    const capitals = await fetchCountryCapitals();
    set({ countryCapitals: capitals });
  },

  setRadioTag: (radioTag) => {
    set({ radioTag, showFavoritesOnly: false });
    void get().fetchStations(false);
  },

  setCountryCode: (countryCode) => {
    set({ countryCode, showFavoritesOnly: false, activeTab: 'stations' });
    void get().fetchStations(false);
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setShowFavoritesOnly: (showFavoritesOnly) => set({ showFavoritesOnly }),

  setShareModalOpen: (shareModalOpen) => set({ shareModalOpen }),

  setSleepTimer: (minutes) => {
    if (!minutes || minutes <= 0) {
      set({ sleepMinutes: null, sleepRemainingSec: 0 });
      return;
    }
    set({ sleepMinutes: minutes, sleepRemainingSec: minutes * 60 });
  },

  tickSleepTimer: () => {
    const { sleepMinutes, sleepRemainingSec, isPlaying } = get();
    if (!sleepMinutes) return;
    if (!isPlaying && sleepRemainingSec > 0) return;

    if (sleepRemainingSec <= 1) {
      set({
        sleepMinutes: null,
        sleepRemainingSec: 0,
        isPlaying: false,
        isBuffering: false,
        streamNotice: 'Sleep timer finished — playback gently faded out.',
      });
      return;
    }

    set({ sleepRemainingSec: sleepRemainingSec - 1 });
  },

  fetchGlobalStations: async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch('/api/radio/stations?tag=all&country=ALL&q=&scope=globe');
        if (res.ok) {
          const data = (await res.json()) as { stations?: RadioStationItem[] };
          if (Array.isArray(data.stations) && data.stations.length > 0) {
            set({ globalStations: data.stations });
            return;
          }
        }
      } catch {
        // Retry once after a short delay
      }

      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  },

  fetchStations: async (autoSelectFirst = false) => {
    const { radioTag, countryCode, searchQuery, currentStation, globalStations } = get();
    set({ loadingFeed: true, feedError: null });

    try {
      const params = new URLSearchParams({
        tag: radioTag,
        country: countryCode,
        q: searchQuery.trim(),
      });

      const res = await fetch(`/api/radio/stations?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Unable to load global radio stations.');
      }

      const data = (await res.json()) as { stations?: RadioStationItem[] };
      const loadedStations = Array.isArray(data.stations) ? data.stations : [];

      set({
        stations: loadedStations,
        globalStations: globalStations.length > 0 ? globalStations : loadedStations,
        loadingFeed: false,
      });

      if ((autoSelectFirst || !currentStation) && loadedStations.length > 0) {
        const first = loadedStations[0];
        set({
          currentStation: first,
          ambientRgb: computeAmbientRgb(first, null),
        });
        void get().fetchWeather(first);
      }
    } catch {
      set({
        loadingFeed: false,
        feedError: 'Global radio directory is temporarily unreachable. Try another filter or retry.',
      });
    }
  },

  fetchWeather: async (station) => {
    const reqId = ++activeWeatherRequestId;
    set({ loadingWeather: true });

    try {
      const params = new URLSearchParams();
      const resolved = resolveStationCoords(station, get().countryCapitals);
      if (resolved?.hasExactCoords) {
        params.set('lat', String(resolved.lat));
        params.set('lon', String(resolved.lon));
      }
      if (station.state) params.set('city', station.state);
      if (station.country) params.set('country', station.country);
      if (station.countryCode) params.set('countryCode', station.countryCode);

      const res = await fetch(`/api/weather?${params.toString()}`);
      if (!res.ok) {
        if (reqId === activeWeatherRequestId) set({ loadingWeather: false, weather: null });
        return;
      }

      const data = (await res.json()) as { available?: boolean; weather?: StationWeather | null };
      if (reqId !== activeWeatherRequestId) return;

      const weather = data.available && data.weather ? data.weather : null;
      set({
        weather,
        loadingWeather: false,
        ambientRgb: computeAmbientRgb(station, weather),
      });
    } catch {
      if (reqId === activeWeatherRequestId) {
        set({ loadingWeather: false, weather: null });
      }
    }
  },

  playStation: (station, autoPlay = true) => {
    const prev = get().currentStation;
    if (prev && prev.id === station.id) {
      if (autoPlay) {
        set({ isPlaying: !get().isPlaying, streamNotice: null });
      }
      return;
    }

    set({
      currentStation: station,
      isPlaying: autoPlay,
      isBuffering: autoPlay,
      ambientRgb: computeAmbientRgb(station, null),
      weather: null,
      streamNotice: null,
      consecutiveErrors: 0,
    });

    void get().fetchWeather(station);
  },

  togglePlay: () => {
    const { currentStation, stations, isPlaying } = get();
    if (!currentStation) {
      if (stations.length > 0) {
        get().playStation(stations[0], true);
      }
      return;
    }
    set({ isPlaying: !isPlaying, streamNotice: null });
  },

  playNext: () => {
    const { stations, favorites, showFavoritesOnly, currentStation } = get();
    const pool = showFavoritesOnly ? favorites : stations;
    if (pool.length === 0) return;

    if (!currentStation) {
      get().playStation(pool[0], true);
      return;
    }

    const idx = pool.findIndex((x) => x.id === currentStation.id);
    const nextIdx = idx >= 0 ? (idx + 1) % pool.length : 0;
    get().playStation(pool[nextIdx], true);
  },

  playPrev: () => {
    const { stations, favorites, showFavoritesOnly, currentStation } = get();
    const pool = showFavoritesOnly ? favorites : stations;
    if (pool.length === 0) return;

    if (!currentStation) {
      get().playStation(pool[0], true);
      return;
    }

    const idx = pool.findIndex((x) => x.id === currentStation.id);
    const prevIdx = idx >= 0 ? (idx - 1 + pool.length) % pool.length : 0;
    get().playStation(pool[prevIdx], true);
  },

  toggleFavorite: (station) => {
    const { favorites } = get();
    const exists = favorites.some((f) => f.id === station.id);
    const next = exists ? favorites.filter((f) => f.id !== station.id) : [station, ...favorites];
    saveFavorites(next);
    set({ favorites: next });
  },

  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)), isMuted: volume === 0 }),

  setStreetAmbienceVolume: (vol) =>
    set({ streetAmbienceVolume: Math.max(0, Math.min(1, vol)) }),

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

  setBuffering: (isBuffering) => set({ isBuffering }),

  setPlayingState: (isPlaying) => set({ isPlaying }),

  clearStreamNotice: () => set({ streamNotice: null }),

  resetConsecutiveErrors: () => set({ consecutiveErrors: 0 }),

  handleStreamError: (reason) => {
    const { consecutiveErrors, stations, currentStation } = get();
    const nextCount = consecutiveErrors + 1;
    const idx = currentStation ? stations.findIndex((i) => i.id === currentStation.id) : -1;

    if (nextCount >= 3 || stations.length <= 1 || idx < 0) {
      set({
        isPlaying: false,
        isBuffering: false,
        consecutiveErrors: 0,
        streamNotice:
          reason || 'This station stream is currently offline. Select another station from the dial.',
      });
      return;
    }

    const nextStation = stations[(idx + 1) % stations.length];

    set({
      consecutiveErrors: nextCount,
      streamNotice: `Stream unavailable — tuning to "${nextStation.title}".`,
      currentStation: nextStation,
      isPlaying: true,
      isBuffering: true,
      weather: null,
      ambientRgb: computeAmbientRgb(nextStation, null),
    });

    void get().fetchWeather(nextStation);
  },
}));