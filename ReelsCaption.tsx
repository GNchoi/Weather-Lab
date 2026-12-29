import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

export type ReelsCaptionProps = {
 hookLines: string[];
 hookHighlight: string;
 words: string[];
 cta: string;
};

const YELLOW = '#FFD43B';
const INK = '#0E1A2B';
const SHADOW = '0 4px 16px rgba(0,0,0,.65)';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Hook: React.FC<{lines: string[]; highlight: string}> = ({lines, highlight}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 // 첫 프레임부터 문구가 모두 보이고, 강조 단어만 한 번 튀어 오릅니다.
 const pop = spring({frame: frame - 14, fps, config: {damping: 9}});
 const bump = 1 + Math.sin(Math.min(1, Math.max(0, pop)) * Math.PI) * 0.22;
 const drift = interpolate(frame, [0, 89], [1, 1.05]);
 return (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 100}}>
   <div style={{scale: String(drift), textAlign: 'center', fontSize: 158, fontWeight: 900, lineHeight: 1.35, textShadow: SHADOW}}>
    {lines.map((line) => {
     const [before, after] = line.split(highlight);
     return (
      <div key={line} style={{whiteSpace: 'nowrap'}}>
       {before}
       {after === undefined ? null : (
        <>
         <span style={{display: 'inline-block', color: YELLOW, fontSize: 210, lineHeight: 1.1, transformOrigin: '100% 70%', scale: String(bump)}}>{highlight}</span>
         {after}
        </>
       )}
      </div>
     );
    })}
   </div>
  </AbsoluteFill>
 );
};

const Words: React.FC<{words: string[]; step: number; start: number; size: number; stacked?: boolean}> = ({words, step, start, size, stacked}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const active = Math.min(words.length - 1, Math.floor((frame - start) / step));
 return (
  <div style={{display: 'flex', flexDirection: stacked ? 'column' : 'row', flexWrap: stacked ? 'nowrap' : 'wrap', justifyContent: 'center', alignItems: 'center', gap: stacked ? 26 : '16px 6px'}}>
   {words.map((word, index) => {
    const on = frame >= start && index === active;
    const pop = spring({frame: frame - start - index * step, fps, config: {damping: 12}});
    return (
     <span
      key={word}
      style={{
       fontSize: size, fontWeight: 900, lineHeight: 1.2, padding: '6px 22px 12px', borderRadius: 20, whiteSpace: 'nowrap',
       color: on ? INK : '#fff', background: on ? YELLOW : 'transparent', textShadow: on ? 'none' : SHADOW,
       scale: String(on ? interpolate(pop, [0, 1], [0.88, 1.06]) : 1),
      }}
     >
      {word}
     </span>
    );
   })}
  </div>
 );
};

const Cta: React.FC<{text: string}> = ({text}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const enter = spring({frame, fps, config: {damping: 13}});
 const beat = frame < 18 ? 0 : Math.sin((((frame - 18) % 21) / 21) * Math.PI);
 return (
  <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 100}}>
   <div
    style={{
     padding: '44px 88px 50px', borderRadius: 999, background: YELLOW, color: INK, fontSize: 104, fontWeight: 900, whiteSpace: 'nowrap',
     opacity: Math.min(1, enter * 2), scale: String((0.7 + enter * 0.3) * (1 + beat * 0.06)),
     boxShadow: `0 0 0 ${beat * 26}px rgba(255,212,59,.22), 0 24px 60px rgba(0,0,0,.4)`,
    }}
   >
    {text}
   </div>
  </AbsoluteFill>
 );
};

export const ReelsCaption: React.FC<ReelsCaptionProps> = ({hookLines, hookHighlight, words, cta}) => {
 const frame = useCurrentFrame();
 const {durationInFrames} = useVideoConfig();
 const glow = (frame / durationInFrames) * Math.PI * 2;
 const line = interpolate(frame, [90, 102], [40, 0], {...clamp, easing: Easing.out(Easing.cubic)});
 return (
  <AbsoluteFill style={{background: 'linear-gradient(165deg, #3A1F78, #171436 55%, #0B1530)', color: '#fff', fontFamily, overflow: 'hidden'}}>
   {/* 한 바퀴 돌아 처음 위치로 와서 반복 재생이 자연스럽습니다. */}
   <div
    style={{
     position: 'absolute', width: 1000, height: 1000, left: 40 + Math.cos(glow) * 220, top: 420 + Math.sin(glow) * 320,
     background: 'radial-gradient(closest-side, rgba(150,96,255,.42), transparent)',
    }}
   />
   <Sequence durationInFrames={90} name="후킹"><Hook lines={hookLines} highlight={hookHighlight} /></Sequence>
   <Sequence from={90} durationInFrames={150} name="단어 자막">
    <AbsoluteFill style={{top: 1060, height: 340, padding: '0 40px', justifyContent: 'center', translate: `0 ${line}px`}}>
     <Words words={words} start={6} step={48} size={84} />
    </AbsoluteFill>
    <AbsoluteFill style={{top: 470, height: 480, alignItems: 'center', justifyContent: 'center', fontSize: 300, fontWeight: 900, whiteSpace: 'nowrap', color: 'rgba(255,255,255,.1)'}}>
     {words[Math.min(words.length - 1, Math.max(0, Math.floor((frame - 96) / 48)))]}
    </AbsoluteFill>
   </Sequence>
   <Sequence from={240} durationInFrames={150} name="크게 정리">
    <AbsoluteFill style={{justifyContent: 'center', paddingBottom: 100}}>
     <Words words={words} start={4} step={30} size={164} stacked />
    </AbsoluteFill>
   </Sequence>
   <Sequence from={390} durationInFrames={60} name="저장·팔로우"><Cta text={cta} /></Sequence>
   <div style={{position: 'absolute', left: 72, right: 72, top: 232, height: 10, borderRadius: 5, background: 'rgba(255,255,255,.18)'}}>
    <div style={{height: '100%', width: `${(frame / (durationInFrames - 1)) * 100}%`, borderRadius: 5, background: YELLOW}} />
   </div>
  </AbsoluteFill>
 );
};
