// 가구 사이 틈이 사람 폭(56cm)보다 좁은 곳 찾기: 막힌 것처럼 보이지 않는데 못 지나가는 자리
import { colliders, rooms, roomOf, FH } from '/js/level.js';
export function gaps(min = .22, need = .6) {
  const out = {}; const L = Array.isArray(colliders[0]) ? colliders.flatMap((q, f) => q.map(c => ({ ...c, f }))) : colliders;
  const g = (c) => [c.x0, c.z0, c.x1, c.z1];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    if (L[i].f !== L[j].f) continue; const [a, b, c, d] = g(L[i]), [e, f, h, k] = g(L[j]); const gx = Math.max(e - c, a - h), gz = Math.max(f - d, b - k);
    const ox = Math.min(c, h) - Math.max(a, e), oz = Math.min(d, k) - Math.max(b, f); let gap = null; if (gx > min && gx < need && oz > .2) gap = gx; if (gz > min && gz < need && ox > .2) gap = gz; if (gap === null) continue;
    const r = roomOf((Math.max(a, e) + Math.min(c, h)) / 2, (Math.max(b, f) + Math.min(d, k)) / 2, L[i].f * FH + .2); const n = (r ? r.name : '-') + L[i].f; (out[n] ||= []).push(gap.toFixed(2));
  }
  return Object.entries(out).map(([k, v]) => k + ' x' + v.length + ' ' + [...new Set(v)].slice(0, 4).join('/'));
}
