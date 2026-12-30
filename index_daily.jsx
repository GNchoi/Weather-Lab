// 날짜별 날씨 영상 시작 파일입니다. 미리보기: npx remotion studio index_daily.jsx
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {WeatherVideo, loadWeather} from './WeatherVideo_daily';

registerRoot(() => (
 <Composition id="WeatherVideo-daily" component={WeatherVideo} calculateMetadata={loadWeather} durationInFrames={866} fps={30} width={1080} height={1920} defaultProps={{date: '2026-12-31', weather: null, timeline: null}} />
));
