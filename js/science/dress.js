// 허전한 방 채우기: 지하실·미술실·암실·천문대·교장실 같은 곳의 물건들
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { write } from './hand.js';
const R = Math.random;
const noise = (g, w, h, c, k) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = 1 + (R() - .5) * k; g.fillStyle = `rgb(${c[0] * q | 0},${c[1] * q | 0},${c[2] * q | 0})`; g.fillRect(x, y, 1, 1); } };
export function dressMats(L) {
  const tx = (w, h, d) => L(textTexture(w, h, null, d)), M = {};
  M.cageT = tx(48, 32, (g) => { noise(g, 48, 32, [14, 13, 12], .4); g.fillStyle = '#4a3d22'; for (let i = 0; i < 90; i++) g.fillRect(R() * 48 | 0, 25 + R() * 6 | 0, 2 + R() * 3 | 0, 1); g.fillStyle = '#56584f'; for (let x = 1; x < 48; x += 4) g.fillRect(x, 0, 1, 32); for (const y of [0, 10, 21, 31]) g.fillRect(0, y, 48, 1); g.fillStyle = '#6e6f66'; g.fillRect(14, 4, 1, 24); g.fillRect(33, 4, 1, 24); g.fillRect(14, 4, 20, 1); g.fillRect(14, 27, 20, 1); g.fillStyle = '#8d8a7c'; g.fillRect(4, 3, 7, 5); });
  // 캔버스: 자화상을 그리다가 얼굴만 문질러 버린 것들
  for (let k = 0; k < 4; k++) M['cv' + k] = tx(56, 70, (g) => {
    noise(g, 56, 70, [[150, 142, 124], [118, 122, 126], [132, 118, 96], [140, 138, 132]][k], .1); const d = (c, a) => { g.fillStyle = c; for (const [x, y, w, h] of a) g.fillRect(x, y, w, h); };
    if (k === 3) { g.strokeStyle = 'rgba(40,40,44,.55)'; g.beginPath(); g.ellipse(28, 28, 11, 15, 0, 0, 7); g.moveTo(17, 27); g.lineTo(39, 27); g.moveTo(28, 13); g.lineTo(28, 43); g.moveTo(22, 43); g.lineTo(8, 58); g.moveTo(34, 43); g.lineTo(48, 58); g.stroke(); return; }
    d('#23262f', [[10, 50, 36, 20], [14, 46, 28, 5]]); d('#7e6656', [[23, 40, 10, 9], [18, 16, 20, 26]]); d('#1c1714', [[16, 11, 24, 9], [15, 15, 4, 18], [37, 15, 4, 18]]);
    if (k === 0) for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < .5 ? '120,98,84' : '60,48,42'},.6)`; g.fillRect(17 + R() * 18 | 0, 18 + R() * 22 | 0, 4 + R() * 5 | 0, 1); }
    if (k === 1) { g.strokeStyle = 'rgba(12,10,12,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(28, 28); for (let i = 0; i < 70; i++) g.lineTo(28 + Math.cos(i * 1.9) * (3 + R() * 10), 29 + Math.sin(i * 2.3) * (3 + R() * 12)); g.stroke(); }
    if (k === 2) { d('#0c0a0a', [[21, 25, 5, 3], [30, 25, 5, 3]]); d('#4a2a26', [[24, 36, 8, 1]]); g.fillStyle = 'rgba(24,20,24,.7)'; g.fillRect(23, 28, 1, 14); g.fillRect(32, 28, 1, 22); }
  });
  // 말리는 사진: 난간, 밤하늘, 두 사람, 까맣게 탄 것
  for (let k = 0; k < 4; k++) M['ph' + k] = tx(30, 40, (g) => {
    g.fillStyle = '#9a968a'; g.fillRect(0, 0, 30, 40); g.fillStyle = '#0c0c0e'; g.fillRect(3, 3, 24, 30); g.fillStyle = 'rgba(200,200,190,.7)';
    if (k === 0) { for (let i = 0; i < 26; i++) g.fillRect(3 + R() * 24 | 0, 3 + R() * 18 | 0, 1, 1); g.fillRect(3, 24, 24, 1); for (let x = 4; x < 27; x += 4) g.fillRect(x, 24, 1, 9); }
    if (k === 1) for (let i = 1; i < 6; i++) { g.strokeStyle = 'rgba(190,190,180,.5)'; g.beginPath(); g.arc(15, 14, i * 3, i, i + 2); g.stroke(); }
    if (k === 2) { g.fillStyle = '#5a5850'; g.fillRect(8, 14, 5, 6); g.fillRect(17, 13, 5, 6); g.fillRect(6, 20, 9, 13); g.fillRect(16, 19, 9, 14); g.fillStyle = '#0c0c0e'; g.fillRect(16, 12, 7, 8); }
  });
  M.portr = tx(150, 34, (g) => { g.fillStyle = '#2a1f14'; g.fillRect(0, 0, 150, 34); for (let i = 0; i < 6; i++) { const x = 3 + i * 25; g.fillStyle = '#7a6844'; g.fillRect(x, 2, 20, 26); g.fillStyle = '#3c3a36'; g.fillRect(x + 2, 4, 16, 22); g.fillStyle = '#6c645a'; g.fillRect(x + 7, 8, 7, 9); g.fillStyle = '#1c1b1a'; g.fillRect(x + 4, 18, 13, 8); g.fillRect(x + 6, 6, 9, 4); g.fillStyle = '#8a8270'; g.fillRect(x + 4, 30, 12, 2); if (i === 5) { g.fillStyle = '#141210'; g.fillRect(x + 2, 4, 16, 22); } } });
  M.sack = tx(32, 32, (g) => { noise(g, 32, 32, [104, 94, 72], .14); g.fillStyle = '#5c3a2a'; g.fillRect(7, 10, 18, 9); g.fillStyle = 'rgba(30,24,16,.4)'; for (let i = 0; i < 9; i++) g.fillRect(R() * 32 | 0, R() * 32 | 0, 1, 6); });
  M.gauge = tx(32, 48, (g) => { noise(g, 32, 48, [72, 78, 74], .1); for (const [x, y] of [[9, 10], [23, 10], [9, 25], [23, 25]]) { g.fillStyle = '#181a1a'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#9c9a8c'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = '#7a1c18'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(x + y) * 4, y + Math.sin(x + y) * 4); g.stroke(); } for (let i = 0; i < 5; i++) { g.fillStyle = ['#5c1c18', '#2a4a2c', '#6a5a20'][i % 3]; g.fillRect(4 + i * 5, 38, 3, 4); } });
  M.straw = new THREE.MeshLambertMaterial({ map: textTexture(48, 48, null, (g) => { g.clearRect(0, 0, 48, 48); for (let i = 0; i < 190; i++) { const a = R() * 6.3, q = R() ** .7 * 21; g.strokeStyle = ['#5c4c2a', '#75623a', '#463a22'][i % 3]; g.beginPath(); const x = 24 + Math.cos(a) * q, y = 24 + Math.sin(a) * q, b = R() * 6; g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 5, y + Math.sin(b) * 5); g.stroke(); } }), transparent: true, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 });
  M.drip = new THREE.MeshLambertMaterial({ map: textTexture(48, 48, null, (g) => { g.clearRect(0, 0, 48, 48); g.fillStyle = 'rgba(8,10,12,.42)'; for (let i = 0; i < 16; i++) { const a = i * .9, q = 5 + R() * 10; g.beginPath(); g.ellipse(24 + Math.cos(a) * q, 24 + Math.sin(a) * q * .7, 5 + R() * 6, 4 + R() * 4, a, 0, 7); g.fill(); } }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 });
  M.memo = tx(40, 28, (g) => { g.fillStyle = '#a09a62'; g.fillRect(0, 0, 40, 28); write(g, '밸브', 3, 3, 9, { pen: 1, w: .9, color: '30,28,24' }); write(g, '열지 말 것', 3, 15, 7, { pen: 1, w: .8, color: '90,24,20' }); });
  return M;
}
export const DRESS = {}; let flatN = 0;
const K = (F, X) => {
  const cyl = (m, r, h, a, s, y, ax = 'y', r2 = r) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 10), X.M[m]); q.position.copy(F.pt(a, s, y)); if (ax === 's') q.rotation.set(Math.PI / 2, 0, F.th % Math.PI ? 0 : 0); if (ax === 'a') q.rotation.z = Math.PI / 2; if (ax !== 'y' && Math.abs(F.th % Math.PI) > .1) { q.rotation.set(0, 0, 0); ax === 'a' ? q.rotation.x = Math.PI / 2 : q.rotation.z = Math.PI / 2; } q.userData.floor = F.f; q.castShadow = true; X.S.add(q); return q; };
  const flat = (m, w, h, a, s, rot = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), X.M[m]); q.rotation.set(-Math.PI / 2, 0, rot); q.position.copy(F.pt(a, s, .010 + (flatN++ % 7) * .0016)); q.userData.floor = F.f; X.S.add(q); };
  return { cyl, flat, b: (k, a, s, y, da, h, ds, rot = 0) => F.box(k, a, s, y, da, h, ds, rot) };
};
DRESS.animal = (F, X) => {
  const { cyl, flat, b } = K(F, X); const S = F.S, A = F.A;
  F.solid('cageT', 1.3, 5.0, .75, 1.1, 1.5, 1.6); b('steel', 1.3, 5.0, 1.52, 1.14, .04, 1.64); b('cage', 1.95, 6.15, .75, .03, 1.45, .8, .9); flat('straw', 1.7, 1.7, 2.3, 5.4); flat('straw', 1.2, 1.2, 3.0, 6.3, 1); flat('drip', 1.6, 1.2, 3.3, 5.2, .4);
  cyl('steel', .13, .07, 2.5, 6.0, .035, 'y', .1); for (const [a, s, r] of [[.5, 8.1, .2], [.55, 8.75, -.15], [1.0, 8.4, .4]]) b('sack', a, s, .16, .48, .3, .62, r); b('sack', .55, 8.4, .44, .46, .28, .6, .1); F.col(.2, 7.8, 1.3, 9.1);
  b('hose', 5.6, .8, .1, .5, .12, .5); cyl('blue', .15, .3, 6.4, 8.2, .15, 'y', .12); b('steel', 3.6, 6.8, 2.75, A - 1, .08, .08); for (const a of [2, 4, 6]) b('steel', a, 6.8, 2.86, .05, .2, .05);
  for (const y of [.1, .55, 1.0, 1.45, 1.9]) b('steel', 4.9, 3.6, y, .6, .03, 2.2); for (const [q, w] of [[4.62, 2.52], [5.18, 2.52], [4.62, 4.68], [5.18, 4.68]]) b('legs', q, w, .95, .04, 1.9, .04); for (let i = 0; i < 4; i++) for (const y of [.24, .69, 1.14, 1.59]) if ((i * 3 + y * 20 | 0) % 7) { b('cageT', 4.9, 2.8 + i * .54, y, .5, .24, .4); b('straw', 4.9, 2.8 + i * .54, y - .09, .46, .05, .36); } F.col(4.6, 2.5, 5.2, 4.7);
};
DRESS.dark = (F, X) => {
  const { cyl, flat, b } = K(F, X), S = F.S, A = F.A;
  for (const a of [1.7, 4.4]) { b('gray', a, .35, .94, .5, .04, .5); b('dark', a, .15, 1.3, .06, .75, .06); b('dark', a, .34, 1.55, .22, .3, .24); cyl('dark', .05, .12, a, .34, 1.36); }
  F.solid('jars', A - .3, 2.1, .95, .5, 1.9, 1.5); F.solid('cabinet', .32, S - 1.3, .45, .55, .9, 1.4); for (let i = 0; i < 5; i++) b(['dark', 'navy', 'cream'][i % 3], .3, S - 1.8 + i * .25, 1.0, .1, .2, .1); b('sink', A - .4, .5, .88, .6, .12, .7);
  cyl('dark', .17, .05, 3.0, 1.35, .6); cyl('legs', .02, .58, 3.0, 1.35, .3); flat('drip', 1.3, 1.0, A - 1.2, 1.3); for (let i = 0; i < 4; i++) b('ph' + i, 2.2 + i * .35, 2.2 + (i % 2) * .4, .016, .24, .006, .32, i);
};
DRESS.machine = (F, X) => {
  const { cyl, flat, b } = K(F, X), S = F.S, A = F.A;
  for (const s of [1.2, S - 1.2]) { cyl('rust', .07, 3, A - .25, s, 1.5); cyl('rust', .07, 3, A - .45, s + .1, 1.5); } b('steel', A / 2, S - .3, 2.6, A - .4, .14, .14); b('rust', 4.2, S / 2, 2.72, .14, .14, S - .6); b('steel', 4.5, S / 2, 2.72, .1, .1, S - .6);
  for (const s of [2.0, S - 2.0]) { F.solid('metal', 4.3, s, .2, 1.1, .4, .7); cyl('blue', .22, .7, 4.3, s, .6, 'a'); cyl('steel', .06, 2.1, 4.75, s, 1.65); cyl('red', .16, .04, 4.75, s + .1, 1.25, 's'); }
  F.solid('gauge', .25, 2.1, 1.3, .3, 1.5, 1.1); b('dark', .5, 2.1, .5, .02, .02, 1); flat('drip', 2.2, 1.8, 3.4, S / 2 + 1.4); flat('drip', 1.4, 1.2, 5.6, 2.6, 1); F.solid('metal', 1.5, S - 1.7, .85, 1.7, 1.5, 1.5); b('gray', 1.5, S - 1.7, .06, 1.8, .12, 1.6); for (let i = 0; i < 6; i++) b('dark', .95 + i * .22, S - 2.46, .95, .12, .9, .02); b('steel', 1.5, S - 1.7, 2.2, .45, 1.1, .45); b('orange', 6.6, S / 2, .16, .45, .3, .3, .4); b('memo', .42, 2.35, 1.75, .02, .16, .22, 0);
};
DRESS.electric = (F, X) => {
  const { cyl, flat, b } = K(F, X), S = F.S, A = F.A;
  for (const q of [S - 1.3, S - 3.0]) { F.solid('gray', 1.4, q, .85, 1.5, 1.7, 1.2); for (let i = 0; i < 6; i++) b('dark', .72 + i * .27, q + .62, .85, .06, 1.3, .06); for (const a of [.95, 1.4, 1.85]) { cyl('chairWood', .07, .35, a, q, 1.88); cyl('steel', .02, .8, a, q, 2.45); } }
  for (const a of [.4, 2.4]) b('yellow', a, S - 2.2, .015, .06, .01, 3.6); b('yellow', 1.4, S - 4.0, .015, 2, .01, .06);
  for (const s of [2.4, 3.0]) b('steel', A / 2, s, 2.75, A - .4, .05, .3); for (let i = 0; i < 5; i++) b('dark', A / 2, 2.32 + i * .06, 2.8, A - .4, .05, .04); 
  cyl('chairWood', .42, .05, 5.6, 6.4, .42, 's'); cyl('chairWood', .42, .05, 5.6, 6.9, .42, 's'); cyl('dark', .28, .48, 5.6, 6.65, .42, 's'); F.col(5.2, 6.3, 6.0, 7.0); b('dark', 4.6, 6.2, .03, 1.6, .04, .05, .6); b('dark', 4.2, 5.4, .03, 1.2, .04, .05, -.4);
  F.solid('cabinet', A - .3, 5.0, .9, .5, 1.8, .9); for (const s of [4.75, 5.05, 5.3]) cyl('yellow', .12, .1, A - .3, s, 1.86, 'y', .13); flat('drip', 1.8, 1.4, 4.6, 9.2);
  // 가운데 배전함 줄, 앞쪽 고무 매트, 축전지 선반, 환기 덕트
  for (let i = 0; i < 3; i++) { b('panel', 1.15 + i * .92, 8.1, 1.05, .9, 2.1, .6); b('ledG', .9 + i * .92, 7.79, 1.75, .04, .04, .01); b('led', 1.0 + i * .92, 7.79, 1.75, .04, .04, .01); } F.col(.7, 7.8, 3.45, 8.4); b('dark', 2.1, 7.35, .012, 2.7, .012, .8);
  b('steel', A - .35, 10.4, .42, .55, .04, 2.9); b('steel', A - .35, 10.4, 1.02, .55, .04, 2.9); for (const q of [9.0, 11.8]) b('legs', A - .35, q, .6, .5, 1.2, .05); for (let i = 0; i < 9; i++) for (const y of [.58, 1.18]) { b(i % 4 === 2 ? 'gray' : 'navy', A - .35, 9.2 + i * .3, y, .36, .28, .22); b('red', A - .45, 9.2 + i * .3, y + .15, .04, .03, .04); } F.col(A - .65, 8.95, A, 11.85);
  b('steel', 5.4, S / 2, 2.62, .55, .4, S - .4); for (let s = 1.5; s < S; s += 2) b('dark', 5.4, s, 2.62, .57, .42, .03); for (const s of [3.4, 7, 10.6]) b('dark', 5.4, s, 2.41, .35, .02, .5);
};
DRESS.tank = (F, X) => {
  const { cyl, flat, b } = K(F, X), S = F.S, A = F.A;
  for (const a of [2.3, 5.5]) for (const s of [S / 2 - 3, S / 2 + 3]) { const e = s < S / 2 ? 1.36 : -1.36; for (let y = .3; y < 2.5; y += .28) b('steel', a, s + e, y, .4, .03, .03); for (const d of [-.2, .2]) b('steel', a + d, s + e, 1.3, .03, 2.5, .03); b('rust', a + .9, s + e * .98, .5, .1, 1, .02); b('steel', a, s, 2.5, 2.7, .08, 2.7); cyl('dark', .3, .1, a - .6, s, 2.56); cyl('steel', .08, .6, a + .8, s, 2.7); }
  for (const s of [1.0, S - 1.0]) b('steel', A / 2, s, 2.7, A - .4, .16, .16); F.solid('gauge', .25, S / 2, 1.3, .3, 1.4, 1.0);
  cyl('steel', .05, .36, 6.93, 12.5, 1.2, 'a'); cyl('steel', .05, 1.2, 6.98, 12.5, .6); cyl('dark', .08, .05, 7.04, 12.5, 1.2, 'a'); flat('drip', 2.6, 2.2, 4, S / 2, .3); flat('drip', 1.6, 1.4, 7.4, S / 2 - 3, 1); flat('drip', 1.8, 1.3, 7.2, S / 2 + 4, 2); b('chairWood', 7.8, S / 2 + 1.2, .3, .5, .6, .5, .3); cyl('blue', .15, .28, 7.2, S / 2 + .6, .14, 'y', .12); b('hose', 7.0, 2.2, .06, .8, .1, .8, .4);
};
DRESS.em = (F, X) => {
  const { cyl, b } = K(F, X), s = F.S / 2; cyl('steel', .2, .35, 1.6, s, 1.13); cyl('gray', .14, .5, 1.6, s, 1.55); cyl('steel', .17, .1, 1.6, s, 1.5); cyl('steel', .17, .1, 1.6, s, 1.78); cyl('dark', .11, .3, 1.6, s, 1.98); cyl('steel', .05, .5, 1.6, s + .35, 1.4, 's'); cyl('gray', .13, .5, 1.45, s + .7, 1.2); b('dark', 2.0, s - .45, 1.05, .3, .2, .3);
  cyl('blue', .13, 1.35, .35, 1.0, .68); cyl('steel', .05, .14, .35, 1.0, 1.42); cyl('green', .13, 1.35, .35, 1.4, .68); cyl('steel', .05, .14, .35, 1.4, 1.42); F.col(.1, .8, .6, 1.6); F.solid('rack', .4, F.S - 1.0, .9, .6, 1.8, .7);
};
DRESS.history = (F, X) => {
  const T = [['일영', '해 그림자'], ['혼천', '하늘 고리'], ['측우', '비를 재다']]; T.forEach(([h, t], i) => { const m = new THREE.MeshLambertMaterial({ map: textTexture(48, 110, null, (g) => { g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 48, 110); g.fillStyle = '#c9bc98'; g.fillRect(4, 5, 40, 100); [...h].forEach((c, k) => write(g, c, 11, 12 + k * 30, 26, { seed: i * 9 + k, pen: 1, w: 2.4, color: '26,22,18' })); write(g, t, 7, 82, 8, { seed: i, pen: 1, w: .9, color: '60,50,40' }); g.fillStyle = '#8a2a20'; g.fillRect(34, 94, 6, 6); }) }); const p = F.pt(2.4 + i * 2.3, .035, 1.65), q = new THREE.Mesh(new THREE.PlaneGeometry(.52, 1.2), m); q.position.copy(p); const c = F.pt(2.4 + i * 2.3, 1, 1.65); q.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); q.userData.floor = F.f; X.S.add(q); });
};
DRESS.principal = (F, X) => { const { cyl, b } = K(F, X); F.box('portr', F.A / 2, F.S - .03, 2.15, 3.2, .72, .03, 0, 'fit'); F.solid('trophy', F.A - .3, 1.4, .95, .45, 1.9, 1.6); b('chairWood', .35, 1.0, .5, .5, 1.0, .9); cyl('gray', .13, .3, .35, 1.0, 1.15, 'y', .08); };
DRESS.lobby = (F, X) => {
  const { cyl, flat, b } = K(F, X); b('dark', 6.6, F.S / 2, .015, 1.6, .02, 4.2); cyl('steel', .16, .5, 7.6, 1.0, .25); for (const [q, c] of [[-.05, 'navy'], [.06, 'dark'], [0, 'red']]) cyl(c, .02, .85, 7.6 + q, 1.0 + q, .5); flat('drip', 1.2, .9, 7.1, 1.2); b('navy', 5.2, F.S / 2 + 1.7, .06, .8, .07, .1, .6);
};
DRESS.observatory = (F, X) => { const { cyl, b } = K(F, X); };
DRESS.slideObs = (F, X) => { const { flat, b } = K(F, X); for (const [a, s, r] of [[8.2, .6, 0], [7.4, .6, .1]]) { b('dark', a, s, .2, .6, .38, .4, r); b('steel', a, s - .2, .3, .12, .04, .03, r); } b('navy', 8.3, 6.9, .46, .42, .04, .42, .3); b('legs', 8.3, 6.9, .23, .36, .44, .03, .3); for (const s of [2.4, 5.0]) b('dark', 4.5, s, .015, 7, .02, .04); b('memo', .03, 2.0, 1.5, .02, .2, .28); };
