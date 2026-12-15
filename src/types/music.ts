export type RightPanelTab = 'stations' | 'info';

export interface RadioStationItem {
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
  homepage?: string;
  votes?: number;
  clickCount?: number;
}

export type CrateItem = RadioStationItem;