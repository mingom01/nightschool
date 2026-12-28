// 5장 원룸. x 동쪽, z 남쪽(현관 쪽). 방 3~7.5 x 2.5~7, 현관 쪽 3~5 x 7~9.5, 욕실 5.5~7.5 x 7.5~9.5, 벽 뒤 8~10 x 2.5~9.5, 복도 z 10~12
import * as THREE from '../../lib/three.module.min.js';
import { addRoom, addDoor, addCollider, colliders, noDraw, idx, C, Batch, buildShell, pack } from '../level.js';
import { textTexture } from '../textures.js';
import { write } from '../science/hand.js';
import { K } from './codes.js';

export const inter = [], props = { lights: [], doors: {} };
export let mats = null;
const R = Math.random, PI = Math.PI; let B, SC;
const L = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o }), col = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const rgb = (c, k) => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
export const txt = (g, s, x, y, c, z = 12, al = 'left') => { g.fillStyle = c; g.font = `${z}px Galmuri11, monospace`; g.textAlign = al; g.fillText(s, x, y); g.textAlign = 'left'; };
export function speck(g, x0, y0, w, h, c, a) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { g.fillStyle = rgb(c, 1 - a + R() * a * 2); g.fillRect(x, y, 1, 1); } }
const pen = (g, s, x, y, z, c = '34,40,70', o = {}) => write(g, s, x, y, z, { pen: 1, color: c, w: Math.max(1, z * .1), ...o });
export function add(kind, x, y, z, label, data = {}) { const o = { kind, pos: new THREE.Vector3(x, y, z), f: 0, label, data, active: true }; inter.push(o); return o; }
export const it = (k) => inter.find(o => o.kind === k);
export function plane(mat, w, h, x, y, z, ry = 0, rx = 0, p = SC) { if (!mat.polygonOffset) { mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = -6; } const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; p.add(m); return m; }

/* ---------------- 그림 ---------------- */
function makeMats(T) {
  // 도배지: 싼 실크벽지. 위쪽이 누렇고 이음매가 살짝 떴다
  const wp = textTexture(96, 102, null, (g) => {
    for (let y = 0; y < 102; y++) for (let x = 0; x < 96; x++) { const w = (Math.sin(x * .39 + Math.sin(y * .13) * 2) + Math.sin(x * .785)) * .012, k = .985 + w + R() * .03 - (y < 14 ? (14 - y) * .006 : 0); g.fillStyle = rgb([190, 184, 166], k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = 'rgba(70,60,44,.28)'; g.fillRect(63, 0, 1, 97); g.fillStyle = 'rgba(255,250,235,.16)'; g.fillRect(64, 0, 1, 97);
    g.fillStyle = '#6e5a42'; g.fillRect(0, 98, 96, 4); g.fillStyle = '#4a3a2a'; g.fillRect(0, 97, 96, 1);
  });
  // 장판: 나무무늬 비닐
  const vinyl = textTexture(128, 128, null, (g) => {
    for (let r = 0; r < 8; r++) { const cut = (r * 47 + 20) % 128, tn = [.94 + R() * .12, .94 + R() * .12], gr = Array.from({ length: 16 }, () => .96 + R() * .07); for (let y = 0; y < 16; y++) { let run = 1; for (let x = 0; x < 128; x++) { if (R() < .05) run = .95 + R() * .09; g.fillStyle = rgb([158, 122, 76], tn[x < cut ? 0 : 1] * gr[y] * run * (y ? 1 : .78)); g.fillRect(x, r * 16 + y, 1, 1); } } g.fillStyle = 'rgba(60,40,20,.35)'; g.fillRect(cut, r * 16 + 1, 1, 15); }
  });
  const cement = textTexture(64, 64, null, (g) => { speck(g, 0, 0, 64, 64, [96, 92, 84], .08); });
  const door = textTexture(64, 136, null, (g) => { speck(g, 0, 0, 64, 136, [92, 100, 96], .03); g.strokeStyle = 'rgba(20,24,22,.5)'; g.strokeRect(6.5, 8.5, 51, 52); g.strokeRect(6.5, 68.5, 51, 58); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(7, 9, 50, 1); g.fillRect(7, 69, 50, 1); for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(20,16,10,${R() * .22})`; g.fillRect(R() * 62 | 0, 90 + R() * 44 | 0, 1 + R() * 3 | 0, 1); } });
  const wood = textTexture(48, 96, null, (g) => { for (let x = 0; x < 48; x++) { const k = .94 + R() * .1; for (let y = 0; y < 96; y++) { g.fillStyle = rgb([168, 154, 128], k * (.985 + R() * .03)); g.fillRect(x, y, 1, 1); } } g.strokeStyle = 'rgba(50,38,22,.35)'; g.strokeRect(.5, .5, 47, 95); });
  const brick = textTexture(96, 96, '#3c3a36', (g) => { for (let r = 0; r < 12; r++) for (let c = -1; c < 6; c++) { const k = .72 + R() * .45; speck(g, c * 16 + (r % 2) * 8 + 1, r * 8 + 1, 14, 6, [104 * k, 62 * k, 50 * k], .08); } });
  const lobby = textTexture(32, 102, null, (g) => { speck(g, 0, 0, 32, 62, [150, 146, 130], .04); speck(g, 0, 62, 32, 40, [84, 92, 84], .05); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 61, 32, 1); g.fillRect(0, 98, 32, 4); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(40,34,22,${R() * .2})`; g.fillRect(R() * 32 | 0, R() * 90 | 0, 1, 5 + R() * 24); } });
  const m = {
    default: col(0x777777), wall: L(T.wallBare), wp: L(wp), tile: L(T.tileWall), bare: L(T.wallBare), lobby: L(lobby), vinyl: L(vinyl), cement: L(cement), floorTile: L(T.floorTile), floorHall: L(T.concrete), floorConcrete: L(T.concrete),
    ceiling: L(textTexture(48, 48, null, (g) => { speck(g, 0, 0, 48, 48, [176, 172, 158], .025); g.fillStyle = 'rgba(60,54,40,.14)'; for (let i = 0; i < 30; i++) g.fillRect(R() * 47 | 0, R() * 47 | 0, 1, 1); })), bareC: L(T.concrete),
    door: L(door), wood: L(wood), cab: L(textTexture(32, 32, null, (g) => { speck(g, 0, 0, 32, 32, [186, 180, 164], .02); g.strokeStyle = 'rgba(40,36,26,.4)'; g.strokeRect(.5, .5, 31, 31); })), brick: L(brick), concrete: L(T.concrete), metal: L(T.metal), steel: col(0x7e8486), dark: col(0x1a1b1d), white: col(0xc2bfb4), porcelain: col(0xb8bcba), legs: col(0x3c3e40), chair: col(0x3a444e), desk: L(textTexture(32, 16, null, (g) => speck(g, 0, 0, 32, 16, [150, 122, 84], .05))), blanket: L(textTexture(48, 48, null, (g) => { speck(g, 0, 0, 48, 48, [84, 98, 118], .06); g.fillStyle = 'rgba(200,206,214,.3)'; for (let y = 4; y < 48; y += 12) g.fillRect(0, y, 48, 1); for (let x = 4; x < 48; x += 12) g.fillRect(x, 0, 1, 48); })), sheet: col(0xb8b2a2), pillow: col(0xc6c1b2), cardb: L(textTexture(48, 40, null, (g) => { speck(g, 0, 0, 48, 40, [142, 110, 70], .05); g.fillStyle = 'rgba(214,196,150,.55)'; g.fillRect(21, 0, 6, 40); })), cardb2: col(0x7c5f3c), frame: col(0xb0aca0), key: col(0xb89a48), mat2: col(0x5c5a4a), navy: col(0x2c3448), red2: col(0x7a3030), beige: col(0x9a8c70), grey: col(0x55585c), black: col(0x101113), edge: col(0x55595a), mirror: L(T.mirror), tube: new THREE.MeshBasicMaterial({ color: 0xe8ead8 }), glass: new THREE.MeshLambertMaterial({ color: 0x33424c, transparent: true, opacity: .28, depthWrite: false }), ply: L(textTexture(48, 96, null, (g) => { for (let x = 0; x < 48; x++) { const k = .9 + R() * .16; for (let y = 0; y < 96; y++) { g.fillStyle = rgb([134, 110, 76], k * (.97 + R() * .06)); g.fillRect(x, y, 1, 1); } } })),
  };
  return m;
}
const glow = (t, k = .3) => new THREE.MeshLambertMaterial({ map: t, emissive: new THREE.Color(k, k, k), emissiveMap: t });

/* ---------------- 짓기 ---------------- */
const box = (m, x, y, z, w, h, d, ry = 0, uv = 'fit', f = 63) => B.box(m, x, y, z, w, h, d, ry, uv, f);
const bcol = (x0, z0, x1, z1) => addCollider(0, x0, z0, x1, z1);
// 무늬가 옆 벽과 이어지는 벽 조각. dir: 어느 쪽을 보는지
function wallZ(k, x0, x1, y0, y1, z, d) { const a = y0 / 3.2, b = y1 / 3.2; d > 0 ? B.quad(k, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], [0, 0, 1], [[-x1, a], [-x0, a], [-x0, b], [-x1, b]], true) : B.quad(k, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, -1], [[x0, a], [x1, a], [x1, b], [x0, b]], true); }
function wallX(k, z0, z1, y0, y1, x, d) { const a = y0 / 3.2, b = y1 / 3.2; d > 0 ? B.quad(k, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [1, 0, 0], [[z0, a], [z1, a], [z1, b], [z0, b]], true) : B.quad(k, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [-1, 0, 0], [[-z1, a], [-z0, a], [-z0, b], [-z1, b]], true); }
const cells = (x0, z0, x1, z1) => { for (let z = z0; z < z1; z += C) for (let x = x0; x < x1; x += C) noDraw[0][idx(Math.round(x / C), Math.round(z / C))] = 1; };
function light(k, x, y, z, c, i, d) { const l = new THREE.PointLight(c, i, d, 1.4); l.position.set(x, y, z); l.userData.base = i; l.userData.k = k; SC.add(l); props.lights.push(l); return l; }
const grp = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); SC.add(g); return g; };
const part = (g, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[m] || m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };

export function buildWorld(scene, T) {
  SC = scene; B = new Batch(); mats = makeMats(T); mats.floorVinyl = mats.vinyl;
  const room = addRoom(0, '방', 3, 2.5, 7.5, 7, 'x:vinyl', 'wp'); addRoom(0, '방', 3, 7, 5, 8.5, 'x:vinyl', 'wp'); addRoom(0, '현관', 3, 8.5, 5, 9.5, 'x:floorTile', 'wp');
  addRoom(0, '욕실', 5.5, 7.5, 7.5, 9.5, 'tile', 'tile'); const back = addRoom(0, '벽 뒤', 8, 2.5, 10, 9.5, 'x:cement', 'bare'); back.ceilTex = 'bareC'; addRoom(0, '복도', 1, 10, 17, 12, 'concrete', 'lobby'); addRoom(0, '계단', 17, 10, 19, 12, 'concrete', 'lobby'); cells(17, 10, 19, 12);
  const D = props.doors; D.bath = addDoor(0, 5, 7.5, 5.5, 8.5, { name: '욕실' }); D.front = addDoor(0, 4, 9.5, 5, 10, { name: '현관문', locked: 'code' }); D.panel = addDoor(0, 7.5, 4, 8, 5, { name: '안쪽 벽', locked: 'hook' }); D.back = addDoor(0, 8.5, 9.5, 9.5, 10, { name: '쪽문', locked: 'boss' });
  cells(4.5, 2, 6.5, 2.5); cells(7.5, 8, 8, 8.5);
  buildShell(B);
  windowPart(); ventPart(); roomPart(); kitchenPart(); bathPart(T); closetPart(); backPart(); hallPart();
  // 문 위 벽도 옆 벽지와 이어지게
  wallZ('wp', 4, 5, 2.15, 3.2, 9.498, -1); wallX('wp', 7.5, 8.5, 2.15, 3.2, 4.998, -1); wallX('tile', 7.5, 8.5, 2.15, 3.2, 5.502, 1); for (const x of [4, 8.5]) wallZ('lobby', x, x + 1, 2.15, 3.2, 10.002, 1);
  B.build(mats, scene);
  doorLeaves();
  light('room', 5.2, 2.7, 4.7, 0xfff0d2, 15, 9); light('room', 4.2, 2.6, 7.9, 0xfff0d2, 6, 5); light('bath', 6.5, 2.7, 8.5, 0xf0f2e6, 7, 5); light('back', 9.0, 1.45, 8.1, 0x7fa8c8, 4.2, 6.5); light('hall', 4.5, 2.6, 11, 0xd8e0c0, 7, 8); light('hall', 11.5, 2.6, 11, 0xd8e0c0, 6, 8); props.siren = light('siren', 17.6, 1.6, 11, 0xff2020, 9, 9);
  props.room = room; return { mats };
}
function windowPart() {
  wallZ('wp', 4.5, 6.5, 0, 1.0, 2.5, 1); wallZ('wp', 4.5, 6.5, 2.1, 3.2, 2.5, 1);
  box('frame', 5.5, 1.0, 2.4, 2, .05, .24); box('frame', 5.5, 2.1, 2.4, 2, .05, .212); for (const x of [4.525, 6.475]) box('frame', x, 1.55, 2.4, .05, 1.08, .2); box('frame', 5.5, 1.55, 2.36, .06, 1.08, .05); box('frame', 5.2, 1.05, 2.37, 1.3, .05, .05);
  for (let x = 4.68; x < 6.45; x += .16) box('steel', x, 1.55, 2.22, .018, 1.1, .018); for (const y of [1.25, 1.85]) box('steel', 5.5, y, 2.22, 1.95, .02, .02);
  plane(mats.brick, 4, 3, 5.5, 1.5, 1.78); props.glass = plane(mats.glass, 1.9, 1.05, 5.5, 1.55, 2.33);
  // 커튼 (한쪽으로 몰려 있음)
  for (let i = 0; i < 5; i++) box('beige', 4.58 + i * .085, 1.52, 2.56 + (i % 2) * .035, .09, 1.36, .035); box('steel', 5.5, 2.22, 2.58, 2.3, .025, .025);
  add('window', 5.7, 1.5, 2.45, '창문');
}
function ventPart() {
  const y0 = 1.42, y1 = 1.80; wallX('tile', 8, 8.5, 0, y0, 7.5, -1); wallX('tile', 8, 8.5, y1, 3.2, 7.5, -1); wallX('bare', 8, 8.5, 0, y0, 8, 1); wallX('bare', 8, 8.5, y1, 3.2, 8, 1);
  box('edge', 7.75, y0 - .01, 8.25, .51, .02, .5); box('edge', 7.75, y1 + .01, 8.25, .51, .02, .5); for (const z of [8.01, 8.49]) box('edge', 7.75, (y0 + y1) / 2, z, .51, y1 - y0, .02);
  const t = textTexture(56, 44, '#a8a89c', (g) => { speck(g, 0, 0, 56, 44, [160, 160, 148], .04); for (let y = 7; y < 38; y += 5) { g.fillStyle = '#1c1d1c'; g.fillRect(7, y, 42, 3); g.fillStyle = 'rgba(90,80,60,.5)'; g.fillRect(7, y + 3, 42, 1); } g.fillStyle = '#4c4c46'; for (const [x, y] of [[2, 2], [51, 2], [2, 39], [51, 39]]) { g.fillRect(x, y, 3, 3); } });
  const c = grp(7.485, 1.61, 8.25); part(c, L(t), .025, .46, .58, 0, 0, 0); props.vent = c;
  // 안에 말아 넣은 쪽지
  const n = props.ventNote = grp(7.6, y0 + .02, 8.36); part(n, 'white', .05, .04, .16, 0, .02, 0);
  add('vent', 7.46, 1.61, 8.25, '환풍구');
}
function roomPart() {
  // 침대
  box('wood', 3.56, .17, 3.62, 1.1, .3, 2.1); box('sheet', 3.56, .4, 3.62, 1.06, .18, 2.06); box('wood', 3.56, .55, 2.55, 1.1, .8, .05); bcol(3, 2.5, 4.11, 4.68);
  box('pillow', 3.52, .54, 2.95, .62, .1, .38, .08); props.bedding = grp(0, 0, 0); { const b = part(props.bedding, 'blanket', 1.12, .07, 1.35, 3.58, .52, 4.0); b.rotation.y = .03; part(props.bedding, 'blanket', .5, .09, .3, 3.8, .57, 3.42).rotation.y = .5; }
  add('bed', 3.7, .6, 3.7, '침대');
  // 책상
  box('desk', 5.35, .72, 2.86, 1.2, .04, .56); for (const x of [4.79, 5.91]) box('desk', x, .35, 2.86, .04, .7, .52); box('desk', 5.35, .5, 2.62, 1.1, .3, .02); bcol(4.76, 2.5, 5.96, 3.13);
  { const x = 5.2, z = 3.42, r = .5; box('chair', x, .45, z, .42, .05, .42, r); box('chair', x + Math.sin(r) * .2, .76, z + Math.cos(r) * .2, .42, .46, .04, r); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) box('legs', x + a * Math.cos(r) + b * Math.sin(r), .22, z - a * Math.sin(r) + b * Math.cos(r), .03, .44, .03, r); bcol(4.98, 3.2, 5.42, 3.64); }
  // 책상 위: 전자시계, 충전기만 남은 자리, 컵라면
  box('dark', 5.72, .79, 2.72, .2, .1, .07); props.clock = plane(new THREE.MeshBasicMaterial({ map: clockTex('03:02') }), .17, .075, 5.72, .79, 2.757);
  for (const [x, z, w, d] of [[5.05, 2.86, .2, .012], [4.96, 2.81, .012, .11]]) box('white', x, .745, z, w, .008, d); box('white', 5.16, .748, 2.86, .035, .014, .02); add('charger', 5.1, .78, 2.86, '충전기');
  box('red2', 5.48, .79, 2.95, .1, .1, .1, .3); box('white', 5.48, .845, 2.95, .105, .01, .105, .3);
  // 이삿짐
  box('cardb', 3.35, .2, 6.05, .56, .4, .46, .06, 'fit', 15); box('cardb2', 3.35, .4, 6.05, .566, .01, .466, .06); box('cardb', 3.33, .58, 6.02, .46, .34, .4, -.12, 'fit', 15); box('cardb2', 3.33, .752, 6.02, .466, .01, .406, -.12); box('cardb', 3.3, .17, 5.45, .5, .34, .4, -.05, 'fit', 15); box('black', 3.3, .33, 5.45, .44, .01, .34, -.05); box('navy', 3.26, .35, 5.42, .24, .06, .2, .4); box('red2', 3.42, .36, 5.5, .14, .08, .18, -.3);
  bcol(3, 5.22, 3.65, 6.3); add('boxes', 3.35, .55, 5.9, '이삿짐');
  // 벽: 스위치, 콘센트, 전 세입자가 달력 붙였던 자국
  const sw = props.sw = grp(5.32, 1.22, 6.985); part(sw, 'white', .085, .125, .02, 0, 0, 0); props.swB = part(sw, 'porcelain', .04, .06, .016, 0, 0, -.012); add('switch', 5.32, 1.22, 6.96, '전등 스위치');
  box('white', 4.3, .3, 2.505, .12, .08, .012);
  plane(L(textTexture(40, 52, null, (g) => { g.clearRect(0, 0, 40, 52); g.fillStyle = 'rgba(236,230,212,.2)'; g.fillRect(3, 3, 34, 46); g.fillStyle = 'rgba(210,200,160,.5)'; for (const [x, y] of [[0, 0], [33, 0], [0, 46], [33, 46]]) g.fillRect(x, y, 7, 5); }), { transparent: true, depthWrite: false }), .5, .65, 3.01, 1.55, 5.2, PI / 2);
  // 천장등
  box('white', 5.2, 2.97, 4.7, .62, .06, .62); props.lamp = plane(new THREE.MeshBasicMaterial({ color: 0x5a5a52 }), .52, .52, 5.2, 2.935, 4.7, 0, PI / 2);
  // 떠 있는 장판 귀퉁이: 시멘트 바닥, 그 위에 말려 올라간 장판
  props.under = plane(mats.cement, .62, .62, 7.18, .004, 6.68, 0, -PI / 2); { const g = new THREE.BufferGeometry(), h = .31; g.setAttribute('position', new THREE.Float32BufferAttribute([-h, -h, 0, h, -h, 0, h, h, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1], 2)); props.under.geometry = g; props.under.material = L(mats.cement.map); }
  const fl = props.flap = grp(7.18, .008, 6.68); fl.rotation.y = PI / 4; const vm = L(mats.vinyl.map, { side: THREE.BackSide, color: 0xc9b89c }), bm = new THREE.MeshLambertMaterial({ color: 0x8a867a, side: THREE.FrontSide }), q = new THREE.PlaneGeometry(.88, .44, 1, 10), p = q.attributes.position; props.flapGeo = q; props.flapBase = Float32Array.from(p.array); const fm = new THREE.Mesh(q, vm); fm.castShadow = true; fl.add(fm, new THREE.Mesh(q, bm)); curl(.24);
  const n = props.matNote = grp(7.36, .012, 6.86); plane(L(textTexture(24, 24, '#d2ccb4', (g) => { for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,46,90,.6)'; g.fillRect(3, 4 + i * 3, 9 + R() * 8, 1); } })), .15, .15, 0, .002, 0, .5, -PI / 2, n); { const c = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .005, 10), mats.key); c.position.set(-.12, .003, .02); n.add(c); }
  add('mat', 7.25, .05, 6.75, '들뜬 장판');
}
// 장판 귀퉁이가 말린 정도 k (0 붙음 ~ 1 다 젖힘). 대각선으로 접히는 네모
export function curl(k) {
  const q = props.flapGeo, p = q.attributes.position, u = q.attributes.uv, b = props.flapBase, a = Math.max(.02, k * 2.75), bl = .44 - .28 * k, r = bl / a;
  for (let i = 0; i < p.count; i++) { const s = b[i * 3 + 1] + .22, w = b[i * 3] * (1 - s / .44); const e = Math.min(s, bl), t = e / r, m = s - e; p.setXYZ(i, w, r * (1 - Math.cos(t)) + Math.sin(t) * m, r * Math.sin(t) + Math.cos(t) * m); u.setXY(i, .3 + w * .5, .3 + s * .5); }
  p.needsUpdate = u.needsUpdate = true; q.computeVertexNormals(); q.computeBoundingSphere();
}
export function clockTex(s) { return textTexture(34, 15, '#0a0c0a', (g) => txt(g, s, 17, 12, '#d04a2a', 11, 'center')); }
function kitchenPart() {
  // 싱크대 하부장, 상부장, 냉장고
  box('cab', 3.3, .42, 7.75, .56, .8, 1.3); box('steel', 3.3, .84, 7.75, .6, .04, 1.34); box('dark', 3.3, .862, 7.45, .36, .006, .42); box('steel', 3.08, .98, 7.45, .03, .26, .03); box('steel', 3.17, 1.1, 7.45, .2, .025, .03); box('dark', 3.3, .88, 8.1, .42, .05, .34); for (const z of [8.02, 8.2]) box('steel', 3.3, .91, z, .13, .012, .13);
  for (const z of [7.43, 8.07]) box('cab', 3.18, 1.9, z, .34, .62, .63); box('steel', 3.36, 1.68, 7.75, .012, .02, 1.0); bcol(3, 7.08, 3.6, 8.42);
  box('red2', 3.26, .99, 8.1, .17, .12, .17, .4); box('steel', 3.26, 1.06, 8.1, .1, .02, .1, .4);
  box('white', 3.3, .62, 8.76, .54, 1.24, .56); box('edge', 3.572, .86, 8.76, .006, .01, .54); box('steel', 3.585, 1.0, 8.55, .02, .2, .025); bcol(3, 8.46, 3.6, 9.06);
  // 냉장고에 붙은 것: 집주인 쪽지, 모텔 자석
  plane(glow(textTexture(56, 44, '#d8cf9c', (g) => { pen(g, '반찬', 5, 4, 12, '40,36,30'); pen(g, '드세요', 5, 18, 12, '40,36,30'); pen(g, '집주인', 22, 32, 9, '40,36,30'); }), .1), .17, .135, 3.576, 1.06, 8.84, PI / 2);
  plane(glow(textTexture(26, 16, '#7a2c22', (g) => { txt(g, '해오름', 13, 11, '#f0d488', 8, 'center'); }), .1), .08, .05, 3.576, 1.16, 8.78, PI / 2); add('fridge', 3.58, 1.05, 8.8, '냉장고 쪽지');
  box('white', 4.2, 2.97, 7.9, .24, .06, .24);
  // 현관: 신발, 문틈으로 들어온 고지서
  for (const [x, z, r, m] of [[4.72, 8.72, .1, 'dark'], [4.84, 8.72, .02, 'dark'], [3.74, 9.3, 1.4, 'beige'], [3.76, 9.18, 1.55, 'beige']]) { box(m, x, .04, z, .09, .07, .26, r); }
  props.bill = plane(L(textTexture(40, 28, '#ccd2cc', (g) => { g.fillStyle = '#2a5a7a'; g.fillRect(0, 0, 40, 6); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(30,30,30,.55)'; g.fillRect(3, 10 + i * 3, 12 + R() * 20, 1); } })), .24, .16, 4.35, .012, 9.2, .4, -PI / 2); add('bill', 4.35, .06, 9.2, '문틈에 떨어진 고지서');
  box('dark', 4.5, .004, 8.52, 1.0, .02, .05);
  // 인터폰 자리: 선만 남아 있다
  box('white', 3.012, 1.4, 9.28, .012, .22, .16); for (const y of [1.36, 1.42]) box('red2', 3.03, y, 9.27, .03, .008, .008); add('phoneWall', 3.03, 1.4, 9.28, '인터폰 자리');
}
function bathPart() {
  // 변기, 세면대, 거울, 선반, 샤워기
  box('porcelain', 6.95, .2, 9.02, .42, .38, .34); box('white', 6.93, .4, 9.02, .47, .035, .37); box('porcelain', 7.36, .55, 9.02, .22, .36, .4); bcol(6.7, 8.82, 7.5, 9.24);
  box('porcelain', 6.06, .8, 9.27, .52, .14, .42); box('dark', 6.06, .872, 9.25, .36, .004, .26); box('porcelain', 6.06, .36, 9.34, .14, .72, .16); box('steel', 6.06, .95, 9.42, .03, .16, .03); box('steel', 6.06, 1.02, 9.35, .025, .025, .15); bcol(5.8, 9.06, 6.32, 9.5);
  box('edge', 6.06, 1.55, 9.492, .62, .8, .012); props.mirror = plane(mats.mirror, .56, .74, 6.06, 1.55, 9.482, PI);
  box('white', 6.86, 1.3, 9.4, .62, .025, .18); for (const x of [6.6, 7.12]) box('steel', x, 1.25, 9.44, .015, .08, .1);
  box('navy', 6.62, 1.39, 9.41, .06, .16, .06); box('beige', 6.71, 1.37, 9.4, .07, .12, .05, .3); const p = props.powder = grp(6.92, 1.315, 9.39); { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .15, 9), L(textTexture(40, 24, '#c8d4d8', (g) => { txt(g, '베이비', 20, 11, '#3a5a78', 9, 'center'); txt(g, '파우더', 20, 21, '#3a5a78', 9, 'center'); }))); b.position.y = .075; b.rotation.y = PI / 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .035, 9), mats.pillow); c.position.y = .167; p.add(b, c); } add('powder', 6.92, 1.4, 9.38, '베이비파우더');
  box('steel', 6.75, 1.5, 7.53, .03, 1.1, .03); box('steel', 6.75, 2.05, 7.6, .035, .035, .16); box('porcelain', 6.75, 2.03, 7.7, .13, .04, .13); box('steel', 6.75, 1.0, 7.56, .22, .05, .08); plane(L(textTexture(12, 12, '#565a58', (g) => { g.fillStyle = '#101110'; for (let i = 1; i < 12; i += 3) g.fillRect(1, i, 10, 1); })), .14, .14, 6.7, .008, 8.3, 0, -PI / 2);
  box('white', 6.5, 2.97, 8.5, .3, .05, .3); props.lamp2 = plane(new THREE.MeshBasicMaterial({ color: 0x5a5a52 }), .24, .24, 6.5, 2.94, 8.5, 0, PI / 2);
}
function closetPart() {
  // 붙박이장 몸통: 양옆 판, 위 칸
  for (const z of [3.48, 5.52]) { box('wood', 7.2, 1.5, z, .6, 3, .04); } bcol(6.9, 3.44, 7.5, 3.52); bcol(6.9, 5.48, 7.5, 5.56); box('wood', 7.2, 2.62, 4.5, .6, .76, 2.0); box('edge', 7.18, 2.02, 4.5, .56, .025, 2.0);
  for (const [z0, z1] of [[3.5, 4], [5, 5.5]]) box('wood', 7.49, 1.12, (z0 + z1) / 2, .02, 2.24, z1 - z0);
  // 걸린 옷은 양쪽 끝에 (가운데는 비어 있음)
  box('steel', 7.2, 1.9, 4.5, .025, .025, 2.0); const cloth = [[3.62, 'navy', 1.0], [3.74, 'grey', .9], [3.85, 'beige', .75], [5.36, 'dark', 1.05]]; for (const [z, m, h] of cloth) { box(m, 7.2, 1.74 - h / 2, z, .4, h, .07); box('steel', 7.2, 1.8, z, .3, .012, .012); box('steel', 7.2, 1.86, z, .012, .08, .012); }
  bcol(6.95, 3.5, 7.5, 3.9); bcol(6.95, 5.28, 7.5, 5.5); box('blanket', 7.2, 2.13, 4.3, .5, .18, .8); box('cardb', 7.2, .13, 5.28, .4, .24, .34, .1);
  const h = props.hanger = grp(7.2, 1.9, 5.14); for (const [w, a, b, d, r] of [[.24, 0, -.1, .1, -.42], [.24, 0, -.1, -.1, .42]]) { const m = part(h, 'steel', .012, .012, w, a, b, d); m.rotation.x = -r; } part(h, 'steel', .012, .012, .4, 0, -.15, 0); part(h, 'steel', .012, .07, .012, 0, -.02, 0); add('hanger', 7.15, 1.78, 5.14, '세탁소 옷걸이').active = false;
  // 문 두 짝 (경첩은 바깥쪽)
  props.closet = { open: 0, target: 0, leaf: [] }; for (const [z, s] of [[3.5, 1], [5.5, -1]]) { const g = grp(6.885, 0, z); part(g, 'wood', .03, 2.2, .99, 0, 1.13, s * .5); part(g, 'steel', .025, .2, .02, -.025, 1.1, s * .92); props.closet.leaf.push([g, s]); }
  const c = { x0: 6.86, z0: 3.5, x1: 6.92, z1: 5.5 }; colliders[0].push(c); props.closet.col = c; add('closet', 6.85, 1.15, 4.5, '붙박이장'); add('panel', 7.5, 1.15, 4.55, '벽장 안쪽 벽').active = false;
}
export const closetCol = (on) => { props.closet.col.x0 = on ? 6.86 : -9; props.closet.col.x1 = on ? 6.92 : -8.9; };
function backPart() {
  // 책상과 모니터, 의자 (환풍구에서 정면으로 보인다)
  box('desk', 9.68, .72, 8.2, .6, .04, 1.9); for (const z of [7.28, 9.12]) box('desk', 9.68, .35, z, .56, .7, .04); bcol(9.36, 7.25, 10, 9.15); props.screens = [];
  for (const [z, r] of [[7.78, .12], [8.5, -.08]]) { const g = grp(9.7, .74, z); g.rotation.y = -PI / 2 + r; part(g, 'dark', .56, .42, .06, 0, .32, 0); part(g, 'dark', .08, .12, .05, 0, .06, -.02); part(g, 'dark', .24, .02, .16, 0, .01, 0); const s = new THREE.Mesh(new THREE.PlaneGeometry(.5, .36), mats.black); s.position.set(0, .325, .032); g.add(s); props.screens.push(s); }
  box('dark', 9.5, .75, 8.1, .16, .02, .4, .05); add('screens', 9.6, 1.08, 8.15, '모니터');
  { const x = 8.95, z = 8.2; box('dark', x, .46, z, .46, .08, .46, .5); box('dark', x - .2, .82, z + .1, .06, .6, .42, .5); box('legs', x, .24, z, .05, .36, .05); for (const r of [0, 1.05, 2.1]) box('legs', x, .05, z, .5, .04, .05, r); bcol(8.72, 7.96, 9.18, 8.44); }
  // 책상 위: 계약서 묶음, 공책, 내 폰
  box('cardb2', 9.62, .77, 9.0, .24, .06, .32, .1); props.contracts = plane(L(textTexture(24, 32, '#d4cfbc', (g) => { txt(g, '계약서', 12, 9, '#222', 7, 'center'); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,30,30,.5)'; g.fillRect(3, 13 + i * 2.4 | 0, 10 + R() * 8, 1); } g.fillStyle = 'rgba(170,30,26,.8)'; g.fillRect(16, 25, 5, 5); })), .21, .29, 9.62, .803, 9.0, .1 + PI / 2, -PI / 2); add('contracts', 9.6, .82, 9.0, '계약서 묶음');
  box('navy', 9.5, .752, 7.45, .17, .02, .23, -.2); add('log', 9.5, .78, 7.45, '공책');
  const ph = props.phone = grp(9.55, .745, 8.72); part(ph, 'black', .075, .012, .15, 0, .006, 0).rotation.y = .7; add('phone', 9.55, .77, 8.72, '내 폰');
  // 열쇠판
  props.board = grp(9.985, 1.5, 5.7); add('keys', 9.93, 1.5, 5.7, '열쇠판');
  // 자던 자리, 옷, 물통
  box('mat2', 9.5, .05, 3.55, .8, .08, 1.9); box('blanket', 9.48, .12, 3.85, .74, .07, 1.0, .12); box('pillow', 9.5, .14, 2.85, .5, .1, .3, -.1); box('porcelain', 8.95, .13, 3.0, .1, .26, .1); box('porcelain', 8.85, .1, 3.2, .09, .2, .09); bcol(9.1, 2.6, 10, 4.5);
  for (const [z, m] of [[6.55, 'dark'], [6.8, 'mat2']]) { box('steel', 9.95, 1.72, z, .1, .02, .02); box(m, 9.88, 1.35, z, m === 'dark' ? .14 : .128, m === 'dark' ? .72 : .7, .3); }
  // 벽을 따라 붙은 배관과 구멍: 옆방들 쪽으로 이어진다
  for (const [x, y] of [[8.09, 2.5], [8.09, 2.72]]) box('steel', x, y, 6, .07, .07, 7); box('ply', 9, 1.02, 2.515, .9, 2.0, .03); box('steel', 8.66, 1.05, 2.54, .04, .1, .03); add('nextDoor', 9, 1.1, 2.56, '막아 놓은 판');
}
export function drawBoard(taken) { props.board.clear(); for (let i = 0; i < 8; i++) { const g = new THREE.Group(), z = -.36 + (i % 4) * .24, y = i < 4 ? .14 : -.14; g.position.set(-.02, y, z); const p = plane(L(textTexture(26, 12, '#d8d4c4', (c) => txt(c, String(301 + i), 13, 10, '#1a1a1a', 9, 'center'))), .13, .06, 0, .1, 0, -PI / 2, 0, g); p.position.x = -.002; part(g, 'steel', .04, .012, .012, -.02, .045, 0); if (301 + i !== taken) { part(g, 'key', .008, .1, .025, -.03, -.02, 0); part(g, 'key', .01, .04, .045, -.03, .03, 0); } props.board.add(g); } part(props.board, 'ply', .025, .62, 1.0, 0, 0, 0); pack(props.board); }
function hallPart() {
  const plate = (n) => glow(textTexture(28, 14, '#2a2c2c', (g) => txt(g, String(n), 14, 11, '#dcd8c4', 10, 'center')), .25);
  props.plate = plate; // 문 번호는 호수가 정해진 다음에 붙인다
  for (let x = 2; x < 17; x += 3) { box('white', x, 2.97, 11, .9, .05, .22); plane(mats.tube, .8, .12, x, 2.94, 11, 0, PI / 2); }
  // 다른 방 문들 (남쪽), 비상구 계단
  props.fake = []; for (const [i, x] of [2, 5.2, 8.4, 11.6, 14.8].entries()) { box('edge', x, 1.06, 11.985, 1.06, 2.14, .04); plane(mats.door, .96, 2.06, x, 1.04, 11.96, PI); box('dark', x - .36, 1.12, 11.94, .07, .2, .04); props.fake.push([x, i]); }
  for (let i = 0; i < 9; i++) { box('concrete', 17.12 + i * .24, -.18 * (i + 1) - .6, 11, .24, 1.2, 2); box('steel', 17.005 + i * .24, -.18 * (i + 1) + .003, 11, .03, .012, 2); } wallZ('lobby', 17, 19, -2.6, 0, 10.001, 1); wallZ('lobby', 17, 19, -2.6, 0, 11.999, -1); wallX('lobby', 10, 12, -2.6, 0, 18.999, -1); { const m = new THREE.MeshLambertMaterial({ color: 0x7e8486 }), r = new THREE.Mesh(new THREE.BoxGeometry(2.3, .05, .05), m); r.position.set(18, .25, 10.12); r.rotation.z = -.64; SC.add(r); }
  box('edge', 17.01, 1.6, 10.05, .06, 3.2, .1); box('edge', 17.01, 1.6, 11.95, .06, 3.2, .1); 
  plane(glow(textTexture(48, 18, '#0e5a30', (g) => txt(g, '비상구', 24, 13, '#e8f4e4', 11, 'center')), .9), .5, .19, 16.97, 2.62, 11, -PI / 2);
  // 문 옆 신발장, 자전거 대신 빈 화분
  box('red2', 13.2, .14, 10.2, .24, .28, .24); box('mat2', 13.2, .3, 10.2, .05, .1, .05);
}
/* ---------------- 여닫는 것 ---------------- */
function doorLeaves() {
  const D = props.doors, leaf = (d, x, z, k, s, w) => { const g = grp(x, 0, z), o = part(g, w || 'door', k === 'z' ? .04 : .96, 2.13, k === 'z' ? .96 : .04, k === 'z' ? 0 : .49, 1.07, k === 'z' ? .49 : 0); d.leaf = [[g, s]]; d.sw = 1; d.g = g; return g; };
  const b = leaf(D.bath, 5.25, 7.51, 'z', 1, 'wood'); part(b, 'steel', .12, .03, .03, 0, 1.05, .88); for (const [x] of [[5.03], [5.47]]) { part(grp(x, 0, 7.5), 'frame', .05, 2.15, .04, 0, 1.075, .01); part(grp(x, 0, 8.5), 'frame', .05, 2.15, .04, 0, 1.075, -.01); }
  const f = leaf(D.front, 4.03, 9.56, 'x', -1); // 안쪽에 달린 번호판과 열쇠 자물쇠
  part(f, 'dark', .1, .26, .04, .84, 1.16, -.035); props.pad = plane(L(textTexture(16, 24, '#17181a', (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { g.fillStyle = '#9aa0a0'; g.fillRect(2 + x * 4, 3 + y * 5, 3, 3); } }), {}), .08, .13, .84, 1.17, -.057, PI, 0, f); part(f, 'steel', .16, .03, .05, .8, 1.0, -.045);
  part(f, 'key', .075, .075, .035, .84, 1.52, -.035); part(f, 'black', .008, .028, .01, .84, 1.52, -.055);
  props.guide = plane(glow(textTexture(84, 104, '#cdc8b6', (g) => { txt(g, '입주 안내', 42, 14, '#1a1a1a', 11, 'center'); g.fillStyle = '#1a1a1a'; g.fillRect(6, 19, 72, 1); for (let i = 0; i < 4; i++) { txt(g, i + 1 + '.', 6, 33 + i * 15, '#1a1a1a', 8); g.fillStyle = 'rgba(30,30,30,.65)'; g.fillRect(16, 28 + i * 15, 58, 2); g.fillRect(16, 33 + i * 15, 34, 1); } txt(g, '집주인', 78, 97, '#1a1a1a', 8, 'right'); g.fillStyle = 'rgba(210,200,150,.8)'; g.fillRect(32, 0, 20, 5); }), .12), .3, .37, .36, 1.5, -.024, PI, 0, f);
  add('bath', 4.96, 1.1, 8.3, '욕실 문'); add('front', 4.84, 1.18, 9.48, '현관문'); add('guide', 4.39, 1.5, 9.5, '문에 붙은 안내문');
  const p = leaf(D.panel, 7.515, 4.03, 'z', 1, 'ply'); part(p, 'steel', .02, .12, .05, .03, 1.15, .9);
  leaf(D.back, 8.53, 9.56, 'x', -1); add('backDoor', 9, 1.1, 9.5, '쪽문');
  props.frontPlate = null;
}
// 호수가 정해지면: 복도 문패, 열쇠판
export function numberRooms() {
  for (const m of props.plates || []) { SC.remove(m); } const P = props.plates = [], n = K.no, others = [301, 302, 303, 304, 305, 306, 307, 308].filter(q => q !== n);
  props.fake.forEach(([x], i) => P.push(plane(props.plate(others[i]), .2, .1, x, 1.75, 11.93, PI))); P.push(plane(props.plate(n), .2, .1, 4.5, 2.3, 10.01, 0)); P.push(plane(glow(textTexture(28, 14, '#2a2c2c', (g) => txt(g, '창고', 14, 11, '#dcd8c4', 10, 'center')), .25), .2, .1, 9, 2.3, 10.01, 0)); drawBoard(0);
}
