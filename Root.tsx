import React from 'react';
import {Composition} from 'remotion';
import {AnswerWithMap} from './AnswerWithMap';
import {DataChart} from './DataChart';
import {MapStory} from './MapStory';
import {NewsBrief} from './NewsBrief';
import {ProductPromo} from './ProductPromo';
import {ReelsCaption} from './ReelsCaption';
import {CardNews} from './CardNews';
import {CaptionedAudio, Forecast} from './Forecast';
import {WeatherVideo, loadWeather} from './WeatherVideo';

// Studio의 Default Props 편집기가 이 파일을 직접 고칩니다.
// defaultProps는 변수나 계산식 없이 고정값으로 적어 두세요.
export const RemotionRoot: React.FC = () => {
 return (
  <>
   <Composition
    id="WeatherVideo"
    component={WeatherVideo}
    calculateMetadata={loadWeather}
    durationInFrames={690}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{weather: null}}
   />
   <Composition
    id="Practice"
    component={Forecast}
    durationInFrames={240}
    fps={30}
    width={720}
    height={1280}
    defaultProps={{answer: false}}
   />
   <Composition
    id="Answer"
    component={AnswerWithMap}
    durationInFrames={420}
    fps={30}
    width={720}
    height={1280}
    defaultProps={{answer: true}}
   />
   <Composition
    id="CaptionedAudio"
    component={CaptionedAudio}
    durationInFrames={182}
    fps={30}
    width={720}
    height={1280}
   />
   <Composition
    id="NewsBrief"
    component={NewsBrief}
    durationInFrames={720}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
     headline: 'AI 반도체 수출 역대 최대',
     sub: '12월 1~20일 87억 달러 · 전년 대비 +21%',
     period: '12월 1~20일 집계',
     stats: [
      {prefix: '', value: 87, unit: '억 달러', text: '', label: '수출액'},
      {prefix: '+', value: 21, unit: '%', text: '', label: '전년 대비'},
      {prefix: '', value: 0, unit: '', text: '역대 최대', label: '수출 기록'},
     ],
     points: ['AI 반도체 수출 역대 최대', '12월 1~20일 87억 달러', '전년 대비 21% 증가'],
     sources: ['산업통상자원부', '관세청'],
    }}
   />
   <Composition
    id="DataChart"
    component={DataChart}
    durationInFrames={480}
    fps={30}
    width={1920}
    height={1080}
   />
   <Composition
    id="ReelsCaption"
    component={ReelsCaption}
    durationInFrames={450}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{
     hookLines: ['왜 이 영상,', '3초면 끝?'],
     hookHighlight: '3초',
     words: ['오늘의', '핵심은', '자막입니다'],
     cta: '저장 · 팔로우',
    }}
   />
   <Composition
    id="ProductPromo"
    component={ProductPromo}
    durationInFrames={1161}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
     brand: 'brighten',
     product: '데일리 수분 크림',
     points: ['24시간 보습', '민감성 테스트 완료', '식물 유래 성분'],
     listPrice: 29000,
     discount: 30,
     salePrice: 20300,
     cta: '지금 주문하기',
     modelTitle: 'brighten 광고 모델',
     modelSubtitle: '세 모델이 함께했습니다',
     likeCount: 1000,
     likeNames: ['김○○', '이○○', '박○○', '최○○', '정○○', '강○○', '윤○○', '한○○'],
     siteUrl: 'www.brighten.example',
     reelVideo: '',
     exampleNote: '예시 화면입니다',
     moisture: [
      {label: '사용 전', value: 100},
      {label: '직후', value: 168},
      {label: '6시간', value: 158},
      {label: '12시간', value: 149},
      {label: '24시간', value: 138},
     ],
     toneBefore: 3,
     toneAfter: 5,
     chartNote: '예시 수치입니다. 실제 시험 결과가 아닙니다.',
    }}
   />
   <Composition
    id="CardNews"
    component={CardNews}
    durationInFrames={450}
    fps={30}
    width={1080}
    height={1080}
    defaultProps={{
     slides: [
      {title: '하루 20분 공부법', subtitle: '부담 없이 매일 이어 가는 4가지 방법', bullets: [], icon: 'timer' as const},
      {title: '시간과 장소를 정해요', subtitle: '', bullets: ['매일 같은 시간에 앉기', '책상에는 책만 두기'], icon: 'place' as const},
      {title: '타이머는 딱 20분', subtitle: '', bullets: ['한 번에 한 과목만', '휴대폰은 멀리 두기'], icon: 'timer' as const},
      {title: '한 줄로 정리해요', subtitle: '', bullets: ['오늘 배운 것 한 줄 쓰기', '내일 첫 3분에 다시 보기'], icon: 'pencil' as const},
      {title: '매일 체크해요', subtitle: '', bullets: ['끝나면 달력에 표시', '20분 × 30일 = 10시간'], icon: 'calendar' as const},
      {title: '오늘부터 20분, 시작해요', subtitle: '저장 · 공유', bullets: [], icon: 'none' as const},
     ],
    }}
   />
   <Composition
    id="MapStory"
    component={MapStory}
    durationInFrames={540}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
     start: '강남역',
     end: '한강공원',
     middleTitle: '중간 지점',
     middleText: '절반 왔어요 · 약 2.1km',
     summary: '총 4.2km · 도보 52분',
     credit: '건물 · 국토교통부 GIS건물통합정보 | 지도 · © OpenMapTiles © OpenStreetMap contributors',
     route: [
      [2624, 1468], [2602, 1477], [2593, 1490], [2575, 1497], [2560, 1501], [2545, 1507], [2515, 1519], [2489, 1526],
      [2474, 1519], [2458, 1493], [2439, 1440], [2427, 1432], [2353, 1458], [2328, 1449], [2318, 1437], [2293, 1402],
      [2275, 1335], [2237, 1312], [2221, 1318], [2155, 1286], [2133, 1276], [2118, 1269], [2065, 1236], [2052, 1227],
      [1997, 1193], [1925, 1178], [1884, 1186], [1876, 1174], [1845, 1140], [1831, 1108], [1823, 1091], [1816, 1076],
      [1789, 1069], [1762, 1076], [1748, 1081], [1719, 1094], [1704, 1099], [1678, 1112], [1663, 1116], [1644, 1117],
      [1619, 1130], [1605, 1128], [1591, 1123], [1585, 1110], [1576, 1087], [1572, 1072], [1553, 1035], [1544, 1009],
      [1537, 992], [1520, 987], [1490, 998], [1475, 1003], [1423, 1024], [1406, 1031], [1390, 1023], [1373, 982],
      [1367, 966], [1359, 942], [1346, 909], [1319, 835], [1302, 824], [1293, 802], [1264, 727], [1247, 729],
      [1239, 715], [1211, 715], [1201, 703], [1198, 683], [1185, 677], [1172, 684], [1163, 701], [1148, 710],
      [1146, 710],
     ],
    }}
   />
   <Composition
    id="MapStory1"
    component={MapStory}
    durationInFrames={540}
    fps={30}
    width={1920}
    height={1080}
    defaultProps={{
     start: '강남역',
     end: '한강공원',
     middleTitle: '중간 지점',
     middleText: '절반 왔어요 · 약 2.1km',
     summary: '총 4.2km · 도보 52분',
     credit: '건물 · 국토교통부 GIS건물통합정보 | 지도 · © OpenMapTiles © OpenStreetMap contributors',

     route: [
      [2624, 1468],
      [2602, 1477],
      [2593, 1490],
      [2575, 1497],
      [2560, 1501],
      [2545, 1507],
      [2515, 1519],
      [2489, 1526],
      [2474, 1519],
      [2458, 1493],
      [2439, 1440],
      [2427, 1432],
      [2353, 1458],
      [2328, 1449],
      [2318, 1437],
      [2293, 1402],
      [2275, 1335],
      [2237, 1312],
      [2221, 1318],
      [2155, 1286],
      [2133, 1276],
      [2118, 1269],
      [2065, 1236],
      [2052, 1227],
      [1997, 1193],
      [1925, 1178],
      [1884, 1186],
      [1876, 1174],
      [1845, 1140],
      [1831, 1108],
      [1823, 1091],
      [1816, 1076],
      [1789, 1069],
      [1762, 1076],
      [1748, 1081],
      [1719, 1094],
      [1704, 1099],
      [1678, 1112],
      [1663, 1116],
      [1644, 1117],
      [1619, 1130],
      [1605, 1128],
      [1591, 1123],
      [1585, 1110],
      [1576, 1087],
      [1572, 1072],
      [1553, 1035],
      [1544, 1009],
      [1537, 992],
      [1520, 987],
      [1490, 998],
      [1475, 1003],
      [1423, 1024],
      [1406, 1031],
      [1390, 1023],
      [1373, 982],
      [1367, 966],
      [1359, 942],
      [1346, 909],
      [1319, 835],
      [1302, 824],
      [1293, 802],
      [1264, 727],
      [1247, 729],
      [1239, 715],
      [1211, 715],
      [1201, 703],
      [1198, 683],
      [1185, 677],
      [1172, 684],
      [1163, 701],
      [1148, 710],
      [1146, 710]
     ]
    }}
   />
  </>
 );
};
