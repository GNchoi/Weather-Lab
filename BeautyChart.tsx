import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {CosmeticIcon} from './CosmeticIcons';

export type BeautyChartProps = {
 // 보습력 지수 (사용 전 = 100)
 moisture: {label: string; value: number}[];
 // 피부 톤 밝기 단계 (1~9)
 toneBefore: number;
 toneAfter: number;
 chartNote: string;
};

const INK = '#3A281B';
const SOFT = '#7A6654';
const GOLD = '#A06F2B';
const ease = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const TONES = ['#C99A72', '#D3A780', '#DCB48F', '#E4C09E', '#EBCCAD', '#F1D7BC', '#F6E1CB', '#FAEAD9', '#FDF3E7'];

const W = 1000;
const H = 270;

export const BeautyChart: React.FC<BeautyChartProps> = ({moisture, toneBefore, toneAfter, chartNote}) => {
 const frame = useCurrentFrame();
 const show = (from: number) => interpolate(frame, [from, from + 12], [0, 1], ease);
 const draw = interpolate(frame, [8, 50], [0, 1], ease);
 const max = Math.max(...moisture.map((m) => m.value)) * 1.42;
 const points = moisture.map((m, index) => ({...m, x: 50 + (index / Math.max(1, moisture.length - 1)) * (W - 100), y: H - (m.value / max) * H}));
 const line = points.map((p, index) => `${index ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
 const edge = 50 + draw * (W - 100);
 const last = moisture[moisture.length - 1];

 const step = W / TONES.length;
 const center = (level: number) => (Math.min(TONES.length, Math.max(1, level)) - 0.5) * step;
 const move = interpolate(frame, [52, 78], [0, 1], ease);
 const marker = center(toneBefore) + (center(toneAfter) - center(toneBefore)) * move;

 return (
  <div style={{width: W, color: INK}}>
   <div style={{display: 'flex', alignItems: 'center', gap: 24, opacity: show(0)}}>
    <CosmeticIcon name="moisture" size={92} delay={2} />
    <div style={{fontSize: 54, fontWeight: 900}}>보습력</div>
    <div style={{fontSize: 34, color: SOFT, marginLeft: 'auto'}}>{moisture[0].label}을 100으로 볼 때</div>
   </div>
   <svg width={W} height={H + 62} style={{display: 'block', marginTop: 6, overflow: 'visible', opacity: show(4)}}>
    <defs>
     <linearGradient id="moisture-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D9B36A" stopOpacity={0.55} />
      <stop offset="1" stopColor="#D9B36A" stopOpacity={0.06} />
     </linearGradient>
     <clipPath id="moisture-clip"><rect x={0} y={-40} width={edge} height={H + 40} /></clipPath>
    </defs>
    <line x1={0} x2={W} y1={H} y2={H} stroke="#CDB99C" strokeWidth={3} />
    <g clipPath="url(#moisture-clip)">
     <path d={`${line} L ${points[points.length - 1].x} ${H} L ${points[0].x} ${H} Z`} fill="url(#moisture-fill)" />
     <path d={line} fill="none" stroke={GOLD} strokeWidth={8} strokeLinejoin="round" />
    </g>
    {points.map((p) => {
     const on = interpolate(edge, [p.x - 1, p.x + 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
     const seen = p === points[points.length - 1] ? show(48) : p === points[0] ? show(8) : on;
     return (
      <g key={p.label} opacity={seen}>
       <circle cx={p.x} cy={p.y} r={12} fill="#FFFDF8" stroke={GOLD} strokeWidth={6} />
       <text x={p.x} y={p.y - 28} textAnchor="middle" fontSize={p.value === last.value ? 52 : 38} fontWeight={900} fill={INK}>{p.value}</text>
       <text x={p.x} y={H + 48} textAnchor="middle" fontSize={32} fill={SOFT}>{p.label}</text>
      </g>
     );
    })}
   </svg>

   <div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 44, opacity: show(34)}}>
    <CosmeticIcon name="glow" size={92} delay={36} />
    <div style={{fontSize: 54, fontWeight: 900}}>톤업</div>
    <div style={{fontSize: 34, color: SOFT, marginLeft: 'auto'}}>피부 톤 밝기 {TONES.length}단계</div>
   </div>
   <div style={{position: 'relative', height: 172, marginTop: 14, opacity: show(38)}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 74, height: 60, display: 'flex', borderRadius: 30, overflow: 'hidden', border: '3px solid #CDB99C', boxSizing: 'border-box'}}>
     {TONES.map((tone) => <div key={tone} style={{flex: 1, background: tone}} />)}
    </div>
    <div style={{position: 'absolute', left: center(toneBefore), top: 74, height: 60, width: 0, borderLeft: `5px dashed ${INK}`, translate: '-50% 0'}} />
    <div style={{position: 'absolute', left: center(toneBefore), top: 138, translate: '-50% 0', fontSize: 32, color: SOFT, whiteSpace: 'nowrap'}}>사용 전</div>
    <div style={{position: 'absolute', left: marker, top: 62, width: 84, height: 84, marginLeft: -42, borderRadius: '50%', boxSizing: 'border-box', border: `8px solid ${GOLD}`, background: TONES[Math.round(toneBefore + (toneAfter - toneBefore) * move) - 1], boxShadow: '0 8px 20px rgba(58,40,27,.28)', opacity: show(44)}} />
    <div style={{position: 'absolute', left: marker, top: 0, translate: '-50% 0', fontSize: 40, fontWeight: 900, whiteSpace: 'nowrap', opacity: show(72)}}>
     {toneAfter - toneBefore}단계 밝게
    </div>
   </div>
   {chartNote ? <div style={{marginTop: 26, fontSize: 28, color: SOFT, opacity: show(4)}}>{chartNote}</div> : null}
  </div>
 );
};
