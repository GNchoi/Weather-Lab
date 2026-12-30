// 수정본 전용 시작 파일입니다. 미리보기: npx remotion studio index_v2.jsx
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {WeatherVideo, loadWeather} from './WeatherVideo_v2';

registerRoot(() => (
 <Composition id="WeatherVideo-v2" component={WeatherVideo} calculateMetadata={loadWeather} durationInFrames={866} fps={30} width={1080} height={1920} defaultProps={{weather: null, timeline: null}} />
));
