// WeatherVideo.tsx의 자막을 읽는 음성을 public/voice에 만듭니다.
// 모델은 tts-model 폴더의 Supertonic 3이며, PC 안에서만 실행됩니다.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as ort from 'onnxruntime-node';
import {fillTokens} from './weather-text.mjs';

const VOICES = {female: 'F2', male: 'M2'};
const STEPS = 16;
const PACE = 6.3; // 1초에 읽는 글자 수. 줄이면 더 천천히 말합니다.
const VERSION = 2; // 읽는 방식을 바꾸면 올려서 새로 만들게 합니다.
const LEAD = 0.15; // 자막이 뜬 뒤 말하기 시작할 때까지의 초

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (name) => JSON.parse(readFileSync(path(name), 'utf8'));
if (!existsSync(path('tts-model/onnx/tts.json'))) throw new Error('tts-model 폴더에 음성 모델이 없습니다.');

// 숫자와 기호를 한국어로 읽습니다.
const sino = (n) => {
 if (n === 0) return '영';
 const digits = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
 return [[1000, '천'], [100, '백'], [10, '십'], [1, '']]
  .map(([unit, name]) => { const d = Math.floor(n / unit) % 10; return d ? (d === 1 && unit > 1 ? '' : digits[d]) + name : ''; })
  .join('');
};
const number = (text) => {
 const [whole, decimal] = text.split('.');
 return sino(Number(whole)) + (decimal ? ' 점 ' + [...decimal].map((d) => sino(Number(d))).join('') : '');
};
const speak = (text) => text
 .replace(/-(?=\d)/g, '영하 ')
 .replace(/(\d+(?:\.\d+)?)\s*°/g, (_, n) => `${number(n)}도`)
 .replace(/(\d+(?:\.\d+)?)\s*%/g, (_, n) => `${number(n)} 퍼센트`)
 .replace(/(\d+(?:\.\d+)?)\s*(일|월|년|시|분)/g, (_, n, unit) => `${number(n)}${unit}`)
 .replace(/\d+(?:\.\d+)?/g, number);

const readCaptions = () => {
 const source = readFileSync(path('WeatherVideo.tsx'), 'utf8');
 return [...source.matchAll(/<Caption\b[\s\S]*?\/>/g)].flatMap(([tag]) => {
  const literal = tag.match(/\btext=(?:"([^"]*)"|\{\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`([^`]*)`)\s*\})/);
  const text = (literal?.[1] ?? literal?.[2] ?? literal?.[3] ?? literal?.[4] ?? '').replace(/\\n/g, ' ').replace(/\\(.)/g, '$1');
  const frames = Number(tag.match(/durationInFrames=\{(\d+)\}/)?.[1] ?? 0);
  return text.trim() ? [{text, seconds: frames ? frames / 30 : 60}] : [];
 });
};

const config = json('tts-model/onnx/tts.json');
const RATE = config.ae.sample_rate;
const CHUNK = config.ae.base_chunk_size * config.ttl.chunk_compress_factor;
const CHANNELS = config.ttl.latent_dim * config.ttl.chunk_compress_factor;
const float = (data, dims) => new ort.Tensor('float32', Float32Array.from(data), dims);
let models;
const loadModels = async () => {
 models ??= {
  indexer: json('tts-model/onnx/unicode_indexer.json'),
  ...Object.fromEntries(await Promise.all(['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']
   .map(async (name) => [name, await ort.InferenceSession.create(path(`tts-model/onnx/${name}.onnx`))]))),
 };
 return models;
};
const styleOf = (voice) => {
 const s = json(`tts-model/voice_styles/${voice}.json`);
 return {ttl: float(s.style_ttl.data.flat(Infinity), s.style_ttl.dims), dp: float(s.style_dp.data.flat(Infinity), s.style_dp.dims)};
};
// 같은 문장은 늘 같은 음성이 나오도록 난수를 고정합니다.
const randomFrom = (seed) => () => {
 seed = (seed + 0x6d2b79f5) | 0;
 let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
 t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
 return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const synthesize = async (spoken, style, seed, speed) => {
 const m = await loadModels();
 const body = spoken.normalize('NFKD').replace(/\s+/g, ' ').trim();
 const chars = [...`<ko>${/[.!?]$/.test(body) ? body : body + '.'}</ko>`];
 const ids = new ort.Tensor('int64', BigInt64Array.from(chars, (c) => BigInt(m.indexer[c.codePointAt(0)] ?? 0)), [1, chars.length]);
 const text_mask = float(chars.map(() => 1), [1, 1, chars.length]);
 const {duration} = await m.duration_predictor.run({text_ids: ids, style_dp: style.dp, text_mask});
 const seconds = Number(duration.data[0]) / speed;
 const {text_emb} = await m.text_encoder.run({text_ids: ids, style_ttl: style.ttl, text_mask});
 const length = Math.ceil((seconds * RATE) / CHUNK);
 const random = randomFrom(seed);
 const noise = Float32Array.from({length: CHANNELS * length}, () => Math.sqrt(-2 * Math.log(Math.max(1e-10, random()))) * Math.cos(2 * Math.PI * random()));
 let latent = new ort.Tensor('float32', noise, [1, CHANNELS, length]);
 const latent_mask = float(Array(length).fill(1), [1, 1, length]);
 for (let step = 0; step < STEPS; step++) {
  const out = await m.vector_estimator.run({noisy_latent: latent, text_emb, style_ttl: style.ttl, text_mask, latent_mask, total_step: float([STEPS], [1]), current_step: float([step], [1])});
  latent = new ort.Tensor('float32', out.denoised_latent.data, [1, CHANNELS, length]);
 }
 const {wav_tts} = await m.vocoder.run({latent});
 return Float32Array.from(wav_tts.data.slice(0, Math.floor(seconds * RATE)));
};

// 앞뒤 무음을 자르고, 음량을 맞추고, 끝이 뚝 끊기지 않게 합니다.
const polish = (wav) => {
 const peak = wav.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
 const loud = (v) => Math.abs(v) > peak * 0.02;
 const start = Math.max(0, wav.findIndex(loud) - Math.round(RATE * 0.04));
 const end = Math.min(wav.length, wav.findLastIndex(loud) + Math.round(RATE * 0.12));
 const cut = wav.slice(start, end);
 const rms = Math.sqrt(cut.reduce((a, b) => a + b * b, 0) / cut.length);
 const gain = Math.min(0.1 / rms, 0.89 / peak);
 const fadeIn = RATE * 0.01;
 const fadeOut = RATE * 0.06;
 return cut.map((v, i) => v * gain * Math.min(1, i / fadeIn, (cut.length - 1 - i) / fadeOut));
};
const toWav = (samples) => {
 const b = Buffer.alloc(44 + samples.length * 2);
 b.write('RIFF', 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write('WAVEfmt ', 8);
 b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24);
 b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(samples.length * 2, 40);
 samples.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
 return b;
};

const weather = json('public/weather.json');
const listFile = path('public/voice/voice.json');
const old = existsSync(listFile) ? json('public/voice/voice.json') : {};
mkdirSync(path('public/voice'), {recursive: true});
const list = {};
for (const [voice, styleName] of Object.entries(VOICES)) {
 list[voice] = {};
 let style;
 for (const caption of readCaptions()) {
  const text = fillTokens(caption.text, weather);
  const spoken = speak(text);
  const room = Math.round((caption.seconds - LEAD - 0.1) * 100) / 100;
  const hash = createHash('sha1').update([VERSION, styleName, STEPS, PACE, spoken].join('|')).digest('hex');
  const known = Object.values(old[voice] ?? {}).find((v) => v.hash === hash && v.seconds <= room && existsSync(path(`public/${v.file}`)));
  let entry = known;
  if (!entry) {
   style ??= styleOf(styleName);
   const seed = parseInt(hash.slice(0, 8), 16);
   // 짧은 문장은 모델이 너무 빨리 읽으므로 글자 수에 맞춰 속도를 정합니다.
   const first = polish(await synthesize(spoken, style, seed, 1));
   const wanted = Math.min(room, spoken.replace(/[^가-힣a-z0-9]/gi, '').length / PACE + 0.16);
   const speed = Math.min(1.3, Math.max(0.72, first.length / RATE / wanted));
   let wav = polish(await synthesize(spoken, style, seed, speed));
   // 자막보다 길면 조금 빠르게 다시 읽습니다. 너무 빨라지지 않게 1.3배까지만 합니다.
   if (wav.length / RATE > room) wav = polish(await synthesize(spoken, style, seed, Math.min(1.3, ((speed * wav.length) / RATE / room) * 1.04)));
   const seconds = Math.round((wav.length / RATE) * 1000) / 1000;
   const name = `voice/${voice}-${hash.slice(0, 10)}-${Math.round(seconds * 1000)}.wav`;
   writeFileSync(path(`public/${name}`), toWav(wav));
   entry = {hash, file: name, seconds, spoken};
  }
  const weights = text.split(/\s+/).filter(Boolean).map((word) => speak(word).replace(/[^가-힣a-z0-9]/gi, '').length || 1);
  list[voice][text] = {...entry, weights};
  console.log(`${voice} ${entry.seconds.toFixed(2)}초 / ${caption.seconds.toFixed(2)}초  ${entry.spoken}${entry.seconds > room ? '  <- 자막보다 깁니다. 자막 시간을 늘려 주세요.' : ''}`);
 }
}
writeFileSync(listFile, JSON.stringify(list, null, 1) + '\n');
const used = new Set(Object.values(list).flatMap((v) => Object.values(v).map((e) => e.file.split('/')[1])));
for (const name of readdirSync(path('public/voice'))) {
 if (/^(female|male)-[0-9a-f]{10}-\d+\.wav$/.test(name) && !used.has(name)) rmSync(path(`public/voice/${name}`));
}
