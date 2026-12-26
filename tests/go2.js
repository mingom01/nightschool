// 2장 자동 점검 시작: 저장소 격리 + 클릭 + 공용 함수
import * as SB from './sandbox.js'; import * as SH from './sheet.js';
export async function go() { await SB.ready(); window.SH = SH; window.FX = await import('/js/science/fx.js'); window.WD = await import('/js/science/world.js'); window.ST = await import('/js/science/story.js'); document.getElementById('bNew').click(); await new Promise(r => setTimeout(r, 700)); window.__ns.G.paused = true; return window.__ns.G.state; }
// 방 안 자리에서 보기: [이름, 방, 층, a, s, 바라볼 a, 바라볼 s, 높이차]
export const rv = (n, r, f, a, s, a2, s2, p = 0) => { const F = window.WD.frameOf(r, f), q = F.pt(a, s, 0), t = F.pt(a2, s2, 0); return [n, q.x, q.y, q.z, Math.atan2(q.x - t.x, q.z - t.z), p]; };
// 방 목록을 뒤쪽 구석에서 본 모습 (이면세계)
const pick = (r, f) => { const F = window.WD.frameOf(r, f); return F; };
export function look(list, cols = 4, w = 302, h = 226) { return window.SH.sheet(list.map(([r, f, a, s, a2, s2, p = -.08]) => { const F = pick(r, f), A = F.A, B = F.S; return rv(r, r, f, a ?? A - .8, s ?? B * .25, a2 ?? 1, s2 ?? B * .7, p); }), cols, w, h); }
