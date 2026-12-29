import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

export type IconName = 'moisture' | 'gentle' | 'plant' | 'glow';

// 문구에 맞는 아이콘을 고릅니다. 맞는 것이 없으면 순서대로 씁니다.
export const iconFor = (text: string, index: number): IconName => {
 if (/보습|수분|촉촉/.test(text)) return 'moisture';
 if (/민감|테스트|저자극|순한/.test(text)) return 'gentle';
 if (/식물|자연|유래|비건/.test(text)) return 'plant';
 if (/톤|광|미백|환한/.test(text)) return 'glow';
 return (['moisture', 'gentle', 'plant', 'glow'] as const)[index % 4];
};

// 100×100 크기에 그린 선 그림
const LINES: Record<IconName, string[]> = {
 // 물방울과 24시간 시곗바늘
 moisture: ['M50 14C38 31 26 43 26 59a24 24 0 0 0 48 0C74 43 62 31 50 14Z', 'M50 46v14l10 7'],
 // 뺨을 감싼 얼굴과 하트
 gentle: ['M50 83C28 69 17 56 17 41c0-11 8-19 18-19 7 0 12 4 15 10 3-6 8-10 15-10 10 0 18 8 18 19 0 15-11 28-33 42Z', 'M36 49l10 10 19-20'],
 // 줄기와 잎 세 장
 plant: ['M50 86V42', 'M50 46C36 42 33 27 50 12c17 15 14 30 0 34Z', 'M50 72C36 74 22 66 19 47c18-1 30 8 31 25Z', 'M50 72c14 2 28-6 31-25-18-1-30 8-31 25Z'],
 // 반짝이는 빛
 glow: ['M50 16c3 22 11 31 32 34-21 3-29 12-32 34-3-22-11-31-32-34 21-3 29-12 32-34Z', 'M80 14v14M73 21h14', 'M20 74v12M14 80h12'],
};

export const CosmeticIcon: React.FC<{name: IconName; size: number; delay?: number}> = ({name, size, delay = 0}) => {
 const frame = useCurrentFrame() - delay;
 return (
  <svg width={size} height={size} viewBox="-14 -14 128 128" style={{flexShrink: 0}}>
   <defs>
    <linearGradient id="icon-gold" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stopColor="#D9B36A" />
     <stop offset=".5" stopColor="#A87530" />
     <stop offset="1" stopColor="#C99B4C" />
    </linearGradient>
   </defs>
   <circle cx={50} cy={50} r={62} fill="#FFFDF8" stroke="url(#icon-gold)" strokeWidth={2.5} />
   {LINES[name].map((d, index) => (
    <path
     key={d}
     d={d}
     pathLength={1}
     fill={index === 0 && name !== 'plant' ? 'rgba(217,179,106,.22)' : 'none'}
     stroke="#A06F2B"
     strokeWidth={5}
     strokeLinecap="round"
     strokeLinejoin="round"
     strokeDasharray="1 1"
     strokeDashoffset={interpolate(frame, [index * 5, index * 5 + 20], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)})}
     opacity={frame > index * 5 ? 1 : 0}
    />
   ))}
  </svg>
 );
};
