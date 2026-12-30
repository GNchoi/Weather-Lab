# 날씨 영상 제작 지침

주요 시청자는 시니어입니다. 매일 만드는 영상은 아래 파일을 기본으로 씁니다.

- `WeatherDaily.tsx`, `index_weather.jsx`: 화면 (Composition ID `WeatherDaily`)
- `make-weather-voice.mjs 날짜`: 음성, 시간표(`timeline.json`), 자막(`subtitle.srt`) 생성
- `caption-lines.mjs`: 자막 줄바꿈 규칙
- `public/daily/날짜/`: `weather.json`(날씨), `lines.json`(대본, `[화면 글자, 읽는 말]` 짝), `opening.json`(제목)

렌더링: `npx remotion render index_weather.jsx WeatherDaily out/WeatherVideo_날짜.mp4 --props='{"date":"날짜"}'`

## 목소리

- 날씨 영상은 항상 SunHi(`ko-KR-SunHiNeural`, 속도 `+10%`)로 만든다. 사용자가 고정한 목소리이므로 요청 없이 바꾸지 않는다.
- `edge-voice.py`가 edge-tts로 만들며 인터넷이 필요하다. 대본이 Microsoft 서버로 전송되므로 개인정보를 넣지 않는다.
- edge-tts가 막히면 멋대로 다른 목소리로 바꾸지 말고 먼저 알린다. 승인받으면 `node make-weather-voice.mjs 날짜 F2`로 오프라인 목소리를 쓸 수 있다.
- 화면 출처의 "AI 음성" 표시는 유지한다.

## 자막 기준

- 줄은 글자 수가 아니라 의미와 말하는 호흡으로 나눈다. `caption-lines.mjs`가 자동으로 나누고, `subtitle.srt`에서 결과를 확인한다.
- 한 화면에 최대 두 줄. 더 길면 의미 단위로 화면을 나누고, 각 화면은 그 첫 단어를 말할 때 나타나게 한다.
- 단어 중간, 날짜·기온·숫자와 단위 사이에서 끊지 않는다. 조사나 어미만 다음 줄에 남기지 않는다.
- 자동 결과가 어색하면 `lines.json`의 단어 사이에 `"/"`(줄바꿈)나 `"//"`(다음 화면)를 넣는다. 표시를 넣은 문장은 자동 규칙을 쓰지 않는다.
- 글자 크기 72px을 줄여서 맞추지 않는다. 한 줄이 900px을 넘으면 렌더링이 오류로 멈추므로 문장을 나눈다.
- 가운데 정렬, 좌우 여백 5% 이상. 쇼츠 하단 화면에 가리지 않게 아래 약 20%(세로 1544px 아래)에는 자막을 두지 않는다.

## 작업 순서

- 화면의 "오늘/내일", 기준 시각, 대본 숫자가 공개 시점의 날씨 데이터와 맞는지 확인한다.
- 자막이나 화면을 바꾸면 모든 자막 화면을 캡처해 보여주고, 승인받은 뒤 최종 렌더링한다.
- 기존 영상과 소스는 덮어쓰지 않고 날짜나 버전을 붙여 따로 저장한다.
- 로고의 크기와 위치는 바꾸지 않는다.
