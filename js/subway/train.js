// 막차: 두 칸 + 운전실. 하나뿐인 열차 모형이 역 다섯 곳의 선로 자리를 옮겨 다닌다.
// 달리는 동안에는 창밖에 터널 판을 세우고, 그 사이에 손님까지 통째로 다음 역 자리로 옮긴다.
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { setCell, pack, addCollider, cellOf, AIR, OPEN } from '../level.js';
import { ST, DOCK, HOME } from './config.js';
import * as sfx from './sfx.js';

const LEN = 29, CARS = [0, 15], DOORX = [2.5, 10], ZI = .42, ZO = 3.58, HH = 2.25;     // 안쪽 벽 z, 천장 높이
// 문 넷: 번호표는 앞칸(운전실 쪽)이 1호차
export const DOORS = [{ x: 25, n: '1-1' }, { x: 17.5, n: '1-2' }, { x: 10, n: '2-1' }, { x: 2.5, n: '2-2' }];
export const doorIdx = (car, door) => DOORS.findIndex(d => d.n === `${car}-${door}`);
export const tr = { g: null, st: 0, here: false, open: [0, 0, 0, 0], want: [0, 0, 0, 0], v: 0, ride: null, tunnel: 0, cab: false, dark: 0, inter: [], seats: [], led: '', far: false };
let C = null, M = {}, leaf = [], shell = [], shellTex, lamps = [], panel, ledCv, ledG, ledT, lineG, lineT, ledX = 0, streak = [];
export const world = (st, x, y, z) => new THREE.Vector3(ST[st].ox + DOCK.x + x, y, ST[st].oz + DOCK.z + z);
export const local = (p, st = tr.st) => ({ x: p.x - ST[st].ox - DOCK.x, z: p.z - ST[st].oz - DOCK.z });
export function inside(p) { if (!tr.here || p.y > 1.5) return false; const q = local(p); return q.x > 0 && q.x < LEN + 3 && q.z > .3 && q.z < 3.72; }

const col = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }), tex = (w, h, bg, d, o = {}) => new THREE.MeshLambertMaterial({ map: textTexture(w, h, bg, d), ...o });
const speck = (g, w, h, c, a) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 1 - a + Math.random() * a * 2; g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.fillRect(x, y, 1, 1); } };
function mats() {
  M.floor = tex(64, 64, null, (g) => { speck(g, 64, 64, [92, 94, 92], .06); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(30,30,28,.35)' : 'rgba(170,170,160,.3)'; g.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 1, 1); } g.fillStyle = 'rgba(20,18,14,.18)'; g.fillRect(24, 0, 16, 64); }); M.floor.map.repeat.set(1, 1);
  M.panel = tex(64, 64, null, (g) => { speck(g, 64, 64, [176, 172, 158], .025); g.fillStyle = 'rgba(60,56,44,.35)'; g.fillRect(0, 0, 1, 64); g.fillRect(0, 63, 64, 1); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(70,60,40,${Math.random() * .12})`; g.fillRect(Math.random() * 60 | 0, 40 + Math.random() * 20 | 0, 2 + Math.random() * 8 | 0, 1); } });
  M.ceil = tex(64, 32, null, (g) => { speck(g, 64, 32, [156, 154, 144], .02); g.fillStyle = 'rgba(50,48,40,.4)'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 1, 32); });
  M.steel = tex(64, 32, null, (g) => { for (let y = 0; y < 32; y++) { const l = .94 + Math.random() * .08; for (let x = 0; x < 64; x++) { const k = l * (.98 + Math.random() * .03) * (y % 8 === 0 ? .8 : 1); g.fillStyle = `rgb(${134 * k | 0},${138 * k | 0},${140 * k | 0})`; g.fillRect(x, y, 1, 1); } } });
  M.leaf = tex(32, 84, null, (g) => { speck(g, 32, 84, [142, 144, 142], .025); g.fillStyle = '#54585a'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 84); g.fillRect(31, 0, 1, 84); g.fillStyle = '#c8a83a'; g.fillRect(3, 56, 26, 7); g.fillStyle = '#2a2414'; g.font = '5px Galmuri11, monospace'; g.fillText('기대지 마', 4, 62); g.fillStyle = 'rgba(30,28,20,.25)'; g.fillRect(2, 76, 28, 6); });
  M.seat = tex(16, 16, null, (g) => { speck(g, 16, 16, [58, 74, 104], .07); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(150,170,190,.25)'; g.fillRect(Math.random() * 16 | 0, Math.random() * 16 | 0, 1, 1); } });
  M.pink = tex(16, 16, null, (g) => speck(g, 16, 16, [128, 70, 78], .07));
  M.pole = col(0x9a9c98); M.strap = col(0xb8b09a); M.dark = col(0x17181a); M.band = col(0x2e5a80); M.under = col(0x202224); M.orange = col(0xa8501c); M.yellow = col(0xb89a2c);
  M.glass = new THREE.MeshLambertMaterial({ color: 0x2a3844, transparent: true, opacity: .22, depthWrite: false });
  M.lamp = new THREE.MeshBasicMaterial({ color: 0xe6ead8 });
  const ad = (bg, f) => tex(96, 32, bg, f), t = (g, s, x, y, c, z = 9) => { g.fillStyle = c; g.font = `${z}px Galmuri11, monospace`; g.fillText(s, x, y); };
  M.ads = [
    ad('#c4b89a', (g) => { g.fillStyle = '#7a3030'; g.fillRect(0, 0, 96, 5); t(g, '분실물은', 6, 17, '#2a2018'); t(g, '바로 신고!', 6, 28, '#7a3030'); g.fillStyle = '#4a5a6a'; g.fillRect(66, 12, 18, 14); g.fillRect(71, 9, 8, 3); }),
    ad('#a8b4a4', (g) => { t(g, '참사랑 치과', 6, 15, '#1c3a2c', 11); t(g, '달빛마을 2번 출구', 6, 27, '#33453a', 8); g.fillStyle = '#e4e0d0'; g.fillRect(78, 9, 10, 10); g.fillRect(79, 19, 3, 5); g.fillRect(84, 19, 3, 5); }),
    ad('#b4a4ac', (g) => { t(g, '수능 끝까지', 6, 15, '#3a1c30'); t(g, '한빛학원', 6, 27, '#3a1c30', 11); }),
    ad('#9aa8b8', (g) => { t(g, '졸리면 서서', 6, 15, '#1a2838'); t(g, '가 보세요', 6, 27, '#1a2838'); g.fillStyle = '#22303e'; g.fillRect(76, 8, 6, 6); g.fillRect(74, 14, 10, 12); }),
  ];
  M.adsW = [
    ad('#8e8874', (g) => { t(g, '찾는 분 없음', 8, 20, '#2a1c14', 11); }), ad('#7c8488', (g) => { g.fillStyle = '#b8a894'; g.beginPath(); g.arc(48, 18, 11, 0, 7); g.fill(); g.fillStyle = '#1c1816'; g.fillRect(35, 4, 26, 7); }),
    ad('#94887c', (g) => { t(g, '푹 주무세요', 10, 20, '#3a1818', 11); }), ad('#7a7e6e', (g) => { t(g, '다음 역은', 6, 14, '#1c1c14'); t(g, '없습니다', 6, 27, '#5a1414', 11); }),
  ];
  M.sos = tex(16, 24, '#a01c1c', (g) => { g.fillStyle = '#d8d0c0'; g.fillRect(3, 3, 10, 4); g.fillStyle = '#1a1a1a'; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) g.fillRect(4 + x * 2, 10 + y * 2, 1, 1); g.fillStyle = '#e0c040'; g.fillRect(6, 18, 4, 4); });
}
export function buildTrain(ctx) {
  C = ctx; mats(); const g = tr.g = new THREE.Group(); g.userData.dynamic = true; g.userData.floor = 99; C.scene.add(g);
  const S = new THREE.Group(); g.add(S);
  const box = (m, w, h, d, x, y, z, p = S) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = d > .03 && h > .05; b.receiveShadow = true; p.add(b); return b; };
  const pl = (m, w, h, x, y, z, ry = 0, rx = 0, p = S, rep) => { const q = new THREE.PlaneGeometry(w, h); if (rep) { const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * rep[0], u.getY(i) * rep[1]); } const b = new THREE.Mesh(q, m); b.position.set(x, y, z); b.rotation.set(rx, ry, 0, 'YXZ'); b.receiveShadow = true; p.add(b); return b; };
  // 전광판(문 위)과 노선도: 여러 곳이 그림 하나를 같이 쓴다
  { const t = textTexture(120, 16, '#0a0806', () => { }); ledT = t; ledG = t.userData.canvas.getContext('2d'); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; M.led = new THREE.MeshBasicMaterial({ map: t }); }
  { const t = textTexture(224, 26, '#cfcab8', () => { }); lineT = t; lineG = t.userData.canvas.getContext('2d'); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; M.line = new THREE.MeshLambertMaterial({ map: t, emissive: 0x383630, emissiveMap: t }); }
  for (let c = 0; c < 2; c++) {
    const x0 = CARS[c], xm = x0 + 7;
    pl(M.floor, 14, 3.2, xm, .012, 2, 0, -Math.PI / 2, S, [7, 1.6]); pl(M.ceil, 14, 3.2, xm, HH, 2, 0, Math.PI / 2, S, [7, 1.6]);
    box(M.steel, 14, .34, 3.5, xm, HH + .2, 2); box(M.under, 13.6, .75, 2.7, xm, -.45, 2);
    for (const dz of [1.42, 2.58]) for (const dx of [-4.7, 0, 4.7]) { pl(M.lamp, 3.4, .15, xm + dx, HH - .006, dz, 0, Math.PI / 2); }
    pl(M.dark, 13, .12, xm, HH - .005, 2, 0, Math.PI / 2);
    // 옆벽 두 개: 문 사이사이를 아래판·창·윗판으로
    for (const side of [0, 1]) {
      const zi = side ? ZO : ZI, zo = side ? 3.8 : .2, zc = (zi + zo) / 2, ry = side ? Math.PI : 0, th = Math.abs(zo - zi);
      const segs = [[0, 2.5], [4, 10], [11.5, 14]];
      for (const [a, b] of segs) {
        const w = b - a, cx = x0 + (a + b) / 2;
        box(M.steel, w, .95, th, cx, .475, zc); box(M.steel, w, HH - 1.78 + .1, th, cx, (HH + 1.88) / 2 - .05, zc); box(M.band, w - .012, .12, .01, cx, .8, side ? 3.806 : .194);
        pl(M.panel, w, .95, cx, .475, zi + (side ? -.004 : .004), ry, 0, S, [w / 2, 1]); pl(M.panel, w, HH - 1.78, cx, (HH + 1.78) / 2, zi + (side ? -.004 : .004), ry, 0, S, [w / 2, .5]);
        const n = w > 4 ? 3 : 1, ww = w / n; for (let i = 0; i <= n; i++) box(M.panel, i === 0 || i === n ? .16 : .1, .84, th + .02, x0 + a + Math.min(w - .085, Math.max(.085, i * ww)), 1.365, zc);
        for (let i = 0; i < n; i++) { const gl = pl(M.glass, ww - .1, .82, x0 + a + (i + .5) * ww, 1.365, zi + (side ? .06 : -.06), ry); gl.renderOrder = 3; }
        // 광고판과 선반
        for (let i = 0; i < n; i++) { const q = pl(M.ads[(c * 2 + i + side + (a ? 1 : 0)) % 4], .96, .3, x0 + a + (i + .5) * ww, 2.02, zi + (side ? -.012 : .012), ry, 0, g); q.userData.ad = (c + i + side) % 4; tr.seats.push({ ad: q }); }
        // 긴 의자
        const sw = w - (a === 0 || b === 14 ? .5 : .24), sx = cx + (a === 0 ? -.13 : b === 14 ? .13 : 0), zs = side ? ZO - .27 : ZI + .27, sm = (a === 0 && c === 0) || (b === 14 && c === 1) ? M.pink : M.seat;
        box(M.steel, sw, .3, .36, sx, .2, side ? ZO - .2 : ZI + .2); box(sm, sw, .09, .5, sx, .43, zs); const bk = box(sm, sw, .44, .07, sx, .72, side ? ZO - .05 : ZI + .05); bk.rotation.x = side ? .1 : -.1;
        for (const e of [sx - sw / 2, sx + sw / 2]) { box(M.pole, .036, 1.5, .036, e, 1.5, side ? ZO - .5 : ZI + .5); box(M.steel, .03, .5, .5, e, .72, zs); }
        if (w > 4) { box(M.pole, sw, .025, .025, sx, 1.86, side ? ZO - .36 : ZI + .36); for (let i = 0; i < 9; i++) { const hx = sx - sw / 2 + .4 + i * (sw - .8) / 8, hz = side ? ZO - .56 : ZI + .56; box(M.strap, .025, .2, .012, hx, 1.96, hz); const r = new THREE.Mesh(new THREE.TorusGeometry(.055, .011, 5, 10), M.strap); r.position.set(hx, 1.8, hz); S.add(r); } box(M.pole, sw, .03, .03, sx, 2.07, side ? ZO - .56 : ZI + .56); }
      }
      // 문 위: 전광판과 노선도
      for (const dx of DOORX) { const cx = x0 + dx + .75; box(M.steel, 1.5, HH - 1.9 + .1, th, cx, (HH + 2) / 2, zc); pl(M.dark, 1.5, .36, cx, 2.06, zi + (side ? -.03 : .03), ry); pl(M.led, 1.42, .19, cx, 2.137, zi + (side ? -.036 : .036), ry); pl(M.line, 1.38, .14, cx, 1.955, zi + (side ? -.036 : .036), ry); }
      // 문짝: 승강장 쪽만 움직인다
      for (let k = 0; k < 2; k++) { const cx = x0 + DOORX[k] + .75, i = (1 - c) * 2 + (1 - k), pr = []; for (const s of [-1, 1]) { const q = new THREE.Group(); q.position.set(cx + s * .375, 0, zc); (side ? g : S).add(q); const m = box(M.leaf, .74, 1.0, .05, 0, .5, 0, q); box(M.leaf, .74, .26, .05, 0, 1.79, 0, q); for (const e of [-1, 1]) box(M.leaf, .1, .66, .05, e * .32, 1.33, 0, q); const gl = new THREE.Mesh(new THREE.PlaneGeometry(.56, .68), M.glass); gl.position.set(0, 1.32, side ? -.03 : .03); gl.rotation.y = side ? Math.PI : 0; q.add(gl); m.material = M.leaf; if (side) pr.push({ q, x: cx + s * .375, s }); } if (side) leaf[i] = pr; }
      for (const dx of DOORX) for (const e of [0, 1.5]) box(M.yellow, .02, 1.9, .03, x0 + dx + e, .95, zi + (side ? -.01 : .01));
    }
    for (const px of [3.25, 10.75]) box(M.pole, .04, HH, .04, x0 + px, HH / 2, 2);
  }
  // 칸 사이 통로, 뒤쪽 막힌 벽, 운전실 벽
  const endWall = (x, th) => { box(M.panel, th, HH, 1.14, x, HH / 2, .97); box(M.panel, th, HH, 1.14, x, HH / 2, 3.03); box(M.panel, th, .3, .94, x, HH - .15, 2); };
  endWall(14.0, .12); endWall(15.0, .12); box(M.under, 1.1, .04, 1.1, 14.5, .0, 2); for (const z of [1.42, 2.58]) for (let i = 0; i < 6; i++) box(i % 2 ? M.dark : M.under, .17, 2, .1, 14.08 + i * .17, 1, z); box(M.under, 1.1, .08, 1.2, 14.5, 2.03, 2);
  box(M.panel, .1, HH, 3.2, .05, HH / 2, 2); box(M.steel, .05, 2.4, 3.64, -.022, 1.2, 2); box(M.leaf, .05, 1.95, .8, .12, .98, 2);
  endWall(29.1, .12); box(M.steel, 3.2, .34, 3.5, 30.7, HH + .2, 2); box(M.under, 3.2, .75, 2.7, 30.7, -.45, 2); pl(M.floor, 3.3, 3.2, 30.7, .012, 2, 0, -Math.PI / 2, S, [1.6, 1.6]); pl(M.ceil, 3.2, 3.2, 30.7, HH, 2, 0, Math.PI / 2, S, [1.6, 1.6]);
  for (const z of [.31, 3.69]) { box(M.steel, 3.2, 1, .22, 30.7, .5, z); box(M.steel, 3.2, .5, .22, 30.7, 2, z); box(M.steel, .5, .9, .2, 29.41, 1.4, z); box(M.steel, .4, .9, .2, 32.08, 1.4, z); pl(M.glass, 2.3, .8, 30.8, 1.35, z); pl(M.panel, 3.2, 1, 30.7, .5, z + (z < 2 ? .115 : -.115), z < 2 ? 0 : Math.PI); }
  box(M.steel, .15, 1.05, 3.64, 32.31, .52, 2); box(M.steel, .15, .45, 3.64, 32.31, 2.02, 2); for (const z of [.4, 2, 3.6]) box(M.steel, .13, .8, z === 2 ? .1 : .23, 32.3, 1.4, z); pl(M.glass, 3, .75, 32.22, 1.42, 2, -Math.PI / 2);
  // 운전대
  box(M.dark, .65, .85, 2.9, 31.85, .42, 2); box(M.under, .5, .06, 2.7, 31.72, .9, 2).rotation.z = .25; for (const [z, m] of [[1.3, M.orange], [1.5, M.yellow], [1.7, M.steel], [2.3, M.orange], [2.6, M.steel]]) box(m, .05, .04, .07, 31.62, .95, z); box(M.pole, .05, .2, .05, 31.55, 1.0, 2.02); box(M.dark, .07, .07, .16, 31.55, 1.12, 2.02); box(M.dark, .5, .1, .5, 30.7, .46, 2); box(M.under, .1, .45, .1, 30.7, .22, 2);
  pack(S); S.traverse(o => { if (o.isMesh && (o.material === M.glass || o.material === M.lamp || o.material === M.led || o.material === M.line)) { o.castShadow = false; } });
  { const q = tr.seat = new THREE.Group(); q.position.set(30.7, 0, 2); g.add(q); box(M.dark, .08, .6, .5, -.28, .8, 0, q); }   // 돌아가는 등받이
  // 운전실 문
  { const q = new THREE.Group(); q.position.set(29.1, 0, 1.53); g.add(q); const m = box(M.leaf, .06, 1.0, .94, 0, .5, .47, q); box(M.leaf, .06, .25, .94, 0, 1.82, .47, q); for (const z of [.08, .86]) box(M.leaf, .06, .7, .16, 0, 1.35, z, q); const gl = new THREE.Mesh(new THREE.PlaneGeometry(.64, .7), M.glass); gl.position.set(-.035, 1.35, .47); gl.rotation.y = -Math.PI / 2; q.add(gl); tr.cabDoor = q; }
  // 비상통화장치, 행선판
  { const m = box(M.sos, .04, .34, .24, 29.02, 1.35, .82, g); tr.sos = m; }
  { const t = textTexture(96, 28, '#111', () => { }); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; tr.rollT = t; tr.rollG = t.userData.canvas.getContext('2d'); const h = new THREE.Group(); h.position.set(29.0, 1.5, 3.05); g.add(h); box(M.dark, .08, .34, .82, 0, 0, 0, h); const f = new THREE.Mesh(new THREE.PlaneGeometry(.74, .24), new THREE.MeshLambertMaterial({ map: t, emissive: 0xb0a890, emissiveMap: t, emissiveIntensity: .55 })); f.rotation.y = -Math.PI / 2; f.position.x = -.045; h.add(f); const cr = tr.crank = new THREE.Group(); cr.position.set(-.05, -.25, .3); h.add(cr); box(M.steel, .1, .03, .03, -.05, 0, 0, cr); box(M.steel, .02, .16, .03, -.1, -.07, 0, cr); box(M.orange, .09, .03, .03, -.14, -.14, 0, cr); box(M.steel, .06, .06, .06, .03, -.25, .3, h); cr.visible = false; }
  for (const x of [4, 10, 19, 25]) { const l = new THREE.PointLight(0xe6e8d6, 7, 8.5, 1.3); l.position.set(x, 2.05, 2); g.add(l); lamps.push(l); }
  // 터널: 창밖을 가리는 판. 무늬가 뒤로 흐른다
  shellTex = textTexture(256, 64, null, (c) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const k = (.8 + Math.random() * .3) * (x % 64 < 3 ? .55 : 1); c.fillStyle = `rgb(${17 * k | 0},${17 * k | 0},${16 * k | 0})`; c.fillRect(x, y, 1, 1); } for (const y of [18, 21, 25, 44]) { c.fillStyle = '#080808'; c.fillRect(0, y, 256, 2); c.fillStyle = '#24241f'; c.fillRect(0, y - 1, 256, 1); } for (const [x, a] of [[40, 1], [168, .7]]) { c.fillStyle = `rgba(230,214,150,${a})`; c.fillRect(x, 28, 14, 5); c.fillStyle = `rgba(190,160,90,${a * .3})`; c.fillRect(x - 10, 24, 34, 13); } c.fillStyle = '#2a1414'; c.fillRect(110, 34, 9, 9); });
  shellTex.magFilter = THREE.LinearFilter; shellTex.minFilter = THREE.LinearFilter; shellTex.generateMipmaps = false; const sm = new THREE.MeshBasicMaterial({ map: shellTex, fog: false, side: THREE.DoubleSide });
  for (const z of [-.35, 4.02]) { const p = new THREE.PlaneGeometry(60, 5), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (z < 0 ? 7 : -7), u.getY(i)); const m = new THREE.Mesh(p, sm); m.position.set(16, 1.3, z); m.visible = false; g.add(m); shell.push(m); }
  { const bm = new THREE.MeshBasicMaterial({ color: 0x030303, fog: false, side: THREE.DoubleSide }); for (const x of [-3, 46]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 6), bm); m.position.set(x, 1.5, 2); m.rotation.y = Math.PI / 2; m.visible = false; g.add(m); shell.push(m); } }
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .16), new THREE.MeshBasicMaterial({ color: 0xf0dca0, fog: false, side: THREE.DoubleSide, transparent: true, opacity: .9 })); m.position.set(i * 5, 1.72, i % 2 ? 3.98 : -.31); m.visible = false; g.add(m); streak.push(m); }
  for (const s of ST.keys()) for (const c of [0, 1]) for (const [a, b] of [[0, 2.5], [4, 10], [11.5, 14]]) for (const z of [[.5, .95], [3.05, 3.5]]) { const o = world(s, CARS[c], 0, 0); addCollider(0, o.x + a, o.z + z[0], o.x + b, o.z + z[1]); }
  lineMode('real'); setLed(''); drawRoll(''); g.visible = false;
}
/* ---------- 자리와 문 ---------- */
export function cells(s, on) {          // 열차가 있으면 걸을 수 있고, 없으면 선로라 못 들어간다
  const o = ST[s], put = (x0, z0, x1, z1, v) => { for (let z = z0; z < z1; z += .5) for (let x = x0; x < x1; x += .5) setCell(0, cellOf(o.ox + DOCK.x + x + .1), cellOf(o.oz + DOCK.z + z + .1), v); };
  put(0, 0, 33, 4, AIR); if (!on) return; put(0, .5, 14, 3.5, OPEN); put(15, .5, 29, 3.5, OPEN); put(14, 1.5, 15, 2.5, OPEN); if (tr.cab) { put(29, 1.5, 29.5, 2.5, OPEN); put(29.5, .5, 31.5, 3.5, OPEN); }
  DOORS.forEach((d, i) => { if (tr.open[i] > .7) put(d.x, 3.5, d.x + 1.5, 4, OPEN); });
}
export function place(s, on = true) { if (tr.here) cells(tr.st, false); tr.st = s; tr.here = on; tr.g.visible = on; const p = world(s, 0, 0, 0); tr.g.position.set(p.x, 0, p.z); tr.g.updateMatrixWorld(true); syncInter(); cells(s, on); }
export function syncInter() { for (const o of tr.inter) o.pos.copy(world(tr.st, o.lx, o.ly, o.lz)); }
export function doors(on, only = -1) { tr.want = DOORS.map((_, i) => on && (only < 0 || only === i) ? 1 : 0); sfx.doorSlide(); }
export function snapDoors(on, only = -1) { tr.want = DOORS.map((_, i) => on && (only < 0 || only === i) ? 1 : 0); tr.open = tr.want.slice(); cells(tr.st, tr.here); }
export function setTunnel(on) { tr.tunnel = on ? 1 : 0; for (const m of [...shell, ...streak]) m.visible = !!on; }
export function openCab() { tr.cab = true; cells(tr.st, tr.here); }

/* ---------- 전광판, 노선도, 행선판 ---------- */
export function setLed(t) { if (tr.led === t) return; tr.led = t; ledX = 0; drawLed(); }
function drawLed() { ledG.fillStyle = '#0a0806'; ledG.fillRect(0, 0, 120, 16); ledG.font = '12px Galmuri11, monospace'; ledG.fillStyle = '#f09a2c'; const w = ledG.measureText(tr.led).width; ledG.fillText(tr.led, w < 118 ? Math.round(60 - w / 2) : 120 - ledX, 12.5); ledT.needsUpdate = true; tr.ledW = w; }
export function lineMode(k, at = 0) {
  const g = lineG, real = k === 'real', L = real ? ['남문', '체육공원', '강변', '시청', HOME, '대학로'] : ST.map(s => s.name); g.fillStyle = real ? '#cfcab8' : '#a8a08c'; g.fillRect(0, 0, 224, 26); g.fillStyle = real ? '#2e6aa0' : '#5a1c1c'; g.fillRect(12, 7, 200, 4); g.font = '9px Galmuri11, monospace'; g.textAlign = 'center';
  L.forEach((n, i) => { const x = 18 + i * 188 / (L.length - 1); g.fillStyle = '#1c1a16'; g.fillRect(x - 4, 5, 8, 8); g.fillStyle = !real && i === at ? '#e03020' : '#e8e2d0'; g.fillRect(x - 2, 7, 4, 4); g.fillStyle = '#1c1a16'; g.fillText(n, Math.min(200, Math.max(24, x)), 23); }); g.textAlign = 'left'; lineT.needsUpdate = true;
  if (tr.mode !== k) { tr.mode = k; for (const s of tr.seats) if (s.ad) s.ad.material = (real ? M.ads : M.adsW)[s.ad.userData.ad]; }
}
export function drawRoll(t, hand) { const g = tr.rollG; g.fillStyle = hand ? '#d8d2bc' : '#15161a'; g.fillRect(0, 0, 96, 28); if (!hand) { g.fillStyle = '#2a2c30'; for (let y = 0; y < 28; y += 7) g.fillRect(0, y, 96, 1); } g.font = '16px Galmuri11, monospace'; g.textAlign = 'center'; g.fillStyle = hand ? '#b01c1c' : '#e8e2cc'; g.fillText(t || '', 48, 20); g.textAlign = 'left'; tr.rollT.needsUpdate = true; }

/* ---------- 달리기 ---------- */
// to: 역 번호, o: {T 길이, onMid, onStop, led, only 문}
export function depart(to, o = {}) { tr.ride = { t: 0, to, T: o.T || 15, o, mid: false, on: false, off: false, br: false }; doors(false); }
// 손님 없이 떠나는 열차 (1막)
export function leave(cb) { tr.gone = { t: 0, cb }; doors(false); }
export function update(dt) {
  if (!tr.g) return; let ch = false;
  tr.open.forEach((v, i) => { const w = tr.want[i]; if (v !== w) { const n = v + Math.sign(w - v) * Math.min(Math.abs(w - v), dt * 1.1); if ((v > .7) !== (n > .7)) ch = true; tr.open[i] = n; } for (const l of leaf[i]) l.q.position.x = l.x + l.s * tr.open[i] * .68; });
  if (ch) cells(tr.st, tr.here);
  const r = tr.ride; let v = tr.v;
  if (r) {
    r.t += dt; const T = r.T;
    if (r.t > 1.6 && !r.on) { r.on = true; blink(.35); setTunnel(true); }
    if (r.t > T * .5 && !r.mid) { r.mid = true; const a = world(tr.st, 0, 0, 0), b = world(r.to, 0, 0, 0), d = b.clone().sub(a); if (r.to !== tr.st) { place(r.to); C.shift(d); } r.o.onMid && r.o.onMid(); }
    if (r.t > T - 4.2 && !r.br) { r.br = true; sfx.brake(3.4); }
    if (r.t > T - 1.5 && !r.off) { r.off = true; blink(.3); setTunnel(false); }
    v = r.t < 1.2 ? 0 : r.t < 5 ? (r.t - 1.2) / 3.8 : r.t < T - 4.2 ? 1 : Math.max(0, (T - .7 - r.t) / 3.5); tr.v = Math.max(0, Math.min(1, v)) * (r.o.fast || 1);
    if (r.t > T) { tr.ride = null; tr.v = 0; if (!r.o.shut) doors(true, r.o.only ?? -1); r.o.onStop && r.o.onStop(); }
  }
  if (tr.gone) { const q = tr.gone; q.t += dt; const k = Math.max(0, q.t - 1.6); tr.g.position.x = world(tr.st, 0, 0, 0).x + k * k * 1.6; tr.v = Math.min(1, k / 3); if (k > 5.2) { tr.gone = null; place(tr.st, false); tr.v = 0; q.cb && q.cb(); } }
  if (tr.come) { const q = tr.come; q.t += dt; const k = Math.max(0, 1 - q.t / 5); tr.g.position.x = world(tr.st, 0, 0, 0).x - k * k * 46; tr.v = k; if (!q.b && q.t > 1.6) { q.b = true; sfx.brake(3.2); } if (q.t >= 5) { tr.come = null; place(tr.st); tr.v = 0; doors(true); q.cb && q.cb(); } }
  // 흔들림, 전등, 터널 무늬
  const p = C.P && inside(C.P.pos) ? 1 : tr.gone || tr.come ? .7 : .25; sfx.run(tr.v * p, dt);
  if (tr.tunnel) { shellTex.offset.x = (shellTex.offset.x + dt * tr.v * 3.2) % 1; streak.forEach((m, i) => { m.position.x -= dt * tr.v * 62; if (m.position.x < -6) m.position.x += 48 + Math.random() * 6; m.scale.x = 1 + tr.v * 5; }); }
  if (tr.bl > 0) tr.bl -= dt; const on = tr.bl > 0 ? (Math.random() < .35 ? .5 : .04) : tr.v > 1.05 && Math.random() < .06 ? .25 : 1, L = on * (1 - tr.dark); for (const l of lamps) l.intensity = 7 * L; M.lamp.color.setRGB(.9 * L + .03, .915 * L + .03, .85 * L + .03);
  if (tr.led && tr.ledW >= 118) { tr.lt = (tr.lt || 0) + dt; if (tr.lt > .05) { tr.lt = 0; ledX = (ledX + 2) % (tr.ledW + 130); drawLed(); } }
}
export function blink(t) { tr.bl = t; }
export function arrive(s, cb) { place(s, true); snapDoors(false); tr.come = { t: 0, cb }; tr.g.position.x -= 46; }
