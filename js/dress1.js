// 1장 방 채우기: 휑한 방의 물건, 복도 게시판·배관·전선
import * as THREE from '../lib/three.module.min.js';
import { textTexture } from './textures.js';
import { write } from './science/hand.js';
import { dressMats } from './science/dress.js';
import { addCollider, colliders, doors, grid, idx, rooms, FH, NF, C, WALL } from './level.js';

export function dressSchool(B, scene, mats, inter) {
  const L = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o }), col = (c) => new THREE.MeshLambertMaterial({ color: c });
  Object.assign(mats, dressMats(L), { rust: col(0x4e2f20), steel: col(0x8b8f90), navy: col(0x23283c), yellow: col(0x8a742a), cream: col(0xa8987a), wood: col(0x5e452e) });
  const room = (n) => rooms.find(r => r.name === n);
  // 문 앞, 상호작용 물체, 이미 있는 가구와 겹치면 놓지 않는다
  const free = (f, x, z, w, d) => !doors.some(q => q.f === f && x + w / 2 > q.x0 - .5 && x - w / 2 < q.x1 + .5 && z + d / 2 > q.z0 - 1.3 && z - d / 2 < q.z1 + 1.3)
    && !inter.some(o => o.f === f && Math.abs(o.pos.x - x) < w / 2 + .7 && Math.abs(o.pos.z - z) < d / 2 + .7)
    && !colliders[f].some(c => x + w / 2 > c.x0 && x - w / 2 < c.x1 && z + d / 2 > c.z0 && z - d / 2 < c.z1);
  const solid = (f, k, x, z, w, h, d, y = 0, rot = 0) => { if (!free(f, x, z, w, d)) return false; B.box(k, x, f * FH + y + h / 2, z, w, h, d, rot); addCollider(f, x - w / 2, z - d / 2, x + w / 2, z + d / 2); return true; };
  const cyl = (k, r, h, x, y, z, ax = 'y') => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), mats[k]); m.position.set(x, y, z); if (ax === 'x') m.rotation.z = Math.PI / 2; if (ax === 'z') m.rotation.x = Math.PI / 2; scene.add(m); return m; };
  const flat = (k, w, d, x, f, z, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats[k]); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, f * FH + .014, z); scene.add(m); };
  const face = (map, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), L(map)); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };

  /* ---------- 복도: 손글씨 게시판, 천장 배관, 청소 도구 ---------- */
  const TX = [['우산 가져가세요', '주인 없음'], ['매점 외상 갚자', '- 2-3 반장'], ['체육복 찾습니다', '이름 써 있음'], ['야자 조퇴증은', '담임 도장까지'], ['지민아 미안', '먼저 갈게'], ['피아노 치는 거', '누구예요?'], ['복도 불 끄지', '마세요'], ['3반 우유 남음']];
  const cork = (s) => textTexture(200, 96, null, (g) => {
    g.fillStyle = '#5a4128'; g.fillRect(0, 0, 200, 96); g.fillStyle = '#7d6241'; g.fillRect(4, 4, 192, 88); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(50,34,18,.35)' : 'rgba(190,160,110,.2)'; g.fillRect(4 + Math.random() * 192 | 0, 4 + Math.random() * 88 | 0, 1, 1); }
    [[8, 9, 62, 44], [78, 14, 50, 62], [136, 8, 56, 40], [14, 60, 56, 28], [138, 56, 50, 32]].forEach(([x, y, w, h], i) => { if ((i + s) % 5 === 4) return; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((Math.random() - .5) * .12); g.fillStyle = ['#b9b4a0', '#a9b0a4', '#b8ac84', '#aeb2b8'][(i + s) % 4]; g.fillRect(-w / 2, -h / 2, w, h); TX[(i + s * 3) % TX.length].forEach((t, k) => write(g, t, -w / 2 + 4, -h / 2 + 6 + k * 12, 7.5, { pen: 1, w: .8, color: i % 2 ? '34,38,70' : '30,28,26', seed: s * 9 + i })); g.fillStyle = '#7a2420'; g.fillRect(-1, -h / 2 + 1, 3, 3); g.restore(); });
  });
  const span = (f, x0, x1) => { for (let x = x0; x <= x1; x += .25) if (grid[f][idx(Math.floor(x / C), 20)] !== WALL) return false; return true; };
  for (let f = 0; f < NF; f++) {
    const b = f * FH; let n = 0;
    for (let x = 8.5; x < 56 && n < 3; x += .5) if (span(f, x - 1.05, x + 1.05) && ![0, 1, 2, 3, 4].some(k => Math.abs(6 + k * 11 - x) < 3) && !inter.some(o => o.f === f && Math.abs(o.pos.x - x) < 1.6 && Math.abs(o.pos.z - 10.6) < 1)) { face(cork(f * 3 + n), 1.9, .92, x, b + 1.62, 10.52, 0); n++; x += 13; }
    B.box('steel', 30.5, b + 2.98, 13.2, 59, .1, .1); B.box('rust', 30.5, b + 2.9, 13.33, 59, .07, .07); for (let x = 5; x < 60; x += 7) B.box('dark', x, b + 3.08, 13.25, .05, .24, .3);
    if (free(f, 43, 13.2, .5, .4)) { cyl(f % 2 ? 'steel' : 'navy', .16, .28, 43, b + .14, 13.2); B.box('wood', 43.05, b + .7, 13.3, .03, 1.3, .03, .1); flat('drip', 1.3, 1, 42.4, f, 12.8, f); }
  }

  /* ---------- 급식실 ---------- */
  { const r = room('급식실'); if (solid(0, 'steel', 36.0, 18.6, .7, 1.0, 1.3)) for (let k = 0; k < 9; k++) B.box('sink', 36, 1.02 + k * .03, 18.6 + (k % 2) * .02, .5, .02, .36);
    if (solid(0, 'metal', r.x1 - .35, 17.2, .6, 1.5, .5)) { B.box('navy', r.x1 - .66, 1.15, 17.2, .02, .3, .36); cyl('steel', .05, .3, r.x1 - .7, .8, 17.2); }
    solid(0, 'metal', 40.2, 19.1, .5, .85, .5); flat('drip', 2.4, 1.6, 47.5, 0, 19.2, .3); flat('drip', 1.2, 1, 39.2, 0, 18.9, 1); B.box('steel', 44, 2.75, 20.6, 15, .5, 1.2); for (const x of [38, 42, 46, 50]) B.box('dark', x, 2.49, 20.6, 1.4, .03, .8);
    for (let k = 0; k < 7; k++) B.box('sink', 38 + Math.random() * 12, .02, 18.6 + Math.random() * 1.2, .34, .02, .24, Math.random() * 3); }

  /* ---------- 창고 ---------- */
  { const r = room('창고'); for (const x of [12.2, 14.3]) if (solid(0, 'steel', x, r.z1 - .35, 1.9, 1.95, .5)) for (const y of [.35, .95, 1.55]) for (const d of [-.6, 0, .6]) B.box(['box', 'sack', 'cream', 'navy'][Math.random() * 4 | 0], x + d, y + .02, r.z1 - .62, .42, .36, .1);
    solid(0, 'deskTop', 13, 15.0, .5, .72, .7); if (solid(0, 'wood', 15.0, 14.5, 1.6, .5, .5)) { cyl('cream', .16, 1.4, 15.0, .62, 14.45, 'x'); cyl('navy', .13, 1.3, 15.0, .88, 14.5, 'x'); }
    B.box('rust', 13.7, 2.9, 14.3, 11, .1, .1); B.box('steel', 13.7, 2.8, 14.5, 11, .14, .14); flat('drip', 2.2, 1.8, 10.6, 0, 18.6); flat('drip', 1.4, 1, 14.5, 0, 17.5, 2); B.box('dark', 8.2, 2.35, 17, .06, 1.1, .06); B.box('dark', 8.2, 2.35, 17.15, .06, 1.1, .04); }

  /* ---------- 방송실 ---------- */
  { const r = room('방송실'), b = 2 * FH, foam = textTexture(64, 64, '#1b1c20', (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = '#26282e'; g.fillRect(x * 8 + 1, y * 8 + 1, 6, 3); g.fillStyle = '#121316'; g.fillRect(x * 8 + 1, y * 8 + 4, 6, 3); } });
    for (let k = 0; k < 4; k++) face(foam, 1.35, 1.35, r.x1 - .02, b + 1.7, 16.4 + k * 1.4, -Math.PI / 2); for (const z of [19.6, 20.9]) face(foam, 1.25, 1.35, r.x0 + .02, b + 1.7, z, Math.PI / 2); for (let k = 0; k < 5; k++) face(foam, 1.35, 1.0, r.x0 + 1.2 + k * 1.4, b + 2.2, r.z1 - .02, Math.PI);
    face(textTexture(80, 28, '#160808', (g) => { g.fillStyle = '#5c1a16'; g.font = '15px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText('방송 중', 40, 20); }), .8, .28, 39.75, b + 2.45, 14.03, 0);
    if (solid(2, 'books', r.x0 + .3, 16.2, .45, 1.9, 1.3)) 0; if (solid(2, 'dark', r.x1 - .35, 18.4, .55, 1.6, .7)) for (let k = 0; k < 6; k++) B.box('steel', r.x1 - .64, b + .3 + k * .22, 18.4, .02, .14, .56);
    for (const [x, z, w, a] of [[41, 19.2, 2.4, .5], [43.2, 18.7, 1.9, -.4], [43.8, 19.4, 1.4, 1.2]]) B.box('dark', x, b + .02, z, w, .025, .03, a); if (solid(2, 'sack', 44.6, 16.8, .5, .3, .5)) B.box('box', 44.6, b + .45, 16.8, .4, .3, .4, .4); flat('drip', 1.4, 1.2, 40.6, 2, 17.2); }

  /* ---------- 미술실: 말리는 그림 ---------- */
  { const r = room('미술실'), b = 2 * FH; for (let k = 0; k < 4; k++) { const z = 1.6 + k * 1.05; B.box('cv' + k, r.x1 - .04, b + 1.75, 2.6 + k * 1.1, .04, .8, .64, 0, 'fit'); void z; } if (solid(2, 'sink', 54.5, 9.55, 1.4, .85, .5)) for (let k = 0; k < 6; k++) cyl(['navy', 'rust', 'cream'][k % 3], .05, .14, 53.95 + k * .2, b + .92, 9.6); for (const [x, z, a] of [[52, 5, 0], [55.4, 7.8, 1], [57, 4.4, 2]]) flat('drip', .9, .7, x, 2, z, a); }

  /* ---------- 강당·음악실·보건실 ---------- */
  { const b = 3 * FH; for (const z of [2.2, 8.3]) if (solid(3, 'dark', 22.1, z, .6, 1.3, .6)) for (const y of [.4, .9]) cyl('steel', .2, .03, 22.42, b + y, z, 'x'); if (solid(3, 'wood', 46.6, 9.2, 1.0, .9, .6)) B.box('paper', 46.6, b + .92, 9.2, .3, .02, .22, .4); for (const x of [26, 34, 42]) B.box('steel', x, b + 3.0, 5.25, .08, .08, 9); }
  { const r = room('음악실'), b = 3 * FH; if (solid(3, 'books', r.x1 - .3, 4.2, .45, 1.8, 1.3)) 0; for (const [x, z] of [[58.4, 8.9], [57.6, 9.2]]) if (solid(3, 'dark', x, z, .5, .6, .5)) cyl('cream', .26, .04, x, b + .63, z); }
  { const r = room('보건실'); if (solid(0, 'steel', r.x1 - .4, 5.2, .5, .8, .9)) { B.box('paper', r.x1 - .4, .82, 5.0, .3, .02, .22, .3); cyl('steel', .07, .12, r.x1 - .4, .88, 5.45); } flat('drip', 1.2, .9, 6.2, 0, 6.4); }
}
