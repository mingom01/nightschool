// 2장 과학고 맵 크기: 층 번호 0~3 (학습동 1~3층·옥상 / 실험동 지하·1·2층)
// 실험동은 언덕 위라 실험동 1층 = 학습동 2층 높이
// level.js 보다 먼저 실행돼야 하므로 main.js 의 첫 import 로 둠
globalThis.NS_LEVEL = { nf: 4, w: 96, h: 75, extWin: true };
// 배치도 좌표 → 실제 좌표. 복도 한가운데 선에 폭을 끼워 넣어서 건물 전체를 층끼리 어긋나지 않게 넓힘
// [자리, 늘리는 폭]  x: 서쪽 날개 / 학습동 서쪽 / 가운데 두 줄 / 동쪽 날개,  z: 중앙 홀 / 실험동 동서 복도 / 학습동 복도
const CUT_X = [[16.25, 0.5], [18.25, 1], [38.25, 1], [43.75, 0.5], [64.75, 0.5]], CUT_Z = [[19.25, 1], [33.75, 1], [59.75, 1]];
const warp = (cuts) => (v) => cuts.reduce((s, [at, d]) => s + (v > at ? d : 0), v);
export const mx = warp(CUT_X), mz = warp(CUT_Z);
export const SCHOOL = '한별과학고등학교';
export const LAB_Z = mz(43);                 // 이보다 북쪽(z 작음)은 실험동 쪽
// 안내도 탭: 지하는 1층과 따로 (가 본 뒤에 생김)
export const VIEWS = [
  { f: 0, part: 'B', tab: '실험동 지하', title: '실험동 지하' },
  { f: 0, part: 'H', tab: '학습동 1층', title: '학습동 1층 · 중정' },
  { f: 1, tab: '학2F·실1F', title: '학습동 2층 · 실험동 1층 · 사이언스 카페 · 급식실' },
  { f: 2, tab: '학3F·실2F', title: '학습동 3층 · 실험동 2층 · 사이언스 카페 2층 · 강당' },
  { f: 3, tab: '옥상', title: '학습동 옥상 · 천문대' },
];
export const viewOf = (f, z) => f === 0 ? (z < LAB_Z ? 0 : 1) : f + 1;
const box = (x, z, x0, x1, z0, z1) => x > mx(x0) && x < mx(x1) && z >= mz(z0) && z < mz(z1);
export function floorName(f, x, z) {
  if (f === 3) return '학습동 옥상';
  if (f > 0 && (box(x, z, 36.5, 44.5, 42.5, 50.5) || box(x, z, 38.5, 42.5, 50.5, 57.5))) return f === 1 ? '사이언스 카페 (실험동 1층 ↔ 학습동 2층)' : '사이언스 카페 2층 (실험동 2층 ↔ 학습동 3층)';
  if (f > 0 && box(x, z, 74, 90, 12, 36)) return f === 1 ? '별관 1층 · 급식실' : '별관 2층 · 강당';
  if (z < LAB_Z) return ['실험동 지하', '실험동 1층', '실험동 2층', '옥상'][f];
  return ['학습동 1층', '학습동 2층', '학습동 3층', '학습동 옥상'][f];
}
// 원형 돔 북쪽 문 앞 관측 데크의 난간 보수 중인 자리 (옥상 바닥 높이 9.6)
export const EDGE = { x: 79, z: 57.4, y: 9.6 };
