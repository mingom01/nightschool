// 맵 점검용: 불을 환하게 켜고 방마다 네 귀퉁이에서 찍기
import * as THREE from '/lib/three.module.min.js';
import * as SH from './sheet.js';
let hemi = null;
export function lit(on = true) { const N = window.__ns, s = N.scene; if (!hemi) { hemi = new THREE.HemisphereLight(0xffffff, 0xb0a898, 2.6); hemi.userData.dynamic = true; s.add(hemi); } hemi.visible = on; }
export function room(list, cols = 4, w = 255, h = 191, p = -.16) {
  const N = window.__ns, W = window.WD, shots = [];
  for (const [r, f, cs = '0123'] of list) { const F = W.frameOf(r, f), A = F.A, B = F.S, m = .55; for (const c of cs) { const [a, s, ta, ts] = [[m, m, A, B], [m, B - m, A, 0], [A - m, B - m, 0, 0], [A - m, m, 0, B]][+c], q = F.pt(a, s, 0), t = F.pt(ta, ts, 0); shots.push([r + ' ' + c, q.x, q.y, q.z, Math.atan2(q.x - t.x, q.z - t.z), p, dark]); } }
  return SH.sheet(shots, cols, w, h);
}
export function dark() { const N = window.__ns, s = N.scene; hemi && (hemi.visible = true); if (N.setFog) N.setFog(0x101014, .004); else if (s.fog) { if ('density' in s.fog) s.fog.density = .004; else { s.fog.near = 60; s.fog.far = 120; } } N.P.flash = false; }
export const at = (list, cols = 4, w = 255, h = 191) => SH.sheet(list.map(q => { const [n, x, y, z, tx, tz, p = -.1] = q; return [n, x, y, z, Math.atan2(x - tx, z - tz), p, dark]; }), cols, w, h);
// 단서·물건을 가까이서 보기: 사람이 설 수 있는 가장 가까운 자리에서
export async function spots(ids, cols = 6, w = 201, h = 150) {
  const A = await import('/js/science/acts.js'), L = await import('/js/level.js'), W = await import('/tests/ch2_walk.js'), N = window.__ns; const shots = [];
  for (const id of ids) {
    const s = A.spotList.find(q => q.id === id); if (!s) { shots.push([id + ' ??', 50, 3.2, 50, 0]); continue; } const p = s.o.pos, f = Math.floor((p.y + .05) / 3.2); let best = null;
    for (let r = .7; r < 1.7 && !best; r += .15) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, q = { x: p.x + Math.sin(a) * r, y: f * 3.2, z: p.z + Math.cos(a) * r }, o = { ...q }; L.collide(q, .28, q.y + .2); if (Math.hypot(q.x - o.x, q.z - o.z) > .02) continue; if (!L.lineOfSight({ x: o.x, y: o.y + 1.6, z: o.z }, { x: p.x + (o.x - p.x) * .3, y: p.y + .25, z: p.z + (o.z - p.z) * .3 })) continue; best = o; break; }
    if (!best) { shots.push([id + ' NOPOS', p.x, f * 3.2, p.z + 1, 0, -.4, dark]); continue; }
    shots.push([id, best.x, best.y, best.z, Math.atan2(best.x - p.x, best.z - p.z), Math.atan2(p.y - best.y - 1.6, Math.hypot(best.x - p.x, best.z - p.z)), () => { dark(); if (s.mesh) s.mesh.visible = true; }]);
  }
  return SH.sheet(shots, cols, w, h);
}
// 떠 있거나 파묻힌 물건 찾기: 벽에 붙는 것은 뒤로, 나머지는 아래로 광선을 쏴서 거리 재기
export async function floaters() {
  const A = await import('/js/science/acts.js'), THREE = await import('/lib/three.module.min.js'), N = window.__ns, R = new THREE.Raycaster(), out = [], sm = new Set();
  const mine = new Set(); for (const s of A.spotList) if (s.mesh) s.mesh.traverse(o => mine.add(o)); N.scene.updateMatrixWorld(true);
  const cand = []; N.scene.traverse(o => { if (o.isMesh && !mine.has(o) && !(o.material && o.material.transparent && o.material.opacity === 0)) cand.push(o); });
  const hit = (o, d, far) => { R.set(o, d); R.far = far; for (const h of R.intersectObjects(cand, false)) { let v = h.object, ok = true; while (v) { if (!v.visible && v !== N.scene && !v.userData.floor && v.userData.floor !== 0) ok = ok && !!v.parent?.isScene; v = v.parent; } if (ok) return h; } return null; };
  for (const s of A.spotList) {
    if (!s.mesh) continue; const m = s.mesh, bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3()), k = s.o.mesh, room = s.o.room || '';
    if (k === 'wall' || k === 'poster' || k === 'clock') { const n = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion), h = hit(c.clone().addScaledVector(n, .02), n.clone().negate(), 1.5); const d = h ? h.distance - .02 : 9; if (d > .06) out.push(`${s.id}[${room}] 벽에서 ${d.toFixed(2)}`); const g = hit(c.clone().addScaledVector(n, .5), n.clone().negate(), .47); if (g) out.push(`${s.id}[${room}] 앞이 가려짐 ${(.5 - g.distance).toFixed(2)}`); }
    else { const h = hit(new THREE.Vector3(c.x, bb.min.y + .02, c.z), new THREE.Vector3(0, -1, 0), 4), d = h ? h.distance - .02 : 9; if (d > .035) { let w = 9; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = hit(c, new THREE.Vector3(x, 0, z), 1.5); if (q) w = Math.min(w, q.distance); } const sz = bb.getSize(new THREE.Vector3()); if (w > Math.min(sz.x, sz.z) / 2 + .05) out.push(`${s.id} 아래로 ${d.toFixed(2)} 옆벽 ${w.toFixed(2)} 크기 ${sz.toArray().map(v => v.toFixed(2))} y${(c.y % 3.2).toFixed(2)}`); } const g = hit(new THREE.Vector3(c.x, bb.max.y + .35, c.z), new THREE.Vector3(0, -1, 0), .33); if (g) out.push(`${s.id}[${room}] ${k} 파묻힘 ${(.35 - g.distance).toFixed(2)}`); }
  }
  return out;
}
