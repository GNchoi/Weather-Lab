import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import provinces from './korea-map_v2.json';

// 경계 자료: Natural Earth (퍼블릭 도메인). 독도는 자료에 없어 좌표로 직접 찍었습니다.
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SEOUL = [200.6, 116];

export const KoreaMap: React.FC<{place: string; day: string; value: string; style?: React.CSSProperties}> = ({place, day, value, style}) => {
 const frame = useCurrentFrame();
 const {durationInFrames, fps} = useVideoConfig();
 const shown = interpolate(frame, [0, 12, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], clamp);
 const label = interpolate(frame, [18, 30], [0, 1], clamp);
 const pulse = (frame % fps) / fps;
 return (
  <div
   style={{
    boxSizing: 'border-box', color: 'white', textShadow: '0 2px 10px rgba(10,30,70,.45)',
    backgroundColor: 'rgba(33,68,125,0.5)', borderRadius: 48, border: '2px solid rgba(255,255,255,0.5)',
    boxShadow: '0 16px 36px rgba(15,40,90,.35)', opacity: shown, scale: 0.92 + shown * 0.08, ...style,
   }}
  >
   <svg viewBox="0 0 616 567" style={{position: 'absolute', left: 16, top: 14, width: 536, height: 493, overflow: 'visible'}}>
    {provinces.map((p, i) => (
     <path
      key={p.name} d={p.d} fillRule="evenodd" strokeLinejoin="round" stroke="#5F93CC" strokeWidth={1.6}
      fill={p.name === '서울특별시' ? '#FFD43B' : '#EAF5FF'}
      opacity={interpolate(frame, [2 + i * 0.7, 12 + i * 0.7], [0, 1], clamp)}
     />
    ))}
    <circle cx={597} cy={148} r={4} fill="#EAF5FF" />
    <g fill="white" fontSize={24} fontWeight={700} textAnchor="middle">
     <text x={515} y={103}>울릉도</text>
     <text x={591} y={180}>독도</text>
    </g>
    <circle cx={SEOUL[0]} cy={SEOUL[1]} r={10 + pulse * 30} fill="none" stroke="#F0625D" strokeWidth={5} opacity={1 - pulse} />
    <circle cx={SEOUL[0]} cy={SEOUL[1]} r={11} fill="#F0625D" stroke="white" strokeWidth={4} />
   </svg>
   <div style={{position: 'absolute', right: 34, bottom: 40, textAlign: 'right', opacity: label}}>
    <div style={{fontSize: 32, fontWeight: 700}}>{place} {day}</div>
    <div style={{fontSize: 76, fontWeight: 900, lineHeight: 1.1, color: '#FFE066'}}>{value}</div>
   </div>
  </div>
 );
};
