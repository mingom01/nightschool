// 판마다 바뀌는 것: 도어락 번호와 누르는 줄 순서, 내 방 호수
export const K = {};
const ROWS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [0]], RN = ['맨 윗줄', '둘째 줄', '셋째 줄', '맨 아랫줄'];
export function roll(seed) {
  let s = (seed % 2147483646) + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r(); r();
  const o = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = r() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; }
  K.code = o.map(q => ROWS[q][r() * ROWS[q].length | 0]).join(''); K.rows = o.map(q => RN[q]);      // 네 숫자가 다 다른 줄이라 줄 순서만 알면 답은 하나
  K.no = 301 + (r() * 8 | 0); K.kwh = 290 + (r() * 60 | 0);
  return K;
}
