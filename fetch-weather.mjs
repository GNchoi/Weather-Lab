// 현재 위치의 날씨를 받아 public/weather.json에 저장합니다.
// API 키는 여기서만 읽으므로 영상 파일이나 브라우저에는 들어가지 않습니다.
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const CITY_HALL = {lat: 37.5663, lon: 126.9779};

const readKey = () => {
 for (const name of ['.env', '.env.openweather']) {
  if (!existsSync(file(name))) continue;
  const match = readFileSync(file(name), 'utf8').match(/^\s*OPENWEATHER_API_KEY\s*=\s*(.+?)\s*$/m);
  const key = match?.[1].replace(/^["']|["']$/g, '');
  if (key) return key;
 }
 throw new Error('.env 파일에 OPENWEATHER_API_KEY가 없습니다.');
};

// Windows 위치 서비스를 씁니다. 꺼져 있거나 실패하면 null입니다.
const locate = () => {
 if (process.platform !== 'win32') return null;
 const script = `
  Add-Type -AssemblyName System.Device
  $w = New-Object System.Device.Location.GeoCoordinateWatcher
  $null = $w.TryStart($true, [TimeSpan]::FromSeconds(10))
  for ($i = 0; $i -lt 50 -and $w.Position.Location.IsUnknown -and $w.Permission -ne 'Denied'; $i++) { Start-Sleep -Milliseconds 200 }
  $p = $w.Position.Location
  if (-not $p.IsUnknown) {
   $c = [Globalization.CultureInfo]::InvariantCulture
   [Console]::Write($p.Latitude.ToString($c) + ',' + $p.Longitude.ToString($c) + ',' + $p.HorizontalAccuracy.ToString($c))
  }`;
 try {
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
   encoding: 'utf8', timeout: 30000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
  const [lat, lon, accuracy] = out.split(',').map(Number);
  return out && Number.isFinite(lat) && Number.isFinite(lon) ? {lat, lon, accuracy} : null;
 } catch {
  return null;
 }
};

const key = readKey();
const api = async (path, params) => {
 const query = new URLSearchParams({...params, appid: key});
 const res = await fetch(`https://api.openweathermap.org/${path}?${query}`, {signal: AbortSignal.timeout(15000)});
 if (!res.ok) throw new Error(`OpenWeatherMap 응답 오류 ${res.status} (${path})${res.status === 401 ? ' - API 키를 확인하세요.' : ''}`);
 return res.json();
};

const kindOf = (id) => {
 if (id < 300) return 'thunder';
 if (id < 600) return 'rain';
 if (id < 700) return 'snow';
 if (id < 800) return 'mist';
 return id <= 801 ? 'clear' : 'clouds';
};
const LABEL = {thunder: '천둥번개', rain: '비', snow: '눈', mist: '안개', clear: '맑음', clouds: '흐림'};
const labelOf = (id) => {
 if (id >= 300 && id < 400) return '이슬비';
 if (id >= 611 && id <= 616) return '진눈깨비';
 if (id === 731 || id === 751 || id === 761) return '먼지';
 if (id === 801) return '구름 조금';
 if (id === 802) return '구름 많음';
 return LABEL[kindOf(id)];
};

const found = locate();
const {lat, lon} = found ?? CITY_HALL;
const params = {lat, lon, units: 'metric'};
const [now, forecast, places] = await Promise.all([
 api('data/2.5/weather', params),
 api('data/2.5/forecast', params),
 found ? api('geo/1.0/reverse', {lat, lon, limit: 1}).catch(() => []) : [],
]);

// 어제 자료와 7일 예보는 OpenWeatherMap 무료 범위 밖이라 Open-Meteo(키 불필요)에서 받습니다.
// 정확한 현재 위치 대신 도시 대표 좌표만 보냅니다.
const city = places[0] ?? {lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10};
const weekRes = await fetch(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
 latitude: city.lat, longitude: city.lon, timezone: 'auto', past_days: 1, forecast_days: 6,
 daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum',
})}`, {signal: AbortSignal.timeout(15000)});
if (!weekRes.ok) throw new Error(`Open-Meteo 응답 오류 ${weekRes.status}`);
const {daily} = await weekRes.json();

const kindOfWmo = (code) => {
 if (code >= 95) return 'thunder';
 if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
 if (code >= 51) return 'rain';
 if (code >= 45) return 'mist';
 return code <= 1 ? 'clear' : 'clouds';
};

const local = (unix) => new Date((unix + now.timezone) * 1000); // getUTC*로 읽으면 현지 시각
const pad = (n) => String(n).padStart(2, '0');
const round = (n) => Math.round(n) + 0; // -0 방지
const at = local(now.dt);
const days = daily.time.map((date, i) => {
 const d = new Date(`${date}T00:00:00Z`);
 return {
  name: ['어제', '오늘', '내일'][i] ?? '일월화수목금토'[d.getUTCDay()] + '요일',
  month: d.getUTCMonth() + 1,
  date: d.getUTCDate(),
  kind: kindOfWmo(daily.weather_code[i]),
  low: round(daily.temperature_2m_min[i]),
  high: round(daily.temperature_2m_max[i]),
  pop: daily.precipitation_probability_max[i] ?? 0,
  rain: Math.round((daily.precipitation_sum[i] ?? 0) * 10) / 10,
 };
});

const weather = {
 place: found ? places[0]?.local_names?.ko ?? places[0]?.name ?? now.name ?? '현재 위치' : '서울시청',
 isFallback: !found,
 observedAt: `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 ${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`,
 kind: kindOf(now.weather[0].id),
 label: labelOf(now.weather[0].id),
 night: now.weather[0].icon.endsWith('n'),
 temp: round(now.main.temp),
 feels: round(now.main.feels_like),
 low: Math.min(days[1].low, round(now.main.temp)),
 high: Math.max(days[1].high, round(now.main.temp)),
 humidity: now.main.humidity,
 wind: Math.round(now.wind.speed * 10) / 10,
 hours: forecast.list.slice(0, 4).map((f) => ({
  time: `${local(f.dt).getUTCHours()}시`,
  kind: kindOf(f.weather[0].id),
  night: f.weather[0].icon.endsWith('n'),
  temp: round(f.main.temp),
  pop: Math.round((f.pop ?? 0) * 100),
 })),
 days,
};

writeFileSync(file('public/weather.json'), JSON.stringify(weather, null, 1) + '\n');
console.log(found ? `위치 확인 성공 (오차 약 ${Math.round(found.accuracy)}m)` : '위치 확인 실패: 서울시청 날씨를 사용합니다.');
console.log(weather);
