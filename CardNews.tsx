import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

type Icon = 'timer' | 'place' | 'calendar' | 'pencil' | 'none';
export type CardNewsProps = {
 slides: {title: string; subtitle: string; bullets: string[]; icon: Icon}[];
};

// 장당 3초, 전환 0.6초. 전체 길이 = 장 수 × 90 − (장 수 − 1) × 18
const SLIDE = 90;
const FADE = 18;
const INK = '#0E1A2B';
const BLUE = '#3D6BF5';
const PALE = '#DCE5FF';
const CREAM = '#F6F1E7';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Rise: React.FC<{delay: number; style?: React.CSSProperties; children: React.ReactNode}> = ({delay, style, children}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const p = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 18});
 return <div style={{...style, opacity: p, translate: `0 ${(1 - p) * 28}px`}}>{children}</div>;
};

const Picture: React.FC<{icon: Icon; size: number}> = ({icon, size}) => {
 const frame = useCurrentFrame();
 const draw = interpolate(frame, [12, 60], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
 const line = {fill: 'none', stroke: INK, strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round'} as const;
 return (
  <svg width={size} height={size} viewBox="0 0 200 200">
   <circle cx={100} cy={100} r={96} fill={PALE} />
   {icon === 'timer' ? (
    <>
     <circle cx={100} cy={106} r={56} fill="#fff" stroke={INK} strokeWidth={9} />
     <path d="M88 34h24M100 34v14" {...line} />
     {/* 시계 한 바퀴의 3분의 1 = 20분 */}
     <circle cx={100} cy={106} r={22} fill="none" stroke={BLUE} strokeWidth={44} pathLength={1} strokeDasharray={`${draw / 3} 1`} transform="rotate(-90 100 106)" />
     <path d="M100 106V66" {...line} transform={`rotate(${draw * 120} 100 106)`} />
    </>
   ) : null}
   {icon === 'place' ? (
    <g transform={`translate(0 ${-14 * Math.abs(Math.sin(draw * Math.PI * 2)) * (1 - draw)})`}>
     <path d="M100 160C70 124 56 106 56 84a44 44 0 0 1 88 0c0 22-14 40-44 76Z" fill={BLUE} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
     <circle cx={100} cy={84} r={16} fill="#fff" />
    </g>
   ) : null}
   {icon === 'calendar' ? (
    <>
     <rect x={48} y={54} width={104} height={98} rx={12} fill="#fff" stroke={INK} strokeWidth={9} />
     <path d="M48 84h104M76 42v22M124 42v22" {...line} />
     <path d="M76 118l18 18 32-36" {...line} stroke={BLUE} strokeWidth={13} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} opacity={draw ? 1 : 0} />
    </>
   ) : null}
   {icon === 'pencil' ? (
    <>
     <path d="M50 150H150" {...line} stroke={BLUE} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} opacity={draw ? 1 : 0} />
     <g transform={`translate(${(draw - 1) * 40} 0)`}>
      <path d="M78 132l6-28 52-52 22 22-52 52Z" fill="#fff" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      <path d="M122 66l22 22" {...line} />
     </g>
    </>
   ) : null}
  </svg>
 );
};

const Card: React.FC<{slide: CardNewsProps['slides'][number]; index: number; total: number}> = ({slide, index, total}) => {
 const frame = useCurrentFrame();
 const last = index === total - 1;
 const cover = index === 0;
 // 전환 때 앞뒤 카드의 글자가 겹쳐 보이지 않도록 글자를 먼저 비웁니다.
 const leave = last ? 1 : interpolate(frame, [SLIDE - FADE, SLIDE - FADE + 8], [1, 0], clamp);
 const start = cover ? -8 : 9;
 const line = interpolate(frame, [start + 14, start + 34], [0, 100], {...clamp, easing: Easing.out(Easing.cubic)});
 const beat = frame < 36 ? 0 : Math.sin((((frame - 36) % 27) / 27) * Math.PI);
 const bright = last ? '#fff' : INK;

 return (
  <AbsoluteFill style={{background: last ? BLUE : CREAM, color: bright, fontFamily, fontWeight: 700}}>
   <div style={{position: 'absolute', left: 72, right: 72, top: 64, display: 'flex', gap: 12}}>
    {Array.from({length: total}, (_, i) => (
     <div key={i} style={{flex: 1, height: 10, borderRadius: 5, background: i === index ? (last ? '#fff' : BLUE) : last ? 'rgba(255,255,255,.35)' : '#D9D3C5'}} />
    ))}
   </div>
   <AbsoluteFill style={{padding: '120px 72px 110px', opacity: leave, justifyContent: 'center', alignItems: cover || last ? 'center' : 'stretch', textAlign: cover || last ? 'center' : 'left'}}>
    {cover ? (
     <>
      <Rise delay={start}><Picture icon={slide.icon} size={340} /></Rise>
      <Rise delay={start + 4} style={{fontSize: 128, fontWeight: 900, lineHeight: 1.2, marginTop: 30, whiteSpace: 'nowrap'}}>{slide.title}</Rise>
      <div style={{height: 12, width: `${line * 0.6}%`, background: BLUE, borderRadius: 6, margin: '20px 0 26px'}} />
      <Rise delay={start + 12} style={{fontSize: 46, color: '#4A5565'}}>{slide.subtitle}</Rise>
     </>
    ) : last ? (
     <>
      <Rise delay={start} style={{fontSize: 84, fontWeight: 900, lineHeight: 1.3, wordBreak: 'keep-all'}}>{slide.title}</Rise>
      <Rise delay={start + 10} style={{marginTop: 70}}>
       <div style={{background: '#fff', color: BLUE, borderRadius: 999, padding: '40px 100px 48px', fontSize: 112, fontWeight: 900, whiteSpace: 'nowrap', scale: String(1 + beat * 0.05)}}>{slide.subtitle}</div>
      </Rise>
     </>
    ) : (
     <>
      <Rise delay={start} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
       <div style={{fontSize: 210, fontWeight: 900, lineHeight: 1, color: BLUE}}>{index}</div>
       <Picture icon={slide.icon} size={230} />
      </Rise>
      <Rise delay={start + 4} style={{fontSize: 88, fontWeight: 900, lineHeight: 1.25, margin: '28px 0 40px', wordBreak: 'keep-all'}}>{slide.title}</Rise>
      {slide.bullets.map((bullet, i) => (
       <Rise key={bullet} delay={start + 12 + i * 8} style={{display: 'flex', alignItems: 'center', gap: 28, background: '#fff', borderRadius: 22, padding: '26px 34px 30px', marginTop: 20, fontSize: 48}}>
        <svg width={50} height={50} viewBox="0 0 50 50" style={{flexShrink: 0}}>
         <circle cx={25} cy={25} r={25} fill={BLUE} />
         <path d="M14 26l8 8 15-17" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {bullet}
       </Rise>
      ))}
     </>
    )}
   </AbsoluteFill>
   <div style={{position: 'absolute', right: 72, bottom: 48, fontSize: 30, opacity: 0.7 * leave}}>
    {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
   </div>
  </AbsoluteFill>
 );
};

export const CardNews: React.FC<CardNewsProps> = ({slides}) => (
 <AbsoluteFill style={{background: CREAM}}>
  <TransitionSeries>
   {slides.map((slide, index) => (
    <React.Fragment key={index}>
     {index > 0 ? <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: FADE})} /> : null}
     <TransitionSeries.Sequence durationInFrames={SLIDE} name={`${index + 1}장`}>
      <Card slide={slide} index={index} total={slides.length} />
     </TransitionSeries.Sequence>
    </React.Fragment>
   ))}
  </TransitionSeries>
 </AbsoluteFill>
);
