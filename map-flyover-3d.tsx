import * as turf from '@turf/turf';
import * as maplibregl from 'maplibre-gl';
import type {Map as MapLibreMap, StyleSpecification} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
 Easing,
 Interactive,
 interpolate,
 useBufferState,
 useCurrentFrame,
 useDelayRender,
 useVideoConfig,
 type InteractiveTransformProps,
 type InteractivitySchema,
} from 'remotion';

type LngLat = readonly [number, number];
type Props = InteractiveTransformProps & {
 readonly origin?: LngLat;
 readonly originLabel?: string;
 readonly destination?: LngLat;
 readonly destinationLabel?: string;
 readonly routeColor?: string;
 readonly lineWidth?: number;
 readonly planeSize?: number;
 readonly pitch?: number;
 readonly bearing?: number;
};

const coordinate = (value: LngLat, description: string) =>
 ({
  type: 'array',
  item: {type: 'number', step: 0.0001},
  default: value,
  minLength: 2,
  maxLength: 2,
  newItemDefault: 0,
  description,
 }) as const;

const schema = {
 origin: coordinate([126.7906, 37.5583], '출발 [경도, 위도]'),
 originLabel: {type: 'string', default: '김포', description: '출발지 이름'},
 destination: coordinate([141.6923, 42.7752], '도착 [경도, 위도]'),
 destinationLabel: {type: 'string', default: '홋카이도', description: '도착지 이름'},
 routeColor: {type: 'color', default: '#ff5c4d', description: '선 색'},
 lineWidth: {type: 'number', min: 2, max: 24, step: 1, default: 10, description: '선 굵기', hiddenFromList: false},
 planeSize: {type: 'number', min: 40, max: 240, step: 5, default: 120, description: '비행기 크기(px)', hiddenFromList: false},
 pitch: {type: 'number', min: 0, max: 60, step: 1, default: 56, description: '카메라 기울기', hiddenFromList: false},
 bearing: {type: 'number', min: -180, max: 180, step: 1, default: 25, description: '카메라 방향', hiddenFromList: false},
} as const satisfies InteractivitySchema;

const TERRAIN_EXAGGERATION = 24;
const CRUISE_ALTITUDE = 130000; // 화면에서 곡선이 보이도록 과장한 높이(m)
const ARRIVAL_FRAMES = 80;

// 바닷속 지형까지 과장되지 않도록 해수면 아래 고도를 0m로 바꿉니다.
let demRegistered = false;
const registerDem = () => {
 if (demRegistered) return;
 demRegistered = true;
 maplibregl.addProtocol('landdem', async ({url}, abort) => {
  const response = await fetch(url.replace('landdem://', 'https://'), {signal: abort.signal});
  if (!response.ok) throw new Error(`지형 타일을 받지 못했습니다: ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob(), {colorSpaceConversion: 'none'});
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d', {willReadFrequently: true})!;
  context.drawImage(bitmap, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < image.data.length; i += 4) {
   if (image.data[i] < 128) {
    image.data[i] = 128;
    image.data[i + 1] = 0;
    image.data[i + 2] = 0;
   }
  }
  context.putImageData(image, 0, 0);
  return {data: await (await canvas.convertToBlob({type: 'image/png'})).arrayBuffer()};
 });
};

const dem = {
 type: 'raster-dem',
 tiles: ['landdem://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
 encoding: 'terrarium',
 tileSize: 256,
 maxzoom: 8,
} as const;

const mapStyle: StyleSpecification = {
 version: 8,
 sources: {
  terrain: {...dem, tiles: [...dem.tiles]},
  relief: {...dem, tiles: [...dem.tiles]},
  base: {type: 'vector', url: 'https://tiles.openfreemap.org/planet'},
 },
 terrain: {source: 'terrain', exaggeration: TERRAIN_EXAGGERATION},
 layers: [
  {id: 'land', type: 'background', paint: {'background-color': '#8fc07a'}},
  {
   id: 'height-color',
   type: 'color-relief',
   source: 'relief',
   paint: {
    'color-relief-color': [
     'interpolate', ['linear'], ['elevation'],
     0, '#9ccc85', 250, '#86b86f', 700, '#b9b878', 1300, '#c79f6b', 2000, '#e9dfd2', 2800, '#ffffff',
    ],
   },
  },
  {
   id: 'shade',
   type: 'hillshade',
   source: 'relief',
   paint: {
    'hillshade-exaggeration': 0.55,
    'hillshade-shadow-color': '#2f4a3a',
    'hillshade-highlight-color': '#fffbe8',
   },
  },
  {id: 'water', type: 'fill', source: 'base', 'source-layer': 'water', paint: {'fill-color': '#3f8fd2'}},
 ],
};

const createRoute = (start: LngLat, end: LngLat) => {
 const circle = turf.greatCircle([...start], [...end], {npoints: 160});
 const raw = circle.geometry.type === 'LineString' ? circle.geometry.coordinates : circle.geometry.coordinates.flat();
 const points: [number, number][] = [];
 for (const [lng, lat] of raw) {
  // 날짜 변경선을 넘어도 선이 끊기지 않게 경도를 이어 줍니다.
  const previous = points.at(-1)?.[0] ?? lng;
  points.push([lng + Math.round((previous - lng) / 360) * 360, lat]);
 }
 return points;
};

const altitudeAt = (progress: number) => Math.sin(Math.PI * progress) * CRUISE_ALTITUDE;

const pointAt = (route: [number, number][], progress: number): [number, number] => {
 const position = Math.min(1, Math.max(0, progress)) * (route.length - 1);
 const index = Math.min(route.length - 2, Math.floor(position));
 const rest = position - index;
 const [a, b] = [route[index], route[index + 1]];
 return [a[0] + (b[0] - a[0]) * rest, a[1] + (b[1] - a[1]) * rest];
};

// 위에서 본 비행기 윤곽 [오른쪽, 앞쪽] (길이 1 기준, 왼쪽은 대칭)
const HALF_PLANE: [number, number][] = [
 [0, 0.5], [0.035, 0.46], [0.052, 0.38], [0.055, 0.16], [0.47, -0.12], [0.47, -0.19],
 [0.055, -0.07], [0.042, -0.33], [0.17, -0.43], [0.17, -0.49], [0, -0.44],
];
const PLANE = [...HALF_PLANE, ...HALF_PLANE.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];

type Scene = {
 route: [number, number][];
 progress: number;
 zoom: number;
 width: number;
 height: number;
 planeSize: number;
};

const Content: React.FC<Props> = ({
 origin = schema.origin.default,
 originLabel = schema.originLabel.default,
 destination = schema.destination.default,
 destinationLabel = schema.destinationLabel.default,
 routeColor = schema.routeColor.default,
 lineWidth = schema.lineWidth.default,
 planeSize = schema.planeSize.default,
 pitch = schema.pitch.default,
 bearing = schema.bearing.default,
 style,
}) => {
 const frame = useCurrentFrame();
 const {durationInFrames, width, height} = useVideoConfig();
 const {delayRender, continueRender} = useDelayRender();
 const {delayPlayback} = useBufferState();
 const [loadingHandle] = useState(() => delayRender('3D 지도 불러오는 중'));
 const [map, setMap] = useState<MapLibreMap | null>(null);
 const container = useRef<HTMLDivElement>(null);
 const created = useRef(false);
 const scene = useRef<Scene | null>(null);
 const pathRef = useRef<SVGPathElement>(null);
 const shadowRef = useRef<SVGPathElement>(null);
 const planeRef = useRef<SVGPathElement>(null);
 const planeShadowRef = useRef<SVGPathElement>(null);
 const originRef = useRef<SVGGElement>(null);
 const destinationRef = useRef<SVGGElement>(null);

 const [startLng, startLat] = origin;
 const [endLng, endLat] = destination;
 const route = useMemo(
  () => createRoute([startLng, startLat], [endLng, endLat]),
  [startLng, startLat, endLng, endLat],
 );
 // 경로가 길수록 멀리서 보도록 확대 정도를 맞춥니다.
 const cruiseZoom = useMemo(() => {
  const kilometers = Math.max(20, turf.distance([startLng, startLat], [endLng, endLat]));
  return Math.min(9, Math.max(2, 5.3 - Math.log2(kilometers / 1400)));
 }, [startLng, startLat, endLng, endLat]);

 const travelEnd = Math.max(1, durationInFrames - ARRIVAL_FRAMES);
 const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
 const progress = interpolate(frame, [0, travelEnd], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
 const zoom = cruiseZoom + 0.75 * (1 - Math.sin(Math.PI * progress));
 const arrival = interpolate(frame, [travelEnd, travelEnd + 15], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});

 scene.current = {route, progress, zoom, width, height, planeSize};

 useLayoutEffect(() => {
  if (map) return;
  return delayPlayback().unblock;
 }, [delayPlayback, map]);

 useEffect(() => {
  if (!container.current || created.current) return;
  created.current = true;
  registerDem();
  maplibregl.setWorkerUrl(
   URL.createObjectURL(
    new Blob([`import "https://unpkg.com/maplibre-gl@${maplibregl.getVersion()}/dist/maplibre-gl-worker.mjs";`], {
     type: 'text/javascript',
    }),
   ),
  );
  const instance = new maplibregl.Map({
   container: container.current,
   style: mapStyle,
   center: route[0],
   zoom,
   pitch,
   bearing,
   interactive: false,
   attributionControl: false,
   fadeDuration: 0,
   pixelRatio: 1,
   centerClampedToGround: false,
   canvasContextAttributes: {preserveDrawingBuffer: true, antialias: true},
  });

  // 지도와 같은 3D 행렬로 경로와 비행기를 그려 카메라와 정확히 맞춥니다.
  const drawOverlay = (matrix: ArrayLike<number>) => {
   const current = scene.current;
   if (!current) return;
   const project = (lng: number, lat: number, altitude: number) => {
    const p = maplibregl.MercatorCoordinate.fromLngLat({lng: 0, lat}, altitude);
    const x = (lng + 180) / 360;
    const at = (row: number) => matrix[row] * x + matrix[row + 4] * p.y + matrix[row + 8] * p.z + matrix[row + 12];
    const w = at(3);
    if (w <= 0) return null;
    return [((at(0) / w + 1) / 2) * current.width, ((1 - at(1) / w) / 2) * current.height] as const;
   };
   const toPath = (points: (readonly [number, number] | null)[]) => {
    let pen = 'M';
    return points
     .map((point) => {
      if (!point) {
       pen = 'M';
       return '';
      }
      const part = `${pen}${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
      pen = 'L';
      return part;
     })
     .join(' ');
   };
   const steps = Math.max(1, Math.ceil(current.progress * 160));
   const line = (raised: boolean) =>
    toPath(
     Array.from({length: steps + 1}, (_, index) => {
      const p = (index / steps) * current.progress;
      const [lng, lat] = pointAt(current.route, p);
      return project(lng, lat, raised ? altitudeAt(p) : 0);
     }),
    );
   pathRef.current?.setAttribute('d', line(true));
   shadowRef.current?.setAttribute('d', line(false));

   const [lng, lat] = pointAt(current.route, current.progress);
   const before = pointAt(current.route, current.progress - 0.01);
   const after = pointAt(current.route, current.progress + 0.01);
   const cos = Math.cos((lat * Math.PI) / 180);
   const heading = Math.atan2((after[0] - before[0]) * cos, after[1] - before[1]);
   const metersPerPixel = (40075016.7 * cos) / (512 * 2 ** current.zoom);
   const size = current.planeSize * metersPerPixel;
   const plane = (altitude: number) =>
    `${toPath(
     PLANE.map(([right, forward]) => {
      const east = (right * Math.cos(heading) + forward * Math.sin(heading)) * size;
      const north = (forward * Math.cos(heading) - right * Math.sin(heading)) * size;
      return project(lng + east / (111320 * cos), lat + north / 111320, altitude);
     }),
    )} Z`;
   planeRef.current?.setAttribute('d', plane(altitudeAt(current.progress)));
   planeShadowRef.current?.setAttribute('d', plane(0));

   for (const [element, point] of [
    [originRef.current, current.route[0]],
    [destinationRef.current, current.route[current.route.length - 1]],
   ] as const) {
    const position = project(point[0], point[1], 0);
    element?.setAttribute('transform', position ? `translate(${position[0]} ${position[1]})` : 'translate(-9999 -9999)');
   }
  };

  instance.on('error', (event) => {
   console.error('3D 지도 오류', event.error);
  });
  instance.on('load', () => {
   instance.addLayer({
    id: 'overlay-sync',
    type: 'custom',
    renderingMode: '3d',
    render: (_gl, args) => drawOverlay(args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>),
   });
   instance.once('idle', () => {
    setMap(instance);
    continueRender(loadingHandle);
   });
  });
 }, [bearing, continueRender, loadingHandle, pitch, route, zoom]);

 useEffect(() => {
  if (!map) return;
  const handle = delayRender('3D 지도 프레임 그리는 중');
  map.jumpTo({center: pointAt(route, progress), zoom, pitch, bearing, elevation: 0});
  const done = () => continueRender(handle);
  map.once('idle', done);
  map.triggerRepaint();
  return () => {
   map.off('idle', done);
   continueRender(handle);
  };
 }, [bearing, continueRender, delayRender, map, pitch, planeSize, progress, route, zoom]);

 const label = {
  fill: '#ffffff',
  fontFamily: 'Malgun Gothic, Apple SD Gothic Neo, sans-serif',
  fontSize: 38,
  fontWeight: 700,
  stroke: '#16324f',
  strokeWidth: 8,
  strokeLinejoin: 'round',
  paintOrder: 'stroke',
  textAnchor: 'middle',
 } as const;

 return (
  <div style={{position: 'absolute', width, height, overflow: 'hidden', backgroundColor: '#3f8fd2', ...style}}>
   <div ref={container} style={{position: 'absolute', width, height}} />
   <svg viewBox={`0 0 ${width} ${height}`} style={{position: 'absolute', inset: 0, width, height, opacity: map ? 1 : 0}}>
    <path ref={shadowRef} fill="none" stroke="#0b2238" strokeOpacity={0.28} strokeWidth={lineWidth * 0.8} strokeLinecap="round" />
    <path ref={planeShadowRef} fill="#0b2238" fillOpacity={0.3} />
    <g ref={originRef}>
     <circle r={13} fill={routeColor} stroke="#fff" strokeWidth={5} />
     <text y={92} style={label}>{originLabel}</text>
    </g>
    <g ref={destinationRef}>
     <g opacity={arrival} transform={`scale(${0.6 + arrival * 0.4})`}>
      <circle r={13} fill={routeColor} stroke="#fff" strokeWidth={5} />
      <text y={92} style={label}>{destinationLabel}</text>
     </g>
    </g>
    <path ref={pathRef} fill="none" stroke={routeColor} strokeWidth={lineWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path ref={planeRef} fill="#ffffff" stroke="#16324f" strokeWidth={3} strokeLinejoin="round" />
   </svg>
   <div
    style={{
     position: 'absolute', right: 8, bottom: 8, padding: '3px 6px', borderRadius: 4,
     background: 'rgba(255,255,255,0.8)', color: '#111827', fontFamily: 'sans-serif', fontSize: 12, fontStyle: 'normal',
    }}
   >
    OpenFreeMap © OpenMapTiles · Data © OpenStreetMap · Terrain: Mapzen
   </div>
  </div>
 );
};

export const MapFlyover3D = Interactive.create({
 Component: Content,
 componentName: '<MapFlyover3D>',
 schema,
});
