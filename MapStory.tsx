import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {getLength, getPointAtLength} from '@remotion/paths';
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {City3D, makeCamera, type Shot} from './City3D';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

export type MapStoryProps = {
 start: string;
 end: string;
 middleTitle: string;
 middleText: string;
 summary: string;
 credit: string;
 // 지도 원본(3840×2160) 픽셀 좌표
 route: number[][];
};

const MAP = {width: 3840, height: 2160};
const INK = '#0E1A2B';
const BLUE = '#2F5BEA';
const RED = '#E0423A';
const YELLOW = '#FFD43B';
const smooth = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;

const Pin: React.FC<{x: number; y: number; hidden: boolean; from: number; color: string; title: string; text?: string}> = ({x, y, hidden, from, color, title, text}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 if (hidden || frame < from) return null;
 const drop = spring({frame: frame - from, fps, config: {damping: 12}});
 const bubble = spring({frame: frame - from - 9, fps, config: {damping: 14}});
 return (
  <div style={{position: 'absolute', left: x, top: y}}>
   <svg width={64} height={80} viewBox="0 0 64 80" style={{position: 'absolute', left: -32, top: -80, translate: `0 ${(1 - drop) * -120}px`, opacity: Math.min(1, drop * 3), filter: 'drop-shadow(0 5px 5px rgba(14,26,43,.35))'}}>
    <path d="M32 78C13 53 4 43 4 30a28 28 0 0 1 56 0c0 13-9 23-28 48Z" fill={color} stroke="#fff" strokeWidth={5} />
    <circle cx={32} cy={30} r={10} fill="#fff" />
   </svg>
   <div style={{position: 'absolute', bottom: 98, left: 0, translate: '-50% 0'}}>
    <div style={{position: 'relative', background: '#fff', color: INK, borderRadius: 18, padding: '12px 28px 16px', whiteSpace: 'nowrap', textAlign: 'center', boxShadow: '0 8px 26px rgba(14,26,43,.3)', transformOrigin: '50% 100%', scale: String(bubble)}}>
     <div style={{fontSize: 38, fontWeight: 900, lineHeight: 1.3}}>{title}</div>
     {text ? <div style={{fontSize: 30, lineHeight: 1.3, color: '#4A5565'}}>{text}</div> : null}
     <div style={{position: 'absolute', left: '50%', top: '100%', marginLeft: -12, borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '13px solid #fff'}} />
    </div>
   </div>
  </div>
 );
};

export const MapStory: React.FC<MapStoryProps> = ({start, end, middleTitle, middleText, summary, credit, route}) => {
 const frame = useCurrentFrame();
 const {fps, width, height, durationInFrames} = useVideoConfig();

 const {d, length} = useMemo(() => {
  const path = route.map(([x, y], index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ');
  return {d: path, length: getLength(path)};
 }, [route]);
 const at = (progress: number) => getPointAtLength(d, Math.min(1, Math.max(0, progress)) * length) ?? {x: route[0][0], y: route[0][1]};

 // 절반까지 간 뒤 잠깐 멈춰 말풍선을 보여 주고, 다시 도착지까지 갑니다.
 const progress = frame < 290 ? interpolate(frame, [180, 270], [0, 0.5], smooth) : interpolate(frame, [312, 402], [0.5, 1], smooth);
 const marker = at(progress);

 // 골목마다 화면이 흔들리지 않도록 앞뒤 경로의 평균 위치를 따라갑니다.
 const near = Array.from({length: 13}, (_, index) => at(progress + (index - 6) * 0.02));
 const follow = {x: near.reduce((sum, p) => sum + p.x, 0) / 13, y: near.reduce((sum, p) => sum + p.y, 0) / 13};

 const xs = route.map((p) => p[0]);
 const ys = route.map((p) => p[1]);
 const whole = {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2};

 // 구름 위에서 내려와 경로를 따라가고, 마지막에 다시 높이 올라갑니다.
 const zoomIn = interpolate(frame, [70, 176], [0, 1], smooth);
 const zoomOut = interpolate(frame, [404, 474], [0, 1], smooth);
 const mix = (a: number, b: number, c: number) => (a + (b - a) * zoomIn) * (1 - zoomOut) + c * zoomOut;
 const opening = interpolate(frame, [0, 90], [5600, 5000], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
 const shot: Shot = {
  x: mix(MAP.width / 2, follow.x, whole.x + 40),
  y: mix(MAP.height / 2, follow.y, whole.y + 330),
  // 거리는 비율로 줄여야 내려오는 속도가 일정해 보입니다.
  distance: Math.exp(mix(Math.log(opening), Math.log(1150), Math.log(3300))),
  tilt: mix(28, 67, 46),
  heading: mix(0, interpolate(frame, [176, 404], [-48, -26], smooth), -14) + interpolate(frame, [474, durationInFrames], [0, 3], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
 };
 const camera = makeCamera(shot, width / height);
 const screen = (p: {x: number; y: number}) => {
  const v = new THREE.Vector3(p.x - MAP.width / 2, 0, p.y - MAP.height / 2);
  // 카메라 뒤쪽으로 지나간 곳은 그리지 않습니다.
  if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -60) return {x: -9999, y: -9999, hidden: true};
  v.project(camera);
  return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, hidden: false};
 };
 const steps = 240;
 const line = Array.from({length: steps + 1}, (_, index) => screen(at((index / steps) * progress)))
  .map((p, index, all) => p.hidden ? '' : `${index && !all[index - 1].hidden ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
  .join(' ');
 const title = interpolate(frame, [76, 92], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
 const card = spring({frame: frame - 450, fps, config: {damping: 200}, durationInFrames: 20});
 const pulse = (frame % 30) / 30;
 const dot = screen(marker);

 return (
  <AbsoluteFill style={{background: '#F6F2EE', color: INK, fontFamily, fontWeight: 700, overflow: 'hidden'}}>
   <City3D
    shot={shot}
    sun={interpolate(frame, [180, 500], [0, 1], smooth)}
    clouds={interpolate(frame, [90, 150, 420, 480], [1, 0, 0, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
    drift={frame * 1.6}
   />
   <svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
    {progress > 0 ? (
     <>
      <path d={line} fill="none" stroke="#fff" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      <path d={line} fill="none" stroke={BLUE} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
     </>
    ) : null}
   </svg>

   <Pin {...screen(at(0))} from={112} color={BLUE} title={`출발 · ${start}`} />
   <Pin {...screen(at(0.5))} from={264} color="#E8890C" title={middleTitle} text={middleText} />
   <Pin {...screen(at(1))} from={396} color={RED} title={`도착 · ${end}`} />

   {frame >= 176 && frame < 400 ? (
    <svg width={120} height={120} style={{position: 'absolute', left: dot.x - 60, top: dot.y - 60}}>
     <circle cx={60} cy={60} r={20 + pulse * 34} fill={YELLOW} opacity={0.5 * (1 - pulse)} />
     <circle cx={60} cy={60} r={18} fill={YELLOW} stroke={INK} strokeWidth={6} />
    </svg>
   ) : null}

   <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: title}}>
    <div style={{background: INK, color: '#fff', borderRadius: 28, padding: '34px 72px 42px', fontSize: 104, fontWeight: 900, whiteSpace: 'nowrap', boxShadow: '0 20px 60px rgba(14,26,43,.35)'}}>
     {start} <span style={{color: YELLOW}}>→</span> {end}
    </div>
   </AbsoluteFill>

   <div style={{position: 'absolute', left: 0, right: 0, bottom: 74, display: 'flex', justifyContent: 'center', opacity: card, translate: `0 ${(1 - card) * 60}px`}}>
    <div style={{background: INK, color: YELLOW, borderRadius: 28, padding: '24px 72px 34px', fontSize: 96, fontWeight: 900, lineHeight: 1.2, whiteSpace: 'nowrap', boxShadow: '0 20px 60px rgba(14,26,43,.4)'}}>{summary}</div>
   </div>

   <div style={{position: 'absolute', right: 20, bottom: 16, fontSize: 20, background: 'rgba(255,255,255,.85)', padding: '4px 12px 6px', borderRadius: 8}}>{credit}</div>
   <AbsoluteFill style={{background: '#fff', opacity: interpolate(frame, [0, 8, durationInFrames - 8, durationInFrames - 1], [1, 0, 0, 0], {extrapolateRight: 'clamp'})}} />
  </AbsoluteFill>
 );
};
