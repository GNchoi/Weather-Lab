import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {random, staticFile, useDelayRender, useVideoConfig} from 'remotion';
import * as THREE from 'three';

// 길이 1 = 지도 원본(map.png) 1픽셀 = 약 1.9m. 지도 한가운데가 (0, 0, 0)입니다.
const METER = 1 / 1.895;
const MAP = {width: 3840, height: 2160};

export type Shot = {x: number; y: number; distance: number; tilt: number; heading: number};

// 화면에 그리는 카메라와, 핀 위치를 계산하는 카메라가 똑같도록 한곳에서 만듭니다.
export const makeCamera = ({x, y, distance, tilt, heading}: Shot, aspect: number) => {
 const camera = new THREE.PerspectiveCamera(35, aspect, 10, 40000);
 const t = (tilt * Math.PI) / 180;
 const h = (heading * Math.PI) / 180;
 const target = new THREE.Vector3(x - MAP.width / 2, 0, y - MAP.height / 2);
 camera.position.set(target.x - Math.sin(h) * Math.sin(t) * distance, Math.cos(t) * distance, target.z + Math.cos(h) * Math.sin(t) * distance);
 camera.up.set(Math.sin(h), 0, -Math.cos(h));
 camera.lookAt(target);
 camera.updateMatrixWorld();
 camera.updateProjectionMatrix();
 return camera;
};

type City = {geometry: THREE.BufferGeometry; map: THREE.Texture; wide: THREE.Texture; puff: THREE.Texture};

const buildCity = (list: number[][]) => {
 // 건물이 많아서 메모리를 적게 쓰는 배열을 미리 만들어 둡니다.
 const total = list.reduce((sum, item) => sum + ((item.length - 2) / 2) * 9 - 6, 0);
 const position = new Float32Array(total * 3);
 const normal = new Int8Array(total * 3);
 const color = new Uint8Array(total * 3);
 let at = 0;
 const palette = ['#F4EFE6', '#E9E4DA', '#DCD9D3', '#E8DCCB', '#CFD6DC', '#F7F4EE'].map((c) => new THREE.Color(c));
 const glass = new THREE.Color('#9DB4C8');
 list.forEach((item, index) => {
  const [height, base] = item;
  const top = height * METER;
  const bottom = base * METER;
  const points: THREE.Vector2[] = [];
  for (let i = 2; i < item.length; i += 2) points.push(new THREE.Vector2(item[i], item[i + 1]));
  const wall = palette[Math.floor(random(`b${index}`) * palette.length)].clone();
  if (height > 70) wall.lerp(glass, 0.3 + random(`g${index}`) * 0.6);
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, shade: number) => {
   position.set([x, y, z], at);
   normal.set([nx * 127, ny * 127, nz * 127], at);
   color.set([wall.r * shade * 255, wall.g * shade * 255, wall.b * shade * 255], at);
   at += 3;
  };
  points.forEach((a, i) => {
   const b = points[(i + 1) % points.length];
   const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
   const nx = (b.y - a.y) / length;
   const nz = -(b.x - a.x) / length;
   // 바닥 쪽을 조금 어둡게 해서 건물이 땅에 붙어 보이게 합니다.
   push(a.x, bottom, a.y, nx, 0, nz, 0.62);
   push(a.x, top, a.y, nx, 0, nz, 0.95);
   push(b.x, top, b.y, nx, 0, nz, 0.95);
   push(a.x, bottom, a.y, nx, 0, nz, 0.62);
   push(b.x, top, b.y, nx, 0, nz, 0.95);
   push(b.x, bottom, b.y, nx, 0, nz, 0.62);
  });
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(points, [])) {
   // 지붕이 항상 하늘을 보도록 꼭짓점 순서를 맞춥니다.
   const up = (points[b].x - points[a].x) * (points[c].y - points[a].y) - (points[b].y - points[a].y) * (points[c].x - points[a].x) < 0;
   for (const i of up ? [a, b, c] : [a, c, b]) push(points[i].x, top, points[i].y, 0, 1, 0, 1);
  }
 });
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.BufferAttribute(position.subarray(0, at), 3));
 geometry.setAttribute('normal', new THREE.BufferAttribute(normal.subarray(0, at), 3, true));
 geometry.setAttribute('color', new THREE.BufferAttribute(color.subarray(0, at), 3, true));
 return geometry;
};

const makePuff = () => {
 const canvas = document.createElement('canvas');
 canvas.width = 256;
 canvas.height = 256;
 const context = canvas.getContext('2d')!;
 for (let i = 0; i < 70; i++) {
  const angle = random(`pa${i}`) * Math.PI * 2;
  const far = Math.sqrt(random(`pr${i}`)) * 72;
  const size = 22 + random(`ps${i}`) * 30;
  const x = 128 + Math.cos(angle) * far;
  const y = 128 + Math.sin(angle) * far;
  const g = context.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, 'rgba(255,255,255,.34)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = g;
  context.fillRect(0, 0, 256, 256);
 }
 return new THREE.CanvasTexture(canvas);
};

let cityPromise: Promise<City> | null = null;
const loadCity = () => {
 cityPromise ??= (async () => {
  const loader = new THREE.TextureLoader();
  const [list, map, wide] = await Promise.all([
   fetch(staticFile('seoul-buildings-real.json')).then((r) => r.json() as Promise<number[][]>),
   loader.loadAsync(staticFile('map.png')),
   loader.loadAsync(staticFile('map-wide.png')),
  ]);
  for (const texture of [map, wide]) {
   texture.colorSpace = THREE.SRGBColorSpace;
   texture.anisotropy = 16;
  }
  return {geometry: buildCity(list), map, wide, puff: makePuff()};
 })();
 return cityPromise;
};

const Rig: React.FC<{shot: Shot; aspect: number}> = ({shot, aspect}) => {
 const set = useThree((state) => state.set);
 const camera = useMemo(() => makeCamera(shot, aspect), [shot.x, shot.y, shot.distance, shot.tilt, shot.heading, aspect]);
 useLayoutEffect(() => set({camera}), [camera, set]);
 return null;
};

// 구름은 부드러운 조각을 여러 개 겹쳐 만듭니다. [가로, 세로, 높이, 크기]
const CLOUDS = [
 [-1500, -500, 1500, 1.2], [-300, 700, 1750, 1.3], [900, -700, 1600, 1.1], [1700, 500, 1500, 1.2], [300, -100, 2300, 0.9],
 [-2500, 900, 1600, 1.3], [2700, -900, 1700, 1.4], [-900, -1700, 1500, 1.4], [1500, -2100, 1600, 1.6], [-2900, -1300, 1700, 1.5], [3300, 900, 1600, 1.3],
];
const Clouds: React.FC<{puff: THREE.Texture; opacity: number; drift: number; light: THREE.Color}> = ({puff, opacity, drift, light}) => {
 if (opacity <= 0.003) return null;
 return (
  <>
   {CLOUDS.flatMap(([x, z, y, size], cloud) =>
    Array.from({length: 26}, (_, i) => {
     const r = (key: string) => random(`c${cloud}-${i}-${key}`);
     const up = r('y');
     const s = (260 + r('s') * 260) * size * (1 - up * 0.35);
     const tone = light.clone().multiplyScalar(0.84 + up * 0.16);
     return (
      <sprite key={`${cloud}-${i}`} position={[x + (r('x') - 0.5) * 900 * size + drift, y + up * 170 * size, z + (r('z') - 0.5) * 420 * size]} scale={[s, s * 0.8, 1]} renderOrder={5}>
       <spriteMaterial map={puff} color={tone} opacity={opacity * 0.9} rotation={r('r') * 6} transparent depthWrite={false} fog={false} />
      </sprite>
     );
    }),
   )}
  </>
 );
};

// sun: 0 = 한낮, 1 = 해 질 녘
export const City3D: React.FC<{shot: Shot; sun: number; clouds: number; drift: number}> = ({shot, sun, clouds, drift}) => {
 const {width, height} = useVideoConfig();
 const {delayRender, continueRender, cancelRender} = useDelayRender();
 const [city, setCity] = useState<City | null>(null);
 const [handle] = useState(() => delayRender('3D 도시 불러오기', {timeoutInMilliseconds: 90000}));
 useEffect(() => {
  loadCity()
   .then((loaded) => {
    setCity(loaded);
    continueRender(handle);
   })
   .catch(cancelRender);
 }, [handle, continueRender, cancelRender]);

 const mix = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), sun);
 const haze = mix('#C9DDF0', '#FADFC6');
 // 해는 남쪽에서 서쪽으로 기울어집니다.
 const angle = (200 + sun * 62) * (Math.PI / 180);
 const altitude = (48 - sun * 24) * (Math.PI / 180);
 const light = new THREE.Vector3(Math.sin(angle) * Math.cos(altitude), Math.sin(altitude), -Math.cos(angle) * Math.cos(altitude)).multiplyScalar(5000);

 if (!city) return null;
 return (
  <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{antialias: true, logarithmicDepthBuffer: true}}>
   <Rig shot={shot} aspect={width / height} />
   <color attach="background" args={[haze]} />
   <fog attach="fog" args={[haze, shot.distance * 1.3 + 900, shot.distance * 2.2 + 6500]} />
   <hemisphereLight args={[mix('#DCEBFF', '#E6DCEB'), mix('#B9B2A4', '#A79CA8'), 1.75 + sun * 0.1]} />
   <directionalLight
    position={light}
    color={mix('#FFF4E0', '#FFC284')}
    intensity={2.1 + sun * 0.5}
    castShadow
    shadow-mapSize={[8192, 8192]}
    shadow-camera-left={-2300}
    shadow-camera-right={2300}
    shadow-camera-top={2300}
    shadow-camera-bottom={-2300}
    shadow-camera-near={500}
    shadow-camera-far={9500}
    shadow-bias={-0.0004}
    shadow-normalBias={0.6}
   />
   <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3, 0]}>
    <planeGeometry args={[MAP.width * 4, MAP.height * 4]} />
    <meshLambertMaterial map={city.wide} />
   </mesh>
   <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[MAP.width, MAP.height]} />
    <meshLambertMaterial map={city.map} />
   </mesh>
   <mesh geometry={city.geometry} castShadow receiveShadow frustumCulled={false}>
    <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
   </mesh>
   <Clouds puff={city.puff} opacity={clouds} drift={drift} light={mix('#FFFFFF', '#FFD9BE')} />
  </ThreeCanvas>
 );
};
