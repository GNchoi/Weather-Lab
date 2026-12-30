import {Audio} from '@remotion/media';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import React from 'react';
import {cancelRender, AbsoluteFill, Easing, Img, Interactive, Sequence, Track, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CalculateMetadataFunction, InteractivitySchema} from 'remotion';
import {KoreaMap} from './KoreaMap_v2';
import {MAX_ROW} from './caption-lines.mjs';
import {tipOf} from './weather-text.mjs';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

type Kind = 'clear' | 'clouds' | 'rain' | 'snow' | 'thunder' | 'mist';
type Day = {name: string; weekday: string; month: number; date: number; kind: Kind; low: number; high: number; pop: number; rain: number};
type Weather = {
 place: string;
 isFallback: boolean;
 observedAt: string;
 headBefore?: string; // 비우면 "오늘 아침 "
 headAfter?: string; // 비우면 " 예보"
 kind: Kind;
 label: string;
 night: boolean;
 temp: number;
 feels: number;
 low: number;
 high: number;
 humidity: number;
 wind: number;
 hours: {time: string; kind: Kind; night: boolean; temp: number; pop: number}[];
 days: Day[]; // 어제부터 7일
};
type Voice = 'female' | 'male' | 'off';
// make-weather-voice.mjs가 실제 음성 길이를 재서 만든 시간표. 숫자는 모두 프레임입니다.
type Cue = {from: number; durationInFrames: number; words: string[]; starts: number[]; pages: {from: number; first: number; rows: number[]}[]; clips: {file: string; from: number}[]};
type Timeline = {durationInFrames: number; voiceEnd: number; captions: Cue[]};
export type WeatherVideoProps = {weather: Weather | null; timeline?: Timeline | null; title?: string[]; date: string};

// 날씨와 음성 시간표를 읽고, 영상 길이를 음성 길이에 맞춥니다.
export const loadWeather: CalculateMetadataFunction<WeatherVideoProps> = async ({props: {date}, abortSignal}) => {
 const read = async (name: string) => {
  const res = await fetch(staticFile(name), {signal: abortSignal, cache: 'no-store'});
  if (!res.ok) throw new Error(name + ' 파일이 없습니다. 먼저 node make-weather-voice.mjs 날짜 를 실행하세요.');
  return res.json();
 };
 const weather = (await read(`daily/${date}/weather.json`)) as Weather;
 const timeline = (await read(`daily/${date}/timeline.json`)) as Timeline;
 return {durationInFrames: timeline.durationInFrames, props: {date, weather, timeline, title: (await read(`daily/${date}/opening.json`)).title as string[]}};
};

// 가장 추운 날과 비·눈 소식. 강수 확률 40%부터 알립니다.
const summaryOf = ({days}: Weather) => {
 const ahead = days.slice(1);
 const peak = ahead.reduce((a, b) => (b.low < a.low ? b : a));
 const wet = ahead.find((d) => d.pop >= 40 && ['rain', 'snow', 'thunder'].includes(d.kind));
 return {
  peakTitle: '가장 추운 날', peakDay: `${peak.date}일 ${peak.weekday}`, peakValue: `${peak.low}°`,
  wetTitle: wet ? (wet.kind === 'snow' ? '눈 소식' : '비 소식') : '비·눈 소식',
  wetDay: wet ? `${wet.date}일 ${wet === days[1] ? '오늘' : wet.weekday}` : '큰 소식이 없어요',
  wetValue: wet ? `${wet.pop}%` : '',
 };
};

const TAU = Math.PI * 2;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const skyOf = ({kind, night}: Weather) => {
 if (night) return kind === 'clear' ? ['#0B1545', '#2B3F8C', '#7C6BB5'] : ['#111A38', '#2D3B62', '#59688C'];
 return {
  clear: ['#1F7FE0', '#5DB4F5', '#CDEBFF'],
  clouds: ['#5C86B0', '#8FB1CF', '#D3E1EC'],
  rain: ['#3B5578', '#6482A3', '#A6BACC'],
  snow: ['#6F93BD', '#A5C2DE', '#E6F0F8'],
  thunder: ['#262B4D', '#4B5279', '#8285A6'],
  mist: ['#768A9C', '#A2B1BD', '#D5DCE1'],
 }[kind];
};

const CLOUD = 'M52 150C22 150 10 128 16 108C20 92 34 84 48 85C50 56 74 38 100 40C122 41 138 54 145 72C168 68 188 84 188 110C188 134 172 150 148 150Z';

// 200x200 그림. 작은 아이콘은 frame을 비워 멈춘 그림으로 씁니다.
const Character: React.FC<{kind: Kind; night: boolean; size: number | string; frame?: number; icon?: boolean}> = ({kind, night, size, frame = 0, icon}) => {
 const {fps, durationInFrames} = useVideoConfig();
 // 반복 재생이 이어지도록 모든 주기는 영상 길이의 약수에 맞춥니다.
 const wave = (cycles: number) => Math.sin((frame / durationInFrames) * TAU * Math.round((cycles * durationInFrames) / 600)); // 길이가 늘어도 빠르기는 그대로
 const blink = frame % (fps * 3) >= fps * 2 && frame % (fps * 3) < fps * 2 + 5 ? 0.12 : 1;
 const arm = wave(15) * 14;
 const sun = kind === 'clear' && !night;
 const moon = kind === 'clear' && night;
 const snowman = kind === 'snow';
 const body = kind === 'thunder' ? '#A9A6D6' : kind === 'rain' ? '#C9DDF2' : kind === 'mist' ? '#E3E8EE' : '#FFFFFF';
 const faceY = snowman ? 70 : sun || moon ? 100 : 108;
 const limb = sun ? '#D9771A' : moon ? '#E3B94E' : snowman ? '#8A6248' : '#7F9DBF';
 const armY = snowman ? 128 : 116;
 const armX = snowman ? 48 : sun ? 24 : moon ? 42 : 22;
 const legY = sun ? 166 : 146;

 return (
  <svg width={size} height={size} viewBox="0 0 200 200" style={{overflow: 'visible', display: 'block'}}>
   {icon ? null : (
    <g stroke={limb} strokeWidth={9} strokeLinecap="round" fill="none">
     <path d={`M${armX} ${armY}q-16 0 -24 -14`} transform={`rotate(${arm} ${armX} ${armY})`} />
     <path d={`M${200 - armX} ${armY}q16 0 24 -14`} transform={`rotate(${-arm} ${200 - armX} ${armY})`} />
     {snowman ? null : (
      <>
       <path d={`M82 ${legY}v${28 + wave(15) * 5}h-8`} />
       <path d={`M118 ${legY}v${28 - wave(15) * 5}h8`} />
      </>
     )}
    </g>
   )}
   {sun ? (
    <>
     <g transform={`rotate(${(frame / durationInFrames) * 180} 100 100)`}>
      {Array.from({length: 12}, (_, i) => (
       <rect key={i} x={92} y={24} width={16} height={28} rx={8} fill="#FFB52E" transform={`rotate(${i * 30} 100 100)`} />
      ))}
     </g>
     <circle cx={100} cy={100} r={56} fill="#FFD84D" />
    </>
   ) : null}
   {moon ? (
    <>
     <circle cx={100} cy={100} r={62} fill="#FFE9A0" />
     <circle cx={68} cy={62} r={9} fill="#F3D478" />
     <circle cx={137} cy={134} r={7} fill="#F3D478" />
     <circle cx={132} cy={60} r={5} fill="#F3D478" />
    </>
   ) : null}
   {snowman ? (
    <>
     <circle cx={100} cy={142} r={50} fill="#F4F9FF" />
     <circle cx={100} cy={72} r={40} fill="#FFFFFF" />
     <path d="M66 100q34 18 68 0v14q-34 18 -68 0z" fill="#F0625D" />
     <rect x={116} y={106} width={17} height={36} rx={6} fill="#D94C4A" />
     <rect x={76} y={10} width={48} height={26} rx={5} fill="#3C4A68" />
     <rect x={62} y={32} width={76} height={10} rx={5} fill="#3C4A68" />
     <circle cx={100} cy={150} r={5} fill="#3C4A68" />
     <circle cx={100} cy={170} r={5} fill="#3C4A68" />
    </>
   ) : null}
   {!sun && !moon && !snowman ? <path d={CLOUD} fill={body} /> : null}
   {kind === 'rain' && !icon ? (
    <g>
     <path d="M178 92V-6" stroke="#8A6248" strokeWidth={6} strokeLinecap="round" />
     <path d="M108 12C116 -40 240 -40 248 12Q230 0 213 12Q196 0 178 12Q160 0 143 12Q126 0 108 12Z" fill="#FF8A80" />
    </g>
   ) : null}
   {kind === 'rain' && icon ? (
    <g stroke="#4FA3F0" strokeWidth={11} strokeLinecap="round"><path d="M68 166l-7 20M104 166l-7 20M140 166l-7 20" /></g>
   ) : null}
   {kind === 'thunder' ? <path d="M106 138l-24 34h17l-9 30 32 -40h-18l12 -24z" fill="#FFD43B" /> : null}
   {kind === 'mist' ? (
    <g stroke="#B9C5D1" strokeWidth={9} strokeLinecap="round"><path d="M36 166h92M70 184h96" /></g>
   ) : null}
   <g transform={`translate(100 ${faceY})`}>
    <g fill="#2B2F45" transform={`scale(1 ${blink})`}>
     <circle cx={-19} cy={0} r={6.5} />
     <circle cx={19} cy={0} r={6.5} />
     <circle cx={-17} cy={-2.5} r={2.2} fill="#FFFFFF" />
     <circle cx={21} cy={-2.5} r={2.2} fill="#FFFFFF" />
    </g>
    <ellipse cx={-33} cy={12} rx={8} ry={5} fill="#FF9AA2" opacity={0.75} />
    <ellipse cx={33} cy={12} rx={8} ry={5} fill="#FF9AA2" opacity={0.75} />
    {snowman ? <path d="M-3 5L16 10L-3 14Z" fill="#FF922B" /> : null}
    <path d={snowman ? 'M-9 19Q0 27 9 19' : 'M-9 9Q0 20 9 9'} stroke="#2B2F45" strokeWidth={4} strokeLinecap="round" fill="none" />
   </g>
  </svg>
 );
};

// Studio에서 고를 수 있는 모습. auto는 실제 날씨를 따릅니다.
type Look = 'auto' | 'sun' | 'moon' | 'clouds' | 'rain' | 'snow' | 'thunder' | 'mist';
const lookVariants = {auto: {}, sun: {}, moon: {}, clouds: {}, rain: {}, snow: {}, thunder: {}, mist: {}} as const;
const applyLook = (weather: Weather, look: Look): Weather => {
 if (look === 'auto') return weather;
 if (look === 'sun' || look === 'moon') return {...weather, kind: 'clear', night: look === 'moon'};
 return {...weather, kind: look};
};

// 날씨 값이 들어가는 글자. '직접 쓸 문구'를 채우면 자동 값 대신 그 문구가 나옵니다.
type DataTextProps = {value: string | number; before?: string; after?: string; override?: string; style?: React.CSSProperties};
const DataText = Interactive.create({
 Component: ({value, before = '', after = '', override = '', style}: DataTextProps) => (
  <div style={{whiteSpace: 'nowrap', ...style}}>{override || `${before}${value}${after}`}</div>
 ),
 layout: 'none',
 schema: {
  override: {type: 'string', default: '', description: '직접 쓸 문구 (비우면 자동)'},
  before: {type: 'string', default: '', description: '앞에 붙일 글자'},
  after: {type: 'string', default: '', description: '뒤에 붙일 글자'},
  ...Interactive.textSchema,
 } as const satisfies InteractivitySchema,
});

// 항목 이름 + 값. 글자 크기를 바꾸면 둘이 함께 커집니다.
type StatProps = {label: string; value: string; override?: string; style?: React.CSSProperties};
const Stat = Interactive.create({
 Component: ({label, value, override = '', style}: StatProps) => (
  <div style={{whiteSpace: 'nowrap', lineHeight: 1.2, ...style}}>
   <div style={{fontSize: '0.57em', fontWeight: 700, lineHeight: 1.45}}>{label}</div>
   {override || value}
  </div>
 ),
 layout: 'none',
 schema: {
  label: {type: 'string', default: '', description: '항목 이름'},
  override: {type: 'string', default: '', description: '직접 쓸 값 (비우면 자동)'},
  ...Interactive.textSchema,
 } as const satisfies InteractivitySchema,
});

// 카드 위쪽과 아래쪽을 오래 돌고, 옆으로 지날 때는 유리 뒤로 들어갑니다.
type WandererProps = {weather: Weather; look?: Look; size?: number; laps?: number; rangeX?: number; rangeY?: number; style?: React.CSSProperties};
const Wanderer = Interactive.create({
 Component: ({weather: actual, look = 'auto', size = 300, laps = 1, rangeX = 330, rangeY = 630, style}: WandererProps) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const weather = applyLook(actual, look);
  const angle = (frame / durationInFrames) * TAU * laps;
  const x = 540 + rangeX * Math.sin(angle);
  const y = 1050 - (rangeY * Math.tanh(1.6 * Math.cos(angle))) / Math.tanh(1.6);
  const bob = Math.sin((frame / durationInFrames) * TAU * Math.round(durationInFrames / 60)) * 12;
  return (
   <div style={{position: 'absolute', left: x - size / 2, top: y - size / 2 + bob, width: size, height: size, ...style}}>
    <div style={{rotate: `${Math.cos(angle) * 5 + Math.sin(angle * 5) * 4}deg`, filter: 'drop-shadow(0 18px 22px rgba(20,40,80,.25))'}}>
     <Character kind={weather.kind} night={weather.night} size={size} frame={frame} />
    </div>
   </div>
  );
 },
 layout: 'none',
 schema: {
  look: {type: 'enum', default: 'auto', variants: lookVariants, description: '캐릭터 모습'},
  size: {type: 'number', default: 300, min: 80, max: 700, step: 10, description: '크기', hiddenFromList: false},
  laps: {type: 'number', default: 1, min: 0, max: 5, step: 1, integer: true, description: '도는 횟수', hiddenFromList: false},
  rangeX: {type: 'number', default: 330, min: 0, max: 540, step: 10, description: '좌우 이동 폭', hiddenFromList: false},
  rangeY: {type: 'number', default: 630, min: 0, max: 900, step: 10, description: '위아래 이동 폭', hiddenFromList: false},
 } as const satisfies InteractivitySchema,
});

type SkyProps = {weather: Weather; look?: Look; cloudCount?: number; tint?: string; style?: React.CSSProperties};
const SkyInner: React.FC<SkyProps> = ({weather: actual, look = 'auto', cloudCount = 5, tint = 'rgba(0,0,0,0)', style}) => {
 const weather = applyLook(actual, look);
 const frame = useCurrentFrame();
 const {durationInFrames, width, height} = useVideoConfig();
 const p = frame / durationInFrames;
 const {kind, night} = weather;
 const [top, middle, bottom] = skyOf(weather);
 const wet = kind === 'rain' || kind === 'thunder';
 const cloudy = kind !== 'clear';
 const flash = kind === 'thunder' ? interpolate(frame % 150, [100, 103, 107, 110, 120], [0, 0.45, 0.1, 0.35, 0], clamp) : 0;
 return (
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${top}, ${middle} 55%, ${bottom})`, ...style}}>
   {night && !cloudy
    ? Array.from({length: 70}, (_, i) => {
       const s = 3 + random(`star-size-${i}`) * 5;
       return <div key={i} style={{position: 'absolute', left: random(`star-x-${i}`) * width, top: random(`star-y-${i}`) * height * 0.85, width: s, height: s, borderRadius: '50%', background: 'white', opacity: 0.55 + 0.4 * Math.sin(p * TAU * 5 + i)}} />;
      })
    : null}
   {!night && !cloudy ? <div style={{position: 'absolute', left: 480, top: -420, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,244,190,.85), rgba(255,244,190,0) 68%)'}} /> : null}
   {Array.from({length: cloudy ? cloudCount + 3 : cloudCount}, (_, i) => {
    const w = 320 + random(`cloud-size-${i}`) * 320;
    const span = width + w * 2;
    const x = ((random(`cloud-x-${i}`) + p) % 1) * span - w;
    return (
     <svg key={i} viewBox="0 30 200 130" width={w} style={{position: 'absolute', left: x, top: 90 + ((i * 397) % 1640), opacity: night ? 0.16 : cloudy ? 0.5 : 0.62}}>
      <path d={CLOUD} fill="white" />
     </svg>
    );
   })}
   {wet || kind === 'snow'
    ? Array.from({length: wet ? 90 : 70}, (_, i) => {
       const cycles = wet ? 14 + Math.floor(random(`drop-v-${i}`) * 6) : 2 + Math.floor(random(`drop-v-${i}`) * 2);
       const y = ((random(`drop-y-${i}`) + p * cycles) % 1) * (height + 120) - 80;
       const x = random(`drop-x-${i}`) * width;
       const s = 10 + random(`drop-s-${i}`) * 14;
       return wet
        ? <div key={i} style={{position: 'absolute', left: x, top: y, width: 4, height: 56, borderRadius: 4, background: 'rgba(225,240,255,.55)', rotate: '8deg'}} />
        : <div key={i} style={{position: 'absolute', left: x + Math.sin(p * TAU * 3 + i) * 34, top: y, width: s, height: s, borderRadius: '50%', background: 'rgba(255,255,255,.9)'}} />;
      })
    : null}
   {kind === 'mist'
    ? [380, 860, 1340, 1700].map((y, i) => <div key={y} style={{position: 'absolute', left: -300 + Math.sin(p * TAU + i * 2) * 140, top: y, width: 1700, height: 200, borderRadius: 100, background: 'rgba(255,255,255,.28)', filter: 'blur(40px)'}} />)
    : null}
   <div style={{position: 'absolute', inset: 0, background: 'white', opacity: flash}} />
   <div style={{position: 'absolute', inset: 0, background: tint}} />
  </div>
 );
};
const Sky = Interactive.create({
 Component: SkyInner,
 layout: 'none',
 schema: {
  look: {type: 'enum', default: 'auto', variants: lookVariants, description: '하늘 모습'},
  cloudCount: {type: 'number', default: 5, min: 0, max: 20, step: 1, integer: true, description: '구름 수', hiddenFromList: false},
  tint: {type: 'color', default: 'rgba(0,0,0,0)', description: '덧입힐 색'},
 } as const satisfies InteractivitySchema,
});

// 장면이 나타나고 사라지는 효과. 길이는 타임라인의 장면 길이를 따릅니다.
const Fade: React.FC<{noIn?: boolean; noOut?: boolean; children: React.ReactNode}> = ({noIn, noOut, children}) => {
 const frame = useCurrentFrame();
 const {durationInFrames} = useVideoConfig();
 const enter = noIn ? 1 : interpolate(frame, [0, 14], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
 const leave = noOut ? 1 : interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], clamp);
 const shown = enter * leave;
 return <div style={{position: 'absolute', inset: 0, opacity: shown, translate: `0px ${(1 - shown) * 24}px`}}>{children}</div>;
};

// 날씨 자료로 만드는 표. 글자 크기를 바꾸면 표 전체가 함께 커집니다.
type TableProps = {weather: Weather; style?: React.CSSProperties};
type WeekTableProps = TableProps & {lowColor?: string; highColor?: string; rainColor?: string; todayColor?: string};
const WeekTable = Interactive.create({
 Component: ({weather: {days}, lowColor = '#8FD3FF', highColor = '#FFE066', rainColor = '#BDE6FF', todayColor = 'rgba(255,255,255,.2)', style}: WeekTableProps) => {
  const frame = useCurrentFrame();
  const min = Math.min(...days.map((d) => d.low));
  const span = Math.max(...days.map((d) => d.high)) - min || 1;
  return (
   <div style={{whiteSpace: 'nowrap', ...style}}>
    {days.map((d, i) => {
     const grow = interpolate(frame, [8 + i * 6, 34 + i * 6], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
     // 어제는 실제 강수량, 오늘부터는 강수 확률입니다.
     const wet = i === 0 ? (d.rain > 0 ? `${d.rain}mm` : '') : d.pop >= 20 ? `${d.pop}%` : '';
     return (
      <div key={d.date} style={{display: 'flex', alignItems: 'center', height: '2.11em', margin: '0 -20px', padding: '0 20px', borderRadius: 24, background: i === 1 ? todayColor : 'transparent', opacity: grow}}>
       <div style={{width: '3.4em'}}>{d.name}</div>
       <div style={{width: '3em', fontSize: '0.78em', fontWeight: 700}}>{d.date}일</div>
       <Character icon kind={d.kind} night={false} size="1.83em" />
       <div style={{width: '4em', textAlign: 'center', fontSize: '0.78em', color: rainColor}}>{wet}</div>
       <div style={{width: '2.42em', textAlign: 'right', fontSize: '1.06em', fontWeight: 700}}>{d.low}°</div>
       <div style={{position: 'relative', flex: 1, height: 16, margin: '0 20px', borderRadius: 8, background: 'rgba(10,30,70,.35)'}}>
        <div style={{position: 'absolute', left: `${((d.low - min) / span) * 100}%`, width: `${((d.high - d.low) / span) * 100 * grow}%`, minWidth: 16, height: 16, borderRadius: 8, background: `linear-gradient(90deg, ${lowColor}, ${highColor})`}} />
       </div>
       <div style={{width: '2.2em', textAlign: 'right', fontSize: '1.06em'}}>{d.high}°</div>
      </div>
     );
    })}
   </div>
  );
 },
 layout: 'none',
 schema: {
  lowColor: {type: 'color', default: '#8FD3FF', description: '막대 색 (최저)'},
  highColor: {type: 'color', default: '#FFE066', description: '막대 색 (최고)'},
  rainColor: {type: 'color', default: '#BDE6FF', description: '비·눈 글자 색'},
  todayColor: {type: 'color', default: 'rgba(255,255,255,.2)', description: '오늘 줄 배경색'},
  ...Interactive.textSchema,
 } as const satisfies InteractivitySchema,
});

const HourTable = Interactive.create({
 Component: ({weather: {hours}, style}: TableProps) => (
  <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center', whiteSpace: 'nowrap', ...style}}>
   {hours.map((h) => (
    <div key={h.time} style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
     <div style={{fontSize: '0.71em', fontWeight: 700}}>{h.time}</div>
     <Character icon kind={h.kind} night={h.night} size="1.92em" />
     <div style={{lineHeight: 1.25}}>{h.temp}°</div>
     <div style={{fontSize: '0.58em', fontWeight: 700}}>강수 {h.pop}%</div>
    </div>
   ))}
  </div>
 ),
 layout: 'none',
 schema: {...Interactive.textSchema} as const satisfies InteractivitySchema,
});

const VolumeContext = React.createContext(1);
const Narration = Interactive.create({
 Component: ({volume = 1, children}: {volume?: number; children?: React.ReactNode}) => <VolumeContext.Provider value={volume}>{children}</VolumeContext.Provider>,
 layout: 'none',
 schema: {
  volume: {type: 'number', default: 1, min: 0, max: 2, step: 0.05, description: '음량', hiddenFromList: false, keyframable: false},
 } as const satisfies InteractivitySchema,
});

// 줄은 caption-lines.mjs가 의미 단위로 정합니다. 한 화면에 최대 두 줄이고, 단어 중간에서는 끊지 않습니다.
type CaptionProps = {cue: Cue; highlight?: boolean; highlightColor?: string; boxColor?: string; style?: React.CSSProperties};
const Caption = Interactive.create({
 Component: ({cue, highlight = true, highlightColor = '#FFD43B', boxColor = 'rgba(14,26,43,0.62)', style}: CaptionProps) => {
  const frame = useCurrentFrame();
  const volume = React.useContext(VolumeContext);
  const {words, starts} = cue;
  const active = starts.filter((start) => frame >= start).length - 1;
  const page = cue.pages.filter((p) => frame >= p.from).at(-1) ?? cue.pages[0];
  const rows = page.rows.map((count, i) => ({first: page.first + page.rows.slice(0, i).reduce((a, b) => a + b, 0), count}));
  const box = React.useRef<HTMLDivElement>(null);
  // 실제 글자 폭으로 화면 넘침을 검사합니다. 넘치면 렌더링을 멈춥니다.
  React.useLayoutEffect(() => {
   if (document.fonts.status !== 'loaded') return;
   for (const row of Array.from(box.current?.children ?? []) as HTMLElement[]) {
    if (row.offsetWidth > MAX_ROW) cancelRender(new Error(`자막이 너무 깁니다 (${row.offsetWidth}px > ${MAX_ROW}px): ${row.textContent}. lines.json에 '/'나 '//'를 넣어 나눠 주세요.`));
   }
  }, [frame]);
  return (
   <div style={{textAlign: 'center', ...style}}>
    {cue.clips.map((clip) => (
     <Sequence key={clip.file} from={clip.from} layout="none" showInTimeline={false}>
      <Audio src={staticFile(clip.file)} volume={volume} showInTimeline={false} />
     </Sequence>
    ))}
    <div ref={box} style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 18px', borderRadius: 28, background: boxColor, wordBreak: 'keep-all'}}>
     {rows.map((row) => (
      <div key={row.first} style={{display: 'flex', gap: 2, whiteSpace: 'nowrap'}}>
       {words.slice(row.first, row.first + row.count).map((word, k) => {
        const i = row.first + k;
        const on = highlight && i === active;
        return (
         <span
          key={i}
          style={{
           padding: '0 12px', borderRadius: 14, lineHeight: 1.35,
           color: on ? '#0E1A2B' : undefined,
           background: on ? highlightColor : 'transparent',
           scale: on ? interpolate(frame - starts[i], [0, 5], [0.92, 1.04], clamp) : 1,
          }}
         >
          {word}
         </span>
        );
       })}
      </div>
     ))}
    </div>
   </div>
  );
 },
 layout: 'none',
 schema: {
  highlight: {type: 'boolean', default: true, description: '단어 강조'},
  highlightColor: {type: 'color', default: '#FFD43B', description: '강조 색'},
  boxColor: {type: 'color', default: 'rgba(14,26,43,0.62)', description: '자막 배경색'},
  ...Interactive.textSchema,
 } as const satisfies InteractivitySchema,
});

// 화면에 얹는 사진. 가로 크기만 바꾸면 세로는 비율대로 따라갑니다.
type PictureProps = {src: string; size?: number; radius?: number; border?: number; borderColor?: string; style?: React.CSSProperties};
const Picture = Interactive.create({
 Component: ({src, size = 360, radius = 28, border = 5, borderColor = '#ffffff', style}: PictureProps) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const shown = interpolate(frame, [0, 10, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], clamp);
  return (
   <div style={{width: size, ...style}}>
    <Img src={src} showInTimeline={false} style={{display: 'block', width: '100%', boxSizing: 'border-box', borderRadius: radius, border: `${border}px solid ${borderColor}`, boxShadow: '0 16px 36px rgba(15,40,90,.35)', opacity: shown, scale: 0.92 + shown * 0.08}} />
   </div>
  );
 },
 layout: 'none',
 schema: {
  size: {type: 'number', default: 360, min: 80, max: 1080, step: 10, description: '가로 크기', hiddenFromList: false},
  radius: {type: 'number', default: 28, min: 0, max: 300, step: 2, description: '모서리 둥글기', hiddenFromList: false},
  border: {type: 'number', default: 5, min: 0, max: 40, step: 1, description: '테두리 두께', hiddenFromList: false},
  borderColor: {type: 'color', default: '#ffffff', description: '테두리 색'},
  src: {type: 'asset', default: '', description: '사진 파일'},
 } as const satisfies InteractivitySchema,
});

// 배경이 투명한 그림(로고, 제목). 가로 크기만 바꾸면 세로는 비율대로 따라갑니다.
type StickerProps = {src: string; size?: number; style?: React.CSSProperties};
const Sticker = Interactive.create({
 Component: ({src, size = 300, style}: StickerProps) => (
  <div style={{width: size, ...style}}>
   <Img src={src} showInTimeline={false} style={{display: 'block', width: '100%'}} />
  </div>
 ),
 layout: 'none',
 schema: {
  size: {type: 'number', default: 300, min: 40, max: 1600, step: 5, description: '가로 크기', hiddenFromList: false},
  src: {type: 'asset', default: '', description: '그림 파일'},
 } as const satisfies InteractivitySchema,
});

// 인트로의 햇님. 가운데에서 커졌다 작아지며 반짝입니다.
type TwinkleSunProps = {size?: number; pulse?: number; beats?: number; sparkle?: number; sparkleColor?: string; style?: React.CSSProperties};
const TwinkleSun = Interactive.create({
 Component: ({size = 475, pulse = 0.16, beats = 1, sparkle = 10, sparkleColor = '#FFF6B8', style}: TwinkleSunProps) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const beat = Math.sin((frame / fps) * TAU * beats);
  const unit = size / 475;
  return (
   <div style={{width: size, height: size * 0.8, ...style}}>
    <div style={{position: 'absolute', left: -110 * unit, top: -177 * unit, width: 700 * unit, height: 700 * unit, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,150,.75), rgba(255,240,150,0) 66%)', opacity: 0.55 + beat * 0.35, scale: 1 + beat * 0.12}} />
    <Img src={staticFile('intro-sun.png')} showInTimeline={false} style={{position: 'absolute', left: 0, top: 0, width: '100%', transformOrigin: '50.5% 45.5%', scale: 1 + beat * pulse, filter: `brightness(${1.03 + beat * 0.07})`}} />
    {Array.from({length: Math.round(sparkle)}, (_, i) => {
     const angle = (i / Math.round(sparkle)) * TAU + random(`sparkle-a-${i}`) * 0.5;
     const far = 205 + random(`sparkle-r-${i}`) * 75;
     const glow = Math.max(0, Math.sin((frame / fps) * TAU * (0.8 + random(`sparkle-v-${i}`) * 0.7) + random(`sparkle-p-${i}`) * TAU));
     const s = (34 + random(`sparkle-s-${i}`) * 40) * unit;
     return (
      <svg key={i} width={s} height={s} viewBox="-10 -10 20 20" style={{position: 'absolute', left: (240 + Math.cos(angle) * far) * unit - s / 2, top: (173 + Math.sin(angle) * far * 0.92) * unit - s / 2, opacity: glow, scale: 0.4 + glow * 0.7, rotate: `${glow * 30}deg`, filter: `drop-shadow(0 0 6px ${sparkleColor})`}}>
       <path d="M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10Z" fill={sparkleColor} />
      </svg>
     );
    })}
   </div>
  );
 },
 layout: 'none',
 schema: {
  size: {type: 'number', default: 475, min: 100, max: 1080, step: 5, description: '햇님 크기', hiddenFromList: false},
  pulse: {type: 'number', default: 0.16, min: 0, max: 0.6, step: 0.01, description: '커지고 작아지는 정도', hiddenFromList: false},
  beats: {type: 'number', default: 1, min: 0, max: 4, step: 0.1, description: '1초에 움직이는 횟수', hiddenFromList: false, keyframable: false},
  sparkle: {type: 'number', default: 10, min: 0, max: 40, step: 1, integer: true, description: '반짝이 수', hiddenFromList: false},
  sparkleColor: {type: 'color', default: '#FFF6B8', description: '반짝이 색'},
 } as const satisfies InteractivitySchema,
});

// 오프닝 제목. 기존 제목 그림(intro-title.png)과 같은 글자체·기울기·외곽선을 글자로 그립니다.
const TitleLine: React.FC<{text: string; y: number; size: number; color: string; wide: number; tall: number}> = ({text, y, size, color, wide, tall}) => (
 <text
  transform={`translate(526 ${y}) skewX(-11) scale(${wide} ${tall})`} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={size}
  fill={color} stroke="#174F7E" strokeWidth={(size * 0.074) / Math.sqrt(wide * tall)} strokeLinejoin="round" paintOrder="stroke" style={{letterSpacing: '-0.01em'}}
 >
  {text}
 </text>
);
const OpeningTitle: React.FC<{title: string[]}> = ({title}) => (
 <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0}}>
  {/* wide·tall은 글자의 가로·세로 비율. 첫 줄은 낮게, 날씨는 옆으로 길게 */}
  <TitleLine text={title[0]} y={1050} size={180} color="#FFFFFF" wide={0.74} tall={0.78} />
  <TitleLine text={title[1]} y={1264} size={196} color="#FFE05A" wide={1.4} tall={1} />
 </svg>
);

// 끝에서 부드럽게 사라지며 본편으로 넘어갑니다.
const IntroFade: React.FC<{children: React.ReactNode}> = ({children}) => {
 const frame = useCurrentFrame();
 const {durationInFrames} = useVideoConfig();
 return <div style={{position: 'absolute', inset: 0, opacity: interpolate(frame, [durationInFrames - 10, durationInFrames - 1], [1, 0], clamp)}}>{children}</div>;
};

// 아래 글자와 표는 Studio에서 하나씩 골라 옮기고 고칠 수 있습니다.
// style에는 변수나 계산식 없이 고정값만 적어 두세요. 그래야 Studio가 저장할 수 있습니다.
export const WeatherVideo: React.FC<WeatherVideoProps> = ({weather, timeline, title = []}) => {
 if (!weather || !timeline) return null;
 // 장면은 자막이 시작될 때 바뀝니다. 본편 안의 시각은 본편 시작을 0으로 셉니다.
 // 앞 4개(오프닝 2개 포함)와 뒤 4개는 장면이 정해져 있고, 그 사이 문장(비·눈 안내 등)은 시간대별 예보 위에 나옵니다.
 const [hello, intro, now, today] = timeline.captions;
 const [week, cold, coldest, bye] = timeline.captions.slice(-4);
 const extras = timeline.captions.slice(4, -4);
 const main = now.from;
 const at = (cue: Cue) => cue.from - main;
 const length = timeline.durationInFrames - main;
 const w = weather;
 const summary = summaryOf(w);
 const first = w.days[0];
 const last = w.days[w.days.length - 1];
 return (
  <AbsoluteFill
   style={{
    fontFamily,
    overflow: 'hidden'
   }}
  >
   <Narration name="음성" volume={1}>
   <Sequence name="본편" from={main} durationInFrames={length}>
   <Sky name="하늘 배경" weather={w} look="auto" cloudCount={5} tint="rgba(0,0,0,0)" />
   <Wanderer name="캐릭터" weather={w} look="auto" size={300} laps={1} rangeX={330} rangeY={630} />
   <Interactive.Div
    name="유리 카드"
    style={{
     position: 'absolute', left: 72, top: 568, width: 936, height: 710, boxSizing: 'border-box',
     color: 'white', textShadow: '0 2px 10px rgba(10,30,70,.45)',
     backgroundColor: 'rgba(33,68,125,0.38)', backdropFilter: 'blur(16px) saturate(1.25)',
     borderRadius: 64, borderWidth: 2, borderStyle: 'solid', borderColor: 'rgba(255,255,255,0.5)',
     boxShadow: '0 30px 70px rgba(15,40,90,.28), inset 0 2px 0 rgba(255,255,255,.45)',
    }}
   >
    <Sequence name="장면 1 · 지금 날씨" durationInFrames={at(week)}>
     <Fade noIn>
      <DataText name="지역" value={w.place} before={w.headBefore ?? '오늘 아침 '} after="" override="" style={{position: 'absolute', left: 50, top: 42, fontSize: 56, fontWeight: 900, color: '#ffffff'}} />
      <DataText name="기준 시각" value={w.observedAt} before="" after={w.headAfter ?? ' 예보'} override="" style={{position: 'absolute', right: 50, top: 72, fontSize: 30, fontWeight: 700, color: '#ffffff'}} />
      <DataText name="현재 기온" value={w.temp} before="" after="°" override="" style={{position: 'absolute', left: 50, top: 142, fontSize: 220, fontWeight: 900, lineHeight: 1, letterSpacing: -8, color: '#ffffff'}} />
      <DataText name="날씨 이름" value={w.label} before="" after="" override="" style={{position: 'absolute', right: 50, top: 190, fontSize: 84, fontWeight: 900, color: '#ffffff'}} />
      <div style={{position: 'absolute', left: 50, right: 50, top: 374, height: 2, background: 'rgba(255,255,255,.4)'}} />
      <Sequence name="상세 수치" durationInFrames={at(today)}>
       <Fade noIn>
        <Stat name="체감" label="체감" value={`${w.feels}°`} override="" style={{position: 'absolute', left: 50, top: 398, fontSize: 56, fontWeight: 900, color: '#ffffff'}} />
        <Stat name="습도" label="습도" value={`${w.humidity}%`} override="" style={{position: 'absolute', left: 488, top: 398, fontSize: 56, fontWeight: 900, color: '#ffffff'}} />
        <Stat name="바람" label="바람" value={`${w.wind}m/s`} override="" style={{position: 'absolute', left: 50, top: 538, fontSize: 56, fontWeight: 900, color: '#ffffff'}} />
        <Stat name="최저 최고" label="최저 / 최고" value={`${w.low}° / ${w.high}°`} override="" style={{position: 'absolute', left: 488, top: 538, fontSize: 56, fontWeight: 900, color: '#ffffff'}} />
       </Fade>
      </Sequence>
      <Sequence name="시간대별 예보" from={at(today)} durationInFrames={at(week) - at(today)}>
       <Fade noOut>
        <HourTable name="시간대별 표" weather={w} style={{position: 'absolute', left: 50, top: 402, width: 832, fontSize: 48, fontWeight: 900, color: '#ffffff'}} />
       </Fade>
      </Sequence>
     </Fade>
    </Sequence>
    <Sequence name="장면 2 · 일주일 날씨" from={at(week)} durationInFrames={at(coldest) - at(week)}>
     <Fade>
      <DataText name="일주일 제목" value={w.place} before="" after=" 일주일 날씨" override="" style={{position: 'absolute', left: 50, top: 46, fontSize: 50, fontWeight: 900, color: '#ffffff'}} />
      <DataText name="기간" value={`${first.month}.${first.date} ~ ${last.month}.${last.date}`} before="" after="" override="" style={{position: 'absolute', right: 50, top: 70, fontSize: 30, fontWeight: 700, color: '#ffffff'}} />
      <WeekTable name="일주일 표" weather={w} lowColor="#8FD3FF" highColor="#FFE066" rainColor="#BDE6FF" todayColor="rgba(255,255,255,0.2)" style={{position: 'absolute', left: 50, top: 132, width: 832, fontSize: 36, fontWeight: 900, color: '#ffffff'}} />
     </Fade>
    </Sequence>
    <Sequence name="장면 3 · 요약" from={at(coldest)} durationInFrames={length - at(coldest)}>
     <Fade noOut>
      <DataText name="기온 요약 이름" value={summary.peakTitle} before="" after="" override="" style={{position: 'absolute', left: 50, top: 74, fontSize: 36, fontWeight: 700, color: '#ffffff'}} />
      <DataText name="기온 요약 날짜" value={summary.peakDay} before="" after="" override="" style={{position: 'absolute', left: 50, top: 134, fontSize: 68, fontWeight: 900, color: '#ffffff'}} />
      <DataText name="기온 요약 값" value={summary.peakValue} before="" after="" override="" style={{position: 'absolute', right: 50, top: 112, fontSize: 88, fontWeight: 900, color: '#ffffff'}} />
      <DataText name="비눈 소식 이름" value={summary.wetTitle} before="" after="" override="" style={{position: 'absolute', left: 50, top: 264, fontSize: 36, fontWeight: 700, color: '#ffffff'}} />
      <DataText name="비눈 소식 날짜" value={summary.wetDay} before="" after="" override="" style={{position: 'absolute', left: 50, top: 324, fontSize: 68, fontWeight: 900, color: '#ffffff'}} />
      <DataText name="비눈 소식 값" value={summary.wetValue} before="" after="" override="" style={{position: 'absolute', right: 50, top: 302, fontSize: 88, fontWeight: 900, color: '#ffffff'}} />
      <div style={{position: 'absolute', left: 50, right: 50, top: 462, height: 2, background: 'rgba(255,255,255,.4)'}} />
      <DataText name="한 줄 조언" value={tipOf(w)[1]} before="" after="" override="" style={{position: 'absolute', left: 50, top: 518, width: 832, textAlign: 'center', fontSize: 64, fontWeight: 900, color: '#FFE066'}} />
     </Fade>
    </Sequence>
   </Interactive.Div>
   <Interactive.Div name="자료 출처" style={{position: 'absolute', right: 80, top: 1279, fontSize: 24, fontWeight: 700, color: '#ffffff', textShadow: '0 2px 8px rgba(10,30,70,.6)'}}>
    날씨 자료 · Open-Meteo.com · 지도 · Natural Earth · AI 음성
   </Interactive.Div>
   <Picture
    name="뉴스 이미지"
    src={staticFile('news.png')}
    from={at(week)}
    durationInFrames={at(cold) - at(week)}
    size={360}
    radius={28}
    border={5}
    borderColor="#ffffff"
    style={{
     position: 'absolute',
     left: 72,
     top: 280,
     translate: '-72px -225.3px'
    }}
   />
   <Sequence name="우리나라 지도" from={at(cold)} durationInFrames={at(coldest) - at(cold)}>
    <KoreaMap place={w.place} day={summary.peakDay} value={summary.peakValue} style={{position: 'absolute', left: 254, top: 24, width: 572, height: 524}} />
   </Sequence>
   {extras.map((cue, i) => (
    <Caption key={cue.from} name={`추가 자막 ${i + 1}`} from={at(cue)} durationInFrames={cue.durationInFrames} cue={cue} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
   ))}
   <Track name="자막">
    <Caption name="자막 1" from={at(now)} durationInFrames={now.durationInFrames} cue={now} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    <Caption name="자막 2" from={at(today)} durationInFrames={today.durationInFrames} cue={today} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    <Caption name="자막 3" from={at(week)} durationInFrames={week.durationInFrames} cue={week} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    <Caption name="자막 4" from={at(cold)} durationInFrames={cold.durationInFrames} cue={cold} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    <Caption name="자막 5" from={at(coldest)} durationInFrames={coldest.durationInFrames} cue={coldest} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    <Caption name="자막 6" from={at(bye)} durationInFrames={bye.durationInFrames} cue={bye} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1330, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
   </Track>
   </Sequence>
   <Sequence name="인트로" durationInFrames={main + 10}>
    <IntroFade>
     <Img name="인트로 배경" src={staticFile('intro-background.png')} style={{position: 'absolute', width: 1080, height: 1920}} />
     <OpeningTitle title={title} />
     <Sticker name="다시봄 로고" src={staticFile('intro-logo.png')} size={180} style={{position: 'absolute', left: 56, top: 64}} />
     <TwinkleSun name="인트로 햇님" size={475} pulse={0.16} beats={1} sparkle={10} sparkleColor="#FFF6B8" style={{position: 'absolute', left: 290, top: 502}} />
     <Caption name="인트로 자막 1" from={hello.from} durationInFrames={hello.durationInFrames} cue={hello} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1322, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
     <Caption name="인트로 자막 2" from={intro.from} durationInFrames={intro.durationInFrames} cue={intro} highlight={true} highlightColor="#FFD43B" boxColor="rgba(14,26,43,0.62)" style={{position: 'absolute', left: 72, top: 1322, width: 936, fontSize: 72, fontWeight: 900, color: '#ffffff'}} />
    </IntroFade>
   </Sequence>
   </Narration>
  </AbsoluteFill>
 );
};
