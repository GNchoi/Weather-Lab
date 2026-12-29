import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import React from 'react';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

export type ProductPromoProps = {
 product: string;
 points: string[];
 listPrice: number;
 discount: number;
 salePrice: number;
 cta: string;
};

const GREEN = '#17443A';
const ORANGE = '#D9480F';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;

const Rise: React.FC<{delay?: number; x?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
 delay = 0, x = 0, y = 40, style, children,
}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const p = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 22});
 return <div style={{...style, opacity: p, translate: `${(1 - p) * x}px ${(1 - p) * y}px`}}>{children}</div>;
};

// 왼쪽 글자 영역. 마지막 장면을 빼고는 끝날 때 사라집니다.
const Copy: React.FC<{length?: number; children: React.ReactNode}> = ({length, children}) => {
 const frame = useCurrentFrame();
 const opacity = length ? interpolate(frame, [length - 9, length - 1], [1, 0], clamp) : 1;
 return (
  <div style={{position: 'absolute', left: 130, top: 0, bottom: 0, width: 1060, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', opacity}}>
   {children}
  </div>
 );
};

const Jar: React.FC<{name: string}> = ({name}) => {
 const frame = useCurrentFrame();
 const {fps} = useVideoConfig();
 const p = spring({frame, fps, config: {damping: 16}});
 const float = Math.sin((frame / 90) * Math.PI * 2) * 10;
 const shine = interpolate(frame % 150, [20, 70], [-200, 640], clamp);
 return (
  <div style={{position: 'absolute', left: 1240, top: 250, width: 540, height: 600, scale: String(0.9 + p * 0.1)}}>
   <div style={{position: 'absolute', left: -110, top: -80, width: 760, height: 760, borderRadius: '50%', background: '#CFE5D6', scale: String(0.7 + p * 0.3)}} />
   <div style={{position: 'absolute', left: 30, right: 30, bottom: 6, height: 50, borderRadius: '50%', background: 'rgba(23,68,58,.28)', filter: 'blur(16px)'}} />
   <div style={{position: 'absolute', inset: 0, translate: `0 ${float}px`}}>
    <div style={{position: 'absolute', left: 24, right: 24, top: 90, height: 150, borderRadius: '34px 34px 10px 10px', background: 'linear-gradient(90deg, #0F3129, #2C6A5B 35%, #17443A 75%, #0C2822)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 236, height: 320, borderRadius: '26px 26px 84px 84px', overflow: 'hidden', background: 'linear-gradient(90deg, #E6DFD0, #FFFDF7 38%, #F6F0E2 72%, #D9D0BD)'}}>
     <div style={{position: 'absolute', top: -40, bottom: -40, width: 90, left: shine, rotate: '14deg', background: 'rgba(255,255,255,.75)', filter: 'blur(14px)'}} />
     <div style={{position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center', color: GREEN}}>
      <div style={{fontSize: 54, fontWeight: 900, whiteSpace: 'nowrap'}}>{name}</div>
      <div style={{width: 90, height: 6, background: GREEN, margin: '18px auto 0', borderRadius: 3}} />
     </div>
    </div>
   </div>
  </div>
 );
};

const Price: React.FC<{listPrice: number; discount: number; salePrice: number}> = ({listPrice, discount, salePrice}) => {
 const frame = useCurrentFrame();
 const count = Math.round(interpolate(frame, [4, 30], [0, discount], {...clamp, easing: Easing.out(Easing.cubic)}));
 const strike = interpolate(frame, [30, 42], [0, 100], clamp);
 const pop = interpolate(frame, [42, 56], [0.8, 1], {...clamp, easing: Easing.out(Easing.back(2))});
 return (
  <Copy length={120}>
   <Rise style={{background: ORANGE, color: '#fff', borderRadius: 20, padding: '10px 36px 14px', fontSize: 84, fontWeight: 900, fontVariantNumeric: 'tabular-nums'}}>
    {count}% 할인
   </Rise>
   <Rise delay={10} style={{position: 'relative', marginTop: 40, fontSize: 72, color: '#5C6F68'}}>
    {won(listPrice)}
    <div style={{position: 'absolute', left: -6, top: '54%', height: 7, width: `calc(${strike}% + ${strike ? 12 : 0}px)`, background: ORANGE}} />
   </Rise>
   <div style={{fontSize: 232, fontWeight: 900, lineHeight: 1.15, whiteSpace: 'nowrap', letterSpacing: -6, transformOrigin: '0 60%', opacity: interpolate(frame, [42, 48], [0, 1], clamp), scale: String(pop)}}>
    {salePrice.toLocaleString('ko-KR')}
    <span style={{fontSize: 116, marginLeft: 12}}>원</span>
   </div>
  </Copy>
 );
};

const Order: React.FC<ProductPromoProps> = ({product, discount, salePrice, cta}) => {
 const frame = useCurrentFrame();
 const beat = frame < 24 ? 0 : Math.sin((((frame - 24) % 24) / 24) * Math.PI);
 return (
  <Copy>
   <Rise style={{fontSize: 104, fontWeight: 900, lineHeight: 1.2, whiteSpace: 'nowrap'}}>{product}</Rise>
   <Rise delay={6} style={{marginTop: 22, fontSize: 66, whiteSpace: 'nowrap'}}>
    <span style={{color: ORANGE, fontWeight: 900, marginRight: 24}}>{discount}%</span>
    {won(salePrice)}
   </Rise>
   <Rise delay={12} style={{marginTop: 64}}>
    <div style={{display: 'flex', gap: 30, background: GREEN, color: '#fff', borderRadius: 999, padding: '36px 84px 42px', fontSize: 72, fontWeight: 900, whiteSpace: 'nowrap', scale: String(1 + beat * 0.04), boxShadow: `0 ${18 + beat * 12}px 50px rgba(23,68,58,.35)`}}>
     {cta}
     <span style={{translate: `${beat * 12}px 0`}}>→</span>
    </div>
   </Rise>
  </Copy>
 );
};

export const ProductPromo: React.FC<ProductPromoProps> = (props) => {
 const frame = useCurrentFrame();
 return (
  <AbsoluteFill style={{background: '#F4F1E8'}}>
   <AbsoluteFill style={{background: 'linear-gradient(120deg, #F8F5EC, #E4EFE4)', color: GREEN, fontFamily, fontWeight: 700, opacity: interpolate(frame, [0, 8], [0, 1], clamp)}}>
    <Jar name={props.product} />
    <Sequence durationInFrames={90} name="제품 소개">
     <Copy length={90}>
      <Rise delay={4} style={{fontSize: 168, fontWeight: 900, lineHeight: 1.2, wordBreak: 'keep-all'}}>{props.product}</Rise>
     </Copy>
    </Sequence>
    <Sequence from={90} durationInFrames={150} name="핵심 포인트">
     <Copy length={150}>
      {props.points.map((point, index) => (
       <Rise key={point} delay={4 + index * 34} x={-60} y={0} style={{display: 'flex', alignItems: 'center', gap: 40, margin: '30px 0', fontSize: 92, fontWeight: 900, whiteSpace: 'nowrap'}}>
        <svg width={104} height={104} viewBox="0 0 104 104">
         <circle cx={52} cy={52} r={52} fill={GREEN} />
         <path d="M30 54l15 15 30-34" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {point}
       </Rise>
      ))}
     </Copy>
    </Sequence>
    <Sequence from={240} durationInFrames={120} name="할인 가격"><Price listPrice={props.listPrice} discount={props.discount} salePrice={props.salePrice} /></Sequence>
    <Sequence from={360} durationInFrames={90} name="주문 버튼"><Order {...props} /></Sequence>
   </AbsoluteFill>
  </AbsoluteFill>
 );
};
