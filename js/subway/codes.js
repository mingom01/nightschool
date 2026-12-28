// 새 게임마다 바뀌는 답과 단서. 다른 파일은 답을 직접 쓰지 말고 K 에서 읽는다
export const K = {};
const PIPES = [      // [남는 물길, 터진 배관]
  [[1, 3, 5, 8], [2, 4, 6]], [[1, 3, 5, 8], [2, 4, 7]], [[2, 3, 4, 7], [1, 5, 6]], [[2, 3, 4, 7], [1, 5, 8]],
  [[1, 4, 6, 8], [2, 3, 7]], [[1, 4, 6, 8], [2, 5, 7]], [[2, 5, 6, 7], [1, 3, 8]], [[2, 5, 6, 7], [1, 4, 8]],
];
export function roll(seed) {
  let s = (seed % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = (k) => r() * k | 0, mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = n(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  r(); r(); r();
  K.seed = seed;
  K.car = 1 + n(2); K.door = 1 + n(2); K.ord = 4 + n(4);                     // 내가 잠든 칸, 문, 들어온 순서
  K.num = `${K.car}${K.door}0${K.ord}`; K.gnum = `${K.car}${3 - K.door}0${K.ord - 1}`;
  K.umb = n(12); K.bag = n(10); K.boja = (K.bag + 1 + n(9)) % 10;
  K.bagNum = Array.from({ length: 10 }, (_, i) => i === K.bag ? K.num : i === K.boja ? K.gnum : ''); { const used = new Set([K.num, K.gnum]); K.bagNum = K.bagNum.map((v) => { while (!v) { const c = `${1 + n(8)}${1 + n(4)}${String(1 + n(28)).padStart(2, '0')}`; if (!used.has(c)) { used.add(c); v = c; } } return v; }); }
  [K.path, K.burst] = PIPES[n(PIPES.length)];
  K.route = Array.from({ length: 5 }, () => n(2)); K.sw = n(5); K.good = K.route.map((v, i) => i === K.sw ? 1 - v : v);   // 미개통 진로에서 전환기 하나만 뒤집으면 종점
  K.other = Array.from({ length: 2 }, () => { let q; do q = Array.from({ length: 5 }, () => n(2)); while (q.join() === K.good.join() || q.join() === K.route.join()); return q; });
  K.bm = 1 + n(12); K.bd = 1 + n(28); K.lock = String(K.bm).padStart(2, '0') + String(K.bd).padStart(2, '0');
  K.home = ['솔밭', '버들골', '배나무골', '은행나무'][n(4)];                  // 할머니가 내릴 역
  { const L = mix(['시청', '강변', '중앙시장', '대학로', '체육공원', '남문']).slice(0, 4), at = 2 + n(2); L.splice(at, 0, K.home); K.stops = L; }
  K.lines = mix([0, 1, 2, 3, 4, 5]);
  K.odd = mix(Array.from({ length: 15 }, (_, i) => i)); K.oddOn = Array.from({ length: 40 }, () => r() < .62);
  K.name = ['윤기동', '서재동', '한수동', '문길동'][n(4)];                     // 지워진 기관사 이름 (사물함 쪽지에 '동 씨'만 남아 있다)
  K.rows = Array.from({ length: K.ord - 2 }, (_, i) => `${1 + n(2)}${1 + n(2)}0${i + 1}`);      // 접수 대장에 먼저 적힌 사람들
  K.syl = [mix([...new Set([K.name[0], '박', '이', '정', '윤', '서', '한', '문'])]).slice(0, 8), mix(['기', '재', '수', '길', '태', '영', '명', '상'])];
  return K;
}
roll(1);
