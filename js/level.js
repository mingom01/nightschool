// 맵 엔진: 0.5m 격자 NF개 층, 벽/바닥/천장 지오메트리, 충돌, 계단 높이, 길찾기
// 장마다 globalThis.NS_LEVEL = { nf, w, h } 로 크기를 바꿈 (기본값은 1장 학교)
import * as THREE from '../lib/three.module.min.js';

const CFG = globalThis.NS_LEVEL || {};
export const C = 0.5, W = Math.round((CFG.w ?? 61) / C), H = Math.round((CFG.h ?? 22) / C), FH = 3.2, CEIL = 3.0, NF = CFG.nf ?? 4;
// AIR: 건물 밖 허공(위층). FENCE: 철조망 (보이지만 못 지나감)
export const WALL = 0, OPEN = 1, WIN = 2, DOOR = 3, STAIR = 4, AIR = 5, FENCE = 6;

const perFloor = (mk) => Array.from({ length: NF }, mk);
export const grid = perFloor(() => new Uint8Array(W * H));
export const roomAt = perFloor(() => new Int16Array(W * H).fill(-1));
export const doorAt = perFloor(() => new Int16Array(W * H).fill(-1));
export const navBlock = perFloor(() => new Uint8Array(W * H));
export const rooms = [];
export const doors = [];
export const colliders = perFloor(() => []);
export const noDraw = perFloor(() => new Uint8Array(W * H));   // 벽 면을 직접 그리는 칸 (유리 다리 등)   // {x0,z0,x1,z1}
export const stairs = [];
export const groundMods = [];   // 비탈진 땅: (x, z, y) => 높이 또는 null

const ci = (x) => Math.round(x / C);
export const idx = (i, j) => j * W + i;
export const cellOf = (x) => Math.floor(x / C);
export const floorOfY = (y) => Math.min(NF - 1, Math.max(0, Math.floor((y + 1.65) / FH)));

function fill(f, x0, z0, x1, z1, v, room = -1) {
  for (let j = ci(z0); j < ci(z1); j++) for (let i = ci(x0); i < ci(x1); i++) {
    grid[f][idx(i, j)] = v; if (room >= 0) roomAt[f][idx(i, j)] = room;
  }
}
export function addRoom(f, name, x0, z0, x1, z1, floorTex = 'hall', wallTex = 'wall') {
  const r = { id: rooms.length, f, name, x0, z0, x1, z1, floorTex, wallTex };
  rooms.push(r); fill(f, x0, z0, x1, z1, OPEN, r.id); return r;
}
// 복도쪽 벽(z0~z1 = 10~10.5 등) 위에 미닫이 문. x0~x1 폭
export function addDoor(f, x0, z0, x1, z1, opts = {}) {
  x0 = ci(x0) * C; x1 = ci(x1) * C; z0 = ci(z0) * C; z1 = ci(z1) * C;      // 벽 칸에 딱 맞춘다 (어긋나면 문 옆이 뚫리고 문 위가 겹친다)
  const d = { id: doors.length, f, x0, z0, x1, z1, open: 0, target: 0, locked: opts.locked || null, kind: opts.kind || 'class', name: opts.name || '문', room: opts.room, cells: [] };
  for (let j = ci(z0); j < ci(z1); j++) for (let i = ci(x0); i < ci(x1); i++) {
    grid[f][idx(i, j)] = DOOR; doorAt[f][idx(i, j)] = d.id; d.cells.push(idx(i, j));
    roomAt[f][idx(i, j)] = -1;
  }
  doors.push(d); return d;
}
export function opening(f, x0, z0, x1, z1) { fill(f, x0, z0, x1, z1, OPEN); }
export function solid(f, x0, z0, x1, z1, v = WALL) { fill(f, x0, z0, x1, z1, v); }
export function setCell(f, i, j, v) { grid[f][idx(i, j)] = v; }

export function addCollider(f, x0, z0, x1, z1, nav = true) {
  colliders[f].push({ x0, z0, x1, z1 });
  if (nav) for (let j = Math.floor((z0 - 0.15) / C); j <= Math.floor((z1 + 0.15) / C); j++)
    for (let i = Math.floor((x0 - 0.15) / C); i <= Math.floor((x1 + 0.15) / C); i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const cx = (i + 0.5) * C, cz = (j + 0.5) * C;
      if (cx > x0 - 0.2 && cx < x1 + 0.2 && cz > z0 - 0.2 && cz < z1 + 0.2) navBlock[f][idx(i, j)] = 1;
    }
}

// 계단: 층마다 두 줄(A: 아래층→참, B: 참→위층) + 참이 위로 쌓임
export function addStair(xa0, xa1, xd0, xd1, xb0, xb1, zBot = 14, zLand = 18, zTop = 21.5, o = {}) {
  const f0 = o.f0 ?? 0, f1 = o.f1 ?? NF - 1, sg = zLand >= zBot ? 1 : -1;
  const zMin = Math.min(zBot, zTop), zMax = Math.max(zBot, zTop);
  const s = { xa0, xa1, xd0, xd1, xb0, xb1, zBot, zLand, zTop, f0, f1, sg, zMin, zMax, x0: Math.min(xa0, xb0), x1: Math.max(xa1, xb1) };
  const mouth = sg > 0 ? [zBot - 0.5, zBot] : [zBot, zBot + 0.5];
  for (let f = f0; f <= f1; f++) {
    fill(f, s.x0, zMin, s.x1, zMax, STAIR);
    // 계단실은 실내: 겹쳐 있던 바깥(옥상·중정) 표시를 지움 (안 지우면 외벽 타일이 붙고 천장이 뚫림)
    for (let j = ci(zMin); j < ci(zMax); j++) for (let i = ci(s.x0); i < ci(s.x1); i++) { const r = roomAt[f][idx(i, j)]; if (r >= 0 && rooms[r].outdoor) roomAt[f][idx(i, j)] = -1; }
    fill(f, xd0, Math.min(zBot, zLand), xd1, Math.max(zBot, zLand), WALL);            // 가운데 벽
    // 복도 연결: 맨 아래층은 A줄(올라감)만, 맨 위층은 B줄(도착)만, 중간층은 둘 다
    if (f < f1) opening(f, xa0, mouth[0], xa1, mouth[1]);
    if (f > f0) opening(f, xb0, mouth[0], xb1, mouth[1]);
  }
  stairs.push(s); return s;
}
function stairAt(x, z, y) {
  // 같은 자리에 겹친 계단이 없다고 보고, 층 범위 안이면 그 계단
  const f = floorOfY(y);
  for (const s of stairs) if (x >= s.x0 && x <= s.x1 && z >= s.zMin && z <= s.zMax && f >= s.f0 && f <= s.f1) return s;
  return null;
}

export function inStair(x, z, y) {
  if (y !== undefined) return stairAt(x, z, y);
  for (const s of stairs) if (x >= s.x0 && x <= s.x1 && z >= s.zMin && z <= s.zMax) return s;
  return null;
}
export function groundAt(x, z, y) {
  const s = inStair(x, z, y);
  if (s) {
    // 같은 자리에 층마다 계단이 쌓여 있으니, 지금 높이에서 가장 가까운 칸을 고름
    const L = s.zLand - s.zBot, half = FH / 2, kk = (v) => Math.min(s.f1 - 1, Math.max(s.f0, Math.round(v / FH)));
    if ((z - s.zLand) * s.sg >= 0) return kk(y - half) * FH + half;
    const t = Math.min(1, Math.max(0, (z - s.zBot) / L));
    if (x >= s.xa0 && x <= s.xa1) return kk(y - half * t) * FH + half * t;
    if (x >= s.xb0 && x <= s.xb1) return (kk(y + half * t - FH) + 1) * FH - half * t;
    return y;
  }
  for (const m of groundMods) { const h = m(x, z, y); if (h !== null) return h; }
  return floorOfY(y) * FH;
}

export function isBlocked(f, i, j) {
  if (i < 0 || j < 0 || i >= W || j >= H) return true;
  const t = grid[f][idx(i, j)];
  if (t === WALL || t === WIN || t === AIR || t === FENCE) return true;
  if (t === DOOR) { const d = doors[doorAt[f][idx(i, j)]]; return d.open < 0.8; }
  return false;
}
export function blocksSight(f, x, z) {
  const i = cellOf(x), j = cellOf(z);
  if (i < 0 || j < 0 || i >= W || j >= H) return true;
  const t = grid[f][idx(i, j)];
  if (t === WALL || t === WIN) return true;
  if (t === DOOR) return doors[doorAt[f][idx(i, j)]].open < 0.5;
  return false;
}
export function lineOfSight(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const len = Math.hypot(dx, dz, dy), n = Math.ceil(len / 0.2);
  for (let k = 1; k < n; k++) {
    const t = k / n, y = a.y + dy * t;
    if (blocksSight(floorOfY(y - 1.2), a.x + dx * t, a.z + dz * t)) return false;
  }
  return true;
}

// 원형 충돌체를 벽/문/가구에서 밀어냄
export function collide(p, r, y) {
  const f = floorOfY(y);
  for (let pass = 0; pass < 2; pass++) {
    const i0 = cellOf(p.x - r), i1 = cellOf(p.x + r), j0 = cellOf(p.z - r), j1 = cellOf(p.z + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!isBlocked(f, i, j)) continue;
      pushOut(p, r, i * C, j * C, (i + 1) * C, (j + 1) * C);
    }
    for (const c of colliders[f]) pushOut(p, r, c.x0, c.z0, c.x1, c.z1);
  }
}
function pushOut(p, r, x0, z0, x1, z1) {
  const nx = Math.max(x0, Math.min(p.x, x1)), nz = Math.max(z0, Math.min(p.z, z1));
  const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
  else { // 중심이 안에 있음: 가장 가까운 면으로
    const l = p.x - x0, rr = x1 - p.x, t = p.z - z0, b = z1 - p.z, m = Math.min(l, rr, t, b);
    if (m === l) p.x = x0 - r; else if (m === rr) p.x = x1 + r; else if (m === t) p.z = z0 - r; else p.z = z1 + r;
  }
}

export function roomOf(x, z, y) {
  const f = floorOfY(y), i = cellOf(x), j = cellOf(z);
  if (i < 0 || j < 0 || i >= W || j >= H) return null;
  if (inStair(x, z, y)) return { name: '계단', f };
  const r = roomAt[f][idx(i, j)];
  return r >= 0 ? rooms[r] : null;
}

/* ---------------- 지오메트리 배치 빌더 ---------------- */
// 밖에서 보일 수 없는 면인지 (2장): 방 안을 보거나 방 안에 있거나, 바깥과 닿지 않은 벽 속
const EXT = /^(exterior|windowExt|windowHiExt|windowLowExt|fence|rail|floorGrass|floorRoof)$/, INW = /^(winSash|winGlass|winSill)$/;
function roomKind(f, x, z) { const i = cellOf(x), j = cellOf(z); if (i < 0 || j < 0 || i >= W || j >= H || grid[f][idx(i, j)] === AIR) return 2; const r = roomAt[f][idx(i, j)]; return r < 0 ? 0 : rooms[r].outdoor || rooms[r].noCeil || /카페|다리/.test(rooms[r].name) ? 2 : 1; }   // 0 벽 속, 1 방 안, 2 바깥
function hidden(key, f, x, z, n) {
  if (EXT.test(key)) return false; const a = roomKind(f, x + (n ? n[0] * .3 : 0), z + (n ? n[2] * .3 : 0)); if (a) return a === 1; if (n && roomKind(f, x - n[0] * .3, z - n[2] * .3) === 1) return true;
  if (INW.test(key)) return true; for (const [p, q] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) if (roomKind(f, x + p, z + q) === 2) return false; return true;
}
const SPLIT = CFG.extWin || CFG.split;      // 2장·3장: 방 안과 바깥을 따로 묶음
export class Batch {
  constructor() { this.groups = {}; }
  g(key, x, y, z = 0, n = null) {
    let fl = Math.min(NF - 1, Math.max(0, Math.floor(y / FH))); if (SPLIT && n && n[1] < -0.5 && fl > 0 && y - 0.25 < fl * FH - 0.01) fl--;      // 천장은 아래층 것
    let k = key + '|' + fl + '|' + Math.floor(x / 12), inside;
    if (SPLIT) { inside = y < NF * FH - .05 && hidden(key, fl, x, z, n); k = key + '|' + fl + '|' + (inside ? Math.floor(x / 12) + '|' + Math.floor(z / 14) + 'i' : Math.floor(x / 24) + '|' + Math.floor(z / 28) + 'o'); }      // 2장은 맵이 커서 앞뒤로도 나누고, 방 안 물건인지 적어 둠 (안 보이면 안 그리려고)
    return this.groups[k] || (this.groups[k] = { p: [], n: [], u: [], mat: key, floor: fl, inside });
  }
  // 사각형: 네 꼭짓점 (반시계), 법선, uv 4개
  quad(key, a, b, c, d, n, uv, flip = false) {
    const G = this.g(key, (a[0] + c[0]) / 2, Math.min(a[1], c[1]) + 0.25, (a[2] + c[2]) / 2, n);
    for (const k of (flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])) {
      const v = [a, b, c, d][k]; G.p.push(v[0], v[1], v[2]); G.n.push(n[0], n[1], n[2]); G.u.push(uv[k][0], uv[k][1]);
    }
  }
  // 상자 (회전 rotY). uvMode: 'fit' 면마다 0..1, 숫자면 미터당 반복
  box(key, cx, cy, cz, sx, sy, sz, rotY = 0, uvMode = 'fit', faces = 63) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2, cs = Math.cos(rotY), sn = Math.sin(rotY);
    const T = (x, y, z) => [cx + x * cs + z * sn, cy + y, cz - x * sn + z * cs];
    const R = (x, y, z) => [x * cs + z * sn, y, -x * sn + z * cs];
    const uv = (w, h) => uvMode === 'fit' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [w * uvMode, 0], [w * uvMode, h * uvMode], [0, h * uvMode]];
    // +z
    if (faces & 1) this.quad(key, T(-hx, -hy, hz), T(hx, -hy, hz), T(hx, hy, hz), T(-hx, hy, hz), R(0, 0, 1), uv(sx, sy));
    if (faces & 2) this.quad(key, T(hx, -hy, -hz), T(-hx, -hy, -hz), T(-hx, hy, -hz), T(hx, hy, -hz), R(0, 0, -1), uv(sx, sy));
    if (faces & 4) this.quad(key, T(hx, -hy, hz), T(hx, -hy, -hz), T(hx, hy, -hz), T(hx, hy, hz), R(1, 0, 0), uv(sz, sy));
    if (faces & 8) this.quad(key, T(-hx, -hy, -hz), T(-hx, -hy, hz), T(-hx, hy, hz), T(-hx, hy, -hz), R(-1, 0, 0), uv(sz, sy));
    if (faces & 16) this.quad(key, T(-hx, hy, hz), T(hx, hy, hz), T(hx, hy, -hz), T(-hx, hy, -hz), R(0, 1, 0), uv(sx, sz));
    if (faces & 32) this.quad(key, T(-hx, -hy, -hz), T(hx, -hy, -hz), T(hx, -hy, hz), T(-hx, -hy, hz), R(0, -1, 0), uv(sx, sz));
  }
  build(mats, parent, shadow = true) {
    const out = []; let flat = null;
    if (SPLIT) {      // 무늬 없는 단색 재질은 꼭짓점 색으로 바꿔 한 덩어리로 (그리기 횟수 줄이기)
      const merged = {};
      for (const key in this.groups) {
        const G = this.groups[key], m = mats[G.mat] || mats.default; if (!G.p.length || !m.isMeshLambertMaterial || m.map || m.transparent || m.side !== THREE.FrontSide || m.emissive.getHex() || m.flatShading) continue;
        const k = '#flat|' + key.slice(G.mat.length), T = merged[k] || (merged[k] = { p: [], n: [], u: [], c: [], mat: '#flat', floor: G.floor, inside: G.inside });
        for (const q of ['p', 'n', 'u']) for (const v of G[q]) T[q].push(v); for (let i = 0; i < G.p.length; i += 3) T.c.push(m.color.r, m.color.g, m.color.b); delete this.groups[key];
      }
      Object.assign(this.groups, merged); flat = new THREE.MeshLambertMaterial({ vertexColors: true });
    }
    for (const key in this.groups) {
      const G = this.groups[key]; if (!G.p.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
      if (G.c) geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, G.c ? flat : mats[G.mat] || mats.default); if (G.inside !== undefined) m.userData.inside = G.inside;
      m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.floor = G.floor;
      parent.add(m); out.push(m);
    }
    this.groups = {};
    return out;
  }
}

// 움직이지 않는 자식 메시들을 재질별 한 덩어리로 (단색끼리는 꼭짓점 색으로 전부 하나)
let FLAT = null;
export function pack(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), L = [], T = new Map(); root.traverse(o => { if (o.isMesh && o !== root) L.push(o); }); if (L.length < 2) return;
  for (const o of L) {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)), n = g.attributes.position.count, ms = Array.isArray(o.material) ? o.geometry.groups.map(q => [o.material[q.materialIndex], q.start, q.count]) : [[o.material, 0, n]];
    for (const [m, st, ct] of ms) {
      const flat = m.isMeshLambertMaterial && !m.map && !m.transparent && m.side === THREE.FrontSide && !m.emissive.getHex() && !m.flatShading && !m.polygonOffset, k = flat ? '#' : m.uuid + '|' + o.renderOrder;
      let t = T.get(k); if (!t) T.set(k, t = { m: flat ? (FLAT ||= new THREE.MeshLambertMaterial({ vertexColors: true })) : m, p: [], n: [], u: [], c: flat ? [] : null, sh: false, ro: o.renderOrder });
      const e = Math.min(n, st + ct); for (const [q, at, w] of [['p', 'position', 3], ['n', 'normal', 3], ['u', 'uv', 2]]) for (let i = st * w; i < e * w; i++) t[q].push(g.attributes[at].array[i]); if (flat) for (let i = st; i < e; i++) t.c.push(m.color.r, m.color.g, m.color.b); t.sh ||= o.castShadow;
    }
  }
  root.clear();
  for (const t of T.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2)); if (t.c) g.setAttribute('color', new THREE.Float32BufferAttribute(t.c, 3)); const o = new THREE.Mesh(g, t.m); o.castShadow = t.sh; o.receiveShadow = true; o.renderOrder = t.ro; root.add(o); }
}

/* ---------------- 벽/바닥/천장 생성 ---------------- */
function stairTopBelow(f, x, z) {
  // 이 칸의 계단이 위층으로 이어지면 천장을 뚫어 둠
  for (const s of stairs) if (x >= s.x0 && x <= s.x1 && z >= s.zMin && z <= s.zMax && f >= s.f0 && f <= s.f1) return f < s.f1;
  return f < NF - 1;
}
export const inWin = new Set();      // 교실과 복도 사이 창 (층,칸x,칸z)
export function buildShell(B) {
  const open = (f, i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return false; const t = grid[f][idx(i, j)]; return t !== WALL && t !== WIN && t !== FENCE; };
  const outdoor = (f, i, j) => { const t = grid[f][idx(i, j)]; if (t === AIR) return true; const r = roomAt[f][idx(i, j)]; return r >= 0 && rooms[r].outdoor; };
  const wallish = (t) => t === WALL || t === WIN || t === FENCE;
  const roomWin = (f, i, j) => { const r = i >= 0 && j >= 0 && i < W && j < H ? roomAt[f][idx(i, j)] : -1; return r >= 0 && rooms[r].winTex ? rooms[r].winTex + 'Ext' : 'windowExt'; };
  // 그 칸에 천장이 그려지는지 (벽 밑면과 같은 높이라 겹치면 깜빡임)
  const ceilDrawn = (f, i, j) => {
    const t = grid[f][idx(i, j)]; if (t === AIR || wallish(t)) return false;
    const r = roomAt[f][idx(i, j)], rr = r >= 0 ? rooms[r] : null;
    if (rr && (rr.outdoor || rr.noCeil)) return false;
    return !(t === STAIR && stairTopBelow(f, i * C + 0.25, j * C + 0.25));
  };
  for (let f = 0; f < NF; f++) {
    const base = f * FH, yb0 = f > 0 ? base - 0.2 : base, yt = base + FH;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const t = grid[f][idx(i, j)], x0 = i * C, z0 = j * C, x1 = x0 + C, z1 = z0 + C;
      if (t === AIR) continue;
      if (t === WALL || t === WIN || t === FENCE) {
        if (noDraw[f][idx(i, j)]) continue;
        // 이웃이 열린 칸이면 그쪽으로 면 생성
        const nb = [[0, 1, 'S'], [0, -1, 'N'], [1, 0, 'E'], [-1, 0, 'W']];
        for (const [di, dj, side] of nb) {
          if (!open(f, i + di, j + dj)) continue;
          const nr = roomAt[f][idx(i + di, j + dj)];
          let key = t === WIN ? 'window' : (nr >= 0 ? rooms[nr].wallTex : 'wall');
          if (t === FENCE) { const q = i - di >= 0 && j - dj >= 0 && i - di < W && j - dj < H ? roomAt[f][idx(i - di, j - dj)] : -1; key = nr >= 0 && rooms[nr].fenceTex || q >= 0 && rooms[q].fenceTex || 'fence'; }
          else if (t === WALL && outdoor(f, i + di, j + dj)) key = 'exterior';
          if (t === WIN && nr >= 0 && rooms[nr].wallTex === 'tileWall') key = 'window';
          if (t === WIN && nr >= 0 && rooms[nr].winTex) key = rooms[nr].winTex;
          if (t === WIN && (CFG.extWin || CFG.winExt) && outdoor(f, i + di, j + dj)) key = roomWin(f, i - di, j - dj);
          if (t === WIN && inWin.has(f + ',' + i + ',' + j)) key = 'windowIn';
          // 아래층 같은 방향 벽면과 0.2m 겹치면 깜빡이므로, 아래층에 면이 있으면 바닥선부터
          const tb = f > 0 ? grid[f - 1][idx(i, j)] : -1;
          const below = f > 0 && ((wallish(tb) && !noDraw[f - 1][idx(i, j)] && open(f - 1, i + di, j + dj)) || tb === DOOR
            || (open(f - 1, i, j) && tb !== STAIR && tb !== AIR && i + di >= 0 && j + dj >= 0 && i + di < W && j + dj < H && grid[f - 1][idx(i + di, j + dj)] === STAIR && stairTopBelow(f - 1, (i + di + 0.5) * C, (j + dj + 0.5) * C)));   // 문 인방 / 계단 구멍 테두리가 덮음
          const yb = (t === FENCE || below) ? base : yb0;
          const v0 = (yb - base) / FH, v1 = 1;
          if (side === 'S') B.quad(key, [x1, yb, z1], [x0, yb, z1], [x0, yt, z1], [x1, yt, z1], [0, 0, 1], [[x1, v0], [x0, v0], [x0, v1], [x1, v1]].map(([u, v]) => [-u, v]), true);
          if (side === 'N') B.quad(key, [x0, yb, z0], [x1, yb, z0], [x1, yt, z0], [x0, yt, z0], [0, 0, -1], [[x0, v0], [x1, v0], [x1, v1], [x0, v1]], true);
          if (side === 'E') B.quad(key, [x1, yb, z0], [x1, yb, z1], [x1, yt, z1], [x1, yt, z0], [1, 0, 0], [[z0, v0], [z1, v0], [z1, v1], [z0, v1]], true);
          if (side === 'W') B.quad(key, [x0, yb, z1], [x0, yb, z0], [x0, yt, z0], [x0, yt, z1], [-1, 0, 0], [[-z1, v0], [-z0, v0], [-z0, v1], [-z1, v1]], true);
        }
        // 아래층이 뚫려 있으면 밑면
        if (f > 0 && t !== FENCE && open(f - 1, i, j) && grid[f - 1][idx(i, j)] !== AIR && !ceilDrawn(f - 1, i, j)) B.quad('wall', [x0, yb0, z0], [x1, yb0, z0], [x1, yb0, z1], [x0, yb0, z1], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        continue;
      }
      if (t !== STAIR && !noDraw[f][idx(i, j)]) {
        const r = roomAt[f][idx(i, j)], ft = r >= 0 ? rooms[r].floorTex : 'hall';
        const key = { wood: 'floorWood', tile: 'floorTile', carpet: 'floorCarpet', concrete: 'floorConcrete', grass: 'floorGrass' }[ft] || (ft && ft.startsWith('x:') ? ft.slice(2) : 'floorHall');
        const s = key === 'floorTile' ? 0.25 : 0.5;
        B.quad(key, [x0, base, z1], [x1, base, z1], [x1, base, z0], [x0, base, z0], [0, 1, 0], [[x0 * s, z1 * s], [x1 * s, z1 * s], [x1 * s, z0 * s], [x0 * s, z0 * s]]);
      }
      const rr = roomAt[f][idx(i, j)] >= 0 ? rooms[roomAt[f][idx(i, j)]] : null, isOut = rr && (rr.outdoor || rr.noCeil);
      if (!(t === STAIR && stairTopBelow(f, x0 + 0.25, z0 + 0.25)) && !isOut) {
        const y = base + CEIL, s = 1 / 1.2;
        B.quad(rr && rr.ceilTex || 'ceiling', [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [[x0 * s, z0 * s], [x1 * s, z0 * s], [x1 * s, z1 * s], [x0 * s, z1 * s]]);
      }
      // 층 사이 슬래브 옆면 (천장 3.0 ~ 위층 바닥 3.2) : 계단 구멍 테두리
      if (f < NF - 1 && t !== STAIR) {
        for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const ni = i + di, nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= W || nj >= H || grid[f][idx(ni, nj)] !== STAIR || !stairTopBelow(f, (ni + 0.5) * C, (nj + 0.5) * C) || t === DOOR && !doors[doorAt[f][idx(i, j)]]?.noLintel) continue;      // 문 위는 인방이 이미 있다
          const a = base + CEIL, b = base + FH;
          if (dj === 1) B.quad('wall', [x1, a, z1], [x0, a, z1], [x0, b, z1], [x1, b, z1], [0, 0, 1], [[0, 0.9], [1, 0.9], [1, 1], [0, 1]], true);
          if (dj === -1) B.quad('wall', [x0, a, z0], [x1, a, z0], [x1, b, z0], [x0, b, z0], [0, 0, -1], [[0, 0.9], [1, 0.9], [1, 1], [0, 1]], true);
          if (di === 1) B.quad('wall', [x1, a, z0], [x1, a, z1], [x1, b, z1], [x1, b, z0], [1, 0, 0], [[0, 0.9], [1, 0.9], [1, 1], [0, 1]], true);
          if (di === -1) B.quad('wall', [x0, a, z1], [x0, a, z0], [x0, b, z0], [x0, b, z1], [-1, 0, 0], [[0, 0.9], [1, 0.9], [1, 1], [0, 1]], true);
        }
      }
    }
  }
  // 문 위 인방
  for (const d of doors) {
    if (d.noLintel) continue;
    const base = d.f * FH;
    const lintel = (key, faces) => faces && B.box(key, (d.x0 + d.x1) / 2, base + 2.15 + (FH - 2.15) / 2, (d.z0 + d.z1) / 2, d.x1 - d.x0, FH - 2.15, d.z1 - d.z0, 0, 1, faces);
    // 바깥을 보는 면은 외벽 타일로 (2장)
    let ext = 0;
    if (CFG.extWin) {
      const i = cellOf((d.x0 + d.x1) / 2), j = cellOf((d.z0 + d.z1) / 2), o = (a, b) => a >= 0 && b >= 0 && a < W && b < H && outdoor(d.f, a, b);
      if (d.x1 - d.x0 > d.z1 - d.z0) ext = (o(i, cellOf(d.z1 + 0.1)) ? 1 : 0) + (o(i, cellOf(d.z0 - 0.1)) ? 2 : 0);
      else ext = (o(cellOf(d.x1 + 0.1), j) ? 4 : 0) + (o(cellOf(d.x0 - 0.1), j) ? 8 : 0);
    }
    if (!CFG.extWin) { lintel('wall', 63 - 16); continue; }   // 윗면은 위층 바닥과 겹쳐서 뺌
    // 양쪽 면은 옆 벽과 무늬가 이어지게 (그 방 벽지, 같은 높이)
    lintel('wall', 32);
    const v0 = 2.15 / FH, y0 = base + 2.15, y1 = base + FH, keyAt = (x, z, bit) => { if (ext & bit) return 'exterior'; const i = cellOf(x), j = cellOf(z), r = i >= 0 && j >= 0 && i < W && j < H ? roomAt[d.f][idx(i, j)] : -1; return r >= 0 ? rooms[r].wallTex : 'wall'; };
    const mx = (d.x0 + d.x1) / 2, mz = (d.z0 + d.z1) / 2;
    if (d.x1 - d.x0 > d.z1 - d.z0) {
      B.quad(keyAt(mx, d.z1 + 0.1, 1), [d.x1, y0, d.z1], [d.x0, y0, d.z1], [d.x0, y1, d.z1], [d.x1, y1, d.z1], [0, 0, 1], [[-d.x1, v0], [-d.x0, v0], [-d.x0, 1], [-d.x1, 1]], true);
      B.quad(keyAt(mx, d.z0 - 0.1, 2), [d.x0, y0, d.z0], [d.x1, y0, d.z0], [d.x1, y1, d.z0], [d.x0, y1, d.z0], [0, 0, -1], [[d.x0, v0], [d.x1, v0], [d.x1, 1], [d.x0, 1]], true);
    } else {
      B.quad(keyAt(d.x1 + 0.1, mz, 4), [d.x1, y0, d.z0], [d.x1, y0, d.z1], [d.x1, y1, d.z1], [d.x1, y1, d.z0], [1, 0, 0], [[d.z0, v0], [d.z1, v0], [d.z1, 1], [d.z0, 1]], true);
      B.quad(keyAt(d.x0 - 0.1, mz, 8), [d.x0, y0, d.z1], [d.x0, y0, d.z0], [d.x0, y1, d.z0], [d.x0, y1, d.z1], [-1, 0, 0], [[-d.z1, v0], [-d.z0, v0], [-d.z0, 1], [-d.z1, 1]], true);
    }
  }
  // 계단
  // 맨 아래 계단만 바닥까지 꽉 채우고, 위층 계단은 아래로 머리가 지나가게 얇은 판
  for (const s of stairs) for (let fl = s.f0; fl < s.f1; fl++) {
    const n = 10, L = s.zLand - s.zBot, rise = FH / 2 / n, dep = L / n, b0 = fl * FH, th = 0.4, first = fl === s.f0;
    const step = (cx, w, top, cz) => {
      const bot = first ? b0 : top - th;
      B.box('step', cx, (top + bot) / 2, cz, w, top - bot, Math.abs(dep), 0, 'fit', first ? 1 + 2 + 4 + 8 + 16 : 63);
    };
    for (let k = 0; k < n; k++) {
      step((s.xa0 + s.xa1) / 2, s.xa1 - s.xa0, b0 + rise * (k + 1), s.zBot + dep * (k + 0.5));
      step((s.xb0 + s.xb1) / 2, s.xb1 - s.xb0, b0 + FH / 2 + rise * (k + 1), s.zLand - dep * (k + 0.5));
    }
    const lt = b0 + FH / 2, lb = first ? b0 : lt - 0.3;
    B.box('concrete', (s.x0 + s.x1) / 2, (lt + lb) / 2, (s.zLand + s.zTop) / 2, s.x1 - s.x0, lt - lb, Math.abs(s.zTop - s.zLand), 0, 0.5, first ? 1 + 2 + 4 + 8 + 16 : 63);
  }
}

/* ---------------- 길찾기 (A*) ---------------- */
const NN = W * H * NF;
let links = [];   // {a, b, cost, pts}
export function navWalk(f, i, j) {
  if (i < 0 || j < 0 || i >= W || j >= H) return false;
  const t = grid[f][idx(i, j)];
  if (t === DOOR && doors[doorAt[f][idx(i, j)]].locked) return false;   // 잠긴 문은 그것도 못 지나감
  return (t === OPEN || t === DOOR) && !navBlock[f][idx(i, j)];
}
export function buildNav() {
  links = [];
  for (const s of stairs) {
    const ax = (s.xa0 + s.xa1) / 2, bx = (s.xb0 + s.xb1) / 2, mx = (s.x0 + s.x1) / 2, g = s.sg, lm = Math.min(1.4, Math.abs(s.zTop - s.zLand) * 0.6);
    const pts = [
      { x: ax, z: s.zBot + 0.3 * g }, { x: ax, z: s.zLand - 0.2 * g }, { x: ax, z: s.zLand + lm * g }, { x: mx, z: s.zLand + (lm + 0.2) * g },
      { x: bx, z: s.zLand + lm * g }, { x: bx, z: s.zLand - 0.2 * g }, { x: bx, z: s.zBot + 0.3 * g }
    ];
    for (let fl = s.f0; fl < s.f1; fl++) {
      const a = fl * W * H + idx(cellOf(ax), cellOf(s.zBot - 0.75 * g));
      const b = (fl + 1) * W * H + idx(cellOf(bx), cellOf(s.zBot - 0.75 * g));
      links.push({ a, b, cost: 14, pts });
    }
  }
}
class Heap {
  constructor() { this.a = []; this.p = []; }
  push(v, pr) { const a = this.a, p = this.p; a.push(v); p.push(pr); let i = a.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (p[q] <= pr) break; a[i] = a[q]; p[i] = p[q]; i = q; } a[i] = v; p[i] = pr; }
  pop() {
    const a = this.a, p = this.p, top = a[0], lv = a.pop(), lp = p.pop();
    if (a.length) { let i = 0; const n = a.length; for (;;) { let l = 2 * i + 1, r = l + 1, m = i, mp = lp; if (l < n && p[l] < mp) { m = l; mp = p[l]; } if (r < n && p[r] < mp) { m = r; mp = p[r]; } if (m === i) break; a[i] = a[m]; p[i] = p[m]; i = m; } a[i] = lv; p[i] = lp; }
    return top;
  }
  get size() { return this.a.length; }
}
const gS = new Float32Array(NN), came = new Int32Array(NN), stamp = new Int32Array(NN), closed = new Int32Array(NN);
let curStamp = 0;
function nodeXZ(n) { const r = n % (W * H); return { f: (n / (W * H)) | 0, i: r % W, j: (r / W) | 0 }; }
export function nearestNode(x, z, y) {
  const f = floorOfY(y), i0 = cellOf(x), j0 = cellOf(z);
  for (let rad = 0; rad < 16; rad++) for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== rad) continue;
    if (navWalk(f, i0 + di, j0 + dj)) return f * W * H + idx(i0 + di, j0 + dj);
  }
  return -1;
}
// 반환: [{x,z}] 월드 경로
// 교실 책상 줄: 둘씩 붙은 짝꿍 자리 세 줄, 사이는 지나다니는 통로
export const classCols = (S) => [1.5, S / 2, S - 1.5].flatMap(c => [c - .33, c + .33]);
export function findPath(from, to) {
  const s = nearestNode(from.x, from.z, from.y), t = nearestNode(to.x, to.z, to.y);
  if (s < 0 || t < 0) return null;
  const T = nodeXZ(t);
  const h = (n) => { const q = nodeXZ(n); return Math.hypot(q.i - T.i, q.j - T.j) * C + Math.abs(q.f - T.f) * 10; };
  curStamp++;
  const open = new Heap();
  gS[s] = 0; stamp[s] = curStamp; came[s] = -1; open.push(s, h(s));
  let it = 0;
  while (open.size && it++ < 120000) {
    const n = open.pop();
    if (closed[n] === curStamp) continue; closed[n] = curStamp;
    if (n === t) break;
    const q = nodeXZ(n);
    const tryN = (m, cost) => {
      const g = gS[n] + cost;
      if (stamp[m] !== curStamp || g < gS[m]) { stamp[m] = curStamp; gS[m] = g; came[m] = n; open.push(m, g + h(m)); }
    };
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = q.i + di, nj = q.j + dj;
      if (!navWalk(q.f, ni, nj)) continue;
      if (di && dj && (!navWalk(q.f, q.i + di, q.j) || !navWalk(q.f, q.i, q.j + dj))) continue;
      let cost = (di && dj ? 1.414 : 1) * C;
      // 벽 옆은 약간 비싸게 (가운데로 다니게)
      if (!navWalk(q.f, ni + 1, nj) || !navWalk(q.f, ni - 1, nj) || !navWalk(q.f, ni, nj + 1) || !navWalk(q.f, ni, nj - 1)) cost += 0.25;
      tryN(q.f * W * H + idx(ni, nj), cost);
    }
    for (const L of links) { if (L.a === n) tryN(L.b, L.cost); else if (L.b === n) tryN(L.a, L.cost); }
  }
  if (stamp[t] !== curStamp) return null;
  const nodes = []; for (let n = t; n !== -1; n = came[n]) nodes.push(n); nodes.reverse();
  const pts = [];
  for (let k = 0; k < nodes.length; k++) {
    const n = nodes[k], q = nodeXZ(n);
    if (k > 0) {
      const p = nodes[k - 1], L = links.find(L => (L.a === p && L.b === n) || (L.b === p && L.a === n));
      if (L) { const seq = L.a === p ? L.pts : [...L.pts].reverse(); seq.forEach(pt => pts.push({ x: pt.x, z: pt.z, stair: true })); }
    }
    pts.push({ x: (q.i + 0.5) * C, z: (q.j + 0.5) * C, f: q.f });
  }
  // 직선으로 볼 수 있는 점은 건너뛰기 (같은 층, 계단 제외)
  const out = [pts[0]];
  for (let k = 1; k < pts.length; k++) {
    const last = out[out.length - 1], nxt = pts[k + 1];
    if (nxt && !pts[k].stair && !nxt.stair && !last.stair && last.f === nxt.f && clearLine(last.f, last, nxt)) continue;
    out.push(pts[k]);
  }
  return out;
}
function clearLine(f, a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2);
  for (let k = 1; k < n; k++) {
    const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n;
    // 몸 폭 고려해서 양 옆도 검사
    for (const [ox, oz] of [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]])
      if (!navWalk(f, cellOf(x + ox), cellOf(z + oz))) return false;
  }
  return true;
}
export function randomNavPoint(f, room) {
  for (let tries = 0; tries < 200; tries++) {
    let x, z;
    if (room) { x = room.x0 + 0.5 + Math.random() * (room.x1 - room.x0 - 1); z = room.z0 + 0.5 + Math.random() * (room.z1 - room.z0 - 1); f = room.f; }
    else { x = Math.random() * W * C; z = Math.random() * H * C; }
    if (navWalk(f, cellOf(x), cellOf(z)) && !inStair(x, z)) return { x, z, y: f * FH };
  }
  return null;
}
