// 장 목록. 새 장은 여기 한 줄만 더하면 처음 화면 목록에 나온다.
// n 번호 / file 페이지 / key 저장 이름 / at(flags) → 지금 단계 이름
export const CHAPTERS = [
  { n: 1, name: '야간자율학습', file: 'index.html', key: 'nightschool_save_v2', at: (f) => ['', '빈 교실', '시청각실의 열쇠', '약품장', '푸른 발자국', '13번 사물함', '전기가 들어오면', '기억 조각', '옥상'][f.chapter || 1] },
  { n: 2, name: '별이 지는 학교', file: 'science.html', key: 'nightschool_ch2', at: (f) => f.actName || '별이 지는 학교' },
  { n: 3, name: '해오름 모텔', file: 'motel.html', key: 'nightschool_ch3b', at: (f) => ({ search: '도윤이를 찾아서', together: '504호', finale: '탈출' })[f.phase] || '도착' },
  { n: 4, name: '막차', file: 'subway.html', key: 'nightschool_ch4', at: (f) => f.actName || '없는역' },
  { n: 5, name: '싼 방', file: 'room.html', key: 'nightschool_ch5', at: (f) => f.at || '새벽 3시' },
];
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
export function progress(c) {
  let sv = null; try { sv = JSON.parse(get(c.key) || 'null'); } catch (e) { }
  if (!sv || !sv.flags) return null;
  return { name: c.at(sv.flags), goal: sv.goal || '', when: sv.savedAt ? ago(sv.savedAt) : '' };
}
function ago(t) {
  const d = new Date(t), n = new Date(), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((day(n) - day(d)) / 864e5), hm = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return k <= 0 ? `오늘 ${hm}` : k === 1 ? `어제 ${hm}` : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
export const isDone = (c) => (get('nightschool_done') || '').split(',').includes(String(c.n));
export function markDone(n) { const s = new Set((get('nightschool_done') || '').split(',').filter(Boolean)); s.add(String(n)); set('nightschool_done', [...s].join(',')); }
// 저장할 때 같이 넣는 것: 처음 화면에 보여 줄 할 일과 시각
export const stamp = (goal) => ({ goal: String(goal || '').replace(/^\d막 · /, ''), savedAt: Date.now() });
