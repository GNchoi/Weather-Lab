// 매일 만드는 날씨 영상의 기본 시작 파일입니다. 미리보기: npx remotion studio index_weather.jsx
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {WeatherVideo, loadWeather} from './WeatherDaily';

registerRoot(() => (
 <Composition id="WeatherDaily" component={WeatherVideo} calculateMetadata={loadWeather} durationInFrames={866} fps={30} width={1080} height={1920} defaultProps={{date: '2026-12-30_v2', weather: null, timeline: null}} />
));
