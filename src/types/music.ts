export type RightPanelTab = 'stations' | 'info';
export type ViewMode = 'deck' | 'globe';

export type WeatherMood = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm';

export interface StationWeather {
  temperatureC: number | null;
  weatherCode: number;
  weatherLabel: string;
  weatherMood: WeatherMood;
  isDay: boolean;
  localTime: string;
  locationLabel: string;
}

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
  geoLat?: number | null;
  geoLong?: number | null;
}

export type BeaconColorVariant = 'cyan' | 'amber' | 'emerald';

export interface CountryCapitalInfo {
  lat: number;
  lon: number;
  capital: string;
  country: string;
}

export interface SignalHub {
  id: string;
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  stationCount: number;
  stations: RadioStationItem[];
  primaryStation: RadioStationItem;
  colorVariant: BeaconColorVariant;
  hasExactCoords: boolean;
}

export type CrateItem = RadioStationItem;