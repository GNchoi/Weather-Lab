// 날짜별 영상의 내레이션과 시간표(public/daily/날짜/timeline.json)를 만듭니다. 대본은 같은 폴더의 lines.json입니다.
// 음성을 먼저 만들고 실제 길이를 재서 자막과 장면 길이를 정합니다. 실행: node make-weather-voice.mjs 2026-12-31
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as ort from 'onnxruntime-node';
import {layoutCaption, readMarks} from './caption-lines.mjs';

// 날씨 영상의 고정 목소리는 SunHi입니다(edge-tts, 인터넷 필요). 막혔을 때만 두 번째 값으로 F2(슈퍼토닉, 오프라인)를 줍니다.
const VOICE = process.argv[3] ?? 'ko-KR-SunHiNeural';
const EDGE = VOICE.startsWith('ko-KR-');
const EDGE_RATE = '+10%'; // 1초에 약 6글자
const STEPS = 16;
const PACE = 6.3; // 기존 영상의 기본 속도 (1초에 읽는 글자 수)
const SPEED = 0.95; // 기본 속도의 0.95배
const FPS = 30;
const LEAD = 9; // 영상 시작 뒤 첫 말까지 (프레임)
const GAP = 12; // 문장 사이 0.4초
const TAIL = 30; // 마지막 말이 끝난 뒤 1초

// 한 줄이 자막 하나입니다. [화면에 보이는 단어, 읽는 말]을 짝지어 적습니다.
const DATE = process.argv[2]; // 예: 2026-12-31
if (!/^\d{4}-\d{2}-\d{2}(_[가-힣A-Za-z0-9]+)?$/.test(DATE ?? '')) throw new Error('날짜를 적어 주세요. 예: node make-weather-voice.mjs 2026-12-31');

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const json = (name) => JSON.parse(readFileSync(path(name), 'utf8'));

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

const count = (text) => text.replace(/[^가-힣a-z0-9]/gi, '').length;
// 쉼표에서 쉬는 곳을 찾아 다음 단어가 시작되는 때(초)를 정합니다.
const wordStarts = (wav, words) => {
 const step = Math.round(RATE / 100);
 const level = Array.from({length: Math.floor(wav.length / step)}, (_, i) => Math.sqrt(wav.slice(i * step, (i + 1) * step).reduce((a, v) => a + v * v, 0) / step));
 const quiet = Math.max(...level) * 0.06;
 const runs = [];
 for (let i = 0, from = -1; i <= level.length; i++) {
  if (i < level.length && level[i] < quiet) { if (from < 0) from = i; } else if (from >= 0) { if (i - from >= 6) runs.push([from / 100, i / 100]); from = -1; }
 }
 const seconds = wav.length / RATE;
 const total = words.reduce((a, w) => a + count(w), 0);
 const starts = [];
 let begin = 0.04, group = [], done = 0;
 const flush = (end) => { const sum = group.reduce((a, w) => a + count(w), 0); let at = begin; for (const w of group) { starts.push(at); at += ((end - begin) * count(w)) / sum; } group = []; };
 words.forEach((word, i) => {
  group.push(word); done += count(word);
  if (!word.endsWith(',') || i === words.length - 1) return;
  const guess = (seconds * done) / total;
  const run = runs.filter(([a, b]) => Math.abs((a + b) / 2 - guess) < 0.8).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
  flush(run ? run[0] : guess); begin = run ? run[1] : guess;
  console.log('  쉼표 쉼:', run ? (run[1] - run[0]).toFixed(2) + '초' : '없음');
 });
 flush(seconds - 0.12);
 return starts;
};

mkdirSync(path(`public/daily/${DATE}`), {recursive: true});
const style = EDGE ? null : styleOf(VOICE);
const script = json(`public/daily/${DATE}/lines.json`);

// edge-tts로 모든 문장을 한 번에 만들고, 앞뒤 무음을 자른 소리와 단어별 시작 초를 돌려줍니다.
const readWav = (file) => {
 const b = readFileSync(file);
 let p = 12;
 while (b.toString('latin1', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4);
 const n = Math.floor(Math.min(b.readUInt32LE(p + 4), b.length - p - 8) / 2);
 return Float32Array.from({length: n}, (_, i) => b.readInt16LE(p + 8 + i * 2) / 32768);
};
const edgeClips = () => {
 const dir = mkdtempSync(join(tmpdir(), 'weather-voice-'));
 try {
  const items = script.map((line, i) => ({text: readMarks(line).pairs.map((p) => p[1]).join(' '), out: join(dir, String(i))}));
  writeFileSync(join(dir, 'job.json'), JSON.stringify({voice: VOICE, rate: EDGE_RATE, items}));
  execFileSync('python', [path('edge-voice.py'), join(dir, 'job.json')], {stdio: 'inherit', timeout: 120000});
  return items.map(({text, out}) => {
   execFileSync(process.execPath, [path('node_modules/@remotion/cli/remotion-cli.js'), 'ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', out + '.mp3', '-ac', '1', '-ar', String(RATE), '-c:a', 'pcm_s16le', out + '.wav'], {cwd: path('.'), stdio: 'inherit'});
   const raw = readWav(out + '.wav');
   const peak = raw.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
   const cut = Math.max(0, raw.findIndex((x) => Math.abs(x) > peak * 0.02) / RATE - 0.04); // polish가 앞에서 자르는 길이
   const spoken = text.split(' ');
   const heard = JSON.parse(readFileSync(out + '.json', 'utf8'));
   const plain = (t) => t.replace(/[^가-힣a-z0-9]/gi, '');
   if (heard.length !== spoken.length || heard.some((w, i) => plain(w.text) !== plain(spoken[i]))) throw new Error('단어 시각이 대본과 맞지 않습니다: ' + text);
   return {wav: polish(raw), starts: heard.map((w) => Math.max(0.04, w.start - cut))};
  });
 } finally { rmSync(dir, {recursive: true, force: true}); }
};
const edge = EDGE ? edgeClips() : null;
const captions = [];
const track = [];
let at = LEAD;
for (const [index, marked] of script.entries()) {
 const {pairs: line, pages: fixed} = readMarks(marked);
 const from = at;
 const sentences = [];
 let rest = [];
 for (const pair of line) { rest.push(pair); if (EDGE ? rest.length === line.length : /[.?!]$/.test(pair[1])) { sentences.push(rest); rest = []; } }
 const clips = [];
 const starts = [];
 for (const sentence of sentences) {
  if (clips.length) at += GAP;
  const spoken = sentence.map((p) => p[1]).join(' ');
  const hash = createHash('sha1').update((EDGE ? [VOICE, EDGE_RATE, spoken] : [VOICE, STEPS, PACE, SPEED, spoken]).join('|')).digest('hex');
  const seed = parseInt(hash.slice(0, 8), 16);
  let wav;
  if (EDGE) wav = edge[index].wav;
  else {
   const first = polish(await synthesize(spoken, style, seed, 1));
   const normal = Math.min(1.3, Math.max(0.72, first.length / RATE / (count(spoken) / PACE + 0.16)));
   wav = polish(await synthesize(spoken, style, seed, normal * SPEED));
  }
  const seconds = wav.length / RATE;
  const file = `daily/${DATE}/${String(track.length + 1).padStart(2, '0')}-${hash.slice(0, 8)}.wav`;
  writeFileSync(path('public/' + file), toWav(wav));
  console.log(`${seconds.toFixed(2)}초  ${spoken}`);
  clips.push({file, from: at - from, seconds});
  starts.push(...(EDGE ? edge[index].starts : wordStarts(wav, sentence.map((p) => p[1]))).map((s) => Math.round(at - from + s * FPS)));
  track.push({at, wav});
  at += Math.ceil(seconds * FPS);
 }
 // 긴 문장은 의미 단위로 화면을 나누고, 각 화면은 그 첫 단어를 말할 때 나타납니다.
 const words = line.map((p) => p[0]);
 const pages = (fixed ?? layoutCaption(words, starts.map((s) => s / FPS), (at - from) / FPS)).map((p, i) => ({...p, from: i ? starts[p.first] : 0}));
 for (const p of pages) { let k = p.first; console.log('  자막:', p.rows.map((n) => words.slice(k, (k += n)).join(' ')).join(' / ')); }
 captions.push({from, durationInFrames: at - from, pages, words, spoken: line.map((p) => p[1]).join(' '), starts, clips});
 at += GAP;
}
const voiceEnd = at - GAP;
const all = new Float32Array(Math.ceil((voiceEnd / FPS) * RATE));
for (const {at: frame, wav} of track) all.set(wav.slice(0, all.length - Math.round((frame / FPS) * RATE)), Math.round((frame / FPS) * RATE));
writeFileSync(path(`public/daily/${DATE}/narration.wav`), toWav(all));
writeFileSync(path(`public/daily/${DATE}/timeline.json`), JSON.stringify({fps: FPS, durationInFrames: voiceEnd + TAIL, voiceEnd, captions}, null, 1) + '\n');
const time = (frame) => { const ms = Math.round((frame / FPS) * 1000); const p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const cues = captions.flatMap((c) => c.pages.map((p, i) => {
 let k = p.first;
 return {from: c.from + p.from, to: c.from + (c.pages[i + 1]?.from ?? c.durationInFrames), text: p.rows.map((n) => c.words.slice(k, (k += n)).join(' ')).join('\n')};
}));
writeFileSync(path(`public/daily/${DATE}/subtitle.srt`), cues.map((c, i) => `${i + 1}\n${time(c.from)} --> ${time(c.to)}\n${c.text}\n`).join('\n'));
console.log(`영상 ${((voiceEnd + TAIL) / FPS).toFixed(2)}초, 마지막 말 끝 ${(voiceEnd / FPS).toFixed(2)}초`);
