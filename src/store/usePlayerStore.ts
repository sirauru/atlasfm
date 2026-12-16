import { create } from 'zustand';
import { RadioStationItem } from '../types/music';

interface PlayerState {
  radioTag: string;
  countryCode: string;
  searchQuery: string;

  stations: RadioStationItem[];
  loadingFeed: boolean;
  feedError: string | null;

  currentStation: RadioStationItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  isMuted: boolean;

  streamNotice: string | null;

  fetchStations: (autoSelectFirst?: boolean) => Promise<void>;
  playStation: (station: RadioStationItem, autoPlay?: boolean) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;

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

  stations: [],
  loadingFeed: true,
  feedError: null,

  currentStation: null,
  isPlaying: false,
  isBuffering: false,
  volume: 0.8,
  isMuted: false,

  streamNotice: null,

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
    const { stations, currentStation } = get();
    if (stations.length === 0) return;

    if (!currentStation) {
      get().playStation(stations[0], true);
      return;
    }

    const idx = stations.findIndex((x) => x.id === currentStation.id);
    const nextIdx = idx >= 0 ? (idx + 1) % stations.length : 0;
    get().playStation(stations[nextIdx], true);
  },

  playPrev: () => {
    const { stations, currentStation } = get();
    if (stations.length === 0) return;

    if (!currentStation) {
      get().playStation(stations[0], true);
      return;
    }

    const idx = stations.findIndex((x) => x.id === currentStation.id);
    const prevIdx = idx >= 0 ? (idx - 1 + stations.length) % stations.length : 0;
    get().playStation(stations[prevIdx], true);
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