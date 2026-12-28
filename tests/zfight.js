// 겹쳐서 깜빡이는 면 찾기: const z = await import('/tests/zfight.js'); z.scan(__ns.scene)
// 같은 쪽을 보는 두 면이 tol(m) 안쪽으로 붙어 있고 겹친 넓이가 min 보다 크면 알려 준다
import * as THREE from '../lib/three.module.min.js';
function clip(A, B) {            // 볼록 다각형 A 를 삼각형 B 로 자른 넓이와 가운데
  let P = A; const o = Math.sign((B[1][0] - B[0][0]) * (B[2][1] - B[0][1]) - (B[1][1] - B[0][1]) * (B[2][0] - B[0][0])) || 1;
  for (let i = 0; i < 3 && P.length; i++) { const a = B[i], b = B[(i + 1) % 3], Q = [], f = (p) => o * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); for (let j = 0; j < P.length; j++) { const p = P[j], q = P[(j + 1) % P.length], u = f(p), v = f(q); if (u >= 0) Q.push(p); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } P = Q; }
  if (P.length < 3) return [0]; let s = 0, cx = 0, cy = 0; for (let i = 1; i < P.length - 1; i++) { const k = Math.abs((P[i][0] - P[0][0]) * (P[i + 1][1] - P[0][1]) - (P[i][1] - P[0][1]) * (P[i + 1][0] - P[0][0])) / 2; s += k; cx += k * (P[0][0] + P[i][0] + P[i + 1][0]) / 3; cy += k * (P[0][1] + P[i][1] + P[i + 1][1]) / 3; } return [s, cx / s, cy / s];
}
let N = 0; const nameOf = (m, names) => names?.get(m) || (m.name || '') + (m.map ? `tex${m.map.image?.width || '?'}x${m.map.image?.height || '?'}` : '#' + (m.color ? m.color.getHexString() : '?'));
export function scan(scene, { tol = .0012, min = .0015, names = null, skip = () => false, cover = true } = {}) {
  scene.updateMatrixWorld(true); const T = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), I4 = new THREE.Matrix4();
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position || o.userData.gone || skip(o)) return; const g = o.geometry, p = g.attributes.position, ix = g.index, ms = Array.isArray(o.material) ? o.material : null, cnt = ix ? ix.count : p.count, inst = o.isInstancedMesh ? o.count : 1, id = ++N;
    for (let q = 0; q < inst; q++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, I4); M.multiply(I4); }
      for (let i = 0; i < cnt; i += 3) { const m = ms ? ms[(g.groups.find(r => i >= r.start && i < r.start + r.count) || { materialIndex: 0 }).materialIndex] : o.material; if (!m || m.visible === false || (m.transparent && m.opacity === 0)) continue;
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M); e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); n.crossVectors(e1, e2); const a = n.length() / 2; if (a < min / 2) continue; n.normalize(); if (m.side === THREE.BackSide) n.negate();
        const cl = g.attributes.color && m.vertexColors ? (q => Math.round(q.getX(ix ? ix.getX(i) : i) * 99) + '.' + Math.round(q.getY(ix ? ix.getX(i) : i) * 99) + '.' + Math.round(q.getZ(ix ? ix.getX(i) : i) * 99))(g.attributes.color) : ''; const c = v.map(q => [q.x, q.y, q.z]); T.push({ cl, n: [n.x, n.y, n.z], d: n.dot(v[0]), v: c, m, o, id, i, two: m.side === THREE.DoubleSide }); if (m.side === THREE.DoubleSide) T.push({ cl, n: [-n.x, -n.y, -n.z], d: -n.dot(v[0]), v: c, m, o, id, i, two: true }); } }
  });
  // 방향·거리로 묶은 뒤 1m 칸으로 나눠 비교
  const G = new Map(); for (const t of T) { const k = t.n.map(x => Math.round(x * 100)).join(); (G.get(k) || G.set(k, []).get(k)).push(t); }
  const hit = new Map();
  for (const L of G.values()) {
    const n = L[0].n, ax = Math.abs(n[0]) > .7 ? [1, 2] : Math.abs(n[1]) > .7 ? [0, 2] : [0, 1], k3 = Math.abs(n[3 - ax[0] - ax[1]]), cells = new Map(); L.forEach((t, i) => { t.i2 = i; t.p = t.v.map(q => [q[ax[0]], q[ax[1]]]); t.b = [Math.min(...t.p.map(q => q[0])), Math.min(...t.p.map(q => q[1])), Math.max(...t.p.map(q => q[0])), Math.max(...t.p.map(q => q[1]))]; });
    // 2m 칸 + 거리 칸으로 나눠서 비교
    for (const t of L) { const q = Math.floor(t.d / tol); for (let x = Math.floor(t.b[0] / 2); x <= Math.floor(t.b[2] / 2); x++) for (let y = Math.floor(t.b[1] / 2); y <= Math.floor(t.b[3] / 2); y++) { const k = q + ',' + x + ',' + y; (cells.get(k) || cells.set(k, { q, x, y, L: [] }).get(k)).L.push(t); } }
    const pair = (a, b, cx, cy) => {
      if (a.o === b.o && a.i === b.i || Math.abs(a.d - b.d) > tol || a.b[2] <= b.b[0] || b.b[2] <= a.b[0] || a.b[3] <= b.b[1] || b.b[3] <= a.b[1]) return; if (Math.floor(Math.max(a.b[0], b.b[0]) / 2) !== cx || Math.floor(Math.max(a.b[1], b.b[1]) / 2) !== cy) return;
      if (a.m.transparent && !a.m.depthWrite && b.m.transparent && !b.m.depthWrite) return;
      if (!a.m.map && !b.m.map && a.cl === b.cl && a.m.type === b.m.type && a.m.color?.getHex() === b.m.color?.getHex() && a.m.emissive?.getHex() === b.m.emissive?.getHex()) return;      // 색이 똑같으면 안 보인다
      const [s, x, y] = clip(a.p, b.p); if (s / k3 < min) return; const P = [0, 0, 0]; P[ax[0]] = x; P[ax[1]] = y; const z = 3 - ax[0] - ax[1]; P[z] = (a.d - n[ax[0]] * x - n[ax[1]] * y) / n[z];
      const A = nameOf(a.m, names) + (a.cl && ' ' + a.cl), B = nameOf(b.m, names) + (b.cl && ' ' + b.cl), key = [A, B].sort().join(' | ') + '@' + P.map(q => Math.round(q / 1.5)).join() + '/' + n.map(q => q.toFixed(1)).join(), gap = Math.abs(b.d - a.d), h = hit.get(key); if (h) { h.s += s / k3; h.gap = Math.min(h.gap, gap); } else hit.set(key, { A, B, P, n, s: s / k3, gap, a, b, po: !!a.m.polygonOffset !== !!b.m.polygonOffset, same: a.m === b.m });
    };
    for (const c of cells.values()) { const U = c.L; for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) pair(U[i], U[j], c.x, c.y); const d = cells.get((c.q + 1) + ',' + c.x + ',' + c.y); if (d) for (const a of U) for (const b of d.L) pair(a, b, c.x, c.y); }
  }
  let R = [...hit.values()];
  if (cover) {      // 앞이 다른 면으로 막혀 있거나 물건 속에 들어가 있으면 안 보인다
    const solid = (t) => !t.m.transparent, col = new Map(), key = (n) => n.map(x => Math.round(x * 100) + 0).join(), cols = (n) => { const k = key(n); if (col.has(k)) return col.get(k); const c = new Map(), L = G.get(k) || [], ax = Math.abs(n[0]) > .7 ? [1, 2] : Math.abs(n[1]) > .7 ? [0, 2] : [0, 1]; for (const t of L) { if (!solid(t)) continue; const p = t.v.map(q => [q[ax[0]], q[ax[1]]]), b = [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]; const e = { t, p, b }; for (let x = Math.floor(b[0]); x <= Math.floor(b[2]); x++) for (let y = Math.floor(b[1]); y <= Math.floor(b[3]); y++) { const q = x + ',' + y; (c.get(q) || c.set(q, []).get(q)).push(e); } } col.set(k, c); return c; };
    const inT = (p, x, y) => { let s = 0; for (let i = 0; i < 3; i++) { const a = p[i], b = p[(i + 1) % 3], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
    const near = (n, h, sg) => { const ax = Math.abs(n[0]) > .7 ? [1, 2] : Math.abs(n[1]) > .7 ? [0, 2] : [0, 1], x = h.P[ax[0]], y = h.P[ax[1]], d0 = h.P[0] * n[0] + h.P[1] * n[1] + h.P[2] * n[2]; let m = 9; for (const e of cols(n).get(Math.floor(x) + ',' + Math.floor(y)) || []) { const d = (e.t.d - d0) * sg; if (d > .002 && d < m && inT(e.p, x, y)) m = d; } return m; };
    R = R.filter(h => { if (h.n[1] < -.9 && h.P[1] < .05) return false; const out = near(h.n, h, 1), into = near(h.n.map(q => -q), h, -1); return !(out < .11 || out < into - .001); });
  }
  return R.sort((a, b) => b.s - a.s);
}
export const fmt = (R, off = (p) => p) => R.map(h => `${h.s.toFixed(3)}㎡ ${(h.gap * 1000).toFixed(2)}mm ${h.A} | ${h.B}${h.po ? ' (밀림)' : ''}${h.same ? ' (같은 재질)' : ''} @${off(h.P).map(q => typeof q === 'number' ? q.toFixed(2) : q).join(' ')} n${h.n.map(q => q.toFixed(0)).join('')}`);
