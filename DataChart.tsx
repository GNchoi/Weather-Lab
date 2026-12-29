import {curves} from '@remotion/effects/curves';
import {lensBlur} from '@remotion/effects/lens-blur';
import {contrast} from '@remotion/effects/contrast';
import {loadFont} from '@remotion/google-fonts/NotoSansKR';
import {ChartEnding} from './ChartEnding';
import {MonthBar, SpringTitle} from './ChartParts';
import {YouTubeSubscribeNudge} from './youtube-subscribe-nudge.element';
import React from 'react';
import {CanvasImage, Easing, Img, Interactive, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['700', '900'], ignoreTooManyRequestsWarning: true});

// 왼쪽 눈금의 최댓값과 간격. 막대 숫자가 500보다 많이 커지면 함께 올려 주세요.
const AXIS_MAX = 700;
const AXIS_STEP = 100;

export const DataChart: React.FC = () => {
 const frame = useCurrentFrame();
 return (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#FFFFFF', color: '#4E5A6B', fontFamily, fontWeight: 700}}>
   <Sequence name="차트 화면" durationInFrames={345} layout="none">
    <>
     <svg width={0} height={0} style={{position: 'absolute'}}>
      <filter id="chart-lift" colorInterpolationFilters="sRGB">
       <feComponentTransfer>
        <feFuncR type="linear" slope={1} intercept={0.25} />
        <feFuncG type="linear" slope={1} intercept={0.25} />
        <feFuncB type="linear" slope={1} intercept={0.25} />
       </feComponentTransfer>
      </filter>
     </svg>

     <div style={{position: 'absolute', left: 190, top: 300, width: 1600, height: 600, opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
      {Array.from({length: AXIS_MAX / AXIS_STEP + 1}, (_, index) => index * AXIS_STEP).map((tick) => (
       <div key={tick} style={{position: 'absolute', right: '100%', marginRight: 20, bottom: (tick / AXIS_MAX) * 600 - 20, height: 40, lineHeight: '40px', fontSize: 28, color: '#BAC2D0'}}>{tick}</div>
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, background: '#4E5A6B'}} />
     </div>

     <SpringTitle
      name="제목"
      style={{
       position: 'absolute',
       left: 94,
       top: 70,
       fontSize: 73,
       fontWeight: 900,
       lineHeight: 1.2,
       color: '#4E5A6B',
       transformOrigin: '0% 0%',
       translate: interpolate(frame, [48, 72], ['210px 330px', '0px 0px'], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
       scale: interpolate(frame, [48, 72], [1.95, 1], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      주요 상반기 구독자 수
     </SpringTitle>
     <Interactive.Div
      name="단위 글자"
      style={{
       position: 'absolute',
       left: 94,
       top: 188,
       fontSize: 32,
       fontWeight: 700,
       lineHeight: 1.4,
       whiteSpace: 'nowrap',
       color: '#9AA4B2',
       transformOrigin: '0% 0%',
       opacity: interpolate(frame, [0, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
       translate: interpolate(frame, [48, 72], ['210px 442px', '0px 0px'], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
       scale: interpolate(frame, [48, 72], [1.95, 1], {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      단위: 인원
     </Interactive.Div>

     <MonthBar
      name="1월 숫자와 막대"
      month={1}
      value={300}
      max={AXIS_MAX}
      color={'#5ddf0b'}
      numberSize={50}
      start={84}
      style={{position: 'absolute', left: 250, bottom: 180, width: 200}}
     />
     <MonthBar name="2월 숫자와 막대" month={2} value={500} max={AXIS_MAX} color="#FF96CC" numberSize={50} start={108} style={{position: 'absolute', left: 570, bottom: 180, width: 200}} />
     <MonthBar name="3월 숫자와 막대" month={3} value={68} max={AXIS_MAX} color="#75F5AA" numberSize={50} start={132} style={{position: 'absolute', left: 890, bottom: 180, width: 200}} />
     <MonthBar name="4월 숫자와 막대" month={4} value={350} max={AXIS_MAX} color="#DAABFF" numberSize={50} start={156} style={{position: 'absolute', left: 1210, bottom: 180, width: 200}} />
     <MonthBar
      name="5월 숫자와 막대"
      month={5}
      value={150}
      max={AXIS_MAX}
      color={'#3586d5'}
      numberSize={64}
      start={180}
      style={{position: 'absolute', left: 1530, bottom: 180, width: 200}}
     />

     <Interactive.Div
      name="1월 글자"
      style={{
       position: 'absolute',
       left: 250,
       top: 916,
       width: 200,
       textAlign: 'center',
       fontSize: 40,
       fontWeight: 700,
       lineHeight: 1.4,
       color: '#4E5A6B',
       opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      1월
     </Interactive.Div>
     <Interactive.Div
      name="2월 글자"
      style={{
       position: 'absolute',
       left: 570,
       top: 916,
       width: 200,
       textAlign: 'center',
       fontSize: 40,
       fontWeight: 700,
       lineHeight: 1.4,
       color: '#4E5A6B',
       opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      2월
     </Interactive.Div>
     <Interactive.Div
      name="3월 글자"
      style={{
       position: 'absolute',
       left: 890,
       top: 916,
       width: 200,
       textAlign: 'center',
       fontSize: 40,
       fontWeight: 700,
       lineHeight: 1.4,
       color: '#4E5A6B',
       opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      3월
     </Interactive.Div>
     <Interactive.Div
      name="4월 글자"
      style={{
       position: 'absolute',
       left: 1210,
       top: 916,
       width: 200,
       textAlign: 'center',
       fontSize: 40,
       fontWeight: 700,
       lineHeight: 1.4,
       color: '#4E5A6B',
       opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      4월
     </Interactive.Div>
     <Interactive.Div
      name="5월 글자"
      style={{
       position: 'absolute',
       left: 1530,
       top: 916,
       width: 200,
       textAlign: 'center',
       fontSize: 40,
       fontWeight: 700,
       lineHeight: 1.4,
       color: '#4E5A6B',
       opacity: interpolate(frame, [62, 82], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      5월
     </Interactive.Div>

     <Interactive.Div
      name="출처 글자"
      style={{
       position: 'absolute',
       right: 110,
       bottom: 48,
       fontSize: 30,
       fontWeight: 700,
       lineHeight: 1.4,
       whiteSpace: 'nowrap',
       color: '#9AA4B2',
       opacity: interpolate(frame, [0, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }}
     >
      출처 · 구글 검색
     </Interactive.Div>
    </>
   </Sequence>
   <Sequence name="마지막 화면" from={330} durationInFrames={150} layout="none">
    <ChartEnding />
   </Sequence>
   <CanvasImage
    name="첫 화면 뉴스 이미지"
    src={staticFile('news.png')}
    style={{
     position: 'absolute',
     width: 2348,
     height: 1696,
     scale: 0.833,
     translate: '-235.6px -163.5px',
     rotate: '0.3deg'
    }}
    durationInFrames={17}
    effects={[contrast({
     amount: 1.6
    }), lensBlur({}), curves({
     points: [[0.114, 0.152], [1, 1]]
    })]}
   />
   <YouTubeSubscribeNudge name="구독 카드" from={25} durationInFrames={455} style={{position: 'absolute', left: 830, top: -22}} />
   <Interactive.Div
    name="동그란 얼굴"
    from={25}
    durationInFrames={455}
    style={{
     position: 'absolute',
     left: 1610,
     top: 28,
     width: 270,
     height: 270,
     boxSizing: 'border-box',
     borderRadius: 999,
     border: '9px solid #3D6BF5',
     overflow: 'hidden',
     boxShadow: '0 10px 28px rgba(14,26,43,.28)'
    }}
   >
    <Img name="얼굴 사진" src={staticFile('news.png')} style={{position: 'absolute', width: 528, maxWidth: 'none', left: -131, top: -16}} />
   </Interactive.Div>
  </div>
 );
};
