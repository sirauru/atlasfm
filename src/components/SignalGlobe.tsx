import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countries50m from 'world-atlas/countries-50m.json';
import countries110m from 'world-atlas/countries-110m.json';
import { ArrowUpDown, Compass, Minus, Plus, Radio, RotateCcw } from 'lucide-react';
import { Card } from './once/OncePrimitives';
import { usePlayerStore } from '../store/usePlayerStore';
import {
  buildCitySignalHubs,
  estimateHubLocalTime,
  resolveStationCoords,
} from '../lib/geoCoords';
import { BeaconColorVariant, RadioStationItem, SignalHub } from '../types/music';

const BEACON_COLORS: Record<BeaconColorVariant, number> = {
  amber: 0xf59e0b,
  cyan: 0x38bdf8,
  emerald: 0x34d399,
};

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _normalUp = new THREE.Vector3(0, 0, 1);
const _towerUp = new THREE.Vector3(0, 1, 0);
const _quatTarget = new THREE.Quaternion();
const _camDir = new THREE.Vector3();
const _goalDir = new THREE.Vector3();
const _slerpAxis = new THREE.Vector3();

/*
 * DOCU: Converts latitude and longitude into a point on a sphere
 * @param {number} lat - Latitude in degrees
 * @param {number} lon - Longitude in degrees
 * @param {number} radius - Sphere radius
 * @param {THREE.Vector3} out - Vector that receives the result
 * @returns {THREE.Vector3} - The same vector passed in as out
 *
 */
function latLonToVec3(
  lat: number,
  lon: number,
  radius: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

/*
 * DOCU: Works out where the sun sits over the earth for a given moment
 * @param {Date} date - Moment to use, defaults to now
 * @returns {THREE.Vector3} - Unit vector that points to the sun
 *
 */
function getRealSolarDirection(date = new Date()): THREE.Vector3 {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86400000);
  const declRad = -23.44 * (Math.PI / 180) * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
  const solarLat = THREE.MathUtils.radToDeg(declRad);
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solarLon = (12 - utcHours) * 15;
  return latLonToVec3(solarLat, solarLon, 1).normalize();
}

/*
 * DOCU: Detects software rendering, so the globe can lower its quality on weak machines
 * @returns {boolean} - True when WebGL runs on the CPU or is missing
 *
 */
function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface EarthTextures {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
}

/*
 * DOCU: Draws three canvas textures for the shader: a day map, a land mask for the night side
 * and ocean glint, and a soft cloud layer
 * @param {number} maxAnisotropy - Highest anisotropy the GPU supports
 * @param {number} maxTextureSize - Largest texture the GPU supports
 * @param {boolean} isLite - Lowers texture size and detail when true
 * @returns {EarthTextures} - Day, night mask and cloud textures
 *
 */
function buildEarthShaderTextures(
  maxAnisotropy: number,
  maxTextureSize: number,
  isLite: boolean
): EarthTextures {
  const width = !isLite && maxTextureSize >= 4096 ? 4096 : 2048;
  const height = width / 2;
  const texScale = width / 2048;

  const dayCanvas = document.createElement('canvas');
  dayCanvas.width = width;
  dayCanvas.height = height;
  const dCtx = dayCanvas.getContext('2d')!;

  const nightScale = isLite ? 0.5 : 1;
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = width * nightScale;
  nightCanvas.height = height * nightScale;
  const nCtx = nightCanvas.getContext('2d')!;
  nCtx.scale(nightScale, nightScale);

  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cCtx = cloudCanvas.getContext('2d')!;

  const atlas = isLite ? countries110m : countries50m;
  const topology = atlas as unknown as Topology<{
    countries: GeometryCollection;
  }>;
  const geo = feature(topology, topology.objects.countries);

  const projectPoint = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * width,
    ((90 - lat) / 180) * height,
  ];

  const traceFeature = (
    targetCtx: CanvasRenderingContext2D,
    feat: (typeof geo.features)[number],
    beginNewPath = true
  ) => {
    const geom = feat.geometry;
    if (!geom) return;

    const drawRing = (ring: number[][]) => {
      if (ring.length === 0) return;
      let prevLon = ring[0][0];
      const [sx, sy] = projectPoint(ring[0][0], ring[0][1]);
      targetCtx.moveTo(sx, sy);

      for (let i = 1; i < ring.length; i += 1) {
        const [lon, lat] = ring[i];
        const [px, py] = projectPoint(lon, lat);
        if (Math.abs(lon - prevLon) > 180) {
          targetCtx.moveTo(px, py);
        } else {
          targetCtx.lineTo(px, py);
        }
        prevLon = lon;
      }
    };

    if (beginNewPath) targetCtx.beginPath();
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) drawRing(ring);
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) drawRing(ring);
      }
    }
  };

  const oceanGrad = dCtx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#162F4A');
  oceanGrad.addColorStop(0.18, '#0D223D');
  oceanGrad.addColorStop(0.5, '#0F2B4C');
  oceanGrad.addColorStop(0.82, '#0D223D');
  oceanGrad.addColorStop(1, '#1A3452');
  dCtx.fillStyle = oceanGrad;
  dCtx.fillRect(0, 0, width, height);

  if (!isLite) {
    dCtx.save();
    dCtx.lineJoin = 'round';
    dCtx.strokeStyle = 'rgba(42, 146, 198, 0.28)';
    dCtx.lineWidth = 8 * texScale;
    for (const feat of geo.features) {
      traceFeature(dCtx, feat);
      dCtx.stroke();
    }
    dCtx.strokeStyle = 'rgba(56, 178, 224, 0.14)';
    dCtx.lineWidth = 18 * texScale;
    for (const feat of geo.features) {
      traceFeature(dCtx, feat);
      dCtx.stroke();
    }
    dCtx.restore();
  }

  const landGrad = dCtx.createLinearGradient(0, 0, 0, height);
  landGrad.addColorStop(0.0, '#6B7785');
  landGrad.addColorStop(0.12, '#34413B');
  landGrad.addColorStop(0.32, '#2B3A33');
  landGrad.addColorStop(0.45, '#3D4238');
  landGrad.addColorStop(0.55, '#2A3E32');
  landGrad.addColorStop(0.75, '#364139');
  landGrad.addColorStop(0.9, '#5A6775');
  landGrad.addColorStop(1.0, '#788492');

  dCtx.fillStyle = landGrad;
  dCtx.strokeStyle = 'rgba(148, 172, 198, 0.44)';
  dCtx.lineWidth = 1.0 * texScale;
  for (const feat of geo.features) {
    traceFeature(dCtx, feat);
    dCtx.fill();
    dCtx.stroke();
  }

  dCtx.save();
  dCtx.beginPath();
  for (const feat of geo.features) traceFeature(dCtx, feat, false);
  dCtx.clip();
  for (let i = 0; i < 420; i += 1) {
    const rx = (i * 317) % width;
    const ry = (i * 193) % height;
    const rr = 14 + (i % 28);
    dCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.055)';
    dCtx.beginPath();
    dCtx.ellipse(rx, ry, rr * 1.4, rr * 0.7, (i % 6) * 0.4, 0, Math.PI * 2);
    dCtx.fill();
  }
  dCtx.restore();

  nCtx.fillStyle = '#000000';
  nCtx.fillRect(0, 0, width, height);
  nCtx.fillStyle = 'rgb(0, 0, 255)';
  for (const feat of geo.features) {
    traceFeature(nCtx, feat);
    nCtx.fill();
  }

  cCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 220; i += 1) {
    const cx = (i * 151) % 1024;
    const cy = 36 + ((i * 89) % 440);
    const rx = 26 + (i % 52);
    const ry = 8 + (i % 16);
    const grad = cCtx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, 'rgba(226, 238, 255, 0.22)');
    grad.addColorStop(0.55, 'rgba(206, 224, 248, 0.09)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.rotate(((i % 12) - 6) * 0.08);
    cCtx.scale(1, ry / rx);
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(0, 0, rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }

  const dayMap = new THREE.CanvasTexture(dayCanvas);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  dayMap.anisotropy = Math.min(8, maxAnisotropy);
  dayMap.needsUpdate = true;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.NoColorSpace;
  nightMap.anisotropy = Math.min(8, maxAnisotropy);
  nightMap.needsUpdate = true;

  const cloudMap = new THREE.CanvasTexture(cloudCanvas);
  cloudMap.colorSpace = THREE.SRGBColorSpace;
  cloudMap.wrapS = THREE.RepeatWrapping;
  cloudMap.needsUpdate = true;

  return { dayMap, nightMap, cloudMap };
}

/*
 * DOCU: Builds thin latitude and longitude lines that wrap the globe
 * @param {number} radius - Radius of the line sphere
 * @returns {THREE.BufferGeometry} - Line segment geometry
 *
 */
function buildGraticuleGeometry(radius: number): THREE.BufferGeometry {
  const vertices: number[] = [];
  const step = 6;

  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = -180; lon < 180; lon += step) {
      latLonToVec3(lat, lon, radius, _vec3A);
      latLonToVec3(lat, lon + step, radius, _vec3B);
      vertices.push(_vec3A.x, _vec3A.y, _vec3A.z, _vec3B.x, _vec3B.y, _vec3B.z);
    }
  }

  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -84; lat < 84; lat += step) {
      latLonToVec3(lat, lon, radius, _vec3A);
      latLonToVec3(lat + step, lon, radius, _vec3B);
      vertices.push(_vec3A.x, _vec3A.y, _vec3A.z, _vec3B.x, _vec3B.y, _vec3B.z);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  return geometry;
}

/*
 * DOCU: Builds a thin ring with tick marks that circles the equator like a radio tuning dial
 * @returns {THREE.Group} - Group with the ring and the minor and major tick lines
 *
 */
function buildEquatorialTunerDial(): THREE.Group {
  const dialGroup = new THREE.Group();
  dialGroup.rotation.x = 0.08;

  const trackGeo = new THREE.RingGeometry(1.236, 1.24, 128);
  const trackMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.rotation.x = Math.PI / 2;
  dialGroup.add(trackMesh);

  const minorVerts: number[] = [];
  const majorVerts: number[] = [];
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const innerR = isMajor ? 1.205 : 1.222;
    const outerR = 1.236;
    const target = isMajor ? majorVerts : minorVerts;
    target.push(
      Math.cos(rad) * innerR,
      0,
      Math.sin(rad) * innerR,
      Math.cos(rad) * outerR,
      0,
      Math.sin(rad) * outerR
    );
  }

  const minorGeo = new THREE.BufferGeometry();
  minorGeo.setAttribute('position', new THREE.Float32BufferAttribute(minorVerts, 3));
  const minorMat = new THREE.LineBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.2,
  });
  dialGroup.add(new THREE.LineSegments(minorGeo, minorMat));

  const majorGeo = new THREE.BufferGeometry();
  majorGeo.setAttribute('position', new THREE.Float32BufferAttribute(majorVerts, 3));
  const majorMat = new THREE.LineBasicMaterial({
    color: 0xe07a3f,
    transparent: true,
    opacity: 0.52,
  });
  dialGroup.add(new THREE.LineSegments(majorGeo, majorMat));

  return dialGroup;
}

interface HoveredTooltipState {
  hub: SignalHub;
  x: number;
  y: number;
  localTime: string;
}

interface BeaconEntry {
  hub: SignalHub;
  pos: THREE.Vector3;
  dotMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseScale: number;
}

interface RelayArcEntry {
  curve: THREE.QuadraticBezierCurve3;
  line: THREE.Line;
  pulseMesh: THREE.Mesh;
  speed: number;
  phaseOffset: number;
}

export function SignalGlobe() {
  const globalStations = usePlayerStore((s) => s.globalStations);
  const stations = usePlayerStore((s) => s.stations);
  const favorites = usePlayerStore((s) => s.favorites);
  const countryCode = usePlayerStore((s) => s.countryCode);
  const currentStation = usePlayerStore((s) => s.currentStation);
  const countryCapitals = usePlayerStore((s) => s.countryCapitals);
  const ambientRgb = usePlayerStore((s) => s.ambientRgb);
  const weather = usePlayerStore((s) => s.weather);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const streamNotice = usePlayerStore((s) => s.streamNotice);
  const clearStreamNotice = usePlayerStore((s) => s.clearStreamNotice);
  const playStation = usePlayerStore((s) => s.playStation);
  const fetchGlobalStations = usePlayerStore((s) => s.fetchGlobalStations);

  useEffect(() => {
    if (globalStations.length >= 500) return;

    const id = window.setInterval(() => {
      void fetchGlobalStations();
    }, 15000);
    return () => window.clearInterval(id);
  }, [globalStations.length, fetchGlobalStations]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<HoveredTooltipState | null>(null);
  const [scrollPage, setScrollPage] = useState(false);

  const stationPool = useMemo(() => {
    const merged = new Map<string, RadioStationItem>();
    for (const s of globalStations) merged.set(s.id, s);
    for (const s of stations) merged.set(s.id, s);
    for (const s of favorites) merged.set(s.id, s);
    if (currentStation) merged.set(currentStation.id, currentStation);
    return Array.from(merged.values());
  }, [globalStations, stations, favorites, currentStation]);

  const hubs = useMemo(
    () => buildCitySignalHubs(stationPool, countryCapitals),
    [stationPool, countryCapitals]
  );

  const activeHub = useMemo(() => {
    if (!currentStation || hubs.length === 0) return null;
    const direct = hubs.find((h) => h.stations.some((s) => s.id === currentStation.id));
    if (direct) return direct;

    const coords = resolveStationCoords(currentStation, countryCapitals);
    if (!coords) return null;
    return hubs.find((h) => h.countryCode === currentStation.countryCode) || null;
  }, [currentStation, hubs, countryCapitals]);

  const hubsRef = useRef<SignalHub[]>(hubs);
  hubsRef.current = hubs;

  const activeHubRef = useRef<SignalHub | null>(activeHub);
  activeHubRef.current = activeHub;

  const countryCodeRef = useRef<string>(countryCode);
  countryCodeRef.current = countryCode;

  const playStationRef = useRef(playStation);
  playStationRef.current = playStation;

  const currentStationRef = useRef(currentStation);
  currentStationRef.current = currentStation;

  const sceneApiRef = useRef<{
    rebuildBeacons: () => void;
    flyToLatLon: (lat: number, lon: number) => void;
    zoomBy: (factor: number) => void;
    setAtmosphereColor: (rgbStr: string) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isLite = isSoftwareGl || window.matchMedia('(pointer: coarse)').matches;
    const width = Math.max(260, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0c);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.02, 100);
    camera.position.set(0.42, 0.56, 2.82);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isLite,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isLite ? 1.5 : 2)
    );
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const sunDir = getRealSolarDirection(new Date());

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const maxTextureSize = renderer.capabilities.maxTextureSize || 2048;
    const earthTextures = buildEarthShaderTextures(maxAnisotropy, maxTextureSize, isLite);
    const globeSegments = isLite ? 48 : 96;
    const globeGeo = new THREE.SphereGeometry(1, globeSegments, globeSegments);
    const globeMat = new THREE.ShaderMaterial({
      uniforms: {
        uDayMap: { value: earthTextures.dayMap },
        uNightMap: { value: earthTextures.nightMap },
        uSunDir: { value: sunDir.clone() },
        uRimColor: { value: new THREE.Color(0x38bdf8) },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uDayMap;
        uniform sampler2D uNightMap;
        uniform vec3 uSunDir;
        uniform vec3 uRimColor;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 L = normalize(uSunDir);
          vec3 V = normalize(cameraPosition - vWorldPos);

          vec3 dayTex = texture2D(uDayMap, vUv).rgb;
          float landMask = texture2D(uNightMap, vUv).b;

          float sunDot = dot(N, L);
          float dayFactor = smoothstep(-0.16, 0.22, sunDot);

          float diffuse = max(sunDot, 0.0);
          vec3 H = normalize(L + V);
          float oceanSpec = pow(max(dot(N, H), 0.0), 46.0) * (1.0 - landMask) * smoothstep(0.0, 0.35, sunDot);
          vec3 daySurface = dayTex * (0.24 + 0.96 * diffuse) + vec3(0.42, 0.65, 0.88) * oceanSpec * 0.48;

          vec3 nightOcean = vec3(0.015, 0.025, 0.055);
          vec3 nightLand = vec3(0.048, 0.058, 0.09);
          vec3 nightSurface = mix(nightOcean, nightLand, landMask);

          vec3 earthColor = mix(nightSurface, daySurface, dayFactor);

          float twilight = exp(-pow((sunDot + 0.015) * 6.5, 2.0));
          earthColor += vec3(0.88, 0.38, 0.14) * twilight * (0.14 + 0.08 * landMask);

          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          float limbSun = smoothstep(-0.35, 0.45, sunDot);
          vec3 dayRim = mix(vec3(0.24, 0.66, 0.98), uRimColor, 0.3);
          vec3 nightRim = vec3(0.07, 0.14, 0.28);
          earthColor += mix(nightRim, dayRim, limbSun) * fresnel * 0.72;

          gl_FragColor = vec4(earthColor, 1.0);
        }
      `,
    });
    globeGroup.add(new THREE.Mesh(globeGeo, globeMat));

    const cloudGeo = new THREE.SphereGeometry(1.005, 64, 64);
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uCloudMap: { value: earthTextures.cloudMap },
        uSunDir: { value: sunDir.clone() },
        uOffset: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uCloudMap;
        uniform vec3 uSunDir;
        uniform float uOffset;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec4 c = texture2D(uCloudMap, vec2(fract(vUv.x + uOffset), vUv.y));
          float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
          float dayAlpha = smoothstep(-0.15, 0.35, sunDot);
          gl_FragColor = vec4(c.rgb, c.a * dayAlpha * 0.65);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    if (!isLite) {
      globeGroup.add(new THREE.Mesh(cloudGeo, cloudMat));
    }

    const graticuleGeo = buildGraticuleGeometry(1.006);
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.04,
    });
    globeGroup.add(new THREE.LineSegments(graticuleGeo, graticuleMat));

    const tunerDialGroup = buildEquatorialTunerDial();
    scene.add(tunerDialGroup);

    const atmosphereSegments = isLite ? 32 : 64;
    const atmosphereGeo = new THREE.SphereGeometry(1.135, atmosphereSegments, atmosphereSegments);
    const atmosphereMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x38bdf8) },
        uSunDir: { value: sunDir.clone() },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uSunDir;
        varying vec3 vNormal;
        varying vec3 vWorldNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(0.68 - dot(vNormal, viewDir), 3.3);
          float sunLit = smoothstep(-0.45, 0.55, dot(normalize(vWorldNormal), normalize(uSunDir)));
          float alpha = clamp(fresnel, 0.0, 1.0) * (0.14 + 0.36 * sunLit);
          vec3 haloCol = mix(vec3(0.12, 0.22, 0.42), uColor, sunLit);
          gl_FragColor = vec4(haloCol, alpha);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmosphereGeo, atmosphereMat));

    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const r = 7 + ((i * 73) % 100) * 0.07;
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = Math.acos(1 - 2 * ((i + 0.5) / starCount));
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xb4bed2,
      size: 0.042,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableRotate = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.9;
    controls.minDistance = 1.14;
    controls.maxDistance = 4.4;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.26;

    const beaconsGroup = new THREE.Group();
    globeGroup.add(beaconsGroup);

    const arcsGroup = new THREE.Group();
    globeGroup.add(arcsGroup);

    const dotGeo = new THREE.SphereGeometry(1, 14, 14);
    const haloGeo = new THREE.RingGeometry(1.12, 1.68, 24);
    const hitGeo = new THREE.SphereGeometry(0.026, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const pulseDotGeo = new THREE.SphereGeometry(0.011, 8, 8);
    const pulseDotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const radarGroup = new THREE.Group();
    radarGroup.visible = false;
    globeGroup.add(radarGroup);

    const towerMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.92,
    });
    const towerGeo = new THREE.CylinderGeometry(0.0022, 0.005, 0.068, 8);
    const towerMesh = new THREE.Mesh(towerGeo, towerMat);
    towerMesh.position.y = 0.034;
    radarGroup.add(towerMesh);

    const towerTipGeo = new THREE.SphereGeometry(0.0085, 10, 10);
    const towerTipMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const towerTipMesh = new THREE.Mesh(towerTipGeo, towerTipMat);
    towerTipMesh.position.y = 0.07;
    radarGroup.add(towerTipMesh);

    const radarRingGeo = new THREE.RingGeometry(0.024, 0.032, 36);
    const radarMatA = new THREE.MeshBasicMaterial({
      color: 0xe07a3f,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const radarMatB = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const radarMeshA = new THREE.Mesh(radarRingGeo, radarMatA);
    radarMeshA.rotation.x = -Math.PI / 2;
    const radarMeshB = new THREE.Mesh(radarRingGeo, radarMatB);
    radarMeshB.rotation.x = -Math.PI / 2;
    radarGroup.add(radarMeshA, radarMeshB);

    const beaconEntries = new Map<string, BeaconEntry>();
    const relayArcs: RelayArcEntry[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableArcGeos: THREE.BufferGeometry[] = [];

    let targetFlyDir: THREE.Vector3 | null = null;
    let hoveredHubId: string | null = null;

    controls.addEventListener('start', () => {
      targetFlyDir = null;
      controls.autoRotate = false;
    });

    /*
     * DOCU: Clears the old pins and arcs, then builds new ones from the latest hubs. Marks the
     * playing hub with a tower and links it to hubs in other countries
     *
     */
    const rebuildBeacons = () => {
      for (const entry of beaconEntries.values()) {
        beaconsGroup.remove(entry.dotMesh);
        beaconsGroup.remove(entry.haloMesh);
        beaconsGroup.remove(entry.hitMesh);
      }
      for (const arc of relayArcs) {
        arcsGroup.remove(arc.line);
        arcsGroup.remove(arc.pulseMesh);
      }
      for (const m of disposableMats) m.dispose();
      for (const g of disposableArcGeos) g.dispose();
      disposableMats.length = 0;
      disposableArcGeos.length = 0;
      relayArcs.length = 0;
      beaconEntries.clear();
      hitMeshes.length = 0;

      const activeHubObj = activeHubRef.current;
      const currentHubId = activeHubObj?.id || null;
      const selectedCC = countryCodeRef.current;
      const initAltitude = Math.max(0.12, camera.position.length() - 1.0);
      const initZoomScale = THREE.MathUtils.clamp(initAltitude / 1.82, 0.16, 1.32);

      for (const hub of hubsRef.current) {
        const pos = latLonToVec3(hub.lat, hub.lon, 1.008);
        const normal = pos.clone().normalize();
        const isCurrent = hub.id === currentHubId;
        const isRegionMatch = selectedCC !== 'ALL' && hub.countryCode === selectedCC;

        const hex = isCurrent
          ? 0xf59e0b
          : isRegionMatch
            ? 0x38bdf8
            : BEACON_COLORS[hub.colorVariant];

        const baseScale = isCurrent
          ? 0.0145
          : isRegionMatch
            ? 0.012
            : Math.min(0.0125, 0.0082 + Math.log2(hub.stationCount + 1) * 0.0016);

        const dotMat = new THREE.MeshBasicMaterial({ color: hex });
        const haloMat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: isCurrent ? 0.68 : isRegionMatch ? 0.48 : 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        disposableMats.push(dotMat, haloMat);

        const dotMesh = new THREE.Mesh(dotGeo, dotMat);
        dotMesh.position.copy(pos);
        dotMesh.scale.setScalar(baseScale * initZoomScale);

        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.position.copy(normal).multiplyScalar(1.005);
        _quatTarget.setFromUnitVectors(_normalUp, normal);
        haloMesh.quaternion.copy(_quatTarget);
        haloMesh.scale.setScalar(baseScale * initZoomScale);

        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.copy(pos);
        hitMesh.scale.setScalar(initZoomScale);
        hitMesh.layers.set(1);
        hitMesh.userData.hubId = hub.id;

        beaconsGroup.add(dotMesh, haloMesh, hitMesh);
        hitMeshes.push(hitMesh);
        beaconEntries.set(hub.id, {
          hub,
          pos,
          dotMesh,
          haloMesh,
          hitMesh,
          baseScale,
        });
      }

      if (!activeHubObj) {
        radarGroup.visible = false;
        return;
      }

      const aPos = latLonToVec3(activeHubObj.lat, activeHubObj.lon, 1.007);
      const aNormal = aPos.clone().normalize();
      radarGroup.position.copy(aPos);
      radarGroup.quaternion.setFromUnitVectors(_towerUp, aNormal);
      radarGroup.visible = true;

      const otherHubs = hubsRef.current
        .filter((h) => h.id !== activeHubObj.id && h.countryCode !== activeHubObj.countryCode)
        .slice(0, 14);

      const chosenRelays: SignalHub[] = [];
      for (const candidate of otherHubs) {
        if (chosenRelays.length >= 5) break;
        const candPos = latLonToVec3(candidate.lat, candidate.lon, 1.008);
        if (candPos.distanceTo(aPos) > 0.35) {
          chosenRelays.push(candidate);
        }
      }

      chosenRelays.forEach((targetHub, idx) => {
        const endPos = latLonToVec3(targetHub.lat, targetHub.lon, 1.008);
        const chordDist = aPos.distanceTo(endPos);
        const mid = aPos.clone().add(endPos).multiplyScalar(0.5);
        const arcLift = 1.0 + Math.min(0.45, chordDist * 0.28);
        mid.normalize().multiplyScalar(arcLift);

        const curve = new THREE.QuadraticBezierCurve3(aPos.clone(), mid, endPos);
        const arcPoints = curve.getPoints(42);
        const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
        const arcMat = new THREE.LineBasicMaterial({
          color: idx % 2 === 0 ? 0xf59e0b : 0x38bdf8,
          transparent: true,
          opacity: 0.34,
        });
        disposableArcGeos.push(arcGeo);
        disposableMats.push(arcMat);

        const line = new THREE.Line(arcGeo, arcMat);
        const pulseMesh = new THREE.Mesh(pulseDotGeo, pulseDotMat);
        pulseMesh.position.copy(aPos);
        arcsGroup.add(line, pulseMesh);

        relayArcs.push({
          curve,
          line,
          pulseMesh,
          speed: 0.24 + (idx % 3) * 0.07,
          phaseOffset: idx * 0.21,
        });
      });
    };

    /*
     * DOCU: Starts a smooth camera turn toward a point on the globe
     * @param {number} lat - Latitude in degrees
     * @param {number} lon - Longitude in degrees
     *
     */
    const flyToLatLon = (lat: number, lon: number) => {
      targetFlyDir = latLonToVec3(lat, lon, 1).normalize();
      controls.autoRotate = false;
    };

    /*
     * DOCU: Moves the camera closer or farther while keeping its direction
     * @param {number} factor - Below 1 zooms in, above 1 zooms out
     *
     */
    const zoomBy = (factor: number) => {
      const dist = camera.position.length();
      const altitude = Math.max(0.05, dist - 1.0);
      const nextDist = THREE.MathUtils.clamp(
        1.0 + altitude * factor,
        controls.minDistance,
        controls.maxDistance
      );
      camera.position.normalize().multiplyScalar(nextDist);
    };

    /*
     * DOCU: Tints the halo and the planet rim with a color from the weather glow
     * @param {string} rgbStr - Color as "r, g, b" with values from 0 to 255
     *
     */
    const setAtmosphereColor = (rgbStr: string) => {
      const parts = rgbStr.split(',').map((n) => Number(n.trim()));
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
        const col = new THREE.Color(parts[0] / 255, parts[1] / 255, parts[2] / 255);
        atmosphereMat.uniforms.uColor.value.copy(col);
        globeMat.uniforms.uRimColor.value.copy(col);
      }
    };

    sceneApiRef.current = { rebuildBeacons, flyToLatLon, zoomBy, setAtmosphereColor };

    rebuildBeacons();
    if (activeHubRef.current) {
      flyToLatLon(activeHubRef.current.lat, activeHubRef.current.lon);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    /*
     * DOCU: Finds the pin under the pointer. Pins on the far side of the globe are ignored
     * @param {number} clientX - Pointer x position in the page
     * @param {number} clientY - Pointer y position in the page
     * @returns {BeaconEntry | null} - Closest visible pin, or null
     *
     */
    const pickBeacon = (clientX: number, clientY: number): BeaconEntry | null => {
      if (hitMeshes.length === 0) return null;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const intersects = raycaster.intersectObjects(hitMeshes, false);
      if (intersects.length === 0) return null;

      _camDir.copy(camera.position).normalize();
      let bestEntry: BeaconEntry | null = null;
      let bestRayDistSq = Infinity;

      for (const hit of intersects) {
        const hubId = hit.object.userData.hubId as string | undefined;
        if (!hubId) continue;

        const entry = beaconEntries.get(hubId);
        if (!entry) continue;

        _vec3C.copy(entry.pos).normalize();
        if (_vec3C.dot(_camDir) <= 0.05) continue;

        const rayDistSq = raycaster.ray.distanceSqToPoint(entry.pos);
        if (rayDistSq < bestRayDistSq) {
          bestRayDistSq = rayDistSq;
          bestEntry = entry;
        }
      }
      return bestEntry;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 35) return;
      lastHoverCheck = now;

      const entry = pickBeacon(e.clientX, e.clientY);
      if (!entry) {
        if (hoveredHubId !== null) {
          hoveredHubId = null;
          renderer.domElement.style.cursor = 'grab';
          setHovered(null);
        }
        return;
      }

      hoveredHubId = entry.hub.id;
      renderer.domElement.style.cursor = 'pointer';

      const rect = renderer.domElement.getBoundingClientRect();
      _vec3A.copy(entry.pos).project(camera);
      const sx = ((_vec3A.x + 1) / 2) * rect.width;
      const sy = ((-_vec3A.y + 1) / 2) * rect.height;

      setHovered({
        hub: entry.hub,
        x: sx,
        y: sy,
        localTime: estimateHubLocalTime(entry.hub.countryCode, entry.hub.lon),
      });
    };

    const onPointerLeave = () => {
      hoveredHubId = null;
      renderer.domElement.style.cursor = 'grab';
      setHovered(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const entry = pickBeacon(e.clientX, e.clientY);
      if (!entry) return;

      const { hub } = entry;
      const cur = currentStationRef.current;
      let targetStation = hub.primaryStation;

      if (cur && hub.stations.length > 1) {
        const idx = hub.stations.findIndex((s) => s.id === cur.id);
        if (idx >= 0) {
          targetStation = hub.stations[(idx + 1) % hub.stations.length];
        }
      }

      playStationRef.current(targetStation, true);
      flyToLatLon(hub.lat, hub.lon);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || box.width < 10 || box.height < 10) return;
      camera.aspect = box.width / box.height;
      camera.updateProjectionMatrix();
      renderer.setSize(box.width, box.height);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let isVisible = true;
    let lastFrame = 0;
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    visibilityObserver.observe(container);

    /*
     * DOCU: Waits for the GPU to finish the frame before the next one, used on software rendering
     * @param {() => void} cb - Function to run after the frame is done
     *
     */
    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }

      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();

      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      if (!isSoftwareGl) {
        frameId = window.requestAnimationFrame(tick);
        const now = performance.now();
        if (!isVisible || (isLite && now - lastFrame < 31)) return;
        lastFrame = now;
      }

      const delta = Math.min(0.1, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (targetFlyDir) {
        const dist = camera.position.length();
        _camDir.copy(camera.position).normalize();
        _goalDir.copy(targetFlyDir);

        const angle = _camDir.angleTo(_goalDir);
        if (angle < 0.012) {
          targetFlyDir = null;
        } else {
          const stepAlpha = 1 - Math.exp(-5.2 * delta);
          _slerpAxis.crossVectors(_camDir, _goalDir);
          if (_slerpAxis.lengthSq() > 1e-8) {
            _slerpAxis.normalize();
            _quatTarget.setFromAxisAngle(_slerpAxis, angle * stepAlpha);
            _camDir.applyQuaternion(_quatTarget).normalize();
            camera.position.copy(_camDir).multiplyScalar(dist);
          } else {
            targetFlyDir = null;
          }
        }
      }

      const camAltitude = Math.max(0.12, camera.position.length() - 1.0);
      const zoomScale = THREE.MathUtils.clamp(camAltitude / 1.82, 0.16, 1.32);
      controls.rotateSpeed = THREE.MathUtils.clamp(camAltitude * 0.42, 0.14, 0.65);

      cloudMat.uniforms.uOffset.value = (elapsed * 0.0022) % 1;
      tunerDialGroup.rotation.y = elapsed * 0.045;

      if (radarGroup.visible) {
        radarGroup.scale.setScalar(zoomScale);
        const t1 = (elapsed * 0.72) % 1;
        const t2 = (elapsed * 0.72 + 0.5) % 1;
        radarMeshA.scale.setScalar(0.85 + t1 * 2.2);
        radarMatA.opacity = (1 - t1) * 0.8;
        radarMeshB.scale.setScalar(0.85 + t2 * 2.2);
        radarMatB.opacity = (1 - t2) * 0.65;
        towerTipMesh.scale.setScalar(0.85 + Math.sin(elapsed * 5.0) * 0.22);
      }

      for (const arc of relayArcs) {
        const t = (elapsed * arc.speed + arc.phaseOffset) % 1;
        arc.curve.getPoint(t, _vec3B);
        arc.pulseMesh.position.copy(_vec3B);
        arc.pulseMesh.scale.setScalar(zoomScale);
      }

      for (const [id, entry] of beaconEntries.entries()) {
        const targetBase = entry.baseScale * zoomScale;
        const targetS = id === hoveredHubId ? targetBase * 1.45 : targetBase;
        const nextS = THREE.MathUtils.damp(entry.dotMesh.scale.x, targetS, 14, delta);
        entry.dotMesh.scale.setScalar(nextS);
        entry.haloMesh.scale.setScalar(nextS * (id === hoveredHubId ? 1.25 : 1));
        entry.hitMesh.scale.setScalar(zoomScale);
      }

      controls.update(delta);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();

      for (const m of disposableMats) m.dispose();
      for (const g of disposableArcGeos) g.dispose();
      dotGeo.dispose();
      haloGeo.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      pulseDotGeo.dispose();
      pulseDotMat.dispose();
      towerGeo.dispose();
      towerMat.dispose();
      towerTipGeo.dispose();
      towerTipMat.dispose();
      radarRingGeo.dispose();
      radarMatA.dispose();
      radarMatB.dispose();

      tunerDialGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      globeGeo.dispose();
      globeMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      earthTextures.dayMap.dispose();
      earthTextures.nightMap.dispose();
      earthTextures.cloudMap.dispose();
      atmosphereGeo.dispose();
      atmosphereMat.dispose();
      graticuleGeo.dispose();
      graticuleMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.rebuildBeacons();
  }, [hubs, activeHub, countryCode]);

  useEffect(() => {
    if (!activeHub) return;
    sceneApiRef.current?.flyToLatLon(activeHub.lat, activeHub.lon);
  }, [activeHub?.id]);

  useEffect(() => {
    sceneApiRef.current?.setAtmosphereColor(ambientRgb);
  }, [ambientRgb]);

  useEffect(() => {
    const canvas = mountRef.current?.querySelector('canvas');
    if (canvas) {
      canvas.style.touchAction = scrollPage ? 'pan-y' : 'none';
    }
  }, [scrollPage]);

  useEffect(() => {
    if (!streamNotice) return;
    const id = window.setTimeout(clearStreamNotice, 7000);
    return () => window.clearTimeout(id);
  }, [streamNotice, clearStreamNotice]);

  const handleTeleportRandom = () => {
    if (hubs.length === 0) return;

    const candidates =
      hubs.length > 1 && activeHub ? hubs.filter((h) => h.id !== activeHub.id) : hubs;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) return;

    playStation(picked.primaryStation, true);
    sceneApiRef.current?.flyToLatLon(picked.lat, picked.lon);
  };

  const handleResetNorth = () => {
    if (activeHub) {
      sceneApiRef.current?.flyToLatLon(activeHub.lat, activeHub.lon);
    } else {
      sceneApiRef.current?.flyToLatLon(22, 10);
    }
  };

  const activeTime = activeHub
    ? weather?.localTime || estimateHubLocalTime(activeHub.countryCode, activeHub.lon)
    : null;

  return (
    <Card
      padding="none"
      className="relative overflow-hidden flex flex-col w-full max-w-full h-full min-h-[440px] sm:min-h-[540px] lg:h-[680px]"
    >
      <div
        ref={mountRef}
        aria-label="Interactive 3D global radio signal map"
        className="w-full max-w-full h-full min-h-[440px] sm:min-h-[540px] lg:h-[680px] overflow-hidden select-none"
      />

      <div className="pointer-events-none absolute top-3.5 sm:top-4 left-3.5 sm:left-4 right-14 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#121216]/95 border border-[var(--once-border-hairline)] text-xs max-w-full">
          <Radio className="w-3.5 h-3.5 text-[var(--once-accent)] shrink-0" />
          <span className="font-medium text-[var(--once-text-primary)] whitespace-nowrap">
            {hubs.length} Global City Hubs
          </span>
          <span className="hidden sm:inline text-[var(--once-text-muted)] whitespace-nowrap">
            Drag to spin / Scroll to zoom
          </span>
        </div>
      </div>

      <div className="absolute top-3.5 sm:top-4 right-3.5 sm:right-4 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => sceneApiRef.current?.zoomBy(0.84)}
          aria-label="Zoom in globe"
          className="w-8 h-8 rounded-[9px] bg-[#121216]/95 hover:bg-[#1A1A22] border border-[var(--once-border-strong)] text-[var(--once-text-primary)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => sceneApiRef.current?.zoomBy(1.18)}
          aria-label="Zoom out globe"
          className="w-8 h-8 rounded-[9px] bg-[#121216]/95 hover:bg-[#1A1A22] border border-[var(--once-border-strong)] text-[var(--once-text-primary)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleResetNorth}
          aria-label="Center on active signal"
          title="Center on active signal"
          className="w-8 h-8 rounded-[9px] bg-[#121216]/95 hover:bg-[#1A1A22] border border-[var(--once-border-strong)] text-[var(--once-text-secondary)] hover:text-[var(--once-text-primary)] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setScrollPage((prev) => !prev)}
          aria-label="Page scroll mode"
          aria-pressed={scrollPage}
          className={`hidden pointer-coarse:flex w-8 h-8 rounded-[9px] bg-[#121216]/95 border items-center justify-center ${
            scrollPage
              ? 'border-[var(--once-accent)] text-[var(--once-accent)]'
              : 'border-[var(--once-border-strong)] text-[var(--once-text-secondary)]'
          }`}
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {(streamNotice || (isBuffering && isPlaying && currentStation)) && (
        <div className="pointer-events-none absolute top-14 sm:top-16 inset-x-3.5 sm:inset-x-4 z-20 flex justify-center">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto inline-flex items-center gap-3 max-w-full px-3.5 py-2 rounded-[11px] bg-[#121216]/96 border border-[var(--once-border-strong)] shadow-[0_12px_28px_rgba(0,0,0,0.6)] text-xs text-[var(--once-text-secondary)]"
          >
            {streamNotice ? (
              <>
                <span className="truncate">{streamNotice}</span>
                <button
                  type="button"
                  onClick={clearStreamNotice}
                  className="text-[var(--once-text-primary)] hover:underline whitespace-nowrap shrink-0"
                >
                  Dismiss
                </button>
              </>
            ) : (
              <span className="truncate">
                Tuning to <span className="text-[var(--once-text-primary)]">{currentStation?.title}</span>
                ...
              </span>
            )}
          </div>
        </div>
      )}

      {hovered && (
        <div
          role="tooltip"
          style={{
            left: `${Math.min(
              Math.max(hovered.x, 112),
              Math.max(120, (mountRef.current?.clientWidth || 640) - 116)
            )}px`,
            top: `${Math.max(hovered.y - 16, 68)}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="pointer-events-none absolute z-20 min-w-[196px] max-w-[250px] rounded-[12px] bg-[#121216]/96 border border-[var(--once-border-strong)] shadow-[0_16px_40px_rgba(0,0,0,0.85)] px-3.5 py-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-[var(--once-text-primary)] truncate">
              {hovered.hub.city}
            </p>
            <span className="font-mono-tabular text-[11px] text-[var(--once-accent)] shrink-0">
              {hovered.localTime}
            </span>
          </div>
          <p className="text-[11px] text-[var(--once-text-secondary)] truncate mt-0.5">
            {hovered.hub.country}
          </p>
          <div className="mt-1.5 pt-1.5 border-t border-[var(--once-border-hairline)] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono-tabular text-[var(--once-text-primary)]">
              {hovered.hub.stationCount}{' '}
              {hovered.hub.stationCount === 1 ? 'Live Station' : 'Live Stations'}
            </span>
            <span className="text-[var(--once-text-muted)]">Click to tune</span>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3.5 sm:bottom-4 inset-x-3.5 sm:inset-x-4 flex flex-wrap items-center justify-between gap-2.5">
        {activeHub ? (
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-2 rounded-[11px] bg-[#121216]/95 border border-[var(--once-border-hairline)] text-xs min-w-0 max-w-full sm:max-w-[56%]">
            <Radio className="w-3.5 h-3.5 text-[var(--once-accent)] shrink-0" />
            <span className="font-medium text-[var(--once-text-primary)] truncate">
              {activeHub.city}, {activeHub.countryCode}
            </span>
            {activeTime && (
              <span className="font-mono-tabular text-[var(--once-text-secondary)] shrink-0 pl-1 border-l border-[var(--once-border-hairline)]">
                {activeTime}
              </span>
            )}
          </div>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={handleTeleportRandom}
          disabled={hubs.length === 0}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-[11px] bg-[#1A1A22]/96 hover:bg-[#242430] border border-[var(--once-border-strong)] text-xs font-medium text-[var(--once-text-primary)] shadow-[0_12px_28px_rgba(0,0,0,0.6)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--once-accent)]"
        >
          <Compass className="w-3.5 h-3.5 text-[var(--once-accent)]" />
          <span>Teleport to Random Signal</span>
        </button>
      </div>
    </Card>
  );
}

export default SignalGlobe;