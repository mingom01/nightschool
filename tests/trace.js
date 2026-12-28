// 겹친 면을 만든 코드 줄 찾기. level.js 의 Batch.quad 와 Object3D.add 에서 window.__Q, window.__M 에 호출 위치를 잠깐 기록해 두고 쓴다 (평소에는 꺼져 있음)
import * as THREE from '../lib/three.module.min.js';
const src = (st) => st.split('\n').slice(1).map(l => (l.match(/js\/([\w/]+\.js)[^:]*:(\d+)/) || [])).filter(m => m[1] && !/^level|three/.test(m[1])).slice(0, 3).map(m => m[1] + ':' + m[2]).join('<');
export function who(h, tol = .003) {
  const P = h.P, n = h.n, out = new Set(), near = (pts) => { for (let i = 0; i < 3; i++) { if (Math.abs(n[i]) > .9) continue; const v = pts.map(p => p[i]); if (P[i] < Math.min(...v) - .02 || P[i] > Math.max(...v) + .02) return false; } return pts.every(p => Math.abs((p[0] - P[0]) * n[0] + (p[1] - P[1]) * n[1] + (p[2] - P[2]) * n[2]) < tol); };
  for (const [k, a, b, c, d, m, st] of window.__Q) if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > .99 && near([a, b, c, d])) out.add(k + ' ' + src(st));
  const v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const [c, p, st] of window.__M) { const g = c.geometry, q = g?.attributes?.position; if (!q || q.count > 400) continue; p.updateWorldMatrix(true, false); c.updateMatrix(); M.multiplyMatrices(p.matrixWorld, c.matrix); const ix = g.index, N = ix ? ix.count : q.count; let ok = false; for (let i = 0; i < N && !ok; i += 6) { const t = []; for (let j = 0; j < 6 && i + j < N; j++) t.push(v.fromBufferAttribute(q, ix ? ix.getX(i + j) : i + j).applyMatrix4(M).toArray()); ok = near(t); } if (ok) out.add('mesh ' + src(st)); }
  return [...out].join('  +  ');
}
export function table(R, max = 60) { const G = new Map(); for (const h of R) { const w = who(h), e = G.get(w); if (e) { e.n++; e.s += h.s; } else G.set(w, { n: 1, s: h.s, h }); } return [...G].sort((a, b) => b[1].s - a[1].s).slice(0, max).map(([w, e]) => `${e.s.toFixed(2)} x${e.n} ${e.h.A}|${e.h.B} @${e.h.P.map(q => q.toFixed(2)).join(' ')} n${e.h.n.map(q => q.toFixed(0)).join('')} :: ${w}`); }
