export type RightPanelTab = 'stations' | 'info';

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

export type CrateItem = RadioStationItem;