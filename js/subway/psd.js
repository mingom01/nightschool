// 스크린도어: 역마다 승강장 끝을 막는 유리벽. 문은 열차 문이 열리는 만큼만 같이 열린다
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { addCollider, pack } from '../level.js';
import { ST, DOCK } from './config.js';
import { DOORS, tr } from './train.js';
import { boardTex, txt } from './tex.js';
const Z = 13.62, X0 = 2, X1 = 46, TOP = 2.14, L = [];
const POEM = [
  ['세 정거장', ['세 정거장만 자려고', '눈을 감았다', '깨어 보니', '아무도 안 깨워 줬다']],
  ['우산', ['비는 그쳤는데', '우산이 안 마른다', '주인이 아직', '비를 맞고 있나 보다']],
  ['막차', ['다들 어디서', '내릴지 아는 얼굴로', '앉아 있다', '나만 노선도를 본다']],
  ['이름표', ['가방에 적힌 이름을', '엄마가 읽어 줬다', '지워진 뒤에도', '엄마만 읽었다']],
];
const lam = (t, o = {}) => new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
export function buildScreens(scene) {
  const frame = new THREE.MeshLambertMaterial({ color: 0x6f7578 }), dark = new THREE.MeshLambertMaterial({ color: 0x24282b }), rub = new THREE.MeshLambertMaterial({ color: 0x141516 }), glass = new THREE.MeshLambertMaterial({ color: 0x5a7078, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
  const stick = lam(textTexture(64, 14, null, (g) => { g.fillStyle = '#c8a83a'; g.fillRect(0, 0, 64, 14); txt(g, '기대지 마세요', 32, 11, '#2a2414', 9, 'center'); }));
  const poem = POEM.map(([t, l]) => lam(textTexture(100, 104, null, (g) => { g.fillStyle = 'rgba(226,222,206,.9)'; g.fillRect(0, 0, 100, 104); txt(g, t, 8, 18, '#5a1c1c', 12); l.forEach((s, i) => txt(g, s, 8, 40 + i * 15, '#22201c', 10)); })));
  const hands = lam(textTexture(48, 64, null, (g) => { for (const [x, y] of [[4, 6], [26, 16], [9, 38]]) { g.fillStyle = 'rgba(214,220,214,.34)'; g.fillRect(x + 3, y + 8, 9, 9); for (let i = 0; i < 4; i++) g.fillRect(x + 3 + i * 3 - (i === 3 ? 1 : 0), y + [2, 0, 1, 3][i], 2, 9); g.fillRect(x, y + 9, 3, 5); g.fillRect(x + 6, y + 17, 1, 8); } }));
  const crack = lam(textTexture(96, 96, null, (g) => { g.strokeStyle = 'rgba(222,230,228,.6)'; for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28, x = 44, y = 40; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += Math.sin(i * 7 + k * 3) * .35; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); } g.stroke(); } for (const r of [9, 19]) { g.beginPath(); for (let i = 0; i <= 13; i++) { const a = i / 13 * 6.28; g[i ? 'lineTo' : 'moveTo'](44 + Math.cos(a) * r, 40 + Math.sin(a) * r); } g.stroke(); } }));
  const doorsX = DOORS.map(d => ({ x: DOCK.x + d.x, n: d.n })).sort((a, b) => a.x - b.x);
  ST.forEach((s, si) => {
    const root = new THREE.Group(), fix = new THREE.Group(); root.position.set(s.ox, 0, s.oz + Z); root.userData.dynamic = true; root.userData.floor = 0; scene.add(root); root.add(fix);
    const box = (m, w, h, d, x, y, z = 0, p = fix) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = m !== glass; b.receiveShadow = true; p.add(b); return b; };
    const pl = (m, w, h, x, y, z, ry = 0, p = fix) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, y, z); b.rotation.y = ry; b.renderOrder = m === glass ? 2 : m.transparent ? 4 : 0; p.add(b); return b; };
    // 위쪽 상자와 천장까지 막는 판
    box(frame, X1 - X0, .4, .26, (X0 + X1) / 2, TOP + .2); box(dark, X1 - X0, .46, .1, (X0 + X1) / 2, TOP + .63);
    const seg = []; let a = X0; for (const d of doorsX) { seg.push([a, d.x]); a = d.x + 1.5; } seg.push([a, X1]);
    let n = si * 3; for (const [p, q] of seg) {
      const w = q - p, k = Math.max(1, Math.round(w / 1.55)), u = w / k; addCollider(0, s.ox + p, s.oz + 13.5, s.ox + q, s.oz + 13.72, false);
      box(frame, w, .22, .1, (p + q) / 2, .11); for (let i = 0; i <= k; i++) box(frame, i && i < k ? .06 : .12, TOP - .22, i && i < k ? .08 : .12, p + (i === 0 ? .06 : i === k ? w - .06 : i * u), .22 + (TOP - .22) / 2);
      for (let i = 0; i < k; i++) { const c = p + (i + .5) * u; pl(glass, u - .06, TOP - .22, c, .22 + (TOP - .22) / 2, 0); n++;
        if (n % 5 === 0) pl(poem[(n / 5 | 0) % 4], .74, .77, c, 1.32, .012); else if (si === 1 && n % 4 === 1) pl(hands, .8, 1.06, c, 1.2, -.012); else if (si === 4 && n % 4 === 2) pl(crack, 1.1, 1.1, c, 1.25, .012); else if (n % 2) pl(stick, .62, .136, c, 1.02, .012); }
    }
    // 문마다: 위에 번호판, 양옆 고무, 미닫이 두 짝
    const pairs = doorsX.map((d) => {
      const c = d.x + .75, m = new THREE.MeshLambertMaterial({ map: boardTex(d.n, '타는 문', s.band), emissive: 0x606060 }); m.emissiveMap = m.map; pl(m, 1.44, .3, c, TOP + .2, .134);
      const leaf = [-1, 1].map(e => { const g = new THREE.Group(); g.position.set(c + e * .375, 0, -.09); root.add(g); const y0 = .02, h = TOP - .03; box(frame, .73, .2, .05, 0, y0 + .1, 0, g); box(frame, .73, .08, .05, 0, y0 + h - .04, 0, g); box(rub, .035, h - .28, .05, -e * .3475, y0 + .2 + (h - .28) / 2, 0, g); box(frame, .06, h - .28, .05, e * .335, y0 + .2 + (h - .28) / 2, 0, g); pack(g); g.children.forEach(m => { m.castShadow = false; }); pl(glass, .635, h - .28, 0, y0 + .2 + (h - .28) / 2, 0, 0, g); pl(stick, .56, .123, 0, 1.02, .008, 0, g); return { g, x: c + e * .375, e }; });
      return { i: DOORS.findIndex(q => q.n === d.n), leaf };
    });
    pack(fix); L.push({ root, pairs });
  });
}
export function update(st) {
  L.forEach((q, i) => { q.root.visible = i === st; if (i !== st) return; for (const p of q.pairs) { const o = tr.here && tr.st === i ? tr.open[p.i] : 0; for (const l of p.leaf) l.g.position.x = l.x + l.e * o * .7; } });
}
