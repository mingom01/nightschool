// 2장 소품·디테일: 화장실 그림표지, 방 이름표, 포스터, 전신거울, 책상 위 물건, 커튼, 정수기, 배관...
// 빈 벽을 찾아서 놓으므로 문·칠판·가구와 겹치지 않음
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { rooms, doors, colliders, addCollider, classCols, grid, idx, noDraw, C, FH, W, H, WALL, WIN, OPEN, DOOR } from '../level.js';

const seed = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
let R = seed(424242);
const F9 = 'px Galmuri9, monospace', F11 = 'px Galmuri11, monospace';
export const wcKey = (n) => /남자/.test(n) ? 'wcM' : /여자/.test(n) ? 'wcF' : 'wcD';

/* ======================= 재질 ======================= */
export function decorMats() {
  const col = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e }), tx = (w, h, bg, d, e = 0.14) => { const t = textTexture(w, h, bg, d); return new THREE.MeshLambertMaterial({ map: t, emissive: new THREE.Color(e, e, e), emissiveMap: t }); };
  const T = (g, s, x, y, c = '#222', f = 8, al = 'center') => { g.fillStyle = c; g.font = f + (f < 10 ? F9 : F11); g.textAlign = al; g.fillText(s, x, y); };
  // 화장실 그림표지: 남 = 파란 바탕 바지, 여 = 빨간 바탕 치마, 장애인 = 휠체어
  const wc = (bg, k) => tx(40, 50, bg, (g) => {
    g.fillStyle = '#fff'; g.fillRect(1, 1, 38, 1); g.fillRect(1, 48, 38, 1); g.fillRect(1, 1, 1, 48); g.fillRect(38, 1, 1, 48);
    const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (k === 'M') { dot(20, 8, 4); g.fillRect(14, 13, 12, 14); g.fillRect(11, 13, 2, 13); g.fillRect(27, 13, 2, 13); g.fillRect(14, 27, 5, 11); g.fillRect(21, 27, 5, 11); }
    if (k === 'F') { dot(20, 8, 4); g.beginPath(); g.moveTo(16, 13); g.lineTo(24, 13); g.lineTo(30, 30); g.lineTo(10, 30); g.fill(); g.fillRect(16, 30, 3, 8); g.fillRect(21, 30, 3, 8); g.fillRect(10, 14, 3, 11); g.fillRect(27, 14, 3, 11); }
    if (k === 'D') { dot(18, 8, 4); g.fillRect(16, 13, 4, 11); g.fillRect(16, 17, 10, 3); g.fillRect(17, 24, 11, 3); g.fillRect(26, 24, 3, 11); g.fillRect(26, 34, 6, 3); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.arc(18, 29, 8, 0.2, 4.4); g.stroke(); }
    T(g, k === 'M' ? '남자' : k === 'F' ? '여자' : '다목적', 20, 47, '#fff', 8);
  }, 0.3);
  const po = (bg, d, e) => tx(48, 64, bg, d, e), head = (g, s, c, bg) => { g.fillStyle = bg; g.fillRect(0, 0, 48, 12); T(g, s, 24, 9, c, 8); };
  const lines = (g, y, n, c = 'rgba(40,40,40,0.4)') => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(6, y + i * 4, 22 + Math.random() * 14, 1); };
  const star = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  const face = (g, x, y, blank) => { g.fillStyle = blank ? '#101010' : '#dcc0a4'; g.fillRect(x, y, 8, 9); g.fillStyle = '#1a1412'; g.fillRect(x, y, 8, 3); if (!blank) { g.fillRect(x + 2, y + 5, 1, 1); g.fillRect(x + 5, y + 5, 1, 1); } g.fillStyle = '#22263a'; g.fillRect(x - 1, y + 9, 10, 4); };
  return {
    wcM: wc('#1f4fa8', 'M'), wcF: wc('#b8283c', 'F'), wcD: wc('#1a7a5a', 'D'),
    navy: col(0x1e2440), pink: col(0xc87a90), cream: col(0xd8c8a0), teal: col(0x2f7a7a), orange: col(0xb8642a), steel: col(0xa4a8aa), rust: col(0x5a3420), curtainA: col(0x74826e), curtainB: col(0x5a6a7e), hose: col(0x2a5a3a),
    wet: new THREE.MeshLambertMaterial({ color: 0x0c1418, transparent: true, opacity: 0.72, depthWrite: false }), led: new THREE.MeshBasicMaterial({ color: 0x9a1a1a }), ledG: new THREE.MeshBasicMaterial({ color: 0x2a9a4a }), vend: tx(32, 60, '#7a1a20', (g) => { g.fillStyle = '#0e1218'; g.fillRect(3, 8, 20, 34); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { g.fillStyle = ['#c03030', '#3060b0', '#d0b030', '#3a8a4a', '#d8d8d8'][(x + y * 2) % 5]; g.fillRect(4 + x * 4, 10 + y * 8, 3, 6); } g.fillStyle = '#d8d8d8'; g.fillRect(25, 16, 5, 7); T(g, 'COLD', 13, 7, '#fff', 7); g.fillStyle = '#050505'; g.fillRect(4, 47, 19, 7); }, 0.22),
    p_hand: po('#e8f0f4', (g) => { head(g, '손 씻기', '#fff', '#2a6aa0'); T(g, '30초', 24, 32, '#2a6aa0', 14); g.fillStyle = '#8ab8d8'; for (let i = 0; i < 5; i++) g.fillRect(9 + i * 7, 40, 4, 7); lines(g, 52, 3); }),
    p_117: po('#f0e0c0', (g) => { head(g, '학교폭력', '#fff', '#a02a2a'); T(g, '117', 24, 34, '#a02a2a', 18); T(g, '말해 주세요', 24, 48, '#222', 8); lines(g, 54, 2); }),
    p_evac: tx(64, 48, '#f4f4ee', (g) => { T(g, '비상 대피 안내도', 32, 9, '#a02020', 8); g.strokeStyle = '#444'; g.lineWidth = 1; for (const [x, y, w, h] of [[4, 14, 12, 10], [18, 14, 12, 10], [32, 14, 12, 10], [46, 14, 13, 10], [4, 32, 18, 11], [24, 32, 14, 11], [40, 32, 19, 11]]) g.strokeRect(x + .5, y + .5, w, h); g.fillStyle = '#2a9a4a'; g.fillRect(4, 27, 50, 2); g.fillRect(54, 25, 3, 6); g.fillStyle = '#c02020'; g.fillRect(26, 26, 3, 3); }),
    p_star: po('#0e1430', (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(230,235,255,${Math.random()})`; g.fillRect(Math.random() * 48 | 0, Math.random() * 44 | 0, 1, 1); } star(g, 24, 18, 7, '#ffe070'); T(g, '별벗', 24, 38, '#ffe8a0', 11); T(g, '같이 별 볼 사람', 24, 47, '#c8d0f0', 7); T(g, '회장 강하람', 24, 55, '#9aa4d0', 7); T(g, '부회장 서윤재', 24, 62, '#9aa4d0', 7); }, 0.25),
    p_rnd: po('#f0f0e8', (g) => { head(g, 'R&E 발표회', '#fff', '#2a3a6a'); T(g, '11.23', 24, 28, '#2a3a6a', 13); g.fillStyle = '#7a9ac0'; [6, 12, 9, 16, 20].forEach((h, i) => g.fillRect(8 + i * 7, 52 - h, 5, h)); lines(g, 56, 2); }),
    p_exam: po('#f8f8f4', (g) => { head(g, '시험 시간표', '#fff', '#333'); g.fillStyle = '#999'; for (let y = 16; y < 60; y += 8) g.fillRect(4, y, 40, 1); for (let x = 4; x < 48; x += 10) g.fillRect(x, 16, 1, 41); ['국', '수', '영', '과', '사'].forEach((s, i) => T(g, s, 9, 23 + i * 8, '#a02020', 7)); }),
    p_menu: po('#f4ecd0', (g) => { head(g, '이번 주 급식', '#fff', '#b0642a'); for (let i = 0; i < 5; i++) { T(g, '월화수목금'[i], 8, 23 + i * 9, '#a04020', 8); g.fillStyle = '#887'; g.fillRect(14, 20 + i * 9, 18 + Math.random() * 12, 1); g.fillRect(14, 23 + i * 9, 14 + Math.random() * 10, 1); } }),
    p_book: po('#dfe8d8', (g) => { head(g, '이달의 책', '#fff', '#3a6a3a'); g.fillStyle = '#7a2a2a'; g.fillRect(14, 18, 20, 26); g.fillStyle = '#e0c070'; g.fillRect(17, 24, 14, 2); T(g, '코스모스', 24, 55, '#222', 8); }),
    p_sport: po('#e8c030', (g) => { T(g, '체육대회', 24, 14, '#a02020', 11); g.fillStyle = '#222'; g.beginPath(); g.arc(24, 34, 11, 0, 7); g.fill(); g.fillStyle = '#eee'; g.beginPath(); g.arc(24, 34, 9.5, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(21, 31, 6, 6); T(g, '우승 2-3', 24, 58, '#222', 8); }),
    p_safe: po('#f0d040', (g) => { g.fillStyle = '#181818'; g.beginPath(); g.moveTo(24, 6); g.lineTo(42, 34); g.lineTo(6, 34); g.fill(); g.fillStyle = '#f0d040'; g.fillRect(22, 16, 4, 9); g.fillRect(22, 28, 4, 3); T(g, '실험실 안전', 24, 46, '#181818', 8); T(g, '보안경 착용', 24, 57, '#a02020', 8); }),
    p_quiet: tx(48, 24, '#2e4a3a', (g) => { T(g, '정숙', 24, 17, '#e8e0c0', 13); }),
    p_elec: tx(48, 48, '#e8c820', (g) => { g.fillStyle = '#181818'; g.beginPath(); g.moveTo(27, 5); g.lineTo(14, 24); g.lineTo(23, 24); g.lineTo(18, 40); g.lineTo(34, 19); g.lineTo(25, 19); g.fill(); T(g, '감전 주의', 24, 47, '#181818', 7); }),
    p_ptable: tx(96, 60, '#f4f4ee', (g) => { T(g, '원소 주기율표', 48, 9, '#222', 9); const c = ['#d88a8a', '#e0b080', '#b8d0a0', '#a0c0d8', '#c8b0d8']; for (let r = 0; r < 7; r++) for (let q = 0; q < 18; q++) { if (r === 0 && q > 0 && q < 17) continue; if ((r === 1 || r === 2) && q > 1 && q < 12) continue; g.fillStyle = c[q < 2 ? q : q < 12 ? 2 : q < 17 ? 3 : 4]; g.fillRect(4 + q * 4.9, 13 + r * 6, 4, 5); } }),
    p_solar: tx(96, 40, '#080a16', (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.6})`; g.fillRect(Math.random() * 96 | 0, Math.random() * 40 | 0, 1, 1); } [[2, 14, '#f0b030'], [22, 2, '#a89a88'], [30, 3, '#d8b070'], [38, 3, '#4a80c0'], [46, 2.5, '#b8543a'], [58, 7, '#c8a078'], [73, 6, '#d8c090'], [84, 4, '#8ac0c8'], [92, 4, '#4a64b0']].forEach(([x, r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, 20, r, 0, 7); g.fill(); }); }),
    p_dna: po('#eef2f4', (g) => { for (let y = 4; y < 54; y++) { const a = Math.sin(y * 0.26) * 11; if (y % 3 === 0) { g.fillStyle = ['#c05050', '#5080c0', '#50a060', '#c0a040'][(y / 3 | 0) % 4]; g.fillRect(24 - Math.abs(a), y, Math.abs(a) * 2, 1); } g.fillStyle = '#2a4a7a'; g.fillRect(24 + a - 1, y, 3, 1); g.fillStyle = '#7a2a4a'; g.fillRect(24 - a - 1, y, 3, 1); } T(g, 'DNA 이중나선', 24, 62, '#222', 7); }),
    p_const: tx(80, 60, '#0c1228', (g) => { g.strokeStyle = 'rgba(160,180,230,0.35)'; for (const r of [10, 19, 28]) { g.beginPath(); g.arc(40, 30, r, 0, 7); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(240,240,255,${0.3 + Math.random() * 0.7})`; g.fillRect(12 + Math.random() * 56 | 0, 3 + Math.random() * 54 | 0, 1, 1); } g.strokeStyle = '#ffe070'; g.beginPath(); [[28, 14], [33, 11], [38, 15], [44, 12], [49, 16]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, 0.22),
    p_world: tx(96, 56, '#7aa8c8', (g) => { g.fillStyle = '#7a9a5a'; for (const [x, y, w, h] of [[8, 10, 20, 14], [18, 26, 10, 20], [42, 8, 14, 10], [44, 20, 14, 22], [56, 8, 30, 18], [74, 34, 13, 9]]) { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.4)'; for (let x = 0; x < 96; x += 12) g.fillRect(x, 0, 1, 56); for (let y = 8; y < 56; y += 12) g.fillRect(0, y, 96, 1); }),
    p_math: po('#28402e', (g) => { T(g, 'e^iπ+1=0', 24, 14, '#e8ece0', 8); g.strokeStyle = '#e8d870'; g.beginPath(); for (let x = 4; x < 44; x++) { const y = 36 - Math.sin(x * 0.3) * 10; x === 4 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.fillStyle = '#e8ece0'; g.fillRect(4, 36, 40, 1); T(g, '수학 동아리', 24, 60, '#e8ece0', 7); }),
    p_art1: tx(56, 40, '#1a2850', (g) => { for (let i = 0; i < 5; i++) { g.strokeStyle = ['#e8d060', '#7aa0e0', '#e0e8f0'][i % 3]; g.beginPath(); g.arc(10 + i * 10, 10 + (i % 2) * 8, 4, 0, 7); g.stroke(); } g.fillStyle = '#0e1a14'; g.beginPath(); g.moveTo(8, 40); g.lineTo(14, 8); g.lineTo(20, 40); g.fill(); g.fillStyle = '#2a3a30'; g.fillRect(0, 32, 56, 8); }),
    p_art2: tx(40, 52, '#d8d0c0', (g) => { g.fillStyle = '#3a2a24'; g.fillRect(10, 8, 20, 20); g.fillStyle = '#d8b89a'; g.fillRect(13, 12, 14, 17); g.fillStyle = '#d8d0c0'; g.fillRect(16, 18, 3, 2); g.fillRect(22, 18, 3, 2); g.fillStyle = '#4a5a7a'; g.fillRect(8, 30, 24, 22); }),
    p_art3: tx(56, 40, '#c8d8e0', (g) => { g.fillStyle = '#5a8a5a'; g.beginPath(); g.arc(14, 44, 20, 0, 7); g.fill(); g.beginPath(); g.arc(42, 46, 20, 0, 7); g.fill(); g.fillStyle = '#e8e4d8'; g.fillRect(24, 14, 16, 14); g.beginPath(); g.fillStyle = '#a8b0b8'; g.arc(32, 14, 8, Math.PI, 0); g.fill(); }),
    p_honor: tx(120, 56, '#3a2a1a', (g) => { T(g, '한별을 빛낸 학생들', 60, 12, '#f0d890', 9); for (let i = 0; i < 6; i++) { g.fillStyle = '#e8e0cc'; g.fillRect(6 + i * 19, 18, 14, 24); face(g, 9 + i * 19, 22, false); g.fillStyle = '#c0a040'; g.fillRect(6 + i * 19, 44, 14, 4); } }),
    p_motto: tx(64, 26, '#f0ead8', (g) => { g.strokeStyle = '#6a4a2c'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 23); T(g, '끝까지 묻는 사람', 32, 17, '#1a1a1a', 8); }),
    p_flag: tx(48, 34, '#f4f4f0', (g) => { g.save(); g.translate(24, 17); g.rotate(-0.55); g.fillStyle = '#b83040'; g.beginPath(); g.arc(0, 0, 8, Math.PI, 0); g.fill(); g.fillStyle = '#28489a'; g.beginPath(); g.arc(0, 0, 8, 0, Math.PI); g.fill(); g.fillStyle = '#b83040'; g.beginPath(); g.arc(-4, 0, 4, 0, 7); g.fill(); g.fillStyle = '#28489a'; g.beginPath(); g.arc(4, 0, 4, 0, 7); g.fill(); g.restore(); g.fillStyle = '#181818'; for (const [x, y, a] of [[9, 7, -0.95], [39, 7, 0.95], [9, 27, 0.95], [39, 27, -0.95]]) { g.save(); g.translate(x, y); g.rotate(a); for (let k = -1; k < 2; k++) g.fillRect(-4, k * 2.4 - 0.7, 8, 1.4); g.restore(); } g.strokeStyle = '#6a4a2c'; g.lineWidth = 2; g.strokeRect(1, 1, 46, 32); }),
    p_time: po('#fafaf4', (g) => { head(g, '시간표', '#fff', '#3a5a8a'); const c = ['#e8c0c0', '#c0d8e8', '#d0e8c0', '#f0e0b0', '#dcc8e8']; for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) { g.fillStyle = c[(x * 3 + y * 2) % 5]; g.fillRect(5 + x * 8, 15 + y * 6.6, 7, 5.6); } }),
    p_lost: tx(48, 20, '#e8d8a0', (g) => T(g, '분실물 보관함', 24, 13, '#6a2a1a', 7)), p_paper: tx(24, 32, '#f0f0ea', (g) => { g.fillStyle = 'rgba(30,30,40,0.5)'; for (let y = 5; y < 28; y += 3) g.fillRect(3, y, 10 + Math.random() * 8, 1); }),
    p_clean: po('#f4f4f0', (g) => { head(g, '청소 점검표', '#fff', '#4a7a8a'); g.fillStyle = '#aaa'; for (let y = 18; y < 62; y += 6) g.fillRect(3, y, 42, 1); for (const x of [14, 24, 34]) g.fillRect(x, 16, 1, 46); for (let i = 0; i < 9; i++) T(g, 'v', 19 + (i % 3) * 10, 23 + (i / 3 | 0) * 6, '#2a4a9a', 7); }),
    p_roof: tx(64, 40, '#c8a020', (g) => { T(g, '난간 보수 예정', 32, 16, '#181818', 9); T(g, '가까이 가지 마시오', 32, 31, '#a01010', 7); }), p_cafe: tx(64, 64, '#2a1c14', (g) => { T(g, 'MENU', 32, 13, '#f0d8a8', 11); ['아메리카노 1.5', '카페라떼 2.0', '핫초코 2.0', '레몬에이드 2.5', '쿠키 1.0'].forEach((s, i) => T(g, s, 5, 26 + i * 9, '#e8dcc8', 7, 'left')); }),
    tape: tx(32, 8, '#d8b820', (g) => { g.fillStyle = '#181818'; for (let x = -8; x < 36; x += 8) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 4, 8); g.lineTo(x + 8, 0); g.lineTo(x + 4, 0); g.fill(); } }, 0.25),
  };
}

/* ======================= 벽 찾기 ======================= */
let E, planes = [];
const SIDE = { N: [0, 1, 0], S: [Math.PI, -1, 0], W: [Math.PI / 2, 0, -1], E: [-Math.PI / 2, 0, 1] };   // [회전, u축 x, u축 z]
function wall(r, side) {
  const [rot, ux, uz] = SIDE[side], L = ux ? r.x1 - r.x0 : r.z1 - r.z0, ox = side === 'S' || side === 'E' ? r.x1 : r.x0, oz = side === 'S' || side === 'W' ? r.z1 : r.z0, nx = Math.sin(rot), nz = Math.cos(rot);
  const w = {
    r, side, L, rot, b: r.f * FH, occ: [],
    pt: (u, d, y) => [ox + ux * u + nx * d, r.f * FH + y, oz + uz * u + nz * d],
    cell: (u) => { const x = ox + ux * u - nx * 0.25, z = oz + uz * u - nz * 0.25, i = Math.floor(x / C), j = Math.floor(z / C); return i < 0 || j < 0 || i >= W || j >= H ? WALL : grid[r.f][idx(i, j)]; },
    inner: (u) => { const x = ox + ux * u + nx * 0.25, z = oz + uz * u + nz * 0.25; return grid[r.f][idx(Math.floor(x / C), Math.floor(z / C))]; },
    box(key, u, d, y, su, h, sd, faces = 63) { const [x, yy, z] = this.pt(u, d, y); E.box(key, x, yy, z, su, h, sd, rot, 'fit', faces); },
    col(u, d, su, sd) { const a = this.pt(u - su / 2, d - sd / 2, 0), c = this.pt(u + su / 2, d + sd / 2, 0); addCollider(r.f, Math.min(a[0], c[0]), Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.max(a[2], c[2])); },
  };
  return w;
}
function ok(w, u, wd, y0, y1, dep) {
  if (u - wd / 2 < 0.12 || u + wd / 2 > w.L - 0.12) return false;
  for (let q = u - wd / 2; ; q += 0.2) { const p = Math.min(q, u + wd / 2 - 0.01); if (w.cell(p) !== WALL || w.inner(p) !== OPEN) return false; if (p !== q) break; }
  for (const o of w.occ) if (Math.abs(o[0] - u) < (o[1] + wd) / 2 + 0.08 && o[2] < y1 && o[3] > y0) return false;
  const A = w.pt(u - wd / 2, 0.01, 0), Z = w.pt(u + wd / 2, Math.max(dep, 0.16), 0), x0 = Math.min(A[0], Z[0]), x1 = Math.max(A[0], Z[0]), z0 = Math.min(A[2], Z[2]), z1 = Math.max(A[2], Z[2]), b = w.b;
  for (const p of planes) if (p.f === w.r.f && p.x1 > x0 - 0.04 && p.x0 < x1 + 0.04 && p.z1 > z0 - 0.04 && p.z0 < z1 + 0.04 && p.y0 < b + y1 && p.y1 > b + y0) return false;
  for (const p of E.used) if (p[4] < b + y1 && p[5] > b + y0 && p[0] - p[2] < x1 && p[0] + p[2] > x0 && p[1] - p[3] < z1 && p[1] + p[3] > z0) return false;
  if (dep > 0.12) {
    for (const c of colliders[w.r.f] || []) if (c.x0 < x1 + 0.04 && c.x1 > x0 - 0.04 && c.z0 < z1 + 0.04 && c.z1 > z0 - 0.04) return false;
    for (const d of doors) if (d.f === w.r.f && d.x0 - 0.85 < x1 && d.x1 + 0.85 > x0 && d.z0 - 0.85 < z1 && d.z1 + 0.85 > z0) return false;
  } else for (const d of doors) if (d.f === w.r.f && d.x0 - 0.16 < x1 && d.x1 + 0.16 > x0 && d.z0 - 0.16 < z1 && d.z1 + 0.16 > z0) return false;
  return true;
}
// 벽들 중에서 빈자리를 골라 놓음. 놓은 자리(u, 벽)를 돌려줌
function find(ws, wd, y0, y1, dep = 0.05, pref) {
  const c = []; for (const w of ws) for (let u = 0.2 + wd / 2; u < w.L - 0.2 - wd / 2; u += 0.25) if (ok(w, u, wd, y0, y1, dep)) c.push([w, u]);
  if (!c.length) return null; let b = c[R() * c.length | 0]; if (pref) { let bs = 1e9; for (const q of c) { const s = pref(q[0], q[1]); if (s < bs) { bs = s; b = q; } } }
  b[0].occ.push([b[1], wd, y0, y1]); return b;
}
const post = (ws, key, wd, h, y = 1.62, pref) => { const p = find(ws, wd, y - h / 2, y + h / 2, 0.05, pref); if (!p) return null; p[0].box(key, p[1], 0.012, y, wd, h, 0.018, 61); return p; };
const look = (p, d, y, label, t, snd) => { const q = p[0].pt(p[1], d, y); E.add('look', q[0], q[1], q[2], label, { t, snd }); };
const stand = (ws, wd, dep, h, draw, pref) => { const p = find(ws, wd, 0.05, h, dep, pref); if (!p) return null; const [w, u] = p; draw((k, du, d, y, su, hh, sd) => w.box(k, u + du, d, y, su, hh, sd), w, u); w.col(u, dep / 2, wd, dep); return p; };

/* ---------- 바닥에 세우는 것 ---------- */
const bins = (b) => { [['blue', '일반'], ['green', ''], ['yellow', '']].forEach(([k], i) => { b(k, (i - 1) * 0.36, 0.2, 0.3, 0.33, 0.6, 0.34); b('dark', (i - 1) * 0.36, 0.2, 0.61, 0.2, 0.02, 0.2); }); };
const water = (b) => { b('white', 0, 0.2, 0.6, 0.36, 1.2, 0.36); b('dark', 0, 0.39, 0.95, 0.26, 0.24, 0.02); b('red', -0.07, 0.405, 1.0, 0.04, 0.04, 0.03); b('blue', 0.07, 0.405, 1.0, 0.04, 0.04, 0.03); b('steel', 0, 0.42, 0.8, 0.26, 0.02, 0.1); b('white', 0.26, 0.1, 1.15, 0.1, 0.42, 0.1); };
const plant = (b) => { b('cream', 0, 0.22, 0.15, 0.3, 0.3, 0.3); b('dark', 0, 0.22, 0.305, 0.25, 0.012, 0.25); for (let k = 0; k < 7; k++) { const a = k * 2.4, h = .4 + (k % 4) * .17, x = Math.cos(a), z = Math.sin(a); b('bark', x * .04, .22 + z * .04, .3 + h / 2, .018, h, .018); for (const [r, y, q] of [[.07, 0, .13], [.13, -.05, .11], [.09, -.16, .1]]) b('leaf', x * r, .22 + z * r, .3 + h + y, q, .025, q * .8); } };
const umb = (b) => { b('steel', 0, 0.16, 0.25, 0.4, 0.5, 0.26); [['navy', -0.12], ['red', 0], ['pink', 0.1]].forEach(([k, x]) => b(k, x, 0.16, 0.5, 0.05, 0.62, 0.05)); };
const vend = (b) => { b('vend', 0, 0.38, 0.95, 0.95, 1.9, 0.72); };
const shoe = (b) => { b('wood', 0, 0.18, 0.55, 1.2, 1.1, 0.34); for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { b('dark', -0.44 + x * 0.29, 0.352, 0.25 + y * 0.33, 0.26, 0.28, 0.006); if (R() < 0.7) b(['white', 'navy', 'red', 'gray'][R() * 4 | 0], -0.44 + x * 0.29, 0.33, 0.16 + y * 0.33, 0.2, 0.07, 0.1); } };
const mop = (b) => { b('yellow', 0, 0.2, 0.16, 0.34, 0.32, 0.3); b('chairWood', 0.05, 0.12, 0.75, 0.03, 1.4, 0.03); b('white', 0.05, 0.2, 0.34, 0.22, 0.1, 0.12); };
const milk = (b) => { b('green', 0, 0.2, 0.16, 0.44, 0.3, 0.34); for (let i = 0; i < 5; i++) b('white', -0.14 + (i % 3) * 0.14, 0.12 + (i > 2 ? 0.15 : 0), 0.33, 0.08, 0.1, 0.08); };
const lost = (b) => { b('box', 0, 0.22, 0.25, 0.6, 0.5, 0.4); b('p_lost', 0, 0.424, 0.28, 0.5, 0.18, 0.004); b('navy', -0.1, 0.2, 0.53, 0.3, 0.08, 0.2); b('pink', 0.15, 0.25, 0.52, 0.14, 0.05, 0.1); };
const ext = (b) => { b('red', 0, 0.13, 0.27, 0.15, 0.42, 0.15); b('dark', 0, 0.13, 0.52, 0.07, 0.08, 0.07); b('dark', 0.09, 0.15, 0.36, 0.025, 0.3, 0.025); b('red', 0, 0.02, 0.95, 0.26, 0.2, 0.02); };

/* ======================= 전체 배치 ======================= */
export function decorate(env) {
  E = env; const { S, M, box } = E; planes = [];
  for (const o of S.children) if (o.isMesh && o.geometry.type === 'PlaneGeometry') { const { width: w, height: h } = o.geometry.parameters, c = Math.abs(Math.cos(o.rotation.y)) * w / 2 + 0.03, s = Math.abs(Math.sin(o.rotation.y)) * w / 2 + 0.03; planes.push({ f: Math.floor((o.position.y + 0.05) / FH), x0: o.position.x - c, x1: o.position.x + c, z0: o.position.z - s, z1: o.position.z + s, y0: o.position.y - h / 2, y1: o.position.y + h / 2 }); }
  signs(); lockers();
  for (const r of rooms) if (!r.outdoor) indoor(r);
  for (const it of E.roomList) { const fn = KIND[it.kind]; if (fn) fn(E.frame(it.r, it.front), it.r, it.o || {}); }
  outdoor();
}
// 복도에 숨을 수 있는 청소도구함: 방 안 장롱까지 너무 먼 곳을 메움
function lockers() {
  for (const [f, x, z] of [[0, 27, 34.5], [0, 41, 34.5], [0, 55, 34.5], [0, 69, 34.5], [1, 18, 30], [1, 33, 34.5], [1, 58, 34.5], [2, 18, 30], [2, 32, 34.5], [2, 46, 30], [2, 60, 34.5], [2, 80, 62], [0, 46, 61.5]]) {
    const near = rooms.filter(r => r.f === f && !r.outdoor && /복도|홀|책도랑/.test(r.name) && x > r.x0 - 6 && x < r.x1 + 6 && z > r.z0 - 6 && z < r.z1 + 6); if (!near.length) continue;
    const p = find(near.flatMap(four), 1.1, 0.05, 2.0, 0.62, (q, u) => { const t = q.pt(u, 0.3, 0); return Math.hypot(t[0] - x, t[2] - z); }); if (!p) continue;
    const t = p[0].pt(p[1], 0.3, 0), n = p[0].pt(p[1], 1.3, 0); E.hide(f, t[0], t[2], Math.atan2(n[0] - t[0], n[2] - t[2]), rooms.find(r => r.f === f && n[0] >= r.x0 && n[0] < r.x1 && n[2] >= r.z0 && n[2] < r.z1) || near[0], '청소도구함');
  }
}
const four = (r) => ['N', 'S', 'W', 'E'].map(s => wall(r, s));

// 반 표지: 위에 학교 이름, 가운데 큰 반 이름, 아래 남색 띠
function classSign(n) {
  const t = textTexture(64, 76, '#ccd0d2', (g) => { g.textAlign = 'center'; g.fillStyle = '#2a3a66'; g.font = '7px Galmuri7, Galmuri11, monospace'; g.fillText('한별과학고등학교', 32, 11); g.fillRect(4, 15, 56, 1); g.font = 'bold 30px Galmuri11, monospace'; g.fillText(n, 32, 46); g.beginPath(); g.moveTo(0, 62); g.quadraticCurveTo(32, 50, 64, 60); g.lineTo(64, 76); g.lineTo(0, 76); g.fill(); g.fillStyle = '#dfe4ea'; g.font = '9px Galmuri11, monospace'; g.fillText({ 1: '1st', 2: '2nd', 3: '3rd' }[n[0]] + ' Grade', 32, 71); });
  return new THREE.MeshLambertMaterial({ map: t, emissive: 0x0c0c0c, emissiveMap: t });
}
function roomSign(n) {
  const W0 = Math.max(56, n.length * 11 + 12), t = textTexture(W0, 28, '#ccd0d2', (g) => { g.textAlign = 'center'; g.fillStyle = '#2a3a66'; g.font = '11px Galmuri11, monospace'; g.fillText(n, W0 / 2, 15); g.beginPath(); g.moveTo(0, 24); g.quadraticCurveTo(W0 / 2, 18, W0, 23); g.lineTo(W0, 28); g.lineTo(0, 28); g.fill(); });
  return new THREE.MeshLambertMaterial({ map: t, emissive: 0x0c0c0c, emissiveMap: t });
}
/* ---------- 문 옆 이름표 · 화장실 표지 ---------- */
function signs() {
  const { box, M, signTex } = E;
  for (const d of doors) {
    if (d.kind === 'window' || d.tex === 'paneDoor' || !d.room || /사이언스 카페|옥상/.test(d.name)) continue;
    const vert = (d.z1 - d.z0) > (d.x1 - d.x0) + 0.01, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, r = d.room, b = d.f * FH;
    const q = vert ? Math.sign(cx - (r.x0 + r.x1) / 2) : Math.sign(cz - (r.z0 + r.z1) / 2);      // 복도 쪽
    const wc = d.tex === 'doorWc', k = wc ? wcKey(d.name) : 'sg:' + d.name; const cl = /^\d-\d$/.test(d.name); if (!wc && !M[k]) M[k] = cl ? classSign(d.name) : roomSign(d.name);
    const w = wc || cl ? 0.42 : Math.min(0.95, 0.3 + d.name.length * 0.085), h = wc ? 0.52 : cl ? 0.5 : 0.27, y = b + (wc || cl ? 2.52 : 2.6), off = 0.28 + w / 2;
    // 복도에서 멀리서도 보이게 벽에서 튀어나온 양면 표지
    if (vert) { box(k, cx + q * off, y, cz, w, h, 0.03, 0, 'fit', 3); box('legs', cx + q * off, y + h / 2 + 0.01, cz, w, 0.02, 0.04); }
    else { box(k, cx, y, cz + q * off, w, h, 0.03, Math.PI / 2, 'fit', 3); box('legs', cx, y + h / 2 + 0.01, cz + q * off, w, 0.02, 0.04, Math.PI / 2); }
    if (!wc) continue;
    // 문 옆 벽에도 큰 그림표지
    for (const e of [0.95, -0.95]) {
      const u = vert ? [cx, cz + e] : [cx + e, cz], n = vert ? [q, 0] : [0, q], g = (x, z) => grid[d.f][idx(Math.floor(x / C), Math.floor(z / C))];
      if ([-0.2, 0.2].some(t => { const x = u[0] + (vert ? 0 : t), z = u[1] + (vert ? t : 0); return g(x, z) !== WALL || g(x + n[0] * 0.5, z + n[1] * 0.5) !== OPEN; })) continue;
      box(k, u[0] + n[0] * 0.262, b + 1.62, u[1] + n[1] * 0.262, 0.46, 0.58, 0.02, vert ? q * Math.PI / 2 : q > 0 ? 0 : Math.PI, 'fit', 1); break;
    }
  }
}

/* ---------- 방 공통 ---------- */
function indoor(r) {
  const { box } = E, b = r.f * FH, w = r.x1 - r.x0, d = r.z1 - r.z0, n = r.name, ws = four(r), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  if (w < 1.9 || d < 1.9 || /엘리베이터|계단|천문대|관측실/.test(n)) return;
  if (/복도|중앙 홀/.test(n)) return hall(r, ws, /지하/.test(n));
  if (/사이언스 카페/.test(n)) return;
  const base = r.f === 0 && r.z1 < 45;                                                              // 실험동 지하
  // 천장등 + 방송 스피커 + 화재 감지기
  for (let x = r.x0 + 1.5; x < r.x1 - 0.8; x += 3) for (let z = r.z0 + 1.4; z < r.z1 - 0.8; z += 2.8) { if (base) { box('legs', x, b + 2.88, z, 0.02, 0.24, 0.02); box('fluorOff', x, b + 2.73, z, 0.1, 0.12, 0.1); } else box('white', x, b + 2.97, z, w > d ? 1.2 : 0.16, 0.05, w > d ? 0.16 : 1.2); }
  if (w * d > 12) { box('white', cx + 0.9, b + 2.985, cz, 0.11, 0.03, 0.11); box('led', cx + 0.9, b + 2.965, cz, 0.02, 0.012, 0.02); }
  if (/교실|실험실|교과교실|학습실|교무실|보건실|책도랑|데이터|공작실|컴퓨터실/.test(n)) {
    box('white', cx, b + 2.96, cz, 0.9, 0.08, 0.9); for (const q of [-1, 1]) { box('dark', cx + q * 0.34, b + 2.915, cz, 0.06, 0.012, 0.6); box('dark', cx, b + 2.915, cz + q * 0.34, 0.6, 0.012, 0.06); }     // 천장 에어컨
    const sp = find(ws, 0.32, 2.5, 2.8, 0.14); if (sp) { sp[0].box('wood', sp[1], 0.07, 2.65, 0.3, 0.22, 0.13); sp[0].box('dark', sp[1], 0.137, 2.65, 0.24, 0.16, 0.006); }
  }
  if (!/화장실|약품실|암실|서고|딥러닝실|급식실|조리실|물탱크|보일러|전기실|기계실|강당/.test(n)) for (const wl of ws) curtains(wl, /실험|연구|공작|공학|현미경/.test(n) ? 'curtainB' : 'curtainA');
}
function curtains(w, k) {
  let u = 0.25, a = -1; const end = (z) => { if (a < 0) return; const u0 = a - 0.25, u1 = z + 0.25; w.box('legs', (u0 + u1) / 2, 0.08, 2.83, u1 - u0 + 0.3, 0.035, 0.035); for (let q = u0; q <= u1 + 0.01; q += 1.5) { const h = 1.72 + R() * 0.06, sd = 0.24 + R() * 0.14, qc = Math.min(Math.max(q, u0 + 0.05), u1 - 0.05), np = Math.round(sd / .055); for (let p = 0; p < np; p++) w.box(k, qc + (p - (np - 1) / 2) * .055, 0.07 + (p % 2) * .035, 2.8 - h / 2 - (p % 3) * .008, .0575, h, .05); } if (R() < 0.6) { const q = u0 + 0.6 + R() * (u1 - u0 - 1.0); if (w.inner(q) === OPEN) { w.box('chairWood', q, 0.08, 1.2, 0.14, 0.12, 0.13); w.box('leaf', q, 0.08, 1.36, 0.18, 0.22, 0.14); } } a = -1; };
  let gap = 0, last = 0; for (; u < w.L; u += 0.5) { if (w.cell(u) === WIN) { if (a < 0) a = u; last = u; gap = 0; } else if (a >= 0 && ++gap > 1) { end(last); gap = 0; } } if (a >= 0) end(last);
}
/* ---------- 복도 ---------- */
function hall(r, ws, base) {
  const { box, M } = E, b = r.f * FH, w = r.x1 - r.x0, d = r.z1 - r.z0, L = Math.max(w, d), long = ws.filter(q => q.L > 3), lab = r.z1 < 45;
  if (base) {                                                                                       // 지하: 배관, 물웅덩이, 전선, 양동이
    for (const [o, y, s, k] of [[0.35, 2.8, 0.18, 'metal'], [0.62, 2.86, 0.1, 'rust'], [d - 0.4, 2.8, 0.14, 'steel'], [d - 0.65, 2.9, 0.06, 'dark']]) if (w > d) { box(k, (r.x0 + r.x1) / 2, b + y, r.z0 + o, w, s, s); for (let x = r.x0 + 3; x < r.x1 - 1; x += 6) box('dark', x, b + y, r.z0 + o, 0.1, s + 0.06, s + 0.06); }
    for (let i = 0; i < 9; i++) { const x = r.x0 + 2 + R() * (w - 4), z = r.z0 + 0.6 + R() * (d - 1.2); box('wet', x, b + 0.012, z, 0.6 + R(), 0.012, 0.4 + R() * 0.6, R() * 3, 'fit', 16); }
    for (let i = 0; i < 3; i++) stand(long, 0.45, 0.36, 1.4, mop); for (let i = 0; i < 4; i++) stand(long, 0.6, 0.45, 0.6, (q) => { q('box', 0, 0.24, 0.2, 0.5, 0.4, 0.4); if (R() < 0.5) q('box', 0.05, 0.22, 0.5, 0.34, 0.2, 0.3); });
    for (const k of ['p_elec', 'p_safe', 'p_evac', 'p_elec']) post(long, k, k === 'p_evac' ? 0.66 : 0.42, k === 'p_safe' ? 0.56 : 0.46); for (let i = 0; i < 2; i++) stand(long, 0.3, 0.26, 1.05, ext); return;
  }
  if (L < 5) return; const n = Math.max(1, Math.round(L / 20));
  for (let i = 0; i < n; i++) {
    { const p = stand(long, 0.34, 0.26, 1.1, ext); } { const p = stand(long, 1.15, 0.42, 0.7, bins); if (p) look(p, 0.3, 0.7, '분리수거함', ['캔, 종이, 일반 쓰레기. 구겨진 성적표가 하나 들어 있다.', '안에 이름표가 가득하다. 전부 "강하람"이다.']); }
    if (i % 2 === 0) { const p = stand(long, 0.62, 0.42, 1.4, water); if (p) look(p, 0.4, 1.0, '정수기', ['종이컵이 하나 남아 있다. 물은 미지근하다.', '물 대신 까만 것이 천천히 흘러나온다.'], 'flush'); }
    if (i % 2) stand(long, 0.55, 0.45, 1.2, plant);
  }
  if (r.f < 3 && L > 12) {
    // 졸업생 기증 전신거울
    const p = find(long, 1.0, 0.3, 2.15, 0.05); if (p) { const [q, u] = p, [x, y, z] = q.pt(u, 0.035, 1.2); E.addMirror(E.plane(E.S, M.mirror, 0.84, 1.66, x, y, z, q.rot), r.f); q.box('wood', u, 0.012, 1.2, 0.98, 1.8, 0.024, 61); q.box('p_paper', u, 0.03, 2.2, 0.01, 0.01, 0.01); const k = 'sg:mir'; M[k] ||= E.signTex('제12회 졸업생 일동', '#d8d0b8', '#3a2a1a', 88); q.box(k, u, 0.036, 0.33, 0.7, 0.09, 0.012, 1); }
    // 게시판 (코르크 + 종이)
    for (let i = 0; i < Math.round(L / 16); i++) { const g = find(long, 2.3, 1.05, 2.1, 0.06); if (!g) break; const [q, u] = g; q.box('box', u, 0.015, 1.58, 2.2, 1.0, 0.03, 61); const pool = lab ? ['p_rnd', 'p_safe', 'p_const', 'p_dna', 'p_math'] : ['p_star', 'p_rnd', 'p_exam', 'p_sport', 'p_book', 'p_117']; for (let k = 0; k < 4; k++) q.box(pool[(k + i * 2) % pool.length], u - 0.8 + k * 0.53, 0.036, 1.58 + (R() - 0.5) * 0.1, 0.4, 0.55, 0.008, 1); if (!lab && i === 0) look([q, u - 0.8], 0.1, 1.58, '별벗 모집 포스터', ['"같이 별 볼 사람! 회장 강하람, 부회장 서윤재". 끝이 말려 올라갔다.', '회장 이름은 그대로인데, 부회장 이름만 손톱으로 긁혀 있다.']); }
    if (!lab) { const h = post(long, 'p_honor', 1.9, 0.86, 1.66); if (h) look(h, 0.1, 1.6, '한별을 빛낸 학생들', ['액자 여섯 개. 맨 앞은 전교 1등 강하람이다.', '액자 속 얼굴이 전부 이쪽을 본다. 맨 앞 액자만 비어 있다.']); const s = stand(long, 0.66, 0.46, 0.7, lost); if (s) look(s, 0.4, 0.6, '분실물 상자', ['장갑 한 짝, 이어폰, 이름 없는 체육복.', '파란 팔찌가 들어 있다. 집으려고 하자 사라졌다.']); }
    for (const k of lab ? ['p_solar', 'p_ptable', 'p_dna'] : ['p_art1', 'p_art2', 'p_art3', 'p_hand']) post(long, k, k === 'p_solar' || k === 'p_ptable' ? 1.4 : k === 'p_art1' || k === 'p_art3' ? 0.75 : 0.5, k === 'p_ptable' ? 0.88 : k === 'p_solar' ? 0.6 : k === 'p_art1' || k === 'p_art3' ? 0.54 : 0.66);
    post(long, 'p_evac', 0.7, 0.52); stand(long, 0.46, 0.32, 0.9, umb); if (!lab) stand(long, 1.24, 0.38, 1.15, shoe);
  }
  // 천장: CCTV, 스프링클러
  for (let i = 0; i < L / 9; i++) { const u = 3 + i * 9, x = w > d ? r.x0 + u : (r.x0 + r.x1) / 2 + 0.7, z = w > d ? (r.z0 + r.z1) / 2 + 0.7 : r.z0 + u; if (x > r.x1 - 0.5 || z > r.z1 - 0.5) break; box('white', x, b + 2.96, z, 0.16, 0.07, 0.16); box('dark', x, b + 2.9, z, 0.1, 0.06, 0.1); if (i % 2 === 0) box('led', x + 0.055, b + 2.9, z, 0.012, 0.015, 0.015); }
}

/* ---------- 방 종류별 ---------- */
const skipTop = { '1-3 교실': 1, '2-3 교실': 1, '2-1 교실': 1 };
const cup = (F, a, s, y) => { F.box(['red', 'white', 'teal', 'orange'][R() * 4 | 0], a, s, y + 0.05, 0.07, 0.1, 0.07); };
const KIND = {
  class(F, r, o) {
    const ws = four(r), home = !!o.cls, tops = !skipTop[r.name];
    for (let a = 2.6; a < F.A - 1.5; a += 1.35) for (const [si, s] of classCols(F.S).entries()) {
      const q = R();
      if (tops) { if (q < 0.25) F.box(['navy', 'pink', 'teal', 'dark'][R() * 4 | 0], a - 0.14, s + 0.16, 0.765, 0.07, 0.05, 0.2, 0.2); if (q > 0.2 && q < 0.42) { F.box('books', a + 0.05, s - 0.14, 0.775, 0.26, 0.07, 0.19, R() * 0.4); F.box('red', a + 0.05, s - 0.14, 0.82, 0.25, 0.02, 0.18, 0.3); } if (q > 0.8) cup(F, a - 0.15, s - 0.24, 0.735); if (q > 0.7 && q < 0.8) F.box('dark', a, s, 0.75, 0.24, 0.02, 0.34); }
      if (R() < 0.3) { const k = ['navy', 'dark', 'teal', 'gray', 'pink'][R() * 5 | 0]; const o = si % 2 ? 1 : -1; F.box(k, a, s + 0.39 * o, 0.42, 0.3, 0.4, 0.12); F.box(k, a, s + 0.46 * o, 0.34, 0.2, 0.18, 0.05); }                       // 책가방
      if (R() < 0.18) { F.box(R() < 0.5 ? 'navy' : 'gray', a + 0.7, s, 0.68, 0.05, 0.5, 0.4); }                                                                 // 의자에 걸친 겉옷
    }
    if (home) {
      F.box('p_flag', 0.02, F.S / 2 - 0.55, 2.62, 0.02, 0.3, 0.44, 0); F.box('p_motto', 0.02, F.S / 2 + 0.6, 2.62, 0.02, 0.28, 0.66, 0);
      const t = stand(ws, 0.5, 0.42, 0.45, milk); if (t) look(t, 0.3, 0.35, '우유 상자', ['금요일 우유가 다섯 개 남아 있다.', '우유가 전부 까맣게 상했다. 날짜는 11월 3일.']);
      stand(ws, 0.42, 0.32, 0.9, umb); stand(ws, 0.76, 0.4, 0.65, (b) => { b('gray', -0.18, 0.2, 0.28, 0.32, 0.56, 0.34); b('blue', 0.18, 0.2, 0.28, 0.32, 0.56, 0.34); b('chairWood', 0.36, 0.08, 0.6, 0.03, 1.1, 0.03); });
      for (const k of ['p_time', 'p_exam', 'p_menu', 'p_117', 'p_art' + (1 + (R() * 3 | 0))]) post(ws, k, /art[13]/.test(k) ? 0.6 : 0.4, /art[13]/.test(k) ? 0.43 : 0.54);
      F.box('orange', 1.0, F.S - 0.55, 0.8, 0.2, 0.07, 0.3); cup(F, 0.85, F.S - 1.45, 0.76); F.box('p_paper', 1.05, F.S - 1.25, 0.765, 0.3, 0.008, 0.21);
    } else for (const k of [/생명/.test(r.name) ? 'p_dna' : /화학/.test(r.name) ? 'p_ptable' : /물리/.test(r.name) ? 'p_math' : /지구/.test(r.name) ? 'p_solar' : 'p_world', 'p_time', 'p_rnd']) post(ws, k, /ptable|solar|world/.test(k) ? 1.2 : 0.46, /ptable/.test(k) ? 0.75 : /world/.test(k) ? 0.7 : /solar/.test(k) ? 0.5 : 0.62);
    { const f = find(ws, 0.5, 2.3, 2.8, 0.3); if (f) { const [w, u] = f; w.box('white', u, 0.1, 2.5, 0.1, 0.16, 0.18); w.box('cage', u, 0.24, 2.5, 0.42, 0.42, 0.07); w.box('white', u, 0.24, 2.5, 0.1, 0.1, 0.09); } }     // 벽걸이 선풍기
  },
  lab(F, r, o) {
    const ws = four(r); for (const k of [{ bio: 'p_dna', chem: 'p_ptable', phys: 'p_math', earth: 'p_solar' }[o.type], 'p_safe', 'p_evac']) if (k) post(ws, k, /ptable|solar/.test(k) ? 1.3 : k === 'p_evac' ? 0.6 : 0.48, k === 'p_ptable' ? 0.8 : k === 'p_solar' ? 0.54 : k === 'p_evac' ? 0.45 : 0.62);
    const e = stand(ws, 0.5, 0.4, 1.35, (b) => { b('steel', 0, 0.16, 0.5, 0.08, 1.0, 0.08); b('green', 0, 0.22, 1.02, 0.36, 0.08, 0.3); b('yellow', -0.09, 0.24, 1.1, 0.05, 0.08, 0.05); b('yellow', 0.09, 0.24, 1.1, 0.05, 0.08, 0.05); }); if (e) look(e, 0.3, 1.05, '눈 세척기', ['밟으면 물이 나온다. 지금은 말라 있다.', '물이 저절로 솟는다. 짠맛이 난다.'], 'spray');
    stand(ws, 0.3, 0.26, 1.05, ext); stand(ws, 0.6, 0.3, 1.75, (b) => { for (let i = 0; i < 3; i++) b('white', -0.2 + i * 0.2, 0.08, 1.15, 0.17, 1.0, 0.1); b('legs', 0, 0.03, 1.68, 0.6, 0.04, 0.04); });           // 걸린 실험복
    F.box('p_paper', 1.05, F.S / 2 - 0.5, 0.905, 0.22, 0.008, 0.3); F.box('blue', 1.3, F.S / 2 + 0.2, 0.95, 0.12, 0.09, 0.22); F.box('glass', 1.1, F.S / 2 - 0.85, 1.0, 0.08, 0.2, 0.08);
  },
  office(F, r) {
    const ws = four(r); for (let a = 1.6; a < F.A - 1.2; a += 2.6) for (const s of [1.6, F.S - 1.6]) { if (s < 0 || F.S < 4.5 && s > 2) continue; cup(F, a - 0.5, s, 0.76); F.box('dark', a - 0.45, s + 0.18, 0.79, 0.16, 0.06, 0.2, 0.1); F.box('dark', a, s, 0.77, 0.4, 0.02, 0.14, Math.PI / 2 * 0); if (R() < 0.5) F.box('leaf', a + 0.55, s - 0.2, 0.86, 0.12, 0.2, 0.12); if (R() < 0.6) F.box('p_paper', a + 0.15, s + 0.2, 0.766, 0.21, 0.008, 0.29, R()); }
    stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 0.32, 0.36, 0.5, (b) => { b('dark', 0, 0.18, 0.22, 0.28, 0.44, 0.3); b('paper', 0.02, 0.18, 0.45, 0.12, 0.05, 0.12); }); for (const k of ['p_exam', 'p_rnd', 'p_evac']) post(ws, k, k === 'p_evac' ? 0.6 : 0.42, k === 'p_evac' ? 0.45 : 0.56);
  },
  teachers(F, r) {
    const ws = four(r); for (let a = 1.8; a < F.A - 1.2; a += 2.8) for (const s of [2.6, F.S / 2 + 1.8]) for (const da of [-0.65, 0.65]) for (const ds of [-0.38, 0.38]) { cup(F, a + da - 0.45, s + ds * 1.2, 0.76); if (R() < 0.6) F.box('books', a + da - 0.3, s + ds * 0.6, 0.86, 0.2, 0.2, 0.16); if (R() < 0.4) F.box('leaf', a + da + 0.5, s + ds * 0.5, 0.86, 0.1, 0.2, 0.1); if (R() < 0.3) F.box(R() < 0.5 ? 'navy' : 'gray', a + da, s + ds * 2.874, 0.72, 0.4, 0.45, 0.07); F.box('teal', a + da, s, 0.92, 1.2, 0.3, 0.02); }
    stand(ws, 0.62, 0.42, 1.4, water); stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 0.9, 0.6, 1.1, (b) => { b('white', 0, 0.3, 0.5, 0.8, 1.0, 0.55); b('dark', 0, 0.3, 1.03, 0.7, 0.06, 0.45); b('p_paper', 0.1, 0.4, 1.07, 0.21, 0.008, 0.29); }); for (const k of ['p_exam', 'p_menu', 'p_117', 'p_evac']) post(ws, k, k === 'p_evac' ? 0.6 : 0.42, k === 'p_evac' ? 0.45 : 0.56);
  },
  toilet(F, r) {
    const ws = four(r), male = /남자/.test(r.name), k = wcKey(r.name);
    // 남자 화장실: 소변기, 여자 화장실: 위생용품함
    if (male) for (let i = 0; i < 4; i++) stand(ws, 0.62, 0.36, 1.35, (b) => { b('porcelain', 0, 0.12, 0.8, 0.4, 0.8, 0.22); b('porcelain', 0, 0.26, 0.5, 0.36, 0.2, 0.14); b('dark', 0, 0.235, 0.85, 0.24, 0.5, 0.01); b('steel', 0, 0.06, 1.28, 0.05, 0.12, 0.08); b('stall', 0.3, 0.17, 0.95, 0.03, 0.8, 0.32); });
    else { const p = find(ws, 0.4, 1.0, 1.7, 0.16); if (p) { p[0].box('white', p[1], 0.07, 1.35, 0.32, 0.5, 0.14); p[0].box('pink', p[1], 0.142, 1.42, 0.24, 0.16, 0.006); p[0].box('dark', p[1], 0.142, 1.18, 0.2, 0.06, 0.006); } }
    const ns = Math.max(1, Math.floor((F.A - 3.2) / 0.9)); for (let i = 0; i < ns; i++) { const a = 0.8 + i * 0.9; F.box('steel', a, 0.12, 0.98, 0.04, 0.16, 0.04); F.box('steel', a, 0.2, 1.05, 0.03, 0.03, 0.16); if (i % 2 === 0) F.box('cream', a + 0.2, 0.2, 0.9, 0.06, 0.04, 0.09); }
    { const p = find(ws, 0.34, 1.0, 1.5, 0.2); if (p) { p[0].box('white', p[1], 0.1, 1.25, 0.28, 0.3, 0.18); p[0].box('dark', p[1], 0.1, 1.09, 0.18, 0.02, 0.1); look(p, 0.25, 1.2, '손 건조기', ['위잉. 찬바람만 나온다.', '바람 대신, 누가 손등에 입김을 분다.'], 'buzz'); } }
    post(ws, 'p_hand', 0.4, 0.54); post(ws, 'p_clean', 0.32, 0.42); stand(ws, 0.4, 0.34, 1.45, mop); stand(ws, 0.3, 0.28, 0.5, (b) => { b(male ? 'blue' : 'pink', 0, 0.15, 0.22, 0.26, 0.44, 0.24); });
    if (R() < 0.8) E.box('wet', r.x0 + 1 + R() * 1.2, F.b + 0.012, r.z0 + 1.2 + R() * 1.5, 0.9, 0.012, 0.7, R() * 3, 'fit', 16);
  },
  toiletS(F, r) { KIND.toilet(F, r); },
  library(F, r) {
    const ws = four(r); F.box('p_quiet', 0.8, 1.11, 0.75, 0.7, 0.3, 0.02, 0); for (const [a, s] of [[2.0, 2.2], [2.9, 2.5], [5.0, 1.9], [5.9, 2.5]]) { F.box('books', a, s, 0.82, 0.22, 0.12, 0.16, R()); F.box(['red', 'navy', 'teal'][R() * 3 | 0], a + 0.05, s, 0.89, 0.2, 0.025, 0.15, R()); }
    stand(ws, 1.0, 0.45, 1.3, (b) => { b('wood', 0, 0.2, 0.6, 0.9, 1.2, 0.36); for (let y = 0; y < 3; y++) for (let i = 0; i < 3; i++) b(['red', 'teal', 'orange', 'navy', 'cream'][(i + y * 2) % 5], -0.28 + i * 0.28, 0.392, 0.32 + y * 0.36, 0.2, 0.27, 0.02); });       // 신간 전시대
    post(ws, 'p_book', 0.5, 0.66); post(ws, 'p_quiet', 0.6, 0.3); post(ws, 'p_world', 1.4, 0.82); stand(ws, 0.5, 0.45, 1.2, plant);
  },
  nurse(F, r) { const ws = four(r); cup(F, 0.7, 0.6, 0.76); F.box('white', 1.3, 1.4, 0.83, 0.24, 0.14, 0.16); F.box('red', 1.3, 1.4, 0.905, 0.12, 0.006, 0.04); F.box('red', 1.3, 1.4, 0.906, 0.04, 0.006, 0.12); stand(ws, 0.42, 0.5, 1.6, (b) => { b('white', 0, 0.24, 0.05, 0.36, 0.1, 0.42); b('steel', 0, 0.06, 0.8, 0.06, 1.5, 0.05); b('dark', 0, 0.12, 1.5, 0.2, 0.12, 0.06); }); const p = find(ws, 0.7, 0.3, 2.1, 0.05); if (p) { const [w, u] = p, [x, y, z] = w.pt(u, 0.035, 1.2); E.addMirror(E.plane(E.S, E.M.mirror, 0.56, 1.5, x, y, z, w.rot), r.f); w.box('white', u, 0.012, 1.2, 0.64, 1.6, 0.024, 61); } post(ws, 'p_hand', 0.44, 0.58); post(ws, 'p_dna', 0.44, 0.58); },
  lobby(F, r) { const ws = four(r); stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 1.24, 0.38, 1.15, shoe); post(ws, 'p_honor', 1.9, 0.86); post(ws, 'p_star', 0.5, 0.66); stand(ws, 0.95, 0.6, 1.1, (b) => { b('wood', 0, 0.28, 0.5, 0.9, 1.0, 0.5); b('p_paper', 0, 0.3, 1.006, 0.21, 0.008, 0.29); b('dark', 0.25, 0.3, 1.01, 0.02, 0.02, 0.14); }); stand(ws, 0.42, 0.32, 0.9, umb); E.box('dark', (r.x0 + r.x1) / 2, F.b + 0.012, r.z1 - 1.2, 3.4, 0.02, 1.2); },
  lounge(F, r) { const ws = four(r); const p = stand(ws, 1.0, 0.75, 1.95, vend); if (p) look(p, 0.8, 1.2, '자판기', ['동전을 넣자 덜컹 소리만 났다.', '음료 이름이 전부 "HY-0817"로 바뀌어 있다.'], 'clunk'); stand(ws, 1.15, 0.42, 0.7, bins); post(ws, 'p_sport', 0.5, 0.66); for (const s of [4, 7.5, 10]) cup(F, 1.2, s, 0.74); },
  cafeIn(F, r) {
    const ws = four(r); post(ws, 'p_cafe', 0.9, 0.9, 1.75); stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 1.15, 0.42, 0.7, bins); post(ws, 'p_star', 0.5, 0.66);
  },
  cafeIn2(F, r) { const ws = four(r); stand(ws, 0.5, 0.45, 1.2, plant); post(ws, 'p_art1', 0.9, 0.64); post(ws, 'p_art3', 0.9, 0.64); post(ws, 'p_const', 0.9, 0.68); },
  cafeteria(F, r) { const ws = four(r); for (let a = 2.2; a < F.A - 1.5; a += 2.2) for (const s of [2.5, 5.5, 8]) { F.box('red', a, s, 0.84, 0.06, 0.16, 0.06); F.box('cream', a, s + 0.12, 0.82, 0.06, 0.12, 0.06); F.box('white', a, s - 0.16, 0.81, 0.12, 0.1, 0.2); } post(ws, 'p_menu', 0.9, 1.2, 1.7); post(ws, 'p_hand', 0.5, 0.66); stand(ws, 0.62, 0.42, 1.4, water); stand(ws, 1.15, 0.42, 0.7, bins); stand(ws, 0.7, 0.4, 1.1, (b) => { b('steel', 0, 0.2, 0.45, 0.6, 0.9, 0.36); for (let i = 0; i < 5; i++) b('metal', -0.2 + i * 0.1, 0.2, 0.98, 0.05, 0.16, 0.05); }); },
  kitchen(F, r) { const ws = four(r); F.box('steel', 0.3, F.S / 2 - 4, 2.1, 0.03, 0.03, 4); for (let i = 0; i < 8; i++) F.box(i % 3 ? 'steel' : 'dark', 0.3, F.S / 2 - 5.7 + i * 0.5, 1.88, 0.03, 0.4, 0.09 + (i % 2) * 0.06); post(ws, 'p_hand', 0.44, 0.58); post(ws, 'p_clean', 0.4, 0.52); stand(ws, 0.4, 0.34, 1.45, mop); stand(ws, 0.7, 0.3, 1.75, (b) => { for (let i = 0; i < 3; i++) b(i % 2 ? 'orange' : 'white', -0.24 + i * 0.24, 0.07, 1.15, 0.2, 0.8, 0.08); }); },
  auditorium(F, r) { const ws = four(r); for (let s = 1.5; s < F.S - 1; s += 1.3) { F.box('dark', 4.4, s, 2.86, 0.18, 0.22, 0.18); } F.box('legs', 4.4, F.S / 2, 2.98, 0.05, 0.05, F.S - 1); F.box('piano', 1.5, 1.7, 1.4, 0.7, 1.2, 1.5); F.box('white', 3.0, F.S / 2 + 2.5, 1.93, 0.3, 0.01, 0.4); for (let i = 0; i < 4; i++) post(ws, ['p_sport', 'p_rnd', 'p_star', 'p_evac'][i], 0.6, i === 3 ? 0.45 : 0.8, 1.7); stand(ws, 0.3, 0.26, 1.05, ext); stand(ws, 1.2, 0.6, 1.0, (b) => { b('blue', 0, 0.3, 0.2, 1.1, 0.4, 0.5); b('blue', 0, 0.3, 0.62, 1.1, 0.4, 0.5); }); },
  computer(F, r) { const ws = four(r); for (let a = 1.6; a < F.A - 2.5; a += 2.0) for (const s of [1.4, F.S - 1.4]) for (const ds of [-0.5, 0.5]) { F.box('dark', a + 0.15, s + ds, 0.775, 0.14, 0.02, 0.38); F.box('dark', a + 0.15, s + ds + 0.27, 0.775, 0.09, 0.02, 0.06); F.box('dark', a - 0.1, s + ds, 0.25, 0.4, 0.42, 0.18); } post(ws, 'p_evac', 0.6, 0.45); post(ws, 'p_math', 0.46, 0.62); },
  principal(F, r) { const ws = four(r); cup(F, 1.4, F.S / 2 + 0.6, 0.8); F.box('p_flag', 0.02, F.S / 2 + 1.2, 2.2, 0.02, 0.4, 0.58); F.box('dark', 1.4, F.S / 2 - 0.6, 0.84, 0.2, 0.08, 0.2); F.box('white', 4.4, F.S / 2, 0.47, 0.14, 0.06, 0.14); stand(ws, 0.5, 0.45, 1.2, plant); stand(ws, 0.5, 0.45, 1.2, plant); post(ws, 'p_art1', 1.0, 0.7, 1.75); },
  debate(F, r) { const ws = four(r); post(ws, 'p_star', 0.5, 0.66); post(ws, 'p_art2', 0.5, 0.65); F.box('p_paper', 0.6, 1.2, 1.32, 0.22, 0.01, 0.3, 0.2); F.box('cream', 0.5, 1.8, 1.4, 0.1, 0.2, 0.1); const p = find(ws, 1.7, 0.3, 2.1, 0.05); if (p) { const [w, u] = p, [x, y, z] = w.pt(u, 0.035, 1.2); E.addMirror(E.plane(E.S, E.M.mirror, 1.5, 1.6, x, y, z, w.rot), r.f); w.box('legs', u, 0.012, 1.2, 1.58, 1.68, 0.024, 61); } },
  art(F, r) { const ws = four(r); for (let i = 0; i < 5; i++) post(ws, 'p_art' + (1 + i % 3), i % 3 === 1 ? 0.5 : 0.8, i % 3 === 1 ? 0.65 : 0.57, 1.7); for (let i = 0; i < 6; i++) E.box(['red', 'blue', 'yellow', 'teal'][i % 4], r.x0 + 1 + R() * (r.x1 - r.x0 - 2), F.b + 0.008, r.z0 + 1 + R() * (r.z1 - r.z0 - 2), 0.14 + R() * 0.2, 0.012, 0.1 + R() * 0.1, R() * 3, 'fit', 16); },
  counsel(F, r) { const ws = four(r); F.box('white', 2.0, F.S / 2 - 0.3, 0.52, 0.12, 0.1, 0.22); cup(F, 2.0, F.S / 2 + 0.35, 0.46); post(ws, 'p_117', 0.5, 0.66); post(ws, 'p_art3', 0.8, 0.57); },
  meeting(F, r) { const ws = four(r); for (let a = 2.2; a < F.A - 1.6; a += 0.9) for (const q of [-0.5, 0.5]) { F.box('p_paper', a, F.S / 2 + q, 0.766, 0.21, 0.008, 0.29, R() * 0.6); if (R() < 0.6) cup(F, a + 0.25, F.S / 2 + q, 0.76); } post(ws, 'p_rnd', 0.5, 0.66); stand(ws, 0.5, 0.45, 1.2, plant); },
  maker(F, r) { const ws = four(r); for (const a of [2.6, 5.4]) for (let i = 0; i < 6; i++) F.box(['orange', 'steel', 'yellow', 'dark', 'red'][R() * 5 | 0], a - 0.5 + R(), F.S / 2 - 0.2 + R() * 1.2, 0.93 + i * .003, 0.05 + R() * 0.14, 0.05, 0.05 + R() * 0.1, R() * 3); post(ws, 'p_safe', 0.5, 0.66); post(ws, 'p_math', 0.5, 0.66); stand(ws, 0.3, 0.26, 1.05, ext); },
  eng(F, r) { KIND.maker(F, r); }, history(F, r) { const ws = four(r); post(ws, 'p_world', 1.4, 0.82, 1.7); post(ws, 'p_const', 1.1, 0.82, 1.7); }, english(F, r) { const ws = four(r); post(ws, 'p_world', 1.5, 0.88, 1.7); post(ws, 'p_book', 0.5, 0.66); for (const [a, s] of [[2.6, F.S - 2], [5.6, 2]]) { cup(F, a, s, 0.76); F.box('books', a + 0.2, s + 0.2, 0.8, 0.2, 0.08, 0.15); } },
  club(F, r) { const ws = four(r); post(ws, 'p_const', 1.1, 0.82, 1.7); post(ws, 'p_star', 0.5, 0.66); F.box('orange', 1.6, F.S / 2 + 0.35, 0.72, 0.1, 0.22, 0.1); F.box('navy', 0.6, F.S / 2 + 0.6, 0.54, 0.7, 0.08, 0.6, 0.2); }, waste(F, r) { post(four(r), 'p_safe', 0.5, 0.66); }, boiler(F, r) { post(four(r), 'p_safe', 0.5, 0.66); stand(four(r), 0.4, 0.34, 1.45, mop); }, electric(F, r) { post(four(r), 'p_elec', 0.5, 0.5); post(four(r), 'p_elec', 0.5, 0.5); }, machine(F, r) { post(four(r), 'p_elec', 0.5, 0.5); stand(four(r), 0.3, 0.26, 1.05, ext); },
  storage(F, r) { stand(four(r), 1.2, 0.5, 0.9, (b) => { b('blue', 0, 0.25, 0.2, 1.1, 0.4, 0.45); b('steel', -0.3, 0.25, 0.6, 0.3, 0.4, 0.3); b('orange', 0.25, 0.25, 0.5, 0.3, 0.2, 0.3); }); }, animal(F, r) { post(four(r), 'p_clean', 0.4, 0.52); stand(four(r), 0.5, 0.4, 0.6, (b) => { b('cream', 0, 0.2, 0.25, 0.4, 0.5, 0.3); }); },
};

/* ---------- 바깥 ---------- */
function outdoor() {
  const { box, mx, mz, M, props } = E, f1 = FH, f3 = 3 * FH;
  // 옥상: 난간 한 칸이 뜯겨 있고 주의 띠가 쳐져 있다 (돔 북쪽 문 앞)
  const [gx0, gx1] = E.gapX, gz = 56.5, j = Math.round(gz / C); for (let i = gx0 / C; i < gx1 / C; i++) noDraw[3][idx(i, j)] = 1;
  const g0 = gz + 0.25; for (const x of [gx0, gx1]) { box('green', x, f3 + 0.75, g0, 0.07, 1.5, 0.07); } box('green', gx0 + 0.35, f3 + 0.3, g0 + 0.05, 0.75, 0.05, 0.05, 0.35); box('rust', gx1 - 0.3, f3 + 0.16, g0, 0.6, 0.05, 0.05, -0.2); box('tape', (gx0 + gx1) / 2 - 0.55, f3 + 0.62, g0 + 0.02, 1.0, 0.07, 0.01, 0.08); box('tape', gx1 - 0.1, f3 + 0.4, g0 + 0.1, 0.07, 0.8, 0.01);
  box('p_roof', gx0 - 0.7, f3 + 0.95, gz + 0.53, 0.85, 0.52, 0.02, 0, 'fit', 3);
  box('concrete', 79.75, f3 - 0.14, 58.02, 8.1, 0.26, 3.04); for (const x of [76.4, 83.1]) box('green', x, f3 - 0.75, 58.6, 0.12, 1.6, 0.12, 0);      // 데크 바닥판과 받침
  // 옥상 별 보는 자리
  const sx = 63.6, sz = 70.4; box('navy', sx, f3 + 0.012, sz, 2.0, 0.02, 1.3, 0.1); box('orange', sx + 0.7, f3 + 0.13, sz - 0.3, 0.1, 0.24, 0.1); box('books', sx - 0.4, f3 + 0.05, sz + 0.1, 0.24, 0.05, 0.18, 0.5); box('gray', sx - 0.75, f3 + 0.09, sz - 0.35, 0.3, 0.14, 0.4, 0.3);
  E.add('look', sx, f3 + 0.3, sz, '돗자리', { t: ['누가 별을 보던 자리. 보온병이 두 개다.', '보온병 하나는 비었고, 하나는 아직 따뜻하다.'] });
  for (const [x, z] of [[27, 60.4], [51, 70.6]]) { box('concrete', x, f3 + 0.2, z, 0.6, 0.4, 0.6); box('steel', x, f3 + 0.7, z, 0.35, 0.6, 0.35); box('steel', x, f3 + 1.06, z, 0.5, 0.12, 0.5); addCollider(3, x - 0.3, z - 0.3, x + 0.3, z + 0.3); }
  // 뒤뜰: 자전거 거치대, 재활용, 낙엽
  { const x = mx(38.5), z = 5.6; for (let k = 0; k < 3; k++) { const o = x + k * 0.7; for (const q of [-0.45, 0.45]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 5, 14), M.dark); t.position.set(o, f1 + 0.32, z + q); t.rotation.y = Math.PI / 2; E.S.add(t); } box(['red', 'blue', 'teal'][k], o, f1 + 0.62, z, 0.04, 0.05, 0.75); box(['red', 'blue', 'teal'][k], o, f1 + 0.45, z - 0.1, 0.04, 0.4, 0.05); box('dark', o, f1 + 0.88, z - 0.25, 0.12, 0.05, 0.24); box('steel', o, f1 + 0.95, z + 0.4, 0.45, 0.03, 0.03); } addCollider(1, x - 0.3, z - 0.8, x + 1.7, z + 0.8); }
  for (let i = 0; i < 60; i++) box(['orange', 'rust', 'yellow'][i % 3], 24 + R() * 48, f1 + 0.012, 1.4 + R() * 5, 0.09, 0.008, 0.06, R() * 3, 'fit', 16);
  { const x = mx(49.7), z = 7.1; box('green', x, f1 + 0.32, z, 0.5, 0.64, 0.4); box('dark', x, f1 + 0.65, z, 0.4, 0.03, 0.3); addCollider(1, x - 0.25, z - 0.2, x + 0.25, z + 0.2); }
  // 별관 앞 안내
  void props;
}
