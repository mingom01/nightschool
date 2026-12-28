// 사람 모형: 승객, 할머니, 기관사. 무릎이 있어서 자리에 앉을 수 있다
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
const col = (c) => new THREE.MeshLambertMaterial({ color: c });
const css = (h, k = 1) => `rgb(${[16, 8, 0].map(b => Math.min(255, ((h >> b) & 255) * k) | 0).join(',')})`;
// face: normal / sleep / old / none(얼굴 없음)
export function person(o = {}) {
  const K = { skin: 0xa48c7a, hair: 0x16110f, top: 0x2a2f3a, bottom: 0x22242a, shoe: 0x121110, face: 'normal', style: 'short', scale: 1, ...o }, g = new THREE.Group(), P = { g, K };
  const add = (geo, m, x, y, z, p) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  const tap = (m, w1, d1, w0, d0, h, x, y, z, p) => { const q = new THREE.BoxGeometry(1, h, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const up = a.getY(i) > 0; a.setX(i, a.getX(i) * (up ? w1 : w0)); a.setZ(i, a.getZ(i) * (up ? d1 : d0)); } q.computeVertexNormals(); return add(q, m, x, y, z, p); };
  const piv = (x, y, z, p = g) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const skin = col(K.skin), hair = col(K.hair), top = col(K.top), bot = col(K.bottom), shoe = col(K.shoe);
  const drawFace = (c, kind) => {
    c.fillStyle = css(K.skin); c.fillRect(0, 0, 26, 32); c.fillStyle = css(K.skin, .84); c.fillRect(0, 22, 3, 10); c.fillRect(23, 22, 3, 10); c.fillRect(0, 28, 26, 4);
    if (kind === 'none') { for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(60,40,34,${Math.random() * .16})`; c.fillRect(Math.random() * 26 | 0, 6 + Math.random() * 24 | 0, 1, 1); } c.fillStyle = css(K.skin, .9); c.fillRect(6, 12, 5, 3); c.fillRect(15, 12, 5, 3); return; }
    c.fillStyle = css(K.skin, .8); c.fillRect(12, 14, 1, 6); c.fillRect(11, 20, 4, 1);
    if (kind === 'old') { c.fillStyle = css(K.skin, .74); for (const [x, y, w] of [[5, 7, 16], [7, 4, 12], [3, 17, 4], [19, 17, 4], [8, 22, 1], [17, 22, 1], [7, 23, 1], [18, 23, 1]]) c.fillRect(x, y, w, 1); }
    c.fillStyle = css(K.hair, 1.2); c.fillRect(5, 10, 5, 1); c.fillRect(16, 10, 5, 1);
    if (kind === 'sleep') { c.fillStyle = '#17110e'; c.fillRect(6, 14, 4, 1); c.fillRect(16, 14, 4, 1); } else { c.fillStyle = '#cfc8bc'; c.fillRect(6, 13, 4, 2); c.fillRect(16, 13, 4, 2); c.fillStyle = '#17110e'; c.fillRect(7, 13, 2, 2); c.fillRect(17, 13, 2, 2); c.fillRect(6, 12, 4, 1); c.fillRect(16, 12, 4, 1); }
    c.fillStyle = '#6e4a40'; c.fillRect(10, 25, 6, 1);
  };
  const faces = {}; const faceMat = new THREE.MeshLambertMaterial(); P.setFace = (k) => { faces[k] ||= textTexture(26, 32, null, (c) => drawFace(c, k)); faceMat.map = faces[k]; faceMat.needsUpdate = true; }; P.setFace(K.face);
  for (const [k, x] of [['legL', -.088], ['legR', .088]]) { const L = P[k] = piv(x, .88, 0); tap(bot, .155, .17, .13, .145, .44, 0, -.21, 0, L); const s = P[k + '2'] = piv(0, -.42, 0, L); tap(bot, .13, .145, .105, .12, .42, 0, -.2, 0, s); tap(shoe, .095, .2, .1, .25, .07, 0, -.425, .045, s); }
  P.body = piv(0, .88, 0);
  { const f = K.front ? new THREE.MeshLambertMaterial({ map: textTexture(36, 50, css(K.top), K.front) }) : top, t = tap(top, .37, .2, .32, .2, .53, 0, .265, 0, P.body); t.material = [top, top, top, top, f, top]; tap(top, .33, .15, .39, .2, .05, 0, .55, 0, P.body); tap(K.coat ? top : bot, .33, .21, .35, .225, K.coat ? .3 : .1, 0, K.coat ? -.12 : -.04, 0, P.body); }
  for (const [k, x] of [['armL', -.215], ['armR', .215]]) { const A = P[k] = piv(x, .52, 0, P.body); tap(top, .105, .115, .085, .09, .31, 0, -.14, 0, A); const e = P[k + '2'] = piv(0, -.29, 0, A); tap(top, .084, .088, .07, .072, .25, 0, -.12, 0, e); tap(skin, .055, .05, .06, .035, .1, 0, -.29, .005, e); }
  P.head = piv(0, .575, .005, P.body); tap(skin, .085, .09, .1, .1, .1, 0, .04, 0, P.head);
  { const h = new THREE.Group(); h.position.set(0, .2, .012); P.head.add(h); const sk = tap(skin, .165, .19, .135, .165, .225, 0, 0, 0, h); sk.material = [skin, skin, hair, skin, faceMat, hair];
    if (K.style === 'perm') { for (const [x, y, z, r] of [[0, .11, -.02, .115], [-.085, .06, -.03, .07], [.085, .06, -.03, .07], [0, .03, -.1, .09], [-.05, .12, .05, .06], [.05, .12, .05, .06], [0, .13, .06, .055]]) add(new THREE.IcosahedronGeometry(r, 0), hair, x, y, z, h); }
    else { tap(hair, .15, .16, .19, .215, .055, 0, .125, -.005, h); tap(hair, .19, .07, .165, .05, .19, 0, .015, -.09, h); for (const x of [-1, 1]) tap(hair, .024, .14, .02, .08, K.style === 'long' ? .2 : .1, x * .09, K.style === 'long' ? .01 : .06, -.02, h); if (K.style === 'long') tap(hair, .19, .06, .21, .05, .3, 0, -.13, -.1, h); for (const [x, l] of [[-.055, .055], [-.01, .045], [.045, .06]]) tap(hair, .05, .026, .036, .014, l, x, .098 - l / 2, .098, h).rotation.z = -x * 1.6; }
    if (K.cap) { const cm = col(K.cap); tap(cm, .25, .27, .2, .22, .07, 0, .165, -.005, h); tap(cm, .205, .225, .2, .22, .05, 0, .115, -.005, h); tap(col(0x0c0c0e), .17, .09, .19, .07, .015, 0, .093, .135, h); add(new THREE.BoxGeometry(.035, .03, .01), col(0xa88a3a), 0, .15, .125, h); } }
  g.scale.setScalar(K.scale); g.userData.dynamic = true;
  return P;
}
export function pose(P, k, o = 0) {
  for (const q of ['legL', 'legR', 'legL2', 'legR2', 'armL', 'armR', 'armL2', 'armR2', 'body', 'head']) P[q].rotation.set(0, 0, 0);
  P.armL.rotation.z = -.05; P.armR.rotation.z = .05; P.armL2.rotation.x = P.armR2.rotation.x = -.12;
  if (k === 'sit' || k === 'drive') { P.legL.rotation.x = P.legR.rotation.x = -1.5; P.legL2.rotation.x = P.legR2.rotation.x = 1.45; P.armL.rotation.x = P.armR.rotation.x = -.42; P.armL2.rotation.x = P.armR2.rotation.x = -.8; P.armL.rotation.z = P.armR.rotation.z = 0; P.armL2.rotation.z = .5; P.armR2.rotation.z = -.5; if (k === 'drive') { P.armL.rotation.x = P.armR.rotation.x = -.8; } P.head.rotation.x = o; }
  if (k === 'read') { P.armL.rotation.x = P.armR.rotation.x = -.6; P.armL2.rotation.x = P.armR2.rotation.x = -1.2; P.head.rotation.x = .35; }
  if (k === 'hand') { P.armR.rotation.x = -1.25; P.armR2.rotation.x = -.3; }
  if (k === 'bow') { P.body.rotation.x = .5; P.head.rotation.x = .3; }
  if (k === 'strap') { P.armR.rotation.x = -2.6; P.armR2.rotation.x = -.35; P.head.rotation.x = .3; }
}
export const SITY = -.4;            // 앉으면 이만큼 내려간다 (자리 높이 45cm)
export function walk(P, dt, sp) { P.ph = (P.ph || 0) + dt * (3 + sp * 2); const a = Math.min(.6, .25 + sp * .14), s = Math.sin(P.ph); P.legL.rotation.x = s * a; P.legR.rotation.x = -s * a; P.legL2.rotation.x = Math.max(0, -s) * a; P.legR2.rotation.x = Math.max(0, s) * a; P.armL.rotation.x = -s * a * .6; P.armR.rotation.x = s * a * .6; }
export const LOOKS = [
  { top: 0x3a3228, bottom: 0x1c1c20, style: 'short', coat: 1 }, { top: 0x5a5e66, bottom: 0x20242e, style: 'long', hair: 0x2a1c14, coat: 1 }, { top: 0x24344a, bottom: 0x2a2a2c, style: 'short' }, { top: 0x6a4a3e, bottom: 0x26262c, style: 'long' },
  { top: 0x2c3a2c, bottom: 0x3a3a34, style: 'short', hair: 0x4a4844 }, { top: 0x1c1e24, bottom: 0x16171b, style: 'short', coat: 1 }, { top: 0x7a746a, bottom: 0x2a3040, style: 'long', hair: 0x0e0c0c }, { top: 0x4a2a30, bottom: 0x1e1e22, style: 'perm', hair: 0x2c2624 },
];
export const GRANNY = { skin: 0xa88c78, hair: 0xb4b0a8, top: 0x7a4456, bottom: 0x3c3a48, shoe: 0x4a4038, face: 'old', style: 'perm', scale: .9, front: (c) => { c.fillStyle = 'rgba(255,230,210,.16)'; for (let y = 0; y < 50; y += 7) for (let x = (y % 2) * 4; x < 36; x += 8) c.fillRect(x, y, 2, 2); c.fillStyle = '#2c1a20'; c.fillRect(17, 0, 2, 50); c.fillStyle = '#c8a880'; for (let y = 6; y < 50; y += 10) c.fillRect(16, y, 4, 2); } };
export const DRIVER = { skin: 0x8e8478, hair: 0x14110f, top: 0x22304a, bottom: 0x1a2234, cap: 0x1c2a44, face: 'none', front: (c) => { c.fillStyle = '#b4b2a8'; c.beginPath(); c.moveTo(12, 0); c.lineTo(24, 0); c.lineTo(18, 18); c.fill(); c.fillStyle = '#1a1c28'; c.fillRect(17, 2, 3, 15); c.fillStyle = '#a88a3a'; for (const y of [22, 31, 40]) { c.fillRect(14, y, 2, 2); c.fillRect(21, y, 2, 2); } c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(18, 18, 1, 32); } };
