import React from 'react';
import {Easing, Interactive, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, type InteractivitySchema} from 'remotion';
import {MonthCharacter} from './MonthCharacter';
import {RollingNumber} from './remocn/rolling-number';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// 글자가 하나씩 spring()으로 튀어 오르는 제목
const SpringTitleInner: React.FC<{children?: React.ReactNode; start?: number; style?: React.CSSProperties}> = ({children, start = 17, style}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 return (
  <div style={{whiteSpace: 'pre', ...style}}>
   {Array.from(String(children ?? '')).map((letter, index) => {
    const pop = spring({frame: frame - start - index * 1.5, fps, config: {damping: 10, stiffness: 160, mass: 0.7}});
    return (
     <span key={index} style={{display: 'inline-block', transformOrigin: '50% 100%', opacity: Math.min(1, Math.max(0, pop * 2)), translate: `0 ${(1 - pop) * 50}px`, scale: String(0.4 + pop * 0.6)}}>
      {letter}
     </span>
    );
   })}
   <div style={{height: 8, width: `${interpolate(frame, [0, 22], [0, 100], clamp)}%`, background: '#FFFF7B', marginTop: 10}} />
  </div>
 );
};

export const SpringTitle = Interactive.create({
 Component: SpringTitleInner,
 schema: {
  ...Interactive.childrenSchema,
  ...Interactive.textSchema,
  start: {type: 'number', default: 17, min: 0, step: 1, description: '시작 프레임', hiddenFromList: false},
 } as const satisfies InteractivitySchema,
});

type MonthBarProps = {
 month: number;
 value: number;
 max: number;
 color: string;
 numberSize?: number;
 start: number;
 style?: React.CSSProperties;
};

// 숫자 + 캐릭터 + 막대. 숫자를 바꾸면 막대 높이도 함께 바뀝니다.
const MonthBarInner: React.FC<MonthBarProps> = ({month, value, max, color, numberSize = 50, start, style}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const grow = interpolate(frame - start, [0, 75], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
 const done = start + 75;
 const settle = spring({frame: frame - done, fps, config: {damping: 7, stiffness: 140, mass: 0.7}});
 const punch = frame < done ? interpolate(frame, [done - 5, done], [1, 1.7], clamp) : 1.7 - 0.7 * settle;
 const appear = spring({frame: frame - start, fps, config: {damping: 9}});
 const jump = Math.sin(interpolate(frame, [done, done + 18], [0, Math.PI], clamp)) * 26;
 const sway = Math.sin((frame + month * 11) / 7);
 return (
  <div style={style}>
   <div style={{textAlign: 'center', fontSize: numberSize, fontWeight: 900, lineHeight: 1.2, marginBottom: 8, opacity: Math.min(1, grow * 5), transformOrigin: '50% 100%', scale: String(punch), translate: `0 ${-jump}px`, fontVariantNumeric: 'tabular-nums'}}>
    {Math.round(value * grow)}
   </div>
   <div style={{display: 'flex', justifyContent: 'center', height: 136, marginBottom: -4, transformOrigin: '50% 100%', scale: String(appear), translate: `0 ${-jump}px`, rotate: `${sway * 3}deg`, filter: 'url(#chart-lift)'}}>
    <MonthCharacter month={month} size={136} blink={(frame + month * 17) % 75 < 4} wave={sway} />
   </div>
   <div style={{height: (value / max) * 600 * grow, background: color, borderRadius: '12px 12px 0 0'}} />
  </div>
 );
};

export const MonthBar = Interactive.create({
 Component: MonthBarInner,
 schema: {
  value: {type: 'number', default: 100, min: 0, step: 1, description: '숫자', hiddenFromList: false},
  color: {type: 'color', default: '#78E3FF', description: '막대 색'},
  numberSize: {type: 'number', default: 50, min: 10, step: 1, description: '숫자 크기', hiddenFromList: false},
  month: {type: 'number', default: 1, min: 1, max: 5, step: 1, integer: true, description: '캐릭터 (1~5월)', hiddenFromList: false},
  start: {type: 'number', default: 84, min: 0, step: 1, description: '시작 프레임', hiddenFromList: false},
 } as const satisfies InteractivitySchema,
});

const EndNumberInner: React.FC<{value: number; fontSize?: number; color?: string; style?: React.CSSProperties}> = ({value, fontSize = 300, color = '#FFD43B', style}) => {
 const frame = useCurrentFrame();
 const digits = String(Math.max(0, Math.round(value))).length;
 return (
  <div style={{width: fontSize * 0.62 * digits, height: fontSize * 1.1, ...style}}>
   <div style={{position: 'relative', width: '100%', height: '100%'}}>
    <Sequence from={10} durationInFrames={95} showInTimeline={false}>
     <RollingNumber from={0} to={value} fontSize={fontSize} color={color} fontFamily="inherit" />
    </Sequence>
    {frame >= 105 ? <RollingNumber from={value} to={value} fontSize={fontSize} color={color} fontFamily="inherit" /> : null}
   </div>
  </div>
 );
};

export const EndNumber = Interactive.create({
 Component: EndNumberInner,
 schema: {
  value: {type: 'number', default: 100, min: 0, step: 1, integer: true, description: '숫자', hiddenFromList: false},
  fontSize: {type: 'number', default: 300, min: 40, step: 5, description: '숫자 크기', hiddenFromList: false},
  color: {type: 'color', default: '#FFD43B', description: '숫자 색'},
 } as const satisfies InteractivitySchema,
});
