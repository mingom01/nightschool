// 새로 시작할 때마다 바뀌는 번호, 자리, 물건 위치.
// roll(seed) 하나로 전부 정해지므로 저장에는 seed 만 넣는다.
export const K = {};

export function rngOf(seed) { let s = (seed % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) r(); return r; }
export const newSeed = () => 1 + Math.floor(Math.random() * 2e9);

const GIVEN = ['강나은', '강도윤', '강민지', '강서준', '강시우', '강예린'];
export const BOOKS = [['411.8', '수의 세계'], ['440.2', '쌍안경으로 보는 하늘'], ['441.5', '둥근 하늘의 지도'], ['443.1', '하늘의 문법'], ['443.7', '이웃 은하 여행'], ['445.1', '별의 일생']];
export const FLAMES = [['Li', 0xff2a20, '빨간색', '리튬'], ['Na', 0xffd020, '노란색', '나트륨'], ['K', 0x9a50ff, '보라색', '칼륨'], ['Ca', 0xff7a20, '주황색', '칼슘'], ['Cu', 0x20d0b0, '청록색', '구리']];
export const PLANTS = [['사이언스 카페 화분', 46.4, 51.4], ['서쪽 복도 화분', 16.5, 20.0], ['미술실 앞 화분', 45.6, 18.45], ['가운데 복도 화분', 40.6, 36.05], ['동쪽 복도 화분', 70.05, 29.0]];
const SEASON = [[['사자', '목동'], ['처녀', '목동']], [['거문고', '독수리'], ['백조', '독수리']], [['페가수스', '물고기'], ['안드로메다', '물고기']], [['오리온', '토끼'], ['쌍둥이', '토끼'], ['큰개', '토끼']]];
const GOODF = [['김치볶음밥', 0xc86a30], ['소고기무국', 0x9a7a50], ['시금치나물', 0x3a6a34], ['두부조림', 0xc8a060], ['잡채', 0x8a6a3a], ['계란찜', 0xe0c050]];
const BADF = [['비빔막국수', 0x8a4a30, '3·5·6'], ['도토리묵사발', 0x6a5a48, '3·5·6'], ['해물완자전', 0xc89a50, '5·6·9'], ['짬뽕국', 0xb04020, '5·6·9'], ['동그랑땡', 0xa87840, '5·6·9'], ['메밀전병', 0x7a6a5a, '3·6']];
const GNUM = ['5·6', '16', '5', '5·6·13', '5·16', '1'];

export function roll(seed) {
  const r = rngOf(seed || 1), int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = (a) => a[int(0, a.length - 1)];
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (a, n) => shuf(a).slice(0, n), p2 = (n) => String(n).padStart(2, '0');
  K.seed = seed || 0;

  /* 1막 */
  // 하람이 1학년이던 해의 1-3 자리표: 줄 0~2(앞에서부터), 칸 0~5(창가부터). 하람은 창가, 윤재는 바로 옆
  { const row = int(0, 2), others = [0, 1, 2].filter(q => q !== row), a = others[int(0, 1)], b = 3 - row - a; K.seat = [row, 0]; K.gone = [[row, 0], [row, 1], [a, 0], [b, int(1, 2)], [b, int(3, 5)]]; }
  // 교무실 열쇠함 = 보건실 내선
  { const e = some([1, 2, 3, 4, 5, 6, 7, 8, 9], 8); K.ext = '2' + e.slice(0, 3).join(''); K.exts = [['교장실', '2' + e.slice(2, 5).join('')], ['행정실', '2' + e.slice(4, 7).join('')], ['보건실', null], ['숙직실', '2' + e.slice(5, 8).join('')], ['급식실', '2' + e[7] + e[0] + e[3]]]; }
  // 개교 30주년 기념식수를 심은 날 (개교일은 1990년 6월 30일로 고정)
  K.found = [pick([3, 4, 5, 9]), int(6, 27)]; K.prin = p2(K.found[0]) + p2(K.found[1]);

  /* 2막 */
  K.numH = int(2, 6); K.numY = int(13, 19); K.given = GIVEN.slice(0, K.numH - 1); K.idH = '203' + p2(K.numH); K.idY = '201' + p2(K.numY);
  // 쪽지가 오간 책 네 권: 순서대로, 있는 곳은 섞음 (0 학급문고, 1 도현, 2 민서, 3 서가)
  { const b = some(BOOKS, 4); K.books = b; K.where = [...shuf([0, 1, 2]), 3]; }

  /* 3막 */
  { const seq = []; for (const [n, lo] of [[2, 1], [3, 1], [4, 1]]) { let q; do q = Array.from({ length: n }, () => int(lo, 3)); while (q.every(v => v === q[0])); seq.push(q); } K.knock = seq; }
  // 문 번호: 누르는 소리는 숫자가 클수록 높다. 네 숫자가 다 다르고 한 칸 이상 떨어지게
  { let d; do d = some([1, 2, 3, 4, 5, 6, 7, 8, 9], 4); while (d.slice().sort().some((v, i, a) => i && v - a[i - 1] < 2)); K.gr = d; K.grade = d.join(''); }
  // 지진계: 답은 늘 천문대 난간 바로 밑 (8, 6)
  { const Q = [[[5, 2, 5], [4, 3, 5]], [[8, 2, 4], [8, 3, 3]], [[3, 6, 5], [4, 6, 4], [5, 6, 3], [2, 6, 6]]], ok = (st) => { let n = 0; for (let x = 0; x <= 10; x++) for (let y = 0; y <= 8; y++) if (st.every(s => Math.abs(Math.hypot(x - s[0], y - s[1]) - s[2]) < .35)) n++; return n === 1; }; let st, g = 0; do st = Q.map(q => pick(q)); while (!ok(st) && g++ < 40); K.quake = shuf(st).map(s => [...s, int(2, 5) / 10]); K.epi = [8, 6]; }

  /* 4막 */
  K.plant = int(0, PLANTS.length - 1);
  { const C = []; for (const n of [2, 3]) for (const dir of [1, -1]) for (const fuzz of [0, 1]) C.push({ n, dir, fuzz, ring: 0 }); C.forEach(q => { q.ring = r() < .3 ? 1 : 0; }); K.fib = some(C, 5); K.fibA = int(0, 4); }
  { let v; do v = shuf([0, 1, 2, 3, 4, 5, 6, 7, 8]); while (v.filter((q, i) => q === i).length > 1); K.jig = v; }
  // 피아노: 낮은 도가 꼭 한 번은 나오고, 같은 음이 이어지지 않게
  { const S = [1, 2, 3, 5, 6, 8]; K.tune = []; while (K.tune.length < 7) { const v = pick(S); if (v !== K.tune.at(-1)) K.tune.push(v); } if (!K.tune.includes(1)) K.tune[5] = 1; }

  /* 5막 */
  K.wave = [int(2, 4), int(3, 5), int(4, 7), int(2, 5)];
  K.season = SEASON.map(o => pick(o)); K.club = K.season.map(q => q[0]);
  // 배전반: 꼭 필요한 셋을 올리면 복도등을 올릴 자리가 안 남는다
  { const lim = 80, a = int(24, 30), b = int(10, 14), c = int(20, 26), rest = lim - a - b - c; K.limit = lim; K.amps = shuf([['암실', a], ['환기팬', b], ['기계실 펌프', c], ['지하 복도등', rest + int(3, 9)], ['보일러실', rest + int(5, 14)], ['표본실 냉장고', rest + int(8, 16)], ['동물 사육실', rest - int(1, 4)]]); }
  K.hyp = some(FLAMES.filter(q => q[0] !== 'Na'), 3); K.hypA = int(0, 3); K.hyp.splice(K.hypA, 0, FLAMES[1]);
  K.ph = shuf([['23:38', int(5, 9)], ['23:39', int(3, 8)], ['23:40', int(4, 7)], ['23:41', int(2, 5)]]);

  /* 6막 */
  { const gi = some([0, 1, 2, 3, 4, 5], 4), bi = some([0, 1, 2, 3, 4, 5], 4); const h = (c) => '#' + c.toString(16).padStart(6, '0'); K.dish = shuf([...gi.map(i => ({ n: GOODF[i][0], c: h(GOODF[i][1]), k: GNUM[i] })), ...bi.map(i => ({ n: BADF[i][0], c: h(BADF[i][1]), k: BADF[i][2], bad: 1 }))]); }
  // 조명 큐: 여섯 채널 중 이름표 둘이 떨어져 있다
  { const ch = shuf(['앞', '뒤', '핀', '객석', '막', '스크린']), off = some([0, 1, 2, 3, 4, 5], 2); K.ch = ch.map((c, i) => [c, off.includes(i) ? null : c]); K.cues = [['객석', pick(['앞', '막'])], ['스크린', pick(['뒤', '막'])], ['핀', pick(['뒤', '막'])], [pick(['뒤', '막'])]]; }

  /* 7막 */
  K.heat = shuf([0, 1, 2]); K.heatT = [17, 17, 17].map((h, i) => `${h}:${p2(5 + i * 14 + int(0, 6))}`);
  K.login = p2(K.numH) + '0817';
  K.sus = [['서윤재', [2, 1, 1, 0, 0]], ['이도현', [int(0, 1), 1, 0, int(0, 1), 1]], ['최민서', [1, 0, int(0, 1), 1, int(0, 1)]], ['박지우', [2, 0, 0, 0, int(0, 1)]]];
  return K;
}
roll(1);
