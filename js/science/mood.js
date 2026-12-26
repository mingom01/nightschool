// 방마다 다른 불빛: 조명 두 개를 지금 보이는 광원 자리로 옮겨 가며 쓴다. + 창가 바닥의 달빛
import * as THREE from '../../lib/three.module.min.js';
import { grid, rooms, roomAt, roomOf, idx, W, H, C as CELL, FH, WIN, WALL, OPEN, AIR, lineOfSight, floorOfY } from '../level.js';
import { frameOf, props } from './world.js';

// [방, 층, a, s, 높이, 색, 세기, 거리, 방식, 물건]   방식: s 그대로 / f 죽어가는 형광등 / t 텔레비전 / p 숨쉬듯
const SRC = [
  ['교무실', 1, 7.4, 2.6, 1.15, 0xffc27a, 3.2, 5.5, 's', 'lamp'], ['교장실', 1, 2.0, 4.3, 1.15, 0x9ad08a, 2.6, 5, 's', 'lamp'], ['보건실', 1, 4.4, 2.0, 2.95, 0xcfe0e8, 3.2, 6, 'f', 'tube'], ['교직원 소통 협력실', 1, 4, 2.5, 2.95, 0xd8dccc, 2.4, 6, 'f', 'tube'],
  ['1-1 교실', 1, 5, 4, 2.95, 0xc8d4dc, 2.4, 6.5, 'f', 'tube'], ['2-1 교실', 2, 6.2, 6.4, 2.95, 0xc8d4dc, 2.2, 6, 'f', 'tube'], ['2-4 교실', 2, 3, 2, 2.95, 0xc8d4dc, 2.2, 6, 'f', 'tube'], ['한결 책도랑', 2, 5.4, 2.6, 1.2, 0xffb86a, 3.4, 6, 's', 'lamp'],
  ['실험동 2층 복도', 2, 38, 2, 2.95, 0xb8ccd4, 2.6, 8, 'f', 'tube'], ['실험동 1층 복도', 1, 22, 2, 2.95, 0xb8ccd4, 2.6, 8, 'f', 'tube'], ['학습동 2층 복도', 1, 14, 2, 2.95, 0xc0ccd0, 2.6, 8, 'f', 'tube'], ['학습동 3층 복도', 2, 33, 2, 2.95, 0xc0ccd0, 2.6, 8, 'f', 'tube'], ['학습동 1층 복도', 0, 44, 2, 2.95, 0xc0ccd0, 2.6, 8, 'f', 'tube'],
  ['융합탐구실', 2, 1.0, 3.75, 1.6, 0x6f9ae0, 2.6, 6, 't', 'none'], ['영어전용실', 2, 2.6, 2.4, 1.2, 0xffbe7c, 2.4, 5, 's', 'lamp'], ['유체지구과학실험실', 2, 3.0, 4.75, 1.3, 0x3f9ab0, 4.2, 6.5, 'p', 'none'], ['지구과학실험실', 2, 1.6, 5.25, 1.3, 0x88d07a, 2.4, 5, 'p', 'none'], ['성적처리실', 2, 1.5, 1.75, 1.3, 0x86aee0, 3, 5, 't', 'none'], ['역사마루', 2, 4.4, 2.3, 2.9, 0xffb060, 2.6, 5, 's', 'none'], ['창의공작실', 2, 5.6, 2.2, 1.5, 0xff5a3a, 1.8, 4.5, 'p', 'led'],
  ['생명과학실험실', 1, 3.0, 3.4, 1.25, 0xe8f0d8, 2.4, 4, 's', 'none'], ['전자현미경실', 1, 3.0, 3.75, 1.25, 0x6fd08a, 3.4, 6, 't', 'none'], ['숙직실', 1, 1.2, 5.6, 1.0, 0x9fb4e8, 2.6, 5, 't', 'none'], ['미술실', 1, 4.7, 2.2, 2.9, 0xd8d0c0, 2.4, 5, 'f', 'tube'], ['수리데이터분석실', 1, 5, 2.2, 1.2, 0x86aee0, 2.4, 5, 't', 'none'], ['상담실', 1, 2.0, 3.75, 1.2, 0xffc890, 2.4, 4.5, 's', 'lamp'], ['딥러닝실', 1, 1.0, 1.25, 1.3, 0x5a8af0, 3, 4.5, 'p', 'none'], ['약품실', 1, 2.2, 1.7, 2.9, 0xbcd8b0, 2.2, 4.5, 'f', 'tube'], ['사이언스 카페', 1, 3.2, 2.5, 1.5, 0xd4e4f0, 3.6, 6, 's', 'none'], ['첨단공학실', 1, 6, 3, 1.3, 0xffa050, 2.2, 5, 'p', 'led'],
  ['실험동 지하 복도', 0, 14, 2, 2.9, 0xd0b890, 2.4, 7, 'f', 'tube'], ['실험동 지하 복도', 0, 40, 2, 2.9, 0xd0b890, 2.4, 7, 'f', 'tube'], ['보일러실', 0, 2.4, 4, 1.0, 0xff7a30, 4.0, 6, 'p', 'none'], ['동물 사육실', 0, 1.4, 6, 1.8, 0xff4a28, 2.8, 5.5, 's', 'bulb'], ['물탱크실', 0, 4.5, 9.5, 2.9, 0xa8c0b0, 2.6, 8, 'f', 'tube'], ['기계실', 0, 2.2, 3, 1.6, 0xffb040, 1.8, 5, 'p', 'led'], ['표본실', 0, 3.2, 5.6, 2.9, 0xc8d8a8, 2.4, 6, 'f', 'tube'], ['지하 전기실', 0, 1.2, 7.2, 1.9, 0xff5030, 1.8, 5, 'p', 'led'], ['기록 보관실', 0, 3.2, 4.6, 1.5, 0xffc27a, 2.2, 5, 's', 'bulb'],
  ['급식실', 1, 1.4, 6, 2.9, 0xc8d8d8, 3, 8, 'f', 'tube'], ['급식실', 1, 6.5, 19, 2.9, 0xc8d8d8, 2.4, 7, 'f', 'tube'], ['조리실', 1, 3.4, 5, 1.6, 0xbfd8ee, 3, 6, 's', 'none'], ['강당', 2, 21, 7, 2.8, 0x4ae080, 2.4, 8, 's', 'none'],
  ['중앙현관', 0, 4.2, 4.6, 2.9, 0xc0ccd0, 2.6, 7, 'f', 'tube'], ['행정실', 0, 1.6, 6.6, 1.4, 0x8ab8a0, 2.8, 5, 't', 'none'], ['AI융합교실', 0, 3, 2, 1.2, 0x5a8af0, 3, 5, 'p', 'none'], ['정보 컴퓨터실', 0, 3.4, 1.0, 1.25, 0x86aee0, 3.2, 6, 't', 'none'], ['영상강의실', 0, 8.6, 8.4, 2.6, 0xd0d4e8, 3, 9, 't', 'none'], ['3-2 교실', 0, 4, 4, 2.95, 0xc8d4dc, 2.2, 6, 'f', 'tube'],
  ['슬라이딩 돔 관측실', 3, 8.2, 3.7, 2.2, 0xd03020, 2.2, 6, 's', 'bulb'], ['천문대', 3, 1.4, 6.0, 1.3, 0xd03020, 2.4, 5, 's', 'lamp'],
];
const list = [], L = []; let S, G, P, cam, tk = 0, moonM, moonG = [], last13 = 0;
export function initMood(ctx) {
  S = ctx.scene; G = ctx.G; P = ctx.P; cam = ctx.camera;
  const base = new THREE.MeshLambertMaterial({ color: 0x24262a });
  for (const [r, f, a, s, y, color, int, dist, mode, thing] of [...SRC, ['1-3 교실', 1, 4, 4, 2.95, 0xd8e4ea, 7, 9, 'x', 'tube']]) {
    let F; try { F = frameOf(r, f); } catch (e) { continue; } if (!F || a > F.A || s > F.S) { console.warn('mood', r); continue; }
    const p = F.pt(a, s, y), q = { p, f, r, color: new THREE.Color(color), int, dist, mode, k: 1, n: Math.random() * 99, room: roomOf(p.x, p.z, f * FH + .2) }, m = q.m = new THREE.MeshBasicMaterial({ color }); q.base = q.color.clone();
    const add = (geo, mt, dy = 0, dx = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(p.x + dx, p.y + dy, p.z); o.userData.floor = f; S.add(o); return o; };
    if (thing === 'tube') { const t = add(new THREE.BoxGeometry(1.2, .05, .16), m, .015); if ((F.th / (Math.PI / 2) | 0) % 2 === 0 && !/복도/.test(r)) t.rotation.y = Math.PI / 2; }
    if (thing === 'lamp') { add(new THREE.CylinderGeometry(.05, .13, .13, 8), base, .04); add(new THREE.CylinderGeometry(.045, .1, .03, 8), m, -.035); add(new THREE.CylinderGeometry(.012, .012, .34, 5), base, -.2); add(new THREE.CylinderGeometry(.08, .09, .025, 8), base, -.36); q.p = p.clone().setY(p.y - .05); }
    if (thing === 'bulb') { add(new THREE.CylinderGeometry(.006, .006, 3 - y, 4), base, (3 - y) / 2); add(new THREE.SphereGeometry(.045, 8, 6), m); }
    if (thing === 'led') add(new THREE.BoxGeometry(.05, .03, .02), m);
    list.push(q);
  }
  { const p = new THREE.Vector3(props.lampX, FH + 3.05, 6.2), color = 0xffa04a, m = new THREE.MeshBasicMaterial({ color }), o = new THREE.Mesh(new THREE.BoxGeometry(.3, .05, .3), m); o.position.copy(p); o.position.y += .04; o.userData.floor = 1; S.add(o); list.push({ p, f: 1, r: '뒤뜰', color: new THREE.Color(color), base: new THREE.Color(color), int: 6, dist: 13, mode: 'y', n: 0, m, room: null }); }
  for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 6, 1.5); l.userData.dynamic = true; S.add(l); L.push({ l, q: null, a: 0 }); }
  moon();
}
// 창문마다 안쪽 바닥에 떨어지는 달빛
function moon() {
  moonM = new THREE.MeshBasicMaterial({ color: 0x232c3c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide });
  const inside = (f, i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return null; const g = grid[f][idx(i, j)]; if (g !== OPEN) return null; const r = rooms[roomAt[f][idx(i, j)]]; return r && !r.outdoor && !r.noCeil && !/복도|홀|화장실|카페|암실/.test(r.name) ? r : null; };
  const outside = (f, i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return true; const g = grid[f][idx(i, j)]; if (g === AIR) return true; const k = roomAt[f][idx(i, j)]; return k < 0 ? g !== WALL && g !== WIN : !!rooms[k].outdoor; };
  for (let f = 0; f < 3; f++) {
    const groups = {};
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      if (grid[f][idx(i, j)] !== WIN) continue;
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const r = inside(f, i + dx, j + dz); if (!r || !outside(f, i - dx, j - dz) && !outside(f, i - 2 * dx, j - 2 * dz)) continue; const n = dx ? j : i; if (n % 4 === 3) continue;
        const x = (i + .5) * CELL + dx * .3, z = (j + .5) * CELL + dz * .3, y = f * FH + .012, sx = dx ? 0 : .5, sz = dx ? .5 : 0, sk = .55, A = [.55, 2.1], T = (d, u) => [x + dx * d + (dx ? 0 : sk * d * .4) + sx * u, y, z + dz * d + (dx ? sk * d * .4 : 0) + sz * u];
        const g = groups[r.name] || (groups[r.name] = { p: [], c: [] }), q = [T(A[0], -.5), T(A[0], .5), T(A[1], .5), T(A[1], -.5)], c = [1, 1, .15, .15];
        for (const k of [0, 1, 2, 0, 2, 3]) { g.p.push(...q[k]); g.c.push(c[k], c[k], c[k]); } break;
      }
    }
    for (const k in groups) { const g = groups[k], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); const m = new THREE.Mesh(geo, moonM); m.userData.floor = f; m.userData.inside = true; m.renderOrder = 1; S.add(m); moonG.push(m); }
  }
}
const level = (q, t) => q.mode === 's' ? 1 : q.mode === 'y' ? ((t % 11) < .5 ? (Math.random() < .5 ? .2 : 1) : .94 + Math.sin(t * 40) * .03) : q.mode === 'p' ? .7 + Math.sin(t * 1.3 + q.n) * .3 : q.mode === 't' ? .8 + Math.sin(t * 9 + q.n) * .06 + (Math.sin(t * 2.3 + q.n) > .9 ? -.35 : 0) : q.mode === 'x' ? (props.lit13 ? 1 : 0) : (() => { const c = (t + q.n) % 9; return c < 1.4 ? (Math.random() < .35 ? .9 : .06) : c < 7.2 ? .85 + Math.random() * .1 : c < 7.6 ? (Math.random() < .5 ? .8 : 0) : 0; })();
let T = 0;
export function updateMood(dt, other) {
  T += dt; tk -= dt; const cut = G.state === 'cut', f = floorOfY(cam.position.y - 1.4);
  moonM.color.set(other ? 0x2a1716 : 0x243044);
  if (tk <= 0) {
    tk = .2; const here = roomOf(P.pos.x, P.pos.z, P.pos.y + .2), c = [];
    if (!cut) for (const q of list) { if (q.f !== f || !/[xy]/.test(q.mode) && !other) continue; const d = q.p.distanceTo(cam.position); if (d > (q.mode === 'y' ? 32 : 20)) continue; const same = q.room === here; if (!same && !lineOfSight(cam.position, q.p) && !(q.mode === 'x' && d < 14)) continue; c.push([same ? d - 30 : d, q]); }
    c.sort((a, b) => a[0] - b[0]); const top = c.slice(0, 2).map(a => a[1]);
    for (const l of L) if (l.q && !top.includes(l.q)) l.out = 1; else if (l.q) l.out = 0;
    for (const q of top) if (!L.some(l => l.q === q)) { const l = L.find(o => !o.q); if (l) { l.q = q; l.out = 0; l.a = 0; l.l.position.copy(q.p); l.l.color.copy(q.base); l.l.distance = q.dist; } }
  }
  for (const q of list) if (q.f === f || q.on !== 0) { const on = (other || /[xy]/.test(q.mode)) ? level(q, T) : 0; q.on = on; q.m.color.copy(q.base).multiplyScalar(.05 + on * .95); }
  for (const l of L) { if (!l.q) { l.l.intensity = 0; continue; } l.a += ((l.out ? 0 : 1) - l.a) * Math.min(1, dt * 7); if (l.out && l.a < .04) { l.q = null; l.l.intensity = 0; continue; } l.l.intensity = l.q.int * (/[xy]/.test(l.q.mode) ? 1 : 2.1) * l.q.on * l.a; }
}
