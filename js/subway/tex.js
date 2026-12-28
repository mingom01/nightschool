// 4장 그림: 역 타일 벽, 승강장 바닥, 간판, 광고, 재질 모음
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { write } from '../science/hand.js';
import { ST } from './config.js';
const R = Math.random, F = (g, s, x, y, c, z = 12, al = 'left') => { g.fillStyle = c; g.font = `${z}px Galmuri11, monospace`; g.textAlign = al; g.fillText(s, x, y); g.textAlign = 'left'; };
export { F as txt };
const L = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o }), col = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const rgb = (c, k) => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
export function speck(g, x0, y0, w, h, c, a) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { g.fillStyle = rgb(c, 1 - a + R() * a * 2); g.fillRect(x, y, 1, 1); } }
// 역 벽: 1m 폭, 타일 12.5cm, 가슴 높이에 노선 색 띠
function tileWall(tile, band, dirt, broken = 0) {
  return textTexture(64, 204, null, (g) => {
    const tone = {}, bc = [1, 3, 5].map(i => parseInt(band.slice(i, i + 2), 16));
    for (let y = 0; y < 204; y++) for (let x = 0; x < 64; x++) { const id = (x >> 3) + ',' + (y >> 3), t = tone[id] ??= .94 + R() * .08, line = x % 8 === 0 || y % 8 === 0, b = y >= 112 && y < 128; g.fillStyle = rgb(b ? bc : tile, (line ? .74 : t) * (.98 + R() * .04) * (y > 190 ? .72 : 1)); g.fillRect(x, y, 1, 1); }
    for (let i = 0; i < dirt * 22; i++) { const x = R() * 64 | 0, y = R() * 150 | 0, l = 10 + R() * 50; g.fillStyle = `rgba(50,42,24,${R() * .16 * dirt})`; g.fillRect(x, y, 1 + (R() < .3 ? 1 : 0), l); }
    for (let i = 0; i < broken; i++) { const x = (R() * 8 | 0) * 8 + 1, y = (R() * 24 | 0) * 8 + 1; speck(g, x, y, 7, 7, [92, 88, 78], .1); }
  });
}
function floorTile(c, o = {}) {
  return textTexture(128, 128, null, (g) => {
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) { const t = .95 + R() * .07; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const line = !x || !y, p = R(); g.fillStyle = rgb(c, line ? .62 : t * (.98 + R() * .04) * (p < .04 ? .78 : p > .97 ? 1.18 : 1)); g.fillRect(tx * 32 + x, ty * 32 + y, 1, 1); } }
    for (let i = 0; i < (o.dirt ?? 1) * 26; i++) { const x = R() * 128, y = R() * 128, q = 3 + R() * 8; g.fillStyle = `rgba(20,18,12,${R() * .1})`; for (let k = 0; k < 10; k++) g.fillRect(x + (R() - .5) * q * 2 | 0, y + (R() - .5) * q * 2 | 0, 2 + R() * 3 | 0, 1 + R() * 2 | 0); }
    if (o.wet) for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(10,20,24,.22)'; g.beginPath(); g.ellipse(R() * 128, R() * 128, 12 + R() * 20, 7 + R() * 12, R() * 3, 0, 7); g.fill(); }
  });
}
const paint = (c, low, dirt = 1) => textTexture(32, 102, null, (g) => { speck(g, 0, 0, 32, 66, c, .035); speck(g, 0, 66, 32, 36, low, .05); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 65, 32, 1); g.fillRect(0, 98, 32, 4); for (let i = 0; i < dirt * 10; i++) { g.fillStyle = `rgba(40,32,20,${R() * .18})`; g.fillRect(R() * 32 | 0, R() * 90 | 0, 1, 6 + R() * 26); } });

/* 광고판: 멀쩡해 보이는데 문구가 이상하다 */
const AD = [
  ['#b8b2a0', (g) => { F(g, '잃어버린 분을', 30, 16, '#2a2018', 9, 'center'); F(g, '찾습니다', 30, 28, '#7a1c1c', 11, 'center'); g.fillStyle = '#8a8474'; g.fillRect(14, 34, 32, 34); g.fillStyle = '#b89c86'; g.beginPath(); g.ellipse(30, 50, 9, 11, 0, 0, 7); g.fill(); g.fillStyle = '#1a1614'; g.fillRect(20, 38, 20, 6); g.fillRect(20, 40, 3, 10); g.fillRect(37, 40, 3, 10); F(g, '연락 안 옴', 30, 79, '#2a2018', 9, 'center'); }],
  ['#8aa0a8', (g) => { F(g, '졸음은', 6, 18, '#16242c', 11); F(g, '편한 여행', 6, 33, '#16242c', 11); g.fillStyle = '#2c4450'; g.fillRect(8, 56, 44, 14); g.fillStyle = '#c4a890'; g.fillRect(14, 48, 10, 10); g.fillStyle = '#14100e'; g.fillRect(14, 46, 10, 4); g.fillRect(16, 53, 3, 1); g.fillRect(21, 53, 2, 1); }],
  ['#b49a5a', (g) => { F(g, '노란 선', 30, 18, '#2a2008', 11, 'center'); F(g, '안쪽으로', 30, 32, '#2a2008', 11, 'center'); F(g, '한 걸음 더', 30, 46, '#7a1c1c', 11, 'center'); g.fillStyle = '#e8c838'; g.fillRect(0, 56, 60, 5); g.fillStyle = '#1a1810'; g.fillRect(0, 61, 60, 23); }],
  ['#a08c94', (g) => { F(g, '웃으세요', 30, 18, '#2c1822', 12, 'center'); g.fillStyle = '#c8a894'; g.beginPath(); g.ellipse(30, 50, 15, 19, 0, 0, 7); g.fill(); g.fillStyle = '#1c1210'; g.fillRect(14, 30, 32, 9); g.fillRect(14, 34, 4, 22); g.fillRect(42, 34, 4, 22); }],
  ['#94a08a', (g) => { F(g, '보관 기한', 30, 18, '#1c2416', 11, 'center'); F(g, '첫차까지', 30, 33, '#7a1c1c', 12, 'center'); g.fillStyle = '#4a5440'; g.fillRect(16, 42, 28, 30); g.fillStyle = '#d8d2b8'; g.fillRect(19, 45, 22, 18); F(g, '05:30', 30, 58, '#1c2416', 8, 'center'); }],
];
export const adTex = (i, f) => textTexture(60, 84, AD[i % 5][0], (g) => { AD[i % 5][1](g); f && f(g); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(40,30,16,${R() * .12})`; g.fillRect(R() * 58 | 0, R() * 80 | 0, 1 + R() * 3 | 0, 1 + R() * 8 | 0); } g.strokeStyle = 'rgba(20,18,14,.6)'; g.strokeRect(.5, .5, 59, 83); });
export const signTex = (w, h, bg, f) => textTexture(w, h, bg, f);
// 역 이름판
export function nameSign(s, prev, next, name) { return textTexture(256, 64, '#c9c6b8', (g) => { g.fillStyle = ST[s].band; g.fillRect(0, name ? 54 : 45, 256, name ? 8 : 6); g.fillStyle = '#1c1c1a'; F(g, name || ST[s].name, 128, name ? 45 : 37, '#1a1a18', name ? 44 : 33, 'center'); F(g, prev, 10, 62, '#3a3a34', 9); F(g, next, 246, 62, '#3a3a34', 9, 'right'); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(60,50,30,${R() * .12})`; g.fillRect(R() * 256 | 0, R() * 60 | 0, 1 + R() * 6 | 0, 1); } }); }
export const boardTex = (t, sub, bg = '#1c2a3a', fg = '#d8d4c4') => textTexture(192, 40, bg, (g) => { F(g, t, 96, sub ? 19 : 26, fg, sub ? 15 : 17, 'center'); if (sub) F(g, sub, 96, 34, fg, 9, 'center'); });
export const clockTex = (hm, o = {}) => textTexture(48, 48, null, (g) => { g.clearRect(0, 0, 48, 48); g.fillStyle = '#1c1c1c'; g.beginPath(); g.arc(24, 24, 23, 0, 7); g.fill(); g.fillStyle = '#d6d2c2'; g.beginPath(); g.arc(24, 24, 20, 0, 7); g.fill(); g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(24 + Math.sin(a) * 17 - 1, 24 - Math.cos(a) * 17 - 1, 2, i % 3 ? 2 : 3); } if (o.none) return; const [h, m] = hm, d = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(24, 24); g.lineTo(24 + Math.sin(a) * l, 24 - Math.cos(a) * l); g.stroke(); }; d((h % 12 + m / 60) / 12 * 6.283, 9, 3, '#111'); d(m / 60 * 6.283, 14, 2, '#111'); });
export const handNote = (w, h, lines, o = {}) => textTexture(w, h, o.bg || '#cfc8ae', (g) => { lines.forEach((l, i) => write(g, l, 6, 6 + i * (o.gap || 14), o.size || 11, { pen: 1, color: o.color || '34,40,70', w: 1.1, seed: 9 + i })); });

export function makeMats(T) {
  const m = {
    default: col(0x777777), wall: L(tileWall([150, 148, 138], '#5a5a54', .8, 1)),
    wA: L(tileWall([176, 180, 176], ST[0].band, .35)), wB: L(tileWall([152, 136, 108], ST[1].band, 1.1, 2)), wC: L(tileWall([112, 132, 124], ST[2].band, 1.8, 4)), wD: L(tileWall([188, 186, 174], ST[3].band, .1)), wE: L(tileWall([126, 116, 108], ST[4].band, 1.7, 5)),
    pA: L(paint([172, 170, 156], [96, 116, 128])), pB: L(paint([158, 138, 106], [92, 72, 50])), pC: L(paint([120, 134, 128], [58, 82, 78], 2.4)), pD: L(paint([172, 168, 152], [120, 112, 80], .5)), pE: L(paint([136, 124, 112], [86, 50, 46], 2)), stallWall: L(T.tileWall),
    exterior: L(textTexture(64, 204, null, (g) => { speck(g, 0, 0, 64, 204, [58, 57, 52], .09); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(12,11,8,${R() * .3})`; g.fillRect(R() * 64 | 0, R() * 120 | 0, 1 + R() * 2 | 0, 20 + R() * 70); } for (const y of [60, 66, 74]) { g.fillStyle = '#15140f'; g.fillRect(0, y, 64, 3); g.fillStyle = '#4c4a42'; g.fillRect(0, y - 1, 64, 1); } })),
    fA: L(floorTile([134, 136, 132], { dirt: .6 })), fB: L(floorTile([118, 106, 88], { dirt: 1.6 })), fC: L(floorTile([84, 96, 94], { dirt: 1.4, wet: 1 })), fD: L(floorTile([150, 148, 138], { dirt: .15 })), fE: L(floorTile([98, 90, 84], { dirt: 2 })),
    floorHall: L(T.floorHall), floorTile: L(T.floorTile), floorConcrete: L(T.concrete), floorWood: L(T.floorWood), floorCarpet: L(T.carpet), floorGrass: L(T.concrete),
    ceiling: L(textTexture(48, 48, null, (g) => { speck(g, 0, 0, 48, 48, [134, 132, 122], .03); for (let x = 0; x < 48; x += 8) { g.fillStyle = 'rgba(30,28,22,.55)'; g.fillRect(x, 0, 2, 48); g.fillStyle = 'rgba(210,206,190,.25)'; g.fillRect(x + 2, 0, 1, 48); } })),
    step: L(T.step), concrete: L(T.concrete), metal: L(T.metal), cabinet: L(T.cabinet), deskTop: L(T.deskTop), books: L(T.books), rust: L(T.rust), sheet: L(T.sheet), stall: L(T.stall), mirror: L(T.mirror), metalDoor: L(T.metalDoor), panel: L(T.panel), keypad: L(T.keypad), monitor: L(T.monitor), curtain: L(T.curtain, { side: THREE.DoubleSide }),
    legs: col(0x3a3c3e), chair: col(0x4a5058), dark: col(0x161618), white: col(0xb4b0a4), red: col(0x7a1a1a), box: col(0x6a5434), box2: col(0x54422a), paper: col(0xcfc8b4), porcelain: col(0xa8acaa), sink: col(0x8c9294), green: col(0x24402e), steel: col(0x7c8082), tactile: L(textTexture(32, 32, '#b08c22', (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = '#8a6a14'; g.fillRect(x * 8 + 2, y * 8 + 3, 4, 3); g.fillStyle = '#d0ac3c'; g.fillRect(x * 8 + 2, y * 8 + 2, 4, 2); } })),
    fluor: new THREE.MeshBasicMaterial({ color: 0xdfe6da }), fluorL: new THREE.MeshBasicMaterial({ color: 0xdfe6da }), fluorDim: new THREE.MeshBasicMaterial({ color: 0x6a6a5c }), fluorAmber: new THREE.MeshBasicMaterial({ color: 0xd8b070 }), fluorRed: new THREE.MeshBasicMaterial({ color: 0xc05038 }), rail: col(0x74706a), sleeper: col(0x2a241c), ballast: L(textTexture(64, 64, null, (g) => { speck(g, 0, 0, 64, 64, [48, 44, 38], .3); for (let i = 0; i < 160; i++) { const k = R(); g.fillStyle = rgb([92, 84, 72], .4 + k * .8); g.fillRect(R() * 64 | 0, R() * 64 | 0, 2, 2); } })),
    shutter: L(textTexture(32, 32, '#6a6c6c', (g) => { for (let y = 0; y < 32; y += 4) { g.fillStyle = '#444646'; g.fillRect(0, y, 32, 1); g.fillStyle = '#8c8e8e'; g.fillRect(0, y + 1, 32, 1); } })), brick: L(textTexture(64, 64, '#4e4a44', (g) => { for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const k = .8 + R() * .4; g.fillStyle = rgb([112, 66, 52], k); g.fillRect(c * 16 + (r % 2) * 8 + 1, r * 8 + 1, 14, 6); } })),
    battery: col(0x2a6a2a, { emissive: 0x0c2a0c }), key: col(0xc8a040, { emissive: 0x302008 }), water: new THREE.MeshLambertMaterial({ color: 0x1c3034, transparent: true, opacity: .86, emissive: 0x04090a }), glass: new THREE.MeshLambertMaterial({ color: 0x5a6e78, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide }), blood: new THREE.MeshLambertMaterial({ color: 0x3a0606, transparent: true, opacity: .8, depthWrite: false }), puddle: new THREE.MeshLambertMaterial({ color: 0x0c1416, transparent: true, opacity: .62, depthWrite: false }),
    doorEdge: col(0x3a3c3c), doorA: L(T.metalDoor), doorW: L(T.doorOffice), pinkM: col(0x8a3a44), blueM: col(0x2c4a72), poster: L(T.poster),
  };
  return m;
}
