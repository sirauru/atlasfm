<div align="center">

# AtlasFM | Live Global Vinyl & Discovery Radio

Tune into live community radio from around the world on a spinning turntable or a 3D globe. Local time, weather, and an optional rain layer follow every station.

![React](https://img.shields.io/badge/React-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)

[![Live](https://img.shields.io/badge/Live-atlasfm--site.vercel.app-e07a3f?style=for-the-badge&logo=vercel&logoColor=white)](https://atlasfm-site.vercel.app)

</div>

---

![AtlasFM preview](public/og-image.webp)

## What it is

A live radio player built around two views of the same station list. Deck View is a vinyl turntable with a pivoting tonearm. Globe View is a 3D earth with a pin for every city that has a live station. Pick a station and it plays at once, with the local time, temperature, and weather of where it broadcasts from.

Stations come from the community-run Radio Browser directory through a small Express server. The server filters out news, talk, sports, and religious streams, so the list is music only. No station data is made up.

## Views

| View | What it shows |
| --- | --- |
| Deck View | Vinyl platter that spins while a station plays, tonearm that lowers onto the record, station badge, live frequency bars, weather and local time, and save and share actions |
| Globe View | Dark 3D earth with country outlines and a faint grid, a glowing pin for every city hub, relay arcs from the playing station, a tuner dial around the equator, and a soft atmosphere glow that follows the weather color |

Both views share the station list on the right and the player dock at the bottom. Switching views never interrupts audio.

## Features

- Live music radio from a worldwide directory, with one click to play
- Search by station name, 32 country filters plus All World, and 11 genre tags plus All Vibes
- Saved crate stored in the browser, with its own search
- Station Info tab with country, bitrate and codec, language, region, community votes, and plays logged
- Random Tune button and Teleport to Random Signal on the globe
- Local time, temperature, and conditions for the playing station, with a background glow that changes with weather and day or night
- Player dock with previous, play, next, status line, volume, and mute
- Optional city rain ambience mixed under the radio, synthesized in the browser
- Sleep timer for 15, 30, 45, or 60 minutes, with a 15 second fade-out
- Share card with a QR code, a copy link button, and a 900 x 1080 PNG download
- Shareable links that open the app with a search and country prefilled
- Dead streams are handled: a 10.5 second start timeout, automatic skip to the next station, and a visible status message
- Globe pins colored by genre, scaled by zoom, with a hover tooltip that shows city, local time, and station count
- Zoom buttons, re-center button, and a status banner on the globe
- Responsive layout for phone, tablet, and desktop
- Keyboard and screen reader support: labelled controls, focus rings, and `Esc` to close menus and the share card
- Reduced motion respected for the spinning record

## Globe pins

| Pin | Meaning |
| --- | --- |
| Amber with a tower and radar rings | Station playing now |
| Cyan | Hubs in the selected country |
| Amber | Jazz, soul, vinyl, and lo-fi hubs, or hubs with 4 or more stations |
| Emerald | Ambient, chill, world, and classical hubs |
| Cyan | Every other genre |

A pin is a city hub, not a single station. Stations within about 60 km share one hub, and clicking the hub again cycles to its next station. Stations without usable coordinates share one pin at their country's capital.

## Weather glow

| Condition | Glow |
| --- | --- |
| Rain or storm | Blue |
| Snow | Pale blue |
| Clear, day | Warm orange |
| Clear, night | Violet |
| Cloudy | Muted tan by day, slate by night |
| No weather data | A color picked from the station genre |

The same color tints the globe halo and the rim of the planet.

## Data sources

| Source | Used for | Called from | Key needed |
| --- | --- | --- | --- |
| Radio Browser | Station directory, with mirrors in Germany, Finland, and the Netherlands tried in order | Server | No |
| Open-Meteo | Current weather and city name lookup | Server | No |
| REST Countries | Capital coordinates, with a built-in table as fallback | Server | No |
| QR Server | QR image for share cards, proxied so the PNG export stays same-origin | Server | No |
| world-atlas | Country shapes for the globe | Bundled | No |
| Google Fonts | DM Sans, JetBrains Mono, Plus Jakarta Sans | Browser | No |

Audio streams are not proxied. The browser connects straight to each broadcaster.

## Station pipeline

Every row from the directory goes through these steps on the server before it reaches the app.

| Step | Rule |
| --- | --- |
| Stream check | Only `https` stream URLs are kept |
| Duplicates | Dropped by stream URL and by station name |
| Music filter | Titles and tags for news, talk, podcasts, sports, religion, weather, traffic, scanners, and government are removed. Stations with no tags pass |
| Artwork | Social, app store, and favicon image hosts are removed. Missing artwork falls back to a local vinyl cover |
| Coordinates | Only valid latitude and longitude are kept. The app also ignores coordinates that sit far from the station's country |
| Mixing | With All World, stations are picked round-robin across countries, and stations from different cities come first |

## Routes

| Route | What it does |
| --- | --- |
| `/` | The app. Accepts `?q=` and `?country=` to prefill the search and region |
| `GET /api/radio/stations` | Query `tag`, `country`, `q`, and optional `scope=globe`. Returns `{ stations }` |
| `GET /api/geo/capitals` | Returns capital coordinates by country code |
| `GET /api/weather` | Query `lat`, `lon`, `city`, `country`, `countryCode`. Returns `{ available, weather }` |
| `GET /api/qr` | Query `data`, up to 512 characters. Returns a QR image |

Errors: `502` when the station directory or the QR service cannot be reached, and `400` for a missing or oversized QR payload. The weather route always answers `200` and sets `available` to `false` when nothing was found.

## Limits

| Limit | Value |
| --- | --- |
| Rows per directory request | 160, with 9 second timeout |
| Stations returned per list | Up to 96, or 260 for the default worldwide list |
| Globe set | Up to 1600 stations, built from about 125 directory requests |
| Stream start timeout | 10.5 seconds |
| Dead streams skipped in a row | 3, then playback stops |
| Search text | 60 characters |
| Genre tag | 32 characters |
| Share link QR payload | 512 characters |
| Sleep timer options | 15, 30, 45, 60 minutes, with a 15 second fade |
| Station list cache | 5 minutes |
| Globe set cache | 25 minutes, refreshed every 20 minutes |
| Weather cache | 15 minutes |
| City lookup cache | 12 hours |
| Capitals cache | 24 hours |

There is no per-visitor rate limit on the API routes.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        A[React UI] --> B[Zustand store]
        B --> C[AudioEngine]
        B --> D[Web Audio rain layer]
        A --> E[Three.js globe]
    end

    B --> F["/api/radio/stations"]
    B --> G["/api/weather"]
    B --> H["/api/geo/capitals"]
    A --> I["/api/qr"]

    subgraph Server["Express server"]
        F --> J[Station cache and music filter]
        G --> K[Weather and city cache]
        H --> L[Capitals cache]
        I --> M[QR proxy]
        N["Globe warm-up, every 20 min"] --> J
    end

    J --> O[Radio Browser mirrors]
    K --> P[Open-Meteo]
    L --> Q[REST Countries]
    M --> R[QR Server]
    C --> S[Station stream, direct]
```

**Station list.** The store requests `/api/radio/stations` with the active tag, country, and search. The server tries each directory mirror in order, normalizes and filters the rows, caches the result, and returns it. The first station is selected on load.

**Globe set.** On start and every 20 minutes, the server builds a worldwide set from about 125 small directory requests. It mixes countries round-robin, puts distinct cities first, and keeps the last good result if a rebuild fails. The globe merges this set with the current feed and saved stations, then groups them into city hubs.

**Playback.** `AudioEngine` owns the single `<audio>` element. It starts the stream, runs the 10.5 second timeout, and reports errors to the store. The store then skips to the next station in the active list, or stops with a message.

**Weather.** Each time a station is selected, the store asks `/api/weather` using trusted coordinates, or the city and country name when there are none. The result drives the deck header, the background glow, and the globe colors.

**Rain layer.** A looping buffer of filtered noise with sparse drop clicks is built in the browser with Web Audio and mixed under the radio. No audio file is needed.

## Privacy

There are no accounts, no analytics, and no database. Search text, genre, and country go to the app server and on to the Radio Browser directory. City, country, and coordinates of the playing station go to Open-Meteo. Share links go to the QR service to draw the code. Audio streams connect directly from the visitor's browser to the broadcaster, which can see the visitor's IP address. Station logos load from third-party hosts without a referrer, and fonts load from Google Fonts. Saved stations are kept only in the visitor's browser under `atlasfm:radio-favorites:v1`.

## Built with

| Area | Tools |
| --- | --- |
| Framework | React 19, Vite |
| Language | TypeScript |
| State | Zustand |
| Styling | Tailwind CSS 4, `--once-*` obsidian design tokens, Lucide icons |
| 3D globe | Three.js, custom earth shader, topojson-client, world-atlas |
| Audio | HTML audio element and Web Audio API |
| Server | Express, tsx, dotenv |
| Data | Radio Browser, Open-Meteo, REST Countries, QR Server |

## Getting started

Requirements: Node.js 20 or newer and npm.

```bash
git clone https://github.com/sirauru/atlasfm.git
cd atlasfm
npm install
```

Start the dev server. Express serves the API and runs Vite as middleware:

```bash
npm run dev
```

Open http://localhost:3000.

The first globe build takes up to a minute after the server starts. Until it finishes, Globe View shows pins from the current list only.

## Production

```bash
npm run build
npm start
```

On Windows PowerShell, set the variable first:

```powershell
$env:NODE_ENV="production"; npx tsx server.ts
```

`npm run build` writes `dist/`, and the server then serves it together with the API. Static-only hosting does not work, because the API routes live in the Express server. Any Node host will do.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express server with Vite middleware |
| `npm run build` | Create a production build in `dist/` |
| `npm start` | Serve the production build |
| `npm run preview` | Preview the Vite build without the API |
| `npm run lint` | Type check with `tsc --noEmit` |
| `npm run clean` | Remove `dist` and `server.js` |
| `npm run repomix` | Pack the repo into one file for AI tools |

<details>
<summary><strong>Project structure</strong></summary>

```
public/
  og-image.png              Share image and README hero
src/
  assets/
    images/                 Three fallback vinyl covers
  components/
    once/
      OncePrimitives.tsx    Flex, Card, SegmentedControl, SkeletonBlock
    AudioEngine.tsx         Audio element, start timeout, sleep fade
    DiscoveryCratePanel.tsx Search, region, genre tags, station list, Station Info
    PlayerDock.tsx          Transport, volume, rain mixer, sleep timer, share
    RegionDropdown.tsx      Country picker
    ShareVinylModal.tsx     Share card, QR code, PNG export
    SignalGlobe.tsx         3D globe, pins, arcs, tooltip, controls
    StationArtwork.tsx      Logo with verified load and local fallback
    TurntableDeck.tsx       Vinyl platter, tonearm, weather, frequency bars
  lib/
    artwork.ts              Artwork checks, fallback covers, glow colors, formatters
    geoCoords.ts            Capitals, coordinate checks, city hubs, local time
    webAudioFx.ts           Rain layer and analyser
  store/
    usePlayerStore.ts       Feed, playback, favorites, weather, sleep timer
  types/
    music.ts                Shared TypeScript types
  App.tsx                   Layout, view switch, URL params, footer
  index.css                 Design tokens, vinyl styles, scrollbars, sliders
  main.tsx                  React entry
.env.example                Template variables
index.html                  Page shell, fonts, meta and Open Graph tags
metadata.json               Project metadata
server.ts                   Express server, station, weather, capitals, and QR routes
tsconfig.json
vite.config.ts
```

</details>