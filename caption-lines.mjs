// 자막 줄바꿈 규칙. 문장을 의미와 호흡 단위로 나눠 한 화면에 최대 두 줄로 배치합니다.
// lines.json에 '/'(줄바꿈)이나 '//'(다음 자막 화면)를 직접 넣은 문장은 그 표시를 그대로 따릅니다.
export const FONT_SIZE = 72;
export const MAX_ROW = 900; // 자막 상자 936px에서 안쪽 여백을 뺀 폭. 좌우 여백 6.7%
const MIN_PAGE_SECONDS = 1;

// 굵은 Noto Sans KR의 대략적인 글자 폭. 실제 폭은 영상 화면에서 다시 검사합니다.
const wordWidth = (word) => 26 + FONT_SIZE * [...word].reduce((a, c) => a + (/[가-힣]/.test(c) ? 0.92 : /\d/.test(c) ? 0.62 : /[.,!?°]/.test(c) ? 0.36 : 0.65), 0);
export const rowWidth = (words) => words.reduce((a, w) => a + wordWidth(w), 0) - 2;

// 앞말과 붙여 읽어야 해서 뒤에서 끊으면 안 되는 말
const BIND = /^(영하|영상|최저|최고|현재|오늘|내일|서울|올|갈|할|볼|수|잘|더|덜|꼭|조금|많이|매우|가장|주간|아침|낮|밤|오전|오후|새해|이번|다음|옷차림|\d+년|\d+월)$/;
export const breakCost = (word, next) => {
 if (/[.?!]$/.test(word)) return 0;
 if (/,$/.test(word)) return 0.5;
 if (BIND.test(word) || (/\d일$/.test(word) && /요일/.test(next)) || /^(수|것|때|때는|때에는|곳|동안)$/.test(next)) return 100;
 if (word.length > 1 && /(으니|하니|니까|하고|시고|지만|는데|면서|으며|하면|려면)$/.test(word)) return 1;
 if (/(은|는)$/.test(word)) return 2;
 if (/(이|가|을|를|도|로|에|에서|부터|까지|의)$/.test(word)) return 4;
 return 9;
};

// words: 화면 글자, starts: 단어별 시작 초, end: 문장이 끝나는 초 → 화면마다 [첫 단어, 줄별 단어 수]
export const layoutCaption = (words, starts, end) => {
 const n = words.length;
 const width = (a, b) => rowWidth(words.slice(a, b));
 const best = Array(n + 1).fill(null);
 best[n] = {cost: 0, pages: []};
 for (let a = n - 1; a >= 0; a--) {
  const tryPage = (rows, stop, cost) => {
   if (!best[stop]) return;
   const seconds = (stop < n ? starts[stop] : end) - starts[a];
   const next = stop < n ? 4 + breakCost(words[stop - 1], words[stop]) * 1.5 : 0;
   const total = cost + next + Math.max(0, MIN_PAGE_SECONDS - seconds) * 20 + best[stop].cost;
   if (!best[a] || total < best[a].cost) best[a] = {cost: total, pages: [{first: a, rows}, ...best[stop].pages]};
  };
  for (let m = a + 1; m <= n && (width(a, m) <= MAX_ROW || m === a + 1); m++) {
   tryPage([m - a], m, 0);
   for (let b = m + 1; b <= n && (width(m, b) <= MAX_ROW || b === m + 1); b++) {
    const uneven = (Math.abs(width(a, m) - width(m, b)) / MAX_ROW) * 4;
    tryPage([m - a, b - m], b, 1 + breakCost(words[m - 1], words[m]) + uneven);
   }
  }
 }
 return best[0].pages;
};

// '/'와 '//' 표시를 읽습니다. 표시가 없으면 pages는 null입니다.
export const readMarks = (line) => {
 const pairs = [];
 const pages = [{first: 0, rows: [0]}];
 let marked = false;
 for (const item of line) {
  if (item === '/') { pages.at(-1).rows.push(0); marked = true; continue; }
  if (item === '//') { pages.push({first: pairs.length, rows: [0]}); marked = true; continue; }
  pairs.push(item);
  pages.at(-1).rows[pages.at(-1).rows.length - 1]++;
 }
 if (pages.some((p) => p.rows.length > 2 || p.rows.includes(0))) throw new Error('자막은 한 화면에 두 줄까지입니다: ' + pairs.map((p) => p[0]).join(' '));
 return {pairs, pages: marked ? pages : null};
};
