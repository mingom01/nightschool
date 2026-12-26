// 2장 연출: 폴터가이스트, 칠판 글씨, 이면세계 꾸미기, 환영(과거 장면), 하람/그림자, 밤하늘 벽
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { Monster, buildMonsterModel } from '../monster.js';
import { inter, props, frameOf } from './world.js';
import { doors, rooms, roomOf, roomAt, classCols, grid, colliders, floorOfY, lineOfSight, randomNavPoint, Batch, idx, W, H, OPEN, WALL, WIN, FH } from '../level.js';
import { LAB_Z } from './config.js';
import { layout, lengthOf, pointAt, chalkSeg, write, widthOf, rngOf } from './hand.js';

let C, S, M;
export const st = { other: false, cut: null, calm: 20, seen: 0 };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), R = Math.random, col = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const otherObjs = [];          // 이면세계에서만 보이는 것
export function show(o, on) { o.visible = on; o.userData.gone = !on; }
export const at = (room, f, a, s, y) => frameOf(room, f).pt(a, s, y);
export const doorOf = (name, f, n = 0) => doors.filter(d => d.name === name && d.f === f)[n];
export const dc = (d, y = 1.1) => ({ x: (d.x0 + d.x1) / 2, y: d.f * FH + y, z: (d.z0 + d.z1) / 2 });

/* ---------- 사람 모형 (환영 속 하람·윤재, 이면세계의 하람) ---------- */
const LOOK = { haram: { skin: 0xa48c7a, hair: 0x15110f, tie: 0x5e1a1c, long: 1 }, yunjae: { skin: 0x9c8674, hair: 0x241b14, tie: 0x1e3252, glasses: 1 }, me: { skin: 0x9a8270, hair: 0x1a1512, tie: 0x5e1a1c }, ghost: { skin: 0x6f736e, hair: 0x0b0a0a, tie: 0x2c1214, long: 1, dead: 1 } };
const css = (h, k = 1) => `rgb(${[16, 8, 0].map(b => Math.min(255, ((h >> b) & 255) * k) | 0).join(',')})`;
export function person(who) {
  const K = LOOK[who], g = new THREE.Group(), P = { g, who, strands: [] };
  const add = (geo, m, x, y, z, p) => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  // 위(w1,d1)와 아래(w0,d0)의 굵기가 다른 상자
  const tap = (m, w1, d1, w0, d0, h, x, y, z, p) => { const q = new THREE.BoxGeometry(1, h, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const up = a.getY(i) > 0; a.setX(i, a.getX(i) * (up ? w1 : w0)); a.setZ(i, a.getZ(i) * (up ? d1 : d0)); } q.computeVertexNormals(); return add(q, m, x, y, z, p); };
  const piv = (x, y, z, p = g) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const skin = col(K.skin), hair = col(K.hair), navy = col(K.dead ? 0x14161c : 0x1b1f2e), pants = col(K.dead ? 0x1a1a1e : 0x2b2c33), shoe = col(0x121110);
  const face = textTexture(26, 32, css(K.skin), (c) => {
    c.fillStyle = css(K.skin, .84); c.fillRect(0, 22, 3, 10); c.fillRect(23, 22, 3, 10); c.fillRect(0, 28, 26, 4); c.fillRect(12, 14, 1, 6); c.fillStyle = css(K.skin, .7); c.fillRect(11, 20, 4, 1); c.fillRect(4, 11, 7, 1); c.fillRect(15, 11, 7, 1);
    if (K.dead) { c.fillStyle = 'rgba(8,6,8,.8)'; c.fillRect(4, 12, 7, 5); c.fillRect(15, 12, 7, 5); c.fillStyle = '#8f8f88'; c.fillRect(7, 14, 1, 1); c.fillRect(18, 14, 1, 1); c.fillStyle = 'rgba(30,8,8,.85)'; c.fillRect(20, 2, 2, 18); c.fillRect(21, 17, 1, 11); }
    else { c.fillStyle = css(K.hair, 1.2); c.fillRect(5, 10, 5, 1); c.fillRect(16, 10, 5, 1); c.fillStyle = '#cfc8bc'; c.fillRect(6, 13, 4, 2); c.fillRect(16, 13, 4, 2); c.fillStyle = '#17110e'; c.fillRect(7, 13, 2, 2); c.fillRect(17, 13, 2, 2); c.fillRect(6, 12, 4, 1); c.fillRect(16, 12, 4, 1); }
    c.fillStyle = K.dead ? '#2c1c1c' : '#6e4a40'; c.fillRect(10, 25, 6, 1); if (K.glasses) { c.strokeStyle = '#15171b'; c.strokeRect(4.5, 11.5, 7, 5); c.strokeRect(14.5, 11.5, 7, 5); c.fillStyle = '#15171b'; c.fillRect(12, 13, 2, 1); }
  });
  const front = textTexture(36, 50, css(navy.color.getHex()), (c) => {
    c.fillStyle = K.dead ? '#5f625c' : '#a9a79c'; c.beginPath(); c.moveTo(11, 0); c.lineTo(25, 0); c.lineTo(18, 25); c.fill(); c.fillStyle = css(K.tie); c.fillRect(16, 2, 4, 3); c.fillRect(17, 5, 2, 16); c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 25; i++) { c.fillRect(10 + i * .28 | 0, i, 1, 1); c.fillRect(25 - i * .28 | 0, i, 1, 1); } c.fillRect(18, 25, 1, 25); c.fillRect(5, 36, 8, 1); c.fillRect(23, 36, 8, 1); c.fillStyle = '#6d6a58'; c.fillRect(16, 29, 1, 1); c.fillRect(16, 36, 1, 1); c.fillStyle = '#8c8a7c'; c.fillRect(24, 14, 6, 2);
    if (who === 'haram' || K.dead) { c.fillStyle = '#c2a040'; c.fillRect(8, 13, 1, 3); c.fillRect(7, 14, 3, 1); } if (K.dead) { c.fillStyle = 'rgba(24,8,8,.7)'; for (let i = 0; i < 26; i++) c.fillRect(20 + R() * 15 | 0, R() * 40 | 0, 1 + R() * 3 | 0, 2 + R() * 7 | 0); }
  });
  for (const [k, x] of [['legL', -.085], ['legR', .085]]) { const L = P[k] = piv(x, .88, 0); tap(pants, .15, .17, .115, .125, .84, 0, -.42, 0, L); tap(shoe, .095, .2, .1, .25, .07, 0, -.845, .045, L); }
  P.body = piv(0, .88, 0);
  { const t = tap(navy, .37, .19, .31, .19, .53, 0, .265, 0, P.body), fm = new THREE.MeshLambertMaterial({ map: front }); t.material = [navy, navy, navy, navy, fm, navy]; tap(navy, .33, .15, .39, .19, .05, 0, .55, 0, P.body); tap(navy, .32, .2, .34, .215, .1, 0, -.04, 0, P.body); }
  for (const [k, x] of [['armL', -.215], ['armR', .215]]) { const A = P[k] = piv(x, .52, 0, P.body); tap(navy, .105, .115, .085, .09, .31, 0, -.14, 0, A); const e = piv(0, -.29, 0, A); P[k + '2'] = e; tap(navy, .084, .088, .07, .072, .25, 0, -.12, 0, e); tap(skin, .055, .05, .06, .035, .1, 0, -.29, .005, e); add(new THREE.BoxGeometry(.018, .06, .025), skin, k === 'armL' ? .035 : -.035, -.275, .015, e); }
  if (who === 'yunjae') add(new THREE.BoxGeometry(.078, .022, .078), col(0x3c58a0), 0, -.235, 0, P.armR2);
  P.head = P.neck = piv(0, .575, .005, P.body); tap(skin, .085, .09, .1, .1, .1, 0, .04, 0, P.head);
  { const h = new THREE.Group(); h.position.set(0, .2, .012); P.head.add(h); const sk = tap(skin, .165, .19, .135, .165, .225, 0, 0, 0, h); sk.material = [skin, skin, hair, skin, new THREE.MeshLambertMaterial({ map: face }), hair];
    tap(hair, .15, .16, .19, .215, .055, 0, .125, -.005, h); tap(hair, .19, .07, .165, .05, .19, 0, .015, -.09, h); for (const x of [-1, 1]) { tap(hair, .024, .14, .02, .08, K.long ? .16 : .1, x * .09, K.long ? .03 : .06, -.02, h); }
    const n = K.long ? [[-.062, .1], [-.022, .075], [.02, .09], [.06, .07]] : [[-.055, .055], [-.01, .045], [.045, .06]]; for (const [x, l] of n) { const f = tap(hair, .05, .026, .036, .014, l + (K.dead ? .075 : 0), x, .098 - (l + (K.dead ? .075 : 0)) / 2, .098, h); f.rotation.z = -x * 1.6; } }
  g.userData.dynamic = true; S.add(g); g.visible = false; return P;
}
export function pose(P, k) {
  P.armL.rotation.set(0, 0, -0.05); P.armR.rotation.set(0, 0, 0.05); P.body.rotation.set(0, 0, 0); P.head.rotation.set(0, 0, 0); P.armL2.rotation.set(-.12, 0, 0); P.armR2.rotation.set(-.12, 0, 0); P.legL.rotation.x = P.legR.rotation.x = 0;
  if (k === 'point') P.armR.rotation.x = -1.7; if (k === 'push') { P.armL.rotation.x = P.armR.rotation.x = -1.5; P.body.rotation.x = 0.25; } if (k === 'down') P.head.rotation.x = 0.55;
  if (k === 'up') P.head.rotation.x = -0.55; if (k === 'sit') { P.legL.rotation.x = P.legR.rotation.x = -1.4; } if (k === 'reach') { P.armR.rotation.x = -1.9; P.head.rotation.x = -0.2; } if (k === 'write') { P.armR.rotation.x = -1.9; P.armR2.rotation.x = -.75; P.head.rotation.x = -.12; } if (k === 'read') { P.armL.rotation.x = P.armR.rotation.x = -0.55; P.armL2.rotation.x = P.armR2.rotation.x = -1.1; P.head.rotation.x = 0.35; }
}
export const ppl = {};
// 사람 모형을 새까맣게 (1 = 그림자, 0 = 원래 색)
export function shade(P, k) { if (!P.mats) { const m = new Set(); P.g.traverse(o => { if (o.isMesh) for (const q of [].concat(o.material)) m.add(q); }); P.mats = [...m].map(q => [q, q.color.clone()]); } for (const [m, c] of P.mats) m.color.copy(c).multiplyScalar(1 - .97 * k); }

/* ---------- 초기화 ---------- */
let HR, shadow, starTex, voidMat, skyG, meteors = [], chalkCv, chalkTx, chalkMesh, ped;
export function initFx(ctx) {
  C = ctx; S = ctx.scene; M = ctx.mats;
  for (const w of ['haram', 'yunjae', 'me']) ppl[w] = person(w);
  // 하람 (이면세계에서 보이는 모습)
  HR = person('ghost'); HR.armL2.rotation.set(-.2, 0, .35); HR.armR2.rotation.set(-.15, 0, 0);
  // 그림자: 새까만 몸에 흰 눈만
  const blk = textTexture(8, 8, '#050506', () => { }), fc = textTexture(16, 16, '#040405', (c) => { c.fillStyle = '#a8aca8'; c.fillRect(4, 8, 1, 1); c.fillRect(11, 7, 2, 1); });
  const SM = buildMonsterModel({ uniform: blk, skin: blk, hair: blk, face: fc }, 'student'); SM.g.scale.set(1.05, 1.16, 1.05); SM.g.userData.dynamic = true; S.add(SM.g);
  SM.g.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.map === fc) m.emissive.set(0x888888), m.emissiveMap = fc; });
  shadow = new Monster(SM, ctx.snd); ctx.monsters.push(shadow); st.shadow = shadow; shadow.allowOutdoor = true;
  // 밤하늘 벽
  starTex = textTexture(128, 128, '#020309', (c) => { for (let i = 0; i < 190; i++) { c.fillStyle = `rgba(${210 + R() * 45 | 0},${210 + R() * 30 | 0},255,${0.25 + R() * 0.75})`; c.fillRect(R() * 128 | 0, R() * 128 | 0, 1, 1); } c.fillStyle = 'rgba(120,60,140,0.10)'; for (let i = 0; i < 8; i++) c.fillRect(R() * 100, R() * 100, 40, 14); }); starTex.wrapS = starTex.wrapT = THREE.RepeatWrapping;
  voidMat = new THREE.MeshBasicMaterial({ map: starTex, side: THREE.DoubleSide, fog: false });
  // 이면세계 하늘: 별똥별 (붉은 달은 sky.js)
  skyG = new THREE.Group(); skyG.userData.dynamic = true; S.add(skyG); skyG.visible = false;
  for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 4), new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false, transparent: true, depthWrite: false })); m.userData.t = R() * 6; skyG.add(m); meteors.push(m); }
  buildDecals(); buildCeilingChairs(); buildChalk(); ped = null;
}

/* ---------- 이면세계에서만 보이는 낙서·의자 ---------- */
function buildDecals() {
  const words = [['내가 먼저 봤어'], ['강하람', '서윤재'], ['2등', '2등', '2등', '3등'], ['한 칸만 더 있었으면'], ['왜 말 안 했어'], ['서윤재'], ['월요일에 말할게'], ['지우지 마'], ['11/3'], ['나도 있었는데']];
  const base = (map) => new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const mk = (w, i) => { const sz = 20, wd = Math.ceil(Math.max(...w.map(q => widthOf(q, sz, { seed: i + 3 }))) + 14), h = w.length * 24 + 10, col = i % 3 ? '18,14,18' : '150,150,142', t = textTexture(wd, h, null, (c) => { c.clearRect(0, 0, wd, h); w.forEach((q, k) => { write(c, q, 6 + k * 2, 4 + k * 24, sz, { seed: i + 3 + (w[k] === w[0] ? k * 5 : k), color: col, w: 1.7, wob: 1.3 }); }); if (w[1] === '서윤재') { c.fillStyle = `rgba(${col},.9)`; for (let k = 0; k < 5; k++) for (let x = 6; x < wd - 10; x++) if (R() < .8) c.fillRect(x, 36 + k * 3 + Math.sin(x * .5 + k) * 2 | 0, 1, 1); } }); return [base(t), wd / 74, h / 74]; };
  const mats = words.map(mk), hand = base(textTexture(16, 18, null, (c) => { c.clearRect(0, 0, 16, 18); c.fillStyle = 'rgba(24,14,14,.8)'; c.fillRect(4, 8, 8, 8); for (let i = 0; i < 4; i++) c.fillRect(4 + i * 2, 1 + Math.abs(i - 1.5) * 1.5, 1, 8); c.fillRect(1, 9, 3, 2); for (let i = 0; i < 40; i++) c.clearRect(R() * 16 | 0, R() * 18 | 0, 1, 1); }));
  let n = 0; const used = [];
  for (let tr = 0; tr < 9000 && n < 58; tr++) {
    const f = R() * 3 | 0, i = 3 + (R() * (W - 6) | 0), j = 3 + (R() * (H - 6) | 0), G = grid[f]; if (G[idx(i, j)] !== OPEN) continue;
    const r = rooms[roomAt[f][idx(i, j)]]; if (!r || r.outdoor || used.some(u => u[0] === f && Math.hypot(u[1] - i, u[2] - j) < 11)) continue;
    for (const [dx, dz, rot] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
      const ok = [-2, -1, 0, 1, 2].every(k => { const a = i + (dz ? k : 0), b = j + (dx ? k : 0); return G[idx(a, b)] === OPEN && G[idx(a + dx, b + dz)] === WALL; }); if (!ok) continue;
      const h = f === 0 && R() < 0.5, [mt, w, ht] = h ? [hand, 0.2, .23] : mats[n % mats.length], k = h ? 1 : .8 + R() * .5; if (w * k > 2.3) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, ht * k), mt); m.position.set((i + 0.5) * 0.5 + dx * 0.235, f * FH + (h ? 0.7 + R() * 0.9 : 0.9 + R() * 0.7), (j + 0.5) * 0.5 + dz * 0.235); m.rotation.y = rot; m.rotation.z = (R() - 0.5) * 0.12; m.userData.floor = f; S.add(m); otherObjs.push(m); show(m, false); used.push([f, i, j]); n++; break;
    }
  }
}
// 천장에 거꾸로 붙은 의자는 1-3 교실에만
function buildCeilingChairs() {
  const B = new Batch();
  for (const r of rooms) if (r.name === '1-3 교실') {
    const b = r.f * FH;
    for (let x = r.x0 + 1.4; x < r.x1 - 2.2; x += 1.35) for (const z of classCols(r.z1 - r.z0).map(q => r.z0 + q)) { if (R() < .12) continue; const q = (R() - .5) * .25, y = b + 2.98; B.box('chair', x, y - 0.46, z, 0.38, 0.03, 0.38, q); B.box('chair', x + 0.18 * Math.cos(q), y - 0.76, z - 0.18 * Math.sin(q), 0.03, 0.4, 0.36, q); for (const [a, c] of [[-0.16, -0.16], [0.16, 0.16], [-0.16, 0.16], [0.16, -0.16]]) B.box('legs', x + a * Math.cos(q) + c * Math.sin(q), y - 0.23, z - a * Math.sin(q) + c * Math.cos(q), 0.025, 0.46, 0.025, q); }
  }
  for (const m of B.build(M, S)) { otherObjs.push(m); show(m, false); }
}
export const addOther = (o) => { otherObjs.push(o); show(o, st.other); return o; };
export function setOther(on) {
  st.other = on; for (const o of otherObjs) show(o, on); skyG.visible = on;
  if (on) { C.setFog(0x07060a, 0.088); C.ambient.color.set(0x746470); C.ambient.intensity = 0.16; C.hemi.color.set(0x4e3c4c); C.hemi.intensity = 0.18; M.window.emissive.set(0x3a1412); M.window.emissiveIntensity = 0.7; }
  else { C.setFog(0x020306, 0.09); C.ambient.color.set(0x6a70a0); C.ambient.intensity = 0.13; C.hemi.color.set(0x405078); C.hemi.intensity = 0.14; M.window.emissive.set(0x0a1020); M.window.emissiveIntensity = 0.6; }
  if (C.sky) C.sky.mood(on ? 'other' : 'real');
}

/* ---------- 1-3 칠판: 왼쪽 분필 칠판 하나에 손글씨 ---------- */
const BW = 256, BH = 154; export const BOARD_S = 1.9;
let live = null, stick = null;
function buildChalk() {
  chalkCv = document.createElement('canvas'); chalkCv.width = BW; chalkCv.height = BH; chalkTx = new THREE.CanvasTexture(chalkCv); chalkTx.magFilter = chalkTx.minFilter = THREE.NearestFilter; chalkTx.colorSpace = THREE.SRGBColorSpace; chalkTx.generateMipmaps = false;
  const F = frameOf('1-3 교실', 1);
  chalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.16), new THREE.MeshLambertMaterial({ map: chalkTx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); chalkMesh.position.copy(F.pt(0.04, BOARD_S, 1.5)); chalkMesh.rotation.y = F.th + Math.PI / 2; chalkMesh.userData.floor = 1; S.add(chalkMesh); chalkMesh.updateMatrixWorld(true); show(chalkMesh, false); chalkMesh.renderOrder = 2;
  stick = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .075, 6), col(0xc8c8c0)); stick.userData.dynamic = true; stick.castShadow = true; S.add(stick); stick.visible = false;
}
const onBoard = (x, y, out = .03) => chalkMesh.localToWorld(V3((x / BW - .5) * 1.96, (.5 - y / BH) * 1.16, out));
const HELP = ['도와줘', 38, 30, 56, { seed: 3, wob: 1.3 }], W0 = '226,228,216';
// 획마다 언제 쓰는지: 처음엔 머뭇거리고 갈수록 급해진다. 마지막 획은 칠판 밑까지 끌린다
function helpStrokes() {
  const L = layout(...HELP), pace = [[1.0, .42, .9], [.62, .2, .45], [.3, .07, 0]]; let t = 0, pi = 0; const out = [];
  L.forEach((q, n) => { const [d, gap, rest] = pace[q.i]; if (n && q.i !== pi) { t += pace[pi][2]; pi = q.i; } let p = q.pts, len = lengthOf(p), T = d * (.45 + len / 60), w = 4.6 + q.i * .5; if (n === L.length - 1) { const [x, y] = p.at(-1); p = p.concat([[x + 1, y + 16], [x - 1.5, y + 32], [x - 4, BH - 5]]); len = lengthOf(p); T = 1.15; } out.push({ pts: p, len, t0: t, t1: t + T, w, i: q.i }); t += T + gap; });
  out.end = t; return out;
}
export function scrape(p, dur, v = 1) { const s = C.snd; if (!s.ctx) return; const t = s.t, n = s.src(s.white, true), bp = s.filt('bandpass', 2300 + R() * 1300, 2.4), g = s.gain(0.0001, s.pan(p)); n.connect(bp); bp.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5 * v, t + .03); for (let k = .08; k < dur; k += .07) g.gain.linearRampToValueAtTime((.18 + R() * .34) * v, t + k); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .04); n.start(t, R()); n.stop(t + dur + .1); }
export function helpStart(speed = 1) { clearChalk(); show(chalkMesh, true); live = { S: helpStrokes(), t: 0, speed, r: rngOf(77) }; stick.visible = true; stick.position.copy(onBoard(30, BH - 4, .05)); stick.rotation.set(1.35, 0, .4); return live.S.end / speed; }
// 분필 끝의 자리를 돌려준다. 다 쓰면 null
export function helpUpdate(dt) {
  if (!live) return null; const L = live; L.t += dt * L.speed; const g = chalkCv.getContext('2d'); let tip = null;
  for (const q of L.S) {
    if (L.t < q.t0) { if (!tip) { const pv = L.S[L.S.indexOf(q) - 1], a = pv ? pv.pts.at(-1) : [30, BH - 4], b = q.pts[0], u = Math.max(0, Math.min(1, 1 - (q.t0 - L.t) / .3)); tip = onBoard(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, .05); } break; }
    if (q.done) continue; if (!q.on) { q.on = 1; q.d = 0; scrape(onBoard(...q.pts[0]), (q.t1 - q.t0) / L.speed, .8 + q.i * .35); C.snd.click(); }
    const d = Math.min(q.len, (L.t - q.t0) / (q.t1 - q.t0) * q.len); chalkSeg(g, q.pts, q.d, d, q.w, W0, L.r); q.d = d; chalkTx.needsUpdate = true; tip = onBoard(...pointAt(q.pts, d), .035); if (L.t >= q.t1) q.done = 1; else break;
  }
  if (L.t >= L.S.at(-1).t1 && L.S.at(-1).done) { live = null; return null; }
  if (tip) { stick.position.copy(tip); stick.rotation.z = .4 + Math.sin(L.t * 9) * .08; } return tip;
}
export const chalkDrop = { v: null, start() { this.v = V3((R() - .5) * .4, .2, 0); C.snd.clunk && C.snd.click(); }, update(dt) { if (!this.v) return; this.v.y -= 9.8 * dt; stick.position.addScaledVector(this.v, dt); stick.rotation.x += dt * 14; if (stick.position.y < FH + .015) { stick.position.y = FH + .015; C.snd.click(); setTimeout(() => C.snd.click(), 130); this.v = null; } } };
export const hideStick = () => { stick.visible = false; };
export function boardText(items, bg) { clearChalk(); const g = chalkCv.getContext('2d'); if (bg) bg(g); for (const [t, x, y, z, o] of items) write(g, t, x, y, z, { color: W0, ...o }); chalkTx.needsUpdate = true; show(chalkMesh, true); }
// 다 써진 "도와줘" + 아래에 작은 글
export function help(foot) { live = null; clearChalk(); show(chalkMesh, true); const g = chalkCv.getContext('2d'), r = rngOf(77); for (const q of helpStrokes()) chalkSeg(g, q.pts, 0, q.len, q.w, W0, r); if (foot) write(g, foot, 26, 112, 21, { color: W0, seed: 6, w: 2.1 }); chalkTx.needsUpdate = true; }
export const thanks = () => boardText([['고마워', 44, 34, 48, { seed: 9 }], ['강하람', 40, 108, 21, { seed: 4, w: 2 }], ['서윤재', 136, 106, 22, { seed: 21, w: 2 }]]);
export const hideChalk = () => show(chalkMesh, false);
export function clearChalk() { chalkCv.getContext('2d').clearRect(0, 0, BW, BH); chalkTx.needsUpdate = true; }

/* ---------- 폴터가이스트 물건 ---------- */
const thrown = [], shake = [];
export function mkChair(K = 'chair') { const g = new THREE.Group(), b = (m, w, h, d, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); }; b(M[K], 0.38, 0.03, 0.38, 0, 0.44, 0); b(M[K], 0.03, 0.4, 0.36, 0.18, 0.72, 0); for (const [x, z] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16]]) b(M.legs, 0.025, 0.44, 0.025, x, 0.22, z); return g; }
export function mkDesk() { const g = new THREE.Group(), b = (m, w, h, d, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); }; b(M.deskWhite, 0.5, 0.03, 0.65, 0, 0.72, 0); b(M.gray, 0.44, 0.14, 0.58, 0, 0.62, 0); for (const [x, z] of [[-.21, -.29], [.21, -.29], [-.21, .29], [.21, .29]]) b(M.legs, 0.03, 0.7, 0.03, x, 0.35, z); return g; }
export function mkThing(k) {
  if (k === 'chair') return mkChair(); if (k === 'desk') return mkDesk();
  const geo = { book: [0.24, 0.05, 0.32], jar: null, tray: [0.4, 0.03, 0.3], box: [0.4, 0.35, 0.4] }[k], m = geo ? new THREE.Mesh(new THREE.BoxGeometry(...geo), k === 'book' ? [M.red, M.blue, M.green][R() * 3 | 0] : k === 'tray' ? M.metal : M.box) : new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 7), M.glass); m.castShadow = true; return m;
}
export function put(o, p, rotY = 0) { o.position.copy(p); o.rotation.y = rotY; o.userData.floor = Math.max(0, Math.floor((p.y + 0.05) / FH)); o.userData.dynamic = true; S.add(o); return o; }
// 던지기: v 속도. 바닥에 닿으면 튕기고 멈춤
export function toss(k, p, v, o = {}) { const m = put(typeof k === 'string' ? mkThing(k) : k, V3(p.x, p.y, p.z), R() * 6); thrown.push({ m, v: V3(v.x, v.y, v.z), w: V3(R() * 6 - 3, R() * 6 - 3, R() * 6 - 3), y: Math.floor((p.y + 0.05) / FH) * FH, n: 0, delay: o.delay || 0, glass: k === 'jar', big: k === 'chair' || k === 'desk', life: o.life || 40 }); return m; }
export function rattle(o, dur, amp = 0.03) { shake.push({ o, t: dur, amp, p: o.position.clone(), r: o.rotation.clone() }); }
export const slides = [];      // 바닥을 끌려가는 물건 {m, to, sp, done}
export function slide(m, to, sp, done) { slides.push({ m, to, sp, done, st: 0 }); }
function physics(dt) {
  for (let i = thrown.length - 1; i >= 0; i--) {
    const q = thrown[i]; if (q.delay > 0) { q.delay -= dt; continue; } q.life -= dt; if (q.life <= 0) { S.remove(q.m); thrown.splice(i, 1); continue; } if (q.rest) continue;
    q.v.y -= 9.8 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.w.x * dt; q.m.rotation.y += q.w.y * dt; q.m.rotation.z += q.w.z * dt;
    const c = grid[Math.min(3, Math.floor((q.y + 0.1) / FH))][idx(Math.floor(q.m.position.x * 2), Math.floor(q.m.position.z * 2))]; if (c === WALL || c === WIN) { q.v.x *= -0.35; q.v.z *= -0.35; q.m.position.addScaledVector(q.v, dt * 3); if (!q.hit) { q.hit = 1; C.snd.thud(q.m.position, 1); } }
    if (q.m.position.y < q.y + 0.06) { q.m.position.y = q.y + 0.06; q.n++; if (q.glass && q.n === 1) { C.snd.glass(q.m.position); q.m.visible = false; q.rest = true; continue; } C.snd.thud(q.m.position, q.big ? 1.2 : 0.5); q.v.y = Math.abs(q.v.y) * 0.3; q.v.x *= 0.5; q.v.z *= 0.5; q.w.multiplyScalar(0.4); if (q.n > 2) q.rest = true; }
  }
  for (let i = shake.length - 1; i >= 0; i--) { const q = shake[i]; q.t -= dt; q.o.position.set(q.p.x + (R() - .5) * q.amp, q.p.y + R() * q.amp * 0.6, q.p.z + (R() - .5) * q.amp); q.o.rotation.z = q.r.z + (R() - .5) * q.amp; if (q.t <= 0) { q.o.position.copy(q.p); q.o.rotation.copy(q.r); shake.splice(i, 1); } }
  for (let i = slides.length - 1; i >= 0; i--) { const q = slides[i], d = V3(q.to.x - q.m.position.x, 0, q.to.z - q.m.position.z), L = d.length(); q.st -= dt; if (q.st <= 0) { q.st = 0.35; C.snd.creak(q.m.position); } if (L < q.sp * dt) { q.m.position.x = q.to.x; q.m.position.z = q.to.z; slides.splice(i, 1); C.snd.thud(q.m.position, 1.2); q.done && q.done(); } else q.m.position.addScaledVector(d.multiplyScalar(1 / L), q.sp * dt); }
}
export function slam(d, open = 0) { if (!d) return; d.target = open; if (!open) d.open = Math.min(d.open, 0.4); C.snd.slam(dc(d)); }

/* ---------- 밤하늘로 끊긴 자리 ---------- */
export const voids = {};
export function voidWall(id, f, x0, x1, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 3.0), voidMat); m.position.set((x0 + x1) / 2, f * FH + 1.5, z); m.userData.floor = f; S.add(m); show(m, false);
  const c = { x0, x1, z0: z - 0.12, z1: z + 0.12 }, o = { kind: 'void', pos: V3((x0 + x1) / 2, f * FH + 1.4, z), f, label: '밤하늘', data: { id }, active: true }; inter.push(o);
  voids[id] = { m, c, f, o, on: false }; return voids[id];
}
export function setVoid(id, on, seen = true) {
  const v = voids[id]; if (v.on !== on) { v.on = on; const L = colliders[v.f]; if (on) L.push(v.c); else { const k = L.indexOf(v.c); if (k >= 0) L.splice(k, 1); } }
  v.o.active = on; show(v.m, on && seen);
}

/* ---------- 하람 나타나기 (해치지 않음) ---------- */
let ha = null;
export function haram(p, o = {}) { const y = Math.floor((p.y + 0.3) / FH) * FH; ha = { t: 0, life: o.life || 6, vanish: o.vanish ?? 0.7, look: 0, near: o.near ?? 2.2, face: o.face, walk: o.walk, quiet: o.quiet }; HR.g.position.set(p.x, y + (o.dy || 0), p.z); HR.g.visible = true; HR.neck.rotation.set(0.3, 0, 0); HR.body.rotation.set(0.05, 0, 0); HR.armL.rotation.set(0, 0, -0.05); HR.armR.rotation.set(o.reach ? -1.4 : 0, 0, 0.05); HR.g.rotation.y = o.yaw ?? Math.atan2(C.P.pos.x - p.x, C.P.pos.z - p.z); return ha; }
export const haramOn = () => !!ha;
export function haramGo(snd = true) { if (!ha) return; ha = null; HR.g.visible = false; if (snd) C.lightsFlicker(0.6); }
export const haramModel = () => HR;
function haramUpdate(dt) {
  if (!ha) return; ha.t += dt; const P = C.P, g = HR.g, hd = V3(g.position.x, g.position.y + 1.6, g.position.z), d = Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z);
  if (!ha.face) g.rotation.y = Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z); HR.neck.rotation.z = Math.sin(ha.t * 31) * 0.06 + (Math.sin(ha.t * 1.7) > 0.8 ? 0.6 : 0);
  if (ha.walk) { g.position.addScaledVector(ha.walk, dt); HR.legL.rotation.x = Math.sin(ha.t * 7) * 0.5; HR.legR.rotation.x = -Math.sin(ha.t * 7) * 0.5; } else HR.legL.rotation.x = HR.legR.rotation.x = 0;
  const see = P.lookingAt(hd, 0.5) && lineOfSight(C.camera.position, hd);
  if (see) { if (!ha.look && !ha.quiet) { C.snd.jolt(0.8); } ha.look += dt; }
  if (ha.look > ha.vanish || d < ha.near || ha.t > ha.life) { if (d < ha.near && !ha.quiet) { C.snd.jolt(1); } haramGo(); }
}

/* ---------- 환영 / 컷신 ---------- */
// {dur, cam:(t)=>[pos, look], ev:[[t, fn]], end}
export function runCut(c) { st.cut = { ...c, t: 0, ev: c.ev.slice().sort((a, b) => a[0] - b[0]) }; C.G.state = 'cut'; document.getElementById('hud').classList.add('cine'); }
export function skipCut() { const c = st.cut; if (!c || c.noSkip || c.t < 0.8) return; for (const e of c.ev) if (e[2]) e[1](); finishCut(); }
function finishCut() { const c = st.cut; st.cut = null; C.G.state = 'play'; document.getElementById('hud').classList.remove('cine'); C.sub('', 0.1); c.end && c.end(); }
export function cutCam(cam) {
  const c = st.cut; if (!c) return null; const [p, l] = c.cam(c.t); cam.position.copy(p); cam.rotation.order = 'YXZ'; cam.up.set(0, 1, 0); cam.lookAt(l); if (c.sh) { cam.rotation.x += (R() - .5) * c.sh; cam.rotation.y += (R() - .5) * c.sh; } cam.updateMatrixWorld(); return { flash: c.flash ?? 0.001 };
}
function cutUpdate(dt) { const c = st.cut; if (!c) return; c.t += dt; while (c.ev.length && c.ev[0][0] <= c.t) c.ev.shift()[1](); if (c.up) c.up(c.t, dt); if (c.t >= c.dur) finishCut(); }
let vl = null;
export function visionLight(on, tint = 0x9ab0e0) {
  if (on) { C.setFog(0x182030, 0.045); C.ambient.color.set(tint); C.ambient.intensity = 1.35; C.hemi.color.set(tint).lerp(new THREE.Color(0xffffff), .3); C.hemi.intensity = 0.7; for (const o of otherObjs) show(o, false); skyG.visible = false; }
  else setOther(st.other);
  vl = on;
}
export function place(who, p, yaw, ps = '') { const P = ppl[who]; P.g.visible = true; P.g.position.copy(p); P.g.rotation.set(0, yaw, 0); pose(P, ps); return P; }
export function hideAll() { for (const k in ppl) ppl[k].g.visible = false; }

/* ---------- 이면세계 상시 공포 ---------- */
const lines = ['너도 못 들은 척할 거야?', '이름 넣어준다고 했잖아.', '거기 아니야.', '월요일에 말하려고 했어.', '나 아직 여기 있는데.', '하람아, 어디 있어.'];
let lastKind = -1;
function ambientScare() {
  const { P, snd, G } = C, f = floorOfY(P.pos.y + 0.2), near = doors.filter(d => d.f === f && !d.locked && d.kind !== 'window' && Math.hypot((d.x0 + d.x1) / 2 - P.pos.x, (d.z0 + d.z1) / 2 - P.pos.z) < 13), b = V3(P.pos.x - P.lookDir.x * 1.6, P.pos.y + 1.5, P.pos.z - P.lookDir.z * 1.6);
  let k; do k = R() * 11 | 0; while (k === lastKind); lastKind = k;
  const room = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2), inR = (x, z) => { const r = roomOf(x, z, P.pos.y + 0.2); return r && grid[f][idx(Math.floor(x * 2), Math.floor(z * 2))] === OPEN; };
  if (k === 0 && near.length) { const d = near[R() * near.length | 0]; slam(d, d.target > 0.5 ? 0 : 1); G.shake = 0.2; }
  else if (k === 1) { let n = 0; const go = () => { if (n++ < 7 && G.state !== 'dead') { snd.step(0.5, true); snd.thud({ x: P.pos.x - P.lookDir.x * (5 - n * 0.6), y: P.pos.y, z: P.pos.z - P.lookDir.z * (5 - n * 0.6) }, 0.7); setTimeout(go, 300 - n * 18); } }; go(); }      // 뒤에서 뛰어옴
  else if (k === 2 || k === 8) { // 복도 저편의 하람
    for (let i = 0; i < 24; i++) { const a = Math.atan2(P.lookDir.x, P.lookDir.z) + (R() - .5) * 1.1, r = 6 + R() * 8, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (inR(x, z) && lineOfSight(C.camera.position, { x, y: P.pos.y + 1.6, z })) { C.lightsFlicker(0.5); haram(V3(x, P.pos.y, z), { life: 5, vanish: 0.55 }); return; } } C.lightsFlicker(1.6); snd.whisper(b);
  } else if (k === 3) { C.lightsFlicker(2); snd.whisper(b); if (R() < 0.6) C.sub('"' + lines[R() * lines.length | 0] + '"', 2.6); }
  else if (k === 4) { for (let i = 0; i < 3; i++) { const a = R() * 6.28, x = P.pos.x + Math.sin(a) * 3, z = P.pos.z + Math.cos(a) * 3; if (inR(x, z)) toss(room && /실험|약품|조리|급식/.test(room.name) ? (R() < .5 ? 'jar' : 'tray') : 'book', V3(x, P.pos.y + 1.8, z), V3(-Math.sin(a) * 2.4 + R() - .5, 1.2, -Math.cos(a) * 2.4 + R() - .5), { delay: i * 0.35, life: 20 }); } }
  else if (k === 5) { snd.knock({ x: P.pos.x, y: P.pos.y + 2.9, z: P.pos.z }, 4); setTimeout(() => snd.creak({ x: P.pos.x + 1, y: P.pos.y + 2.9, z: P.pos.z }), 1300); }
  else if (k === 6) { for (let i = 0; i < Math.min(5, near.length); i++) setTimeout(() => snd.rattle(), i * 260); }
  else if (k === 7) { snd.voice(1.6, 0.7 + R() * 0.3, 0.22, 1.8); }
  else if (k === 9) { haram(b, { life: 4, vanish: 0.35, near: 0.6 }); snd.breath(b, 1.3); }      // 바로 뒤
  else { const a = Math.atan2(P.lookDir.x, P.lookDir.z), x = P.pos.x + Math.sin(a) * 4, z = P.pos.z + Math.cos(a) * 4; if (inR(x, z) && room && !room.outdoor) toss(R() < .6 ? 'chair' : 'desk', V3(x, P.pos.y + 2.3, z), V3((R() - .5) * 1.2, 0, (R() - .5) * 1.2), { life: 60 }); else snd.distantScream({ x: P.pos.x + 12, y: P.pos.y, z: P.pos.z + 5 }); }
}
/* ---------- 그림자 추격 ---------- */
export function hunt(p, o = {}) { shadow.floors = o.floors || null; shadow.wake(p); shadow.hunt = true; shadow.tame = !!o.tame; shadow.calmT = o.head || 0; shadow.state = 'patrol'; shadow.wait = o.head || 0; st.huntT = o.time || 45; st.huntEnd = o.end; shadow.mul = o.mul || 1; C.snd.alarm(1); C.snd.distantScream({ x: p.x, y: p.y + 1.6, z: p.z }); C.G.fear = 1; }
export function calmShadow() { shadow.state = 'dormant'; shadow.M.g.visible = false; shadow.hunt = false; shadow.path = null; st.huntT = 0; }
export const hunting = () => shadow.state !== 'dormant';
// 틀렸을 때: 가까운 다른 방에서 그림자가 깨어남
export function summon() {
  if (hunting()) return; const P = C.P, f = floorOfY(P.pos.y + 0.2), side = (z) => (z < LAB_Z), c = rooms.filter(r => r.f === f && !r.outdoor && side(r.z0) === side(P.pos.z) && !/엘리베이터|약품실/.test(r.name)).map(r => [Math.hypot((r.x0 + r.x1) / 2 - P.pos.x, (r.z0 + r.z1) / 2 - P.pos.z), r]).filter(q => q[0] > 20).sort((a, b) => a[0] - b[0]);
  for (const [, r] of c.slice(0, 5)) { const p = randomNavPoint(f, r); if (p) { hunt(p, { time: 34, head: 5.5, floors: [f], mul: 0.92 }); C.sub('발소리가 온다. 청소함에 숨자.', 3.5); return; } }
}

export function updateFx(dt) {
  physics(dt); haramUpdate(dt); cutUpdate(dt); starTex.offset.x += dt * 0.004; starTex.offset.y += dt * 0.012;
  skyG.position.copy(C.camera.position);
  if (skyG.visible) for (const m of meteors) { m.userData.t -= dt; if (m.userData.t <= 0) { m.userData.t = 5 + R() * 12; const a = R() * 6.28; m.position.set(Math.sin(a) * 40, 34 + R() * 10, Math.cos(a) * 40); m.userData.v = V3((R() - .5) * 22, -20 - R() * 10, (R() - .5) * 22); } if (m.userData.v) { m.position.addScaledVector(m.userData.v, dt); m.lookAt(m.position.clone().add(m.userData.v).add(skyG.position)); m.material.opacity = Math.min(1, m.userData.t); } }
  if (C.G.state !== 'play') return;
  if (st.other && !st.lockIn && !hunting() && !st.mute) { st.calm -= dt; if (st.calm <= 0) { st.calm = 38 + R() * 50; ambientScare(); } }
  if (hunting() && shadow.hunt) { st.huntT -= dt; if (st.huntT <= 0 && !st.huntHold) { calmShadow(); C.sub('갔나.', 2.5); st.huntEnd && st.huntEnd(); } }
}
export function haramNoVanish() { }
