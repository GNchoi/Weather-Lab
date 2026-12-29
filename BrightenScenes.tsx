import {Video} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, Img, Interactive, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {GitHubSponsors} from './remocn/github-sponsors';
import {GitHubStars} from './remocn/github-stars';
import {OrbitLock} from './remocn/orbit-lock';
import {ReelsFeed} from './remocn/reels-feed';
import {XFollowCard} from './remocn/x-follow-card';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const FONT = "'Noto Sans KR', sans-serif";

// 장면이 부드럽게 나타났다가 사라집니다.
const Fade: React.FC<{children: React.ReactNode}> = ({children}) => {
 const frame = useCurrentFrame();
 const {durationInFrames: end} = useVideoConfig();
 return <AbsoluteFill style={{fontFamily: FONT, opacity: interpolate(frame, [0, 7, end - 8, end - 1], [0, 1, 1, 0], clamp)}}>{children}</AbsoluteFill>;
};

// 함께한 모델 (GitHub Sponsors)
export const ModelScene: React.FC<{title: string; subtitle: string; cta: string}> = ({title, subtitle, cta}) => (
 <Fade>
  <GitHubSponsors
   speed={2.1} accentColor="#8F5F1E" title={title} subtitle={subtitle} cta={cta}
   sponsors={[
    {login: '모델 1', avatarUrl: staticFile('첫 번째 모델 PNG.png'), position: '36%'},
    {login: '모델 2', avatarUrl: staticFile('두 번째 모델 PNG.png'), position: '26%'},
    {login: '모델 3', avatarUrl: staticFile('세 번째 모델 PNG.png'), position: '36%'},
   ]}
  />
 </Fade>
);

// 좋아요 (GitHub Stars)
export const LikeScene: React.FC<{count: number; names: string[]; note: string}> = ({count, names, note}) => (
 <Fade>
  <GitHubStars
   repo="brighten" repoAvatarUrl={staticFile('brighten.PNG')} totalStars={count} accentColor="#C4574B" note={note}
   stargazers={Array.from({length: 24}, (_, i) => ({login: names[i % names.length], avatarUrl: '', starredAt: 'brighten을 좋아합니다'}))}
  />
 </Fade>
);

// 휴대폰 안에서 재생되는 세로 홍보 영상
const PhonePromo: React.FC<{product: string; points: string[]; price: string; discount: number; video: string}> = ({product, points, price, discount, video}) => {
 const frame = useCurrentFrame();
 if (video) return <Video src={staticFile(video)} muted loop style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
 const show = (a: number, b: number) => interpolate(frame, [a, a + 7, b - 5, b], [0, 1, 1, 0], clamp);
 const box: React.CSSProperties = {position: 'absolute', left: 16, bottom: 118, width: 290, boxSizing: 'border-box', padding: '16px 18px', borderRadius: 20, background: 'rgba(255,251,244,.94)', color: '#3A281B', fontWeight: 900, lineHeight: 1.35, wordBreak: 'keep-all'};
 return (
  <AbsoluteFill style={{background: '#E9DCC8'}}>
   <Img src={staticFile('brighten.PNG')} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '0% 0%', filter: 'blur(26px)', scale: 1.3}} />
   <AbsoluteFill style={{top: 58, maskImage: 'linear-gradient(transparent, #000 7%)', WebkitMaskImage: 'linear-gradient(transparent, #000 7%)'}}>
    <Img src={staticFile('brighten.PNG')} style={{width: '100%', height: '100%', objectFit: 'cover', transformOrigin: '50% 0%', scale: interpolate(frame, [0, 110], [1.12, 1], clamp)}} />
   </AbsoluteFill>
   <div style={{...box, fontSize: 34, opacity: show(4, 38)}}>{product}</div>
   <div style={{...box, fontSize: 24, opacity: show(38, 74)}}>{points.map((point) => <div key={point}>{point}</div>)}</div>
   <div style={{...box, fontSize: 40, opacity: show(74, 400)}}><div style={{fontSize: 24, color: '#8F5F1E'}}>{discount}% 할인</div>{price}</div>
  </AbsoluteFill>
 );
};

// 홍보 영상이 나오는 휴대폰 (Reels Feed)
export const ReelsScene: React.FC<{product: string; points: string[]; price: string; discount: number; video: string; note: string}> = ({note, ...promo}) => (
 <Fade>
  <ReelsFeed
   speed={1.6} account="brighten" accent="#8F5F1E" ink="#3A281B" background="transparent" fontFamily={FONT}
   logo={<span style={{fontFamily: "'Noto Serif KR', serif", fontSize: 25, fontWeight: 700}}>brighten</span>}
   chapterNames={['스토리', '투표', '릴스']}
   lines={['스토리에서 먼저 만나고', '궁금한 점을 고르고', '릴스로 한 번 더']}
   stories={[{src: staticFile('brighten.PNG')}, {src: staticFile('brighten_person1_woman_20s.png')}, {}]}
   pollBackdrop={<Img src={staticFile('brighten_person3_man_30s.png')} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(5px) brightness(.72)', scale: 1.08}} />}
   pollQuestion="무엇이 가장 궁금하세요?" pollOptions={['보습력', '톤업']} likes={['예시', '예시']}
   postCaption={promo.product} reelCaption={promo.product + ' 홍보 영상'}
   reel={<Sequence from={125} layout="none"><PhonePromo {...promo} /></Sequence>}
  />
  <Interactive.Div name="릴스 안내 문구" style={{position: 'absolute', left: 130, bottom: 70, fontSize: 28, fontWeight: 700, color: '#7A6654'}}>{note}</Interactive.Div>
 </Fade>
);

// 공식 사이트 (X Follow Card)
export const SiteScene: React.FC<{product: string; points: string[]; siteUrl: string; price: string; discount: number}> = ({product, points, siteUrl, price, discount}) => (
 <Fade>
  <XFollowCard
   speed={1.6} accentColor="#8F5F1E" verified={false} name="brighten 공식 사이트" handle={product} bio={points.join(' · ')}
   avatarUrl={staticFile('brighten.PNG')} coverUrl={staticFile('첫 번째 모델 PNG.png')}
   website={siteUrl} location="온라인 스토어" joined={'지금 ' + discount + '% 할인'} tabs={['제품 소개', '성분', '사용법', '주문하기']}
   postTitle={product} postText={discount + '% 할인 ' + price} buttonLabels={['둘러보기', '방문 중']}
  />
 </Fade>
);

// 첫 화면 (Orbit Lock): 금빛 구슬이 궤도를 돌다 모이면서 제품명이 나타납니다.
export const OpeningScene: React.FC<{brand: string; product: string}> = ({brand, product}) => {
 const frame = useCurrentFrame();
 return (
  <AbsoluteFill style={{left: -400, opacity: interpolate(frame, [96, 104], [1, 0], clamp)}}>
   <OrbitLock backgroundColor="transparent" coreColor="#8F5F1E" moonColor="#C2924A" flashColor="#E3BE7C" moons={3}>
    <div style={{textAlign: 'center', color: '#3A281B', fontFamily: "'Noto Serif KR', serif", whiteSpace: 'nowrap'}}>
     <div style={{fontSize: 210, fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.02em'}}>{brand}</div>
     <div style={{fontSize: 96, fontWeight: 700, lineHeight: 1.4, opacity: interpolate(frame, [44, 56], [0, 1], clamp), translate: interpolate(frame, [44, 56], ['0px 24px', '0px 0px'], clamp)}}>{product}</div>
    </div>
   </OrbitLock>
  </AbsoluteFill>
 );
};
