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

  fetchStations: (autoSelectFirst?: boolean) => Promise<void>;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  radioTag: 'all',
  countryCode: 'ALL',
  searchQuery: '',

  stations: [],
  loadingFeed: true,
  feedError: null,

  currentStation: null,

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
}));