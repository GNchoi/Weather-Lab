// 오프닝을 바꾼 날씨 영상 시작 파일입니다. 미리보기: npx remotion studio index_opening.jsx
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {WeatherVideo, loadWeather} from './WeatherVideo_opening';

registerRoot(() => (
 <Composition id="WeatherVideo-opening" component={WeatherVideo} calculateMetadata={loadWeather} durationInFrames={866} fps={30} width={1080} height={1920} defaultProps={{date: '2026-12-31_오프닝A', weather: null, timeline: null}} />
));
