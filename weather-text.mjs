// 영상(WeatherVideo.tsx)과 음성(make-voice.mjs)이 함께 쓰는 문구입니다.
export const tipOf = (w) => {
 if (w.kind === 'thunder') return ['천둥번개가 쳐요', '바깥 활동은 잠시 미뤄요'];
 if (w.kind === 'snow') return ['눈길이 미끄러워요', '천천히 걸어요'];
 if (w.kind === 'rain') return ['비가 오고 있어요', '우산을 꼭 챙겨요'];
 if (w.hours.some((h) => h.pop >= 50)) return ['곧 비나 눈이 올 수 있어요', '우산을 챙겨요'];
 if (w.kind === 'mist') return ['앞이 뿌옇게 보여요', '이동할 때 조심해요'];
 if (w.feels <= 5) return ['공기가 차가워요', '따뜻하게 입고 나가요'];
 if (w.feels >= 30) return ['많이 더워요', '물을 자주 마셔요'];
 return w.kind === 'clear' ? ['하늘이 맑아요', '가볍게 산책해 볼까요?'] : ['구름이 많은 날이에요', '편안한 하루 보내요'];
};

export const summaryOf = ({days}) => {
 const ahead = days.slice(1);
 const hot = Math.max(...ahead.map((d) => d.high)) >= 28;
 const peak = ahead.reduce((a, b) => ((hot ? b.high > a.high : b.low < a.low) ? b : a));
 const wet = ahead.find((d) => d.pop >= 50 && ['rain', 'snow', 'thunder'].includes(d.kind));
 const label = (d) => `${d.date}일 ${d.name}`;
 return {
  peakTitle: hot ? '가장 더운 날' : '가장 추운 날',
  peakDay: label(peak),
  peakValue: `${hot ? peak.high : peak.low}°`,
  wetTitle: wet ? (wet.kind === 'snow' ? '눈 소식' : '비 소식') : '비·눈 소식',
  wetDay: wet ? label(wet) : '큰 소식이 없어요',
  wetValue: wet ? `${wet.pop}%` : '',
 };
};

// 자막 안의 {지역}, {기온} 같은 표시는 실제 날씨로 바뀝니다.
export const fillTokens = (text, w) => {
 const s = summaryOf(w);
 const values = {
  지역: w.place, 날씨: w.label, 기온: `${w.temp}°`, 체감: `${w.feels}°`, 습도: `${w.humidity}%`,
  최저: `${w.low}°`, 최고: `${w.high}°`, 요약이름: s.peakTitle, 요약날짜: s.peakDay, 요약기온: s.peakValue, 조언: tipOf(w)[1],
 };
 return text.replace(/\{(.+?)\}/g, (all, name) => values[name] ?? all);
};
