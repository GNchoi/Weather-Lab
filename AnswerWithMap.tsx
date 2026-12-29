import {grayscale} from '@remotion/effects/grayscale';
import {hue} from '@remotion/effects/hue';
import {brightness} from '@remotion/effects/brightness';
import React from 'react';
import {AbsoluteFill, Sequence, Solid} from 'remotion';
import {Forecast, type ForecastProps} from './Forecast';
import {MapFlyover3D} from './map-flyover-3d';

// 좌표는 [경도, 위도] 순서. MapFlyover와 Answer 영상이 함께 사용합니다.
export const MapScene: React.FC = () => (
 <MapFlyover3D
  origin={[126.7906, 37.5583]}
  originLabel="김포"
  destination={[141.6923, 42.7752]}
  destinationLabel="홋카이도"
  routeColor="#ff5c4d"
  lineWidth={10}
 />
);

// 날씨 8초(0~239프레임) + 지도 6초(240~419프레임)
export const AnswerWithMap: React.FC<ForecastProps> = ({answer}) => (
 <>
  <AbsoluteFill>
   <Sequence durationInFrames={240} name="날씨">
    <Forecast answer={answer} />
   </Sequence>
   <Sequence from={240} durationInFrames={180} premountFor={60} name="지도">
    <MapScene />
   </Sequence>
  </AbsoluteFill>
 </>
);
