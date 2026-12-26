// 안 보이는 것은 그리지 않기: 안개 너머, 그리고 위아래 층의 방 안 물건
import * as THREE from '../../lib/three.module.min.js';
import { grid, roomAt, rooms, stairs, idx, W, H, C, FH, NF, WALL, WIN, AIR, STAIR } from '../level.js';

const list = [], v = new THREE.Vector3(), box = new THREE.Box3(), sph = new THREE.Sphere();
const kind = (f, x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C); if (i < 0 || j < 0 || i >= W || j >= H) return 2; if (grid[f][idx(i, j)] === AIR) return 2; const r = roomAt[f][idx(i, j)]; return r < 0 ? 0 : rooms[r].outdoor || rooms[r].noCeil || /카페|다리/.test(rooms[r].name) ? 2 : 1; };   // 0 벽 1 방 안 2 바깥
export function addCull(o) {
  o.updateMatrixWorld(true); const u = o.userData, e = { o, f: u.floor, x: 0, y: 0, z: 0, r: 0, inside: !!u.inside, far: false };
  box.setFromObject(o); if (!box.isEmpty()) { box.getBoundingSphere(sph); e.x = sph.center.x; e.y = sph.center.y; e.z = sph.center.z; e.r = sph.radius + (o.isGroup ? 1.2 : 0.1); }
  let bright = false; o.traverse(q => { if (q.material) for (const m of [].concat(q.material)) if (m.fog === false) bright = true; });
  e.far = u.floor === 99 || bright && !u.inside || box.isEmpty() || e.r > 30;
  if (u.inside === undefined && !e.far && u.floor < NF && e.r < 6 && e.y < NF * FH - .05) { const c0 = kind(u.floor, e.x, e.z);
    if (c0) e.inside = c0 === 1; else if (o.isMesh && o.geometry.type === 'PlaneGeometry') { const n = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld); e.inside = kind(u.floor, e.x + n.x * .35, e.z + n.z * .35) === 1; }      // 벽에 붙은 판은 보는 쪽 방 기준
    else { const k = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].map(([a, b]) => kind(u.floor, e.x + a, e.z + b)); e.inside = k.includes(1) && !k.includes(2); } }
  { const i = Math.floor(e.x / C), j = Math.floor(e.z / C), r = u.floor < NF && i >= 0 && j >= 0 && i < W && j < H ? roomAt[u.floor][idx(i, j)] : -1; e.win = r >= 0 && /토론학습실/.test(rooms[r].name); }      // 들어오는 창문이 열려 있어 밖에서 안이 보이는 방
  e.cast = []; o.traverse(q => { if (q.castShadow) e.cast.push(q); }); e.sh = true;
  list.push(e);
}
// 지금 자리에서 위아래 층이 보일 수 있는지: 벽을 넘지 않고 닿는 곳에 계단이나 뚫린 천장이 있는지
const seen = new Uint8Array(W * H), Q = new Int32Array(W * H); let lastCell = -1, lastOpen = true, holes = [];   // holes: 닿는 계단 자리 (그 둘레만 위아래 층을 그림)
const hole = (x, z) => { if (!holes.some(h => Math.abs(h[0] - x) + Math.abs(h[1] - z) < 2.5)) holes.push([x, z]); };
function vertical(f, x, z) {
  const ci = Math.floor(x / C), cj = Math.floor(z / C), id = f * W * H + cj * W + ci; if (id === lastCell) return lastOpen; lastCell = id; lastOpen = true; holes = [];
  if (ci < 0 || cj < 0 || ci >= W || cj >= H || kind(f, x, z) === 2) return true;
  seen.fill(0); let h = 0, t = 0; Q[t++] = cj * W + ci; seen[cj * W + ci] = 1; const R2 = (16 / C) ** 2;
  while (h < t) {
    const q = Q[h++], i = q % W, j = q / W | 0, g = grid[f][q]; if (g === STAIR || g === AIR) { hole(i * C, j * C); if (g === AIR) continue; }
    const r = roomAt[f][q]; if (r >= 0 && (rooms[r].noCeil || /카페|다리/.test(rooms[r].name))) { hole(i * C, j * C); continue; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x2 = i + a, y2 = j + b; if (x2 < 0 || y2 < 0 || x2 >= W || y2 >= H || (x2 - ci) ** 2 + (y2 - cj) ** 2 > R2) continue; const k = y2 * W + x2; if (seen[k] || grid[f][k] === WALL || grid[f][k] === WIN) continue; seen[k] = 1; Q[t++] = k; }
  }
  return lastOpen = false;
}
let timer = 0, key = '';
export function cull(cam, f, all, density, dt, still) {
  const k = f + '|' + all + '|' + density.toFixed(3); timer -= dt; if (timer > 0 && k === key && !still && !cullInfo.test) return; timer = 0.12; key = k;
  cam.getWorldPosition(v); const D = Math.min(90, 2.5 / Math.max(0.01, density)) + 1.5;
  // 바깥에서는 외벽에 가리는 방 안 물건을 그리지 않는다. 같은 층은 유리문·열린 창으로 보이는 거리까지, 다른 층은 계단 문 앞만
  const ci = Math.floor(v.x / C), cj = Math.floor(v.z / C), rid = ci >= 0 && cj >= 0 && ci < W && cj < H && f >= 0 && f < NF ? roomAt[f][idx(ci, cj)] : -1, rm = rid >= 0 ? rooms[rid] : null, here = kind(f, v.x, v.z), outer = here === 2, cafe = outer && rm && /카페/.test(rm.name), near = cafe ? 26 : 12, up = !outer && (all || vertical(f, v.x, v.z));
  for (const e of list) {
    const o = e.o; if (o.userData.gone) { o.visible = false; continue; } if (e.f === 99) { o.visible = true; continue; }
    const df = Math.abs(e.f - f); let on = all || df <= 1; if (cullInfo.off) { o.visible = on; continue; } if (on && df && !up && !outer && e.inside) on = holes.some(h => Math.hypot(h[0] - e.x, h[1] - e.z) < e.r + 5 && Math.hypot(h[0] - v.x, h[1] - v.z) < 16);
    if (on && outer && e.inside && !e.far && !(e.win && !df)) { const h = Math.hypot(e.x - v.x, e.z - v.z) - e.r; if (h > (df ? 7 : near)) on = false; }
    if (on && !e.far && !(all && !e.inside && e.r > 5)) { const dx = e.x - v.x, dy = e.y - v.y, dz = e.z - v.z, m = D + e.r; on = dx * dx + dy * dy + dz * dz < m * m; }
    o.visible = on;
    // 멀리 있는 것은 손전등 그림자를 만들지 않음
    if (on && e.cast.length) { const s = Math.hypot(e.x - v.x, e.y - v.y, e.z - v.z) - e.r < 13; if (s !== e.sh) { e.sh = s; for (const q of e.cast) q.castShadow = s; } }
  }
}
export const cullInfo = () => ({ n: list.length, on: list.filter(e => e.o.visible).length, open: lastOpen }); cullInfo.off = false; cullInfo.list = list;
