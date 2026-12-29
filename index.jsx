import React from 'react';
import {
 AbsoluteFill,
 Composition,
 Easing,
 Img,
 Sequence,
 interpolate,
 registerRoot,
 staticFile,
 useCurrentFrame,
 Solid,
 CanvasImage,
} from 'remotion';
import {Forecast} from './Forecast';
import {MapScene} from './AnswerWithMap';
import {RemotionRoot} from './Root';

const WeatherEnd = () => {
 const frame = useCurrentFrame();
 const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
 // 3초(0~89프레임) 동안 100% → 110%
 const scale = interpolate(frame, [0, 89], [1, 1.1], clamp);
 // 처음 0.5초(15프레임) 동안 30px 아래에서 올라오며 나타남
 const enter = interpolate(frame, [0, 15], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});

 return (
  <AbsoluteFill style={{background: 'linear-gradient(to bottom, #112957, #357bd4)'}}>
   <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
    <Img src={staticFile('snow.svg')} style={{width: 320, transform: `scale(${scale})`}} />
   </AbsoluteFill>
   <div
    style={{
     position: 'absolute',
     top: 820,
     width: '100%',
     textAlign: 'center',
     color: 'white',
     fontFamily: 'Malgun Gothic, Apple SD Gothic Neo, sans-serif',
     fontSize: 54,
     fontWeight: 700,
     opacity: enter,
     transform: `translateY(${(1 - enter) * 30}px)`,
    }}
   >
    내일도 만나요!
   </div>
  </AbsoluteFill>
 );
};

const WeatherFinal = () => (
 <>
  <Sequence
   name="WeatherEnd"
   width={720}
   height={1280}
   durationInFrames={90}
   style={{position: 'absolute'}}
  >
   <WeatherEnd />
  </Sequence>
  <CanvasImage
   src={staticFile('news.png')}
   style={{
    position: 'absolute',
    width: 2348,
    height: 1696,
    scale: 0.181,
    translate: '-781.9px -572.9px'
   }}
   durationInFrames={89}
  />
 </>
);

const Root = () => (
 <>
  <RemotionRoot />
  <Composition id="WeatherEnd" component={WeatherEnd} durationInFrames={90} fps={30} width={720} height={1280} />
  <Composition id="WeatherFinal" component={WeatherFinal} durationInFrames={330} fps={30} width={720} height={1280} />
  <Composition id="MapFlyover" component={MapScene} durationInFrames={180} fps={30} width={720} height={1280} />
 </>
);

registerRoot(Root);
