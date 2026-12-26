// 2장 렉 재기: import('/tests/perf.js').then(m => m.go())  자리마다 CPU ms / 전체 ms / 그리기 횟수
import * as VW from './view.js';
export const AT = [['뒤뜰', 45, 3.2, 4, 0], ['뒤뜰에서 건물', 60, 3.2, 3, 180], ['뒤뜰 서쪽', 12, 3.2, 28, 230], ['중정', 30, 0, 52, 90], ['중정 남쪽', 60, 0, 48, 180], ['옥상 남쪽', 60, 9.6, 70, 180], ['옥상 북쪽', 60, 9.6, 66, 0], ['옥상 서쪽', 72, 9.6, 62, 90], ['카페', 43, 3.2, 48.5, 90], ['카페 북쪽', 43, 3.2, 51, 0], ['2층 복도', 50, 3.2, 61.5, 90], ['교실', 64, 3.2, 66, 180], ['실험동 복도', 40, 3.2, 35, 90]];
export async function go(n = 25) {
  const N = await VW.boot(), W = await import('./ch2_walk.js'), out = {}; N.G.paused = true;
  for (const [nm, x, y, z, a] of AT) { N.G.state = 'play'; for (let k = 0; k < 4; k++) { N.tp(x, y, z, a * Math.PI / 180); N.P.pitch = 0; N.step(2, .1); } out[nm] = W.perf('', n).trim(); } return out;
}
// 지금 자리에서 화면에 들어오는 그리기 묶음을 종류별로
export async function what(x, y, z, a, top = 25) {
  const N = await VW.boot(), T3 = await import('/lib/three.module.min.js'); N.G.state = 'play'; for (let k = 0; k < 4; k++) { N.tp(x, y, z, a * Math.PI / 180); N.P.pitch = 0; N.step(2, .1); }
  const fr = new T3.Frustum().setFromProjectionMatrix(new T3.Matrix4().multiplyMatrices(N.camera.projectionMatrix, N.camera.matrixWorldInverse)), M = N.scene.userData.mats, nm = new Map(Object.entries(M).map(([k, m]) => [m, k])), c = {}, one = {}; let sh = 0;
  const add = (o, t) => { if (!o.visible) return; if (o.isMesh || o.isPoints || o.isSprite) if (!o.frustumCulled || fr.intersectsObject(o)) { const m = [].concat(o.material), k = (t.isGroup ? 'G' + t.children.length + ' ' : o.matrixAutoUpdate ? 'S ' : 'B ') + (nm.get(m.at(-1)) || m.at(-1).type + (m.at(-1).vertexColors ? 'flat' : '')) + (t.userData.inside ? ' in' : ''); c[k] = (c[k] || 0) + m.length; if (o.castShadow) sh++; } for (const q of o.children) add(q, t); };
  for (const o of N.scene.children) add(o, o); return { tot: Object.values(c).reduce((a, b) => a + b, 0), sh, c: Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, top).map(q => q.join(': ')) };
}
// 안 보이는 것 숨기기를 껐을 때와 켰을 때 화면이 다른 자리 찾기 (다른 픽셀 %). spots: [[이름,x,y,z,yaw도],…]
export async function diff(spots) {
  const N = await VW.boot(), gl = N.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4), out = []; N.cullInfo.test = true; N.G.paused = true;
  const sh = (off, b) => { N.cullInfo.off = off; N.step(1, 0); N.step(1, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); };
  for (const [nm, x, y, z, a] of spots) { N.G.state = 'play'; N.tp(x, y, z, a * Math.PI / 180); N.P.pitch = 0; N.step(3, .05); sh(true, A); sh(false, B); let d = 0; for (let q = 0; q < A.length; q += 16) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) > 24) d++; const p = d / (A.length / 16) * 100; if (p > .25) out.push([nm, x, z, a, +p.toFixed(2)]); }
  N.cullInfo.test = false; N.cullInfo.off = false; return out;
}
// 1장·3장: 그 장의 화면에서 [[이름,x,y,z,yaw도],…]. 뒷부분은 화면에 잡힌 묶음 수
export async function any(spots, n = 20) {
  const SB = await import('./sandbox.js'); await SB.ready(); const N = window.__ns; if (!window.VB) { window.VB = 1; document.getElementById('bNew').click(); await new Promise(r => setTimeout(r, 700)); N.G.paused = true; for (let i = 0; i < 500 && N.G.state !== 'play'; i++) N.step(1, .05); } N.G.paused = true;
  const gl = N.renderer.getContext(), px = new Uint8Array(4), rd = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), inf = N.renderer.info, out = { state: N.G.state };
  for (const [nm, x, y, z, a] of spots) { N.G.state = 'play'; N.P.pos.set(x, y, z); N.P.yaw = a * Math.PI / 180; N.P.pitch = 0; N.step(8, .05); rd(); inf.autoReset = false; inf.reset(); const t = performance.now(); for (let i = 0; i < n; i++) N.step(1, .001); rd(); out[nm] = [((performance.now() - t) / n).toFixed(1) + 'ms', inf.render.calls / n | 0, inf.render.triangles / n | 0].join(' '); inf.autoReset = true; }
  return out;
}
export const MOTEL = [['마당→모텔', 38, 6.4, 4.6, 180], ['마당 서쪽', 6, 6.4, 23, 270], ['뒷마당', 38, 6.4, 41, 0], ['동쪽', 70, 6.4, 12, 135], ['1층 복도', 38, 6.4, 23.5, 90], ['로비', 38, 6.4, 18, 0], ['3층 복도', 38, 12.8, 23.5, 270], ['지하', 38, 0, 23.5, 90]];
// 걸어가며 가장 오래 걸린 프레임: path [[x,y,z],…]
export async function walk(path, sp = 4) {
  const N = await VW.boot(), gl = N.renderer.getContext(), px = new Uint8Array(4), T = []; N.G.paused = true;
  for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, L / sp * 30 | 0), yaw = Math.atan2(a[0] - b[0], a[2] - b[2]); for (let k = 0; k < n; k++) { const t = k / n; N.G.state = 'play'; N.P.pos.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); N.P.yaw = yaw; N.P.pitch = 0; const s = performance.now(); N.step(1, 1 / 30); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push([+(performance.now() - s).toFixed(1), +N.P.pos.x.toFixed(0), +N.P.pos.z.toFixed(0)]); } }
  const s = T.map(t => t[0]).sort((a, b) => a - b); return { n: s.length, mid: s[s.length >> 1], p95: s[s.length * .95 | 0], worst: T.slice().sort((a, b) => b[0] - a[0]).slice(0, 6).map(t => t.join(' ')) };
}
