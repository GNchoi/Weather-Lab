import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {loadFont as loadSerif} from '@remotion/google-fonts/NotoSerifKR';
import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CosmeticIcon, iconFor} from './CosmeticIcons';
import {PolaroidPictures} from './polaroid-pictures.element';
import {ProductDiscountCallout} from './product-discount-callout.element';
import {SpeedLines} from './speed-lines.element';
import {LikeScene, ModelScene, OpeningScene, ReelsScene, SiteScene} from './BrightenScenes';
import {BeautyChart, type BeautyChartProps} from './BeautyChart';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

const {fontFamily: serif} = loadSerif('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

export type ProductPromoProps = BeautyChartProps & {
 brand: string;
 product: string;
 points: string[];
 listPrice: number;
 discount: number;
 salePrice: number;
 cta: string;
 modelTitle: string;
 modelSubtitle: string;
 likeCount: number;
 likeNames: string[];
 siteUrl: string;
 reelVideo: string;
 exampleNote: string;
};

const INK = '#3A281B';
const GOLD = '#8F5F1E';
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

// 제품 사진. 왼쪽 끝은 배경에 자연스럽게 섞이고, 화면이 아주 천천히 다가갑니다.
const Photo: React.FC = () => {
 const frame = useCurrentFrame();
 const {durationInFrames} = useVideoConfig();
 const zoom = interpolate(frame, [0, 40, durationInFrames], [1.14, 1.03, 1], {...clamp, easing: Easing.out(Easing.cubic)});
 const shine = interpolate(frame % 150, [14, 62], [-260, 760], clamp);
 const fade = 'linear-gradient(90deg, transparent 6%, #000 32%)';
 return (
  <>
   <Img src={staticFile('brighten.PNG')} style={{position: 'absolute', left: -160, top: -900, width: 2240, filter: 'blur(60px)'}} />
   <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(251,246,238,.94) 45%, rgba(251,246,238,.35) 75%)'}} />
   <div style={{position: 'absolute', right: 0, top: 0, width: 790, height: 1080, overflow: 'hidden', maskImage: fade, WebkitMaskImage: fade}}>
    <div style={{position: 'absolute', left: 0, top: -78, width: 790, scale: String(zoom), transformOrigin: '50% 55%'}}>
     <Img src={staticFile('brighten.PNG')} style={{display: 'block', width: 790}} />
     {/* 유리병 모양 안에서만 빛이 지나갑니다. */}
     <div style={{position: 'absolute', left: 215, top: 434, width: 367, height: 669, overflow: 'hidden', clipPath: 'polygon(19% 0, 81% 0, 100% 12%, 100% 89%, 83% 100%, 17% 100%, 0 89%, 0 12%)'}}>
      <div style={{position: 'absolute', top: -80, bottom: -80, width: 90, left: shine, rotate: '16deg', background: 'rgba(255,255,255,.6)', filter: 'blur(18px)'}} />
     </div>
    </div>
   </div>
  </>
 );
};

// 병 모양은 비워 두어서, 빛줄기가 병 뒤에서 뻗어 나오는 것처럼 보입니다.
const Burst: React.FC<{from: number; length: number; name: string}> = ({from, length, name}) => {
 const mask = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='1920' height='1080'><defs><linearGradient id='g'><stop offset='.56' stop-color='#fff' stop-opacity='0'/><stop offset='.72' stop-color='#fff'/></linearGradient><mask id='m'><rect width='1920' height='1080' fill='#fff'/><g fill='#000'><circle cx='1530' cy='158' r='122'/><rect x='1430' y='255' width='198' height='110'/><path d='M1416 354h226l72 78v526l-60 68h-246l-64-68V432Z'/></g></mask></defs><rect width='1920' height='1080' fill='url(#g)' mask='url(#m)'/></svg>`,
 )}")`;
 return (
  <AbsoluteFill style={{maskImage: mask, WebkitMaskImage: mask}}>
   <SpeedLines name={name} from={from} durationInFrames={length} color="#FFFFFF" centerX={1530} centerY={560} radiusX={560} radiusY={900} />
  </AbsoluteFill>
 );
};

const Price: React.FC<{listPrice: number; discount: number; salePrice: number}> = ({listPrice, discount, salePrice}) => {
 const frame = useCurrentFrame();
 const strike = interpolate(frame, [20, 30], [0, 100], clamp);
 const pop = interpolate(frame, [30, 44], [0.8, 1], {...clamp, easing: Easing.out(Easing.back(2))});
 return (
  <Copy length={87}>
   <ProductDiscountCallout name="할인율 말풍선" discount={discount} color="#8F5F1E" />
   <Rise delay={10} style={{position: 'relative', marginTop: 14, fontSize: 72, color: '#7A6654'}}>
    {won(listPrice)}
    <div style={{position: 'absolute', left: -6, top: '54%', height: 7, width: `calc(${strike}% + ${strike ? 12 : 0}px)`, background: GOLD}} />
   </Rise>
   <div style={{fontFamily: serif, fontSize: 220, fontWeight: 900, lineHeight: 1.15, whiteSpace: 'nowrap', letterSpacing: -6, transformOrigin: '0 60%', opacity: interpolate(frame, [30, 36], [0, 1], clamp), scale: String(pop)}}>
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
   <Rise style={{fontFamily: serif, fontSize: 104, fontWeight: 900, lineHeight: 1.25, whiteSpace: 'nowrap'}}>{product}</Rise>
   <Rise delay={6} style={{marginTop: 22, fontSize: 66, whiteSpace: 'nowrap'}}>
    <span style={{color: GOLD, fontWeight: 900, marginRight: 24}}>{discount}%</span>
    {won(salePrice)}
   </Rise>
   <Rise delay={12} style={{marginTop: 64}}>
    <div style={{display: 'flex', gap: 30, background: INK, color: '#fff', borderRadius: 999, padding: '36px 84px 42px', fontSize: 72, fontWeight: 900, whiteSpace: 'nowrap', scale: String(1 + beat * 0.04), boxShadow: `0 ${18 + beat * 12}px 50px rgba(58,40,27,.3)`}}>
     {cta}
     <span style={{translate: `${beat * 12}px 0`}}>→</span>
    </div>
   </Rise>
  </Copy>
 );
};

// 폴라로이드가 나오는 동안 뒤의 제품 사진을 부드럽게 가립니다.
const Cover: React.FC<{length: number}> = ({length}) => {
 const frame = useCurrentFrame();
 return <AbsoluteFill style={{background: 'linear-gradient(120deg, #FBF6EE, #EFE2CF)', opacity: interpolate(frame, [0, 10, length - 12, length - 1], [0, 1, 1, 0], clamp)}} />;
};

export const ProductPromo: React.FC<ProductPromoProps> = (props) => {
 const frame = useCurrentFrame();
 return (
  <AbsoluteFill style={{background: '#FBF6EE'}}>
   <AbsoluteFill style={{color: INK, fontFamily, fontWeight: 700, opacity: interpolate(frame, [0, 8], [0, 1], clamp)}}>
    <Photo />
    <Burst name="스피드 라인 1" from={0} length={102} />
    <Burst name="스피드 라인 2" from={1002} length={159} />
    <Sequence durationInFrames={105} name="제품 소개 (Orbit Lock)"><OpeningScene brand={props.brand} product={props.product} /></Sequence>
    <Sequence from={105} durationInFrames={105} name="핵심 포인트">
     <Copy length={105}>
      {props.points.map((point, index) => (
       <Rise key={point} delay={2 + index * 18} x={-60} y={0} style={{display: 'flex', alignItems: 'center', gap: 44, margin: '26px 0', fontSize: 84, fontWeight: 900, whiteSpace: 'nowrap'}}>
        <CosmeticIcon name={iconFor(point, index)} size={150} delay={6 + index * 18} />
        {point}
       </Rise>
      ))}
     </Copy>
    </Sequence>
    <Sequence from={210} durationInFrames={117} name="보습력 · 톤업 차트">
     <Copy length={117}>
      <BeautyChart moisture={props.moisture} toneBefore={props.toneBefore} toneAfter={props.toneAfter} chartNote={props.chartNote} />
     </Copy>
    </Sequence>
    <Sequence from={327} durationInFrames={675} name="크림색 배경"><Cover length={675} /></Sequence>
    <PolaroidPictures name="폴라로이드 사진" from={327} durationInFrames={120} />
    <Sequence from={447} durationInFrames={130} name="함께한 모델 (GitHub Sponsors)"><ModelScene title={props.modelTitle} subtitle={props.modelSubtitle} cta={props.cta} /></Sequence>
    <Sequence from={577} durationInFrames={105} name="좋아요 (GitHub Stars)"><LikeScene count={props.likeCount} names={props.likeNames} note={props.exampleNote} /></Sequence>
    <Sequence from={682} durationInFrames={210} name="홍보 영상 릴스 (Reels Feed)"><ReelsScene product={props.product} points={props.points} price={won(props.salePrice)} discount={props.discount} video={props.reelVideo} note={props.exampleNote} /></Sequence>
    <Sequence from={892} durationInFrames={110} name="공식 사이트 (X Follow Card)"><SiteScene product={props.product} points={props.points} siteUrl={props.siteUrl} price={won(props.salePrice)} discount={props.discount} /></Sequence>
    <Sequence from={1002} durationInFrames={87} name="할인 가격"><Price listPrice={props.listPrice} discount={props.discount} salePrice={props.salePrice} /></Sequence>
    <Sequence from={1089} durationInFrames={72} name="주문 버튼"><Order {...props} /></Sequence>
   </AbsoluteFill>
  </AbsoluteFill>
 );
};
