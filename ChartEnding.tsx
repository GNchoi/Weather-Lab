import React from 'react';
import {Easing, Interactive, interpolate, useCurrentFrame} from 'remotion';
import {EndNumber} from './ChartParts';
import {DotGlobe} from './remocn/dot-globe';
import {YouTubeCommentHighlight} from './youtube-comment-highlight.element';

const seoul = {name: '', lat: 37.57, lon: 126.98};
// 서울에서 뻗어 나가는 장식용 선입니다. 실제 구독자 지역을 뜻하지 않습니다.
const routes = [
 {lat: 35.68, lon: 139.69},
 {lat: 1.35, lon: 103.82},
 {lat: 28.61, lon: 77.21},
 {lat: -33.87, lon: 151.21},
 {lat: 21.03, lon: 105.85},
].map((to) => ({from: seoul, to: {name: '', ...to}}));

export const ChartEnding: React.FC = () => {
 const frame = useCurrentFrame();
 return (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#0B1526', color: '#fff', opacity: interpolate(frame, [0, 12], [0, 1], {extrapolateRight: 'clamp'})}}>
   <div style={{position: 'absolute', inset: 0, translate: '190px 70px'}}>
    <DotGlobe theme="dark" background="transparent" scale={0.86} accent="#FFD43B" routes={routes} stagger={12} startLongitude={122} showCopy={false} grain={false} />
   </div>
   <Interactive.Div
    name="마지막 월 글자"
    style={{
     position: 'absolute',
     left: 120,
     top: 92,
     fontSize: 84,
     fontWeight: 900,
     lineHeight: 1.4,
     whiteSpace: 'nowrap',
     color: '#ffffff',
     opacity: interpolate(frame, [8, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
     translate: interpolate(frame, [8, 38], ['0px 50px', '0px 0px'], {easing: Easing.spring({damping: 13}), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    }}
   >
    5월
   </Interactive.Div>
   <EndNumber name="마지막 숫자" value={150} fontSize={300} color="#FFD43B" style={{position: 'absolute', left: 120, top: 216, fontWeight: 900}} />
   <Interactive.Div
    name="마지막 단위 글자"
    style={{
     position: 'absolute',
     left: 698,
     top: 376,
     fontSize: 100,
     fontWeight: 900,
     lineHeight: 1.4,
     whiteSpace: 'nowrap',
     color: '#ffffff',
     opacity: interpolate(frame, [20, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
     translate: interpolate(frame, [20, 50], ['0px 50px', '0px 0px'], {easing: Easing.spring({damping: 13}), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    }}
   >
    인원
   </Interactive.Div>
   <Interactive.Div
    name="마지막 출처 글자"
    style={{
     position: 'absolute',
     left: 120,
     bottom: 58,
     fontSize: 30,
     fontWeight: 700,
     lineHeight: 1.4,
     whiteSpace: 'nowrap',
     color: '#B8C8E6',
     opacity: interpolate(frame, [0, 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
     translate: interpolate(frame, [0, 30], ['0px 50px', '0px 0px'], {easing: Easing.spring({damping: 13}), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    }}
   >
    출처 · 구글 검색
   </Interactive.Div>
   <YouTubeCommentHighlight name="댓글 카드" from={40} style={{position: 'absolute', left: 110, top: 590}} />
  </div>
 );
};
