import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

export type NewsBriefProps = {
 headline: string;
 sub: string;
 period: string;
 stats: {prefix: string; value: number; unit: string; text: string; label: string}[];
 points: string[];
 sources: string[];
};

const RED = '#E0423A';
const NAVY = '#0B1526';
const SOFT = '#B8C8E6';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const useIn = (delay = 0) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 return spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 24});
};

// 장면이 끝날 때 부드럽게 사라지게 합니다.
const Scene: React.FC<{length: number; children: React.ReactNode}> = ({length, children}) => {
 const frame = useCurrentFrame();
 return (
  <AbsoluteFill style={{padding: '130px 130px 190px', justifyContent: 'center', opacity: interpolate(frame, [length - 10, length - 1], [1, 0], clamp)}}>
   {children}
  </AbsoluteFill>
 );
};

const Rise: React.FC<{delay?: number; x?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
 delay = 0, x = 0, y = 40, style, children,
}) => {
 const p = useIn(delay);
 return <div style={{...style, opacity: p, translate: `${(1 - p) * x}px ${(1 - p) * y}px`}}>{children}</div>;
};

const Kicker: React.FC<{children: React.ReactNode}> = ({children}) => (
 <Rise x={-60} y={0} style={{display: 'flex', alignItems: 'center', gap: 20, marginBottom: 44, fontSize: 38, color: SOFT}}>
  <div style={{width: 12, height: 44, background: RED}} />
  {children}
 </Rise>
);

const Opening: React.FC<{period: string}> = ({period}) => {
 const bar = useIn(4);
 return (
  <Scene length={75}>
   <Rise x={-80} y={0} style={{alignSelf: 'flex-start', background: RED, padding: '12px 34px', fontSize: 46, fontWeight: 900, letterSpacing: 6}}>
    BREAKING
   </Rise>
   <Rise delay={5} x={-80} y={0} style={{fontSize: 190, fontWeight: 900, lineHeight: 1.2, marginTop: 26}}>뉴스 브리핑</Rise>
   <div style={{height: 12, width: `${bar * 100}%`, background: RED, margin: '26px 0 34px'}} />
   <Rise delay={12} style={{fontSize: 46, color: SOFT}}>{period}</Rise>
  </Scene>
 );
};

const Headline: React.FC<{headline: string; sub: string}> = ({headline, sub}) => (
 <Scene length={165}>
  <Kicker>헤드라인</Kicker>
  <Rise delay={5} style={{fontSize: 138, fontWeight: 900, lineHeight: 1.2, wordBreak: 'keep-all'}}>{headline}</Rise>
  <Rise delay={30} style={{marginTop: 48, paddingLeft: 34, borderLeft: `10px solid ${RED}`, fontSize: 62, color: '#E6EDFA', wordBreak: 'keep-all'}}>
   {sub}
  </Rise>
 </Scene>
);

const Stat: React.FC<{stat: NewsBriefProps['stats'][number]; delay: number}> = ({stat, delay}) => {
 const frame = useCurrentFrame();
 const value = Math.round(interpolate(frame - delay, [6, 40], [0, stat.value], {...clamp, easing: Easing.out(Easing.cubic)}));
 return (
  <Rise delay={delay} y={70} style={{flex: 1, background: '#13233D', borderTop: `10px solid ${RED}`, borderRadius: 18, padding: '58px 48px 52px'}}>
   <div style={{fontSize: 40, color: SOFT}}>{stat.label}</div>
   <div style={{marginTop: 26, fontWeight: 900, whiteSpace: 'nowrap', lineHeight: 1.2, fontVariantNumeric: 'tabular-nums'}}>
    {stat.text ? (
     <span style={{fontSize: 112, lineHeight: '180px'}}>{stat.text}</span>
    ) : (
     <>
      <span style={{fontSize: 150}}>{stat.prefix}{value.toLocaleString('ko-KR')}</span>
      <span style={{fontSize: 60, marginLeft: 12}}>{stat.unit}</span>
     </>
    )}
   </div>
  </Rise>
 );
};

const Points: React.FC<{points: string[]}> = ({points}) => {
 const frame = useCurrentFrame();
 const step = 48;
 return (
  <Scene length={180}>
   <Kicker>한눈에 정리</Kicker>
   {points.map((point, index) => {
    const last = index === points.length - 1;
    const dim = last ? 1 : interpolate(frame, [(index + 1) * step, (index + 1) * step + 12], [1, 0.45], clamp);
    return (
     <Rise key={point} delay={6 + index * step} x={-70} y={0} style={{marginBottom: 44}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 40, opacity: dim, fontSize: 70, fontWeight: 900, wordBreak: 'keep-all'}}>
       <div style={{flexShrink: 0, width: 96, height: 96, borderRadius: 16, background: RED, display: 'grid', placeItems: 'center', fontSize: 52}}>{index + 1}</div>
       {point}
      </div>
     </Rise>
    );
   })}
  </Scene>
 );
};

const Sources: React.FC<{sources: string[]; period: string}> = ({sources, period}) => (
 <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
  <Rise style={{fontSize: 46, color: SOFT}}>출처</Rise>
  <Rise delay={5} style={{fontSize: 100, fontWeight: 900, marginTop: 20}}>{sources.join(' · ')}</Rise>
  <Rise delay={10} style={{width: 160, height: 10, background: RED, margin: '44px 0'}}>{null}</Rise>
  <Rise delay={14} style={{fontSize: 44, color: SOFT}}>{period}</Rise>
 </AbsoluteFill>
);

export const NewsBrief: React.FC<NewsBriefProps> = ({headline, sub, period, stats, points, sources}) => {
 const frame = useCurrentFrame();
 const {durationInFrames} = useVideoConfig();
 const fade = interpolate(frame, [0, 8, durationInFrames - 13, durationInFrames - 1], [0, 1, 1, 0], clamp);
 const ticker = interpolate(frame, [75, 92, 590, 602], [110, 0, 0, 110], {...clamp, easing: Easing.inOut(Easing.cubic)});
 return (
  <AbsoluteFill style={{background: NAVY}}>
   <AbsoluteFill style={{background: 'radial-gradient(circle at 78% 18%, #1B3158, #0B1526 62%)', color: '#fff', fontFamily, fontWeight: 700, opacity: fade}}>
    <Sequence durationInFrames={75} name="오프닝"><Opening period={period} /></Sequence>
    <Sequence from={75} durationInFrames={165} name="헤드라인"><Headline headline={headline} sub={sub} /></Sequence>
    <Sequence from={240} durationInFrames={180} name="핵심 수치">
     <Scene length={180}>
      <Kicker>핵심 수치</Kicker>
      <div style={{display: 'flex', gap: 40}}>{stats.map((stat, index) => <Stat key={stat.label} stat={stat} delay={6 + index * 14} />)}</div>
     </Scene>
    </Sequence>
    <Sequence from={420} durationInFrames={180} name="정리"><Points points={points} /></Sequence>
    <Sequence from={600} durationInFrames={120} name="출처"><Sources sources={sources} period={period} /></Sequence>
    <div style={{position: 'absolute', left: 96, right: 96, bottom: 58, height: 84, translate: `0 ${ticker * 1.6}px`, background: '#0E1B2E', borderLeft: `8px solid ${RED}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 34px', fontSize: 34}}>
     <span>{headline}</span>
     <span style={{color: SOFT, fontSize: 28}}>출처 · {sources.join(' · ')}</span>
    </div>
   </AbsoluteFill>
  </AbsoluteFill>
 );
};
