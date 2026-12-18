import { create } from 'zustand';
import { RadioStationItem } from '../types/music';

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
  radioTag: string;
  countryCode: string;
  searchQuery: string;
  showFavoritesOnly: boolean;

  stations: RadioStationItem[];
  favorites: RadioStationItem[];
  loadingFeed: boolean;
  feedError: string | null;

  currentStation: RadioStationItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;

  streamNotice: string | null;

  setRadioTag: (tag: string) => void;
  setCountryCode: (code: string) => void;
  setSearchQuery: (q: string) => void;
  setShowFavoritesOnly: (show: boolean) => void;

  fetchStations: (autoSelectFirst?: boolean) => Promise<void>;
  playStation: (station: RadioStationItem, autoPlay?: boolean) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  toggleFavorite: (station: RadioStationItem) => void;

  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setBuffering: (buffering: boolean) => void;
  setPlayingState: (playing: boolean) => void;
  clearStreamNotice: () => void;
  handleStreamError: (reason?: string) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  radioTag: 'all',
  countryCode: 'ALL',
  searchQuery: '',
  showFavoritesOnly: false,

  stations: [],
  favorites: loadSavedFavorites(),
  loadingFeed: true,
  feedError: null,

  currentStation: null,
  isPlaying: false,
  isBuffering: false,
  volume: 0.8,
  isMuted: false,

  streamNotice: null,

  setRadioTag: (radioTag) => {
    set({ radioTag, showFavoritesOnly: false });
    void get().fetchStations(false);
  },

  setCountryCode: (countryCode) => {
    set({ countryCode, showFavoritesOnly: false });
    void get().fetchStations(false);
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setShowFavoritesOnly: (showFavoritesOnly) => set({ showFavoritesOnly }),

  fetchStations: async (autoSelectFirst = false) => {
    const { radioTag, countryCode, searchQuery, currentStation } = get();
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

      set({ stations: loadedStations, loadingFeed: false });

      if ((autoSelectFirst || !currentStation) && loadedStations.length > 0) {
        set({ currentStation: loadedStations[0] });
      }
    } catch {
      set({
        loadingFeed: false,
        feedError: 'Global radio directory is temporarily unreachable. Try another filter or retry.',
      });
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
      streamNotice: null,
    });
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

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

  setBuffering: (isBuffering) => set({ isBuffering }),

  setPlayingState: (isPlaying) => set({ isPlaying }),

  clearStreamNotice: () => set({ streamNotice: null }),

  handleStreamError: (reason) => {
    set({
      isPlaying: false,
      isBuffering: false,
      streamNotice:
        reason || 'This station stream is currently offline. Select another station from the dial.',
    });
  },
}));