# Weather-Lab

현재 위치의 날씨를 받아 **한국어 음성과 자막이 있는 세로 날씨 영상**을 만드는 [Remotion](https://www.remotion.dev) 프로젝트입니다. 뉴스, 차트, 카드뉴스, 지도 영상 예제도 함께 들어 있습니다.

📁 구글 드라이브: https://drive.google.com/drive/folders/1G9XE-KE7ktyN_DnobA08NnRjHQaHRCkv?usp=sharing

## 시작하기

[Node.js](https://nodejs.org)가 필요합니다. (Node 26에서 사용 중)

```bash
git clone https://github.com/GNchoi/Weather-Lab.git
cd Weather-Lab
npm install
npm start
```

`npm start`를 실행하면 Remotion Studio가 열립니다. 저장소에 날씨와 음성 예시가 들어 있어 API 키 없이도 미리볼 수 있습니다.

## 오늘 날씨로 영상 만들기

1. [OpenWeatherMap](https://openweathermap.org/api)에서 API 키를 발급받아, 프로젝트 폴더에 `.env` 파일을 만들고 적습니다.

   ```
   OPENWEATHER_API_KEY=발급받은_키
   ```

   `.env` 파일은 `.gitignore`에 있어 깃허브에 올라가지 않습니다.

2. 음성 모델 [Supertonic 3](https://huggingface.co/Supertone/supertonic-3)의 `onnx`, `voice_styles` 폴더를 `tts-model` 폴더 안에 넣습니다. 용량이 커서 저장소에는 없습니다.

3. 날씨 받기, 음성 만들기, 렌더링을 한 번에 실행합니다.

   ```bash
   npm run weather:video
   ```

   결과는 `out/WeatherVideo.mp4`에 저장됩니다.

위치는 Windows 위치 서비스로 확인합니다. 위치를 알 수 없거나 Windows가 아니면 서울시청 날씨를 사용합니다.

## 명령어

| 명령 | 하는 일 |
|---|---|
| `npm start` | Remotion Studio 열기 |
| `npm run weather` | 날씨를 받고 음성 만들기 |
| `npm run voice` | 자막을 고친 뒤 음성만 다시 만들기 |
| `npm run weather:video` | 날씨, 음성, 렌더링을 한 번에 |
| `npm run answer` | 지도가 있는 날씨 영상 `Answer` 렌더링 |

다른 영상은 아래 이름으로 렌더링합니다.

```bash
npx remotion render index.jsx NewsBrief out/news.mp4
```

## 영상 목록

| 이름 | 내용 | 크기 | 길이 |
|---|---|---|---|
| `WeatherVideo` | 실제 날씨와 음성이 들어가는 날씨 영상 | 1080×1920 | 23초 |
| `Practice` | 날씨 예보 연습 | 720×1280 | 8초 |
| `Answer` | 날씨 예보와 3D 지도 비행 | 720×1280 | 14초 |
| `MapFlyover` | 3D 지도 비행 | 720×1280 | 6초 |
| `CaptionedAudio` | 음성과 자막 | 720×1280 | 약 6초 |
| `WeatherEnd`, `WeatherFinal` | 날씨 영상 마무리 장면 | 720×1280 | 3초, 11초 |
| `NewsBrief` | 뉴스 브리핑 | 1920×1080 | 24초 |
| `DataChart` | 막대 차트 | 1920×1080 | 16초 |
| `ReelsCaption` | 단어 강조 자막 | 1080×1920 | 15초 |
| `CardNews` | 카드뉴스 | 1080×1080 | 15초 |
| `ProductPromo` | 가상 화장품 광고 | 1920×1080 | 약 39초 |
| `MapStory`, `MapStory1` | 강남역에서 한강공원까지 3D 경로 | 1920×1080 | 18초 |

## 주요 파일

| 파일 | 역할 |
|---|---|
| `index.jsx`, `Root.tsx` | 영상 등록과 기본 문구 |
| `WeatherVideo.tsx` | 날씨 영상 화면과 자막 |
| `fetch-weather.mjs` | 날씨를 받아 `public/weather.json`에 저장 |
| `make-voice.mjs` | 자막을 읽는 여성·남성 음성 만들기 |
| `weather-text.mjs` | 날씨에 맞는 조언과 요약 문구 |
| `remocn/`, `*.element.tsx` | 화면 효과 컴포넌트 |
| `public/` | 이미지, 음성, 지도 자료 |

## 데이터 출처

- 현재 날씨와 시간별 예보: [OpenWeatherMap](https://openweathermap.org)
- 일주일 날씨: [Open-Meteo](https://open-meteo.com)
- 지도: © OpenMapTiles © OpenStreetMap contributors, [OpenFreeMap](https://openfreemap.org)
- 건물: 국토교통부 GIS건물통합정보
- 음성 모델: Supertonic 3 (BigScience Open RAIL-M 라이선스)

## 참고

- 예제 영상의 제품, 가격, 차트에는 연습용 예시 값이 들어 있습니다. 실제 정보로 사용하지 마세요.
- `public/weather.json`에는 확인된 지역 이름이 저장됩니다. 공개 저장소에 올리기 전에 확인하세요.
