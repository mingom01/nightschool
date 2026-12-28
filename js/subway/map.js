// 안내도: 위에는 노선도, 아래에는 지금 있는 역 한 층
import { grid, rooms, stairs, C, WALL, WIN, DOOR, STAIR, AIR, W, H, idx, floorOfY, findPath, FH } from '../level.js';
import { hides } from './world.js';
import { ST, FLOOR_NAMES, DOCK } from './config.js';
import * as story from './story.js';
import { drawGoal, drawMaybe } from '../why.js';
import { tr, inside } from './train.js';
const S = 18, SW = 47.5, SH = 29.5, PAD = 16, OY = 168;
export class MapView {
  constructor(cv) { this.cv = cv; cv.width = SW * S + PAD * 2; cv.height = OY + SH * S + 26; this.g = cv.getContext('2d'); this.g.imageSmoothingEnabled = false; this.base = {}; this.view = null; this.pathT = 0; }
  pt(x, z, s) { return [PAD + (x - ST[s].ox + .5) * S, OY + (z - ST[s].oz) * S]; }
  build(s, f) {
    const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height; const g = cv.getContext('2d'); g.fillStyle = '#cfc6a8'; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * .06})`; g.fillRect(Math.random() * cv.width | 0, Math.random() * cv.height | 0, 2, 2); }
    const q = C * S, i0 = Math.round((ST[s].ox - .5) / C), j0 = Math.round(ST[s].oz / C), at = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? WALL : grid[f][idx(i, j)], wall = (t) => t === WALL || t === WIN;
    for (let j = 0; j < SH / C; j++) for (let i = 0; i < SW / C; i++) {
      const a = i0 + i, b = j0 + j, t = at(a, b), x = PAD + i * q, y = OY + j * q;
      if (t === AIR || (f === 0 && b * C >= ST[s].oz + DOCK.z && b * C < ST[s].oz + DOCK.z + 4)) { if (f === 0) { g.fillStyle = '#a9a184'; g.fillRect(x, y, q, q); } continue; }
      if (wall(t)) { if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([c, d]) => { const u = at(a + c, b + d); return !wall(u) && u !== AIR; })) { g.fillStyle = '#2a241c'; g.fillRect(x, y, q, q); } }
      else if (t === DOOR) { g.fillStyle = '#9a6a30'; g.fillRect(x, y, q, q); } else if (t === STAIR) { g.fillStyle = b % 2 ? '#b8ae90' : '#d8d0b4'; g.fillRect(x, y, q, q); } else { g.fillStyle = '#e2dac0'; g.fillRect(x, y, q, q); }
    }
    if (f === 0) { const [x, y] = this.pt(ST[s].ox, ST[s].oz + DOCK.z + 1, s); g.fillStyle = '#6a6450'; g.fillRect(PAD, y, SW * S, 2); g.fillRect(PAD, y + 34, SW * S, 2); }
    g.fillStyle = '#4a4030'; g.font = '11px Galmuri11, monospace'; g.textAlign = 'center'; const done = new Set();
    for (const r of rooms) { if (r.st !== s || r.f !== f || done.has(r.name)) continue; done.add(r.name); let nx = (r.x0 + r.x1) / 2, nz = (r.z0 + r.z1) / 2; if (r.loop) nx = ST[s].ox + 18; if (/입구/.test(r.name)) continue; const [x, y] = this.pt(nx, nz, s); g.fillText(r.name, x, y + 4); }
    for (const t of stairs) if (t.x0 >= ST[s].ox && t.x0 < ST[s].ox + 50 && t.zMin >= ST[s].oz && t.zMin < ST[s].oz + 32) { const [x, y] = this.pt((t.x0 + t.x1) / 2, (t.zLand + t.zTop) / 2, s); g.fillText('계단', x, y + 4); }
    for (const h of hides) if (h.st === s && h.data.f === f) { const [x, y] = this.pt(h.data.x, h.data.z, s); g.fillStyle = '#4a6a5a'; g.fillRect(x - 4, y - 4, 8, 8); }
    const ly = cv.height - 8; g.textAlign = 'left'; g.fillStyle = '#4a6a5a'; g.fillRect(PAD, ly - 8, 8, 8); g.fillStyle = '#4a4030'; g.fillText('숨는 곳', PAD + 13, ly); g.textAlign = 'right'; g.fillText('1, 2 / 휠: 층 보기', cv.width - PAD, ly); return cv;
  }
  scroll(d) { this.view = Math.min(1, Math.max(0, (this.view ?? this.me ?? 0) + d)); }
  draw(P, G, t) {
    const s = G.st, me = this.me = floorOfY(P.pos.y + .2), f = this.view ?? me, k = s + '|' + f, g = this.g; if (!this.base[k]) this.base[k] = this.build(s, f); g.drawImage(this.base[k], 0, 0);
    const gs = story.goalSt(), far = gs >= 0 && gs !== s && tr.here, goal = far ? story.trainAt(s) : story.goal(), known = story.knownSt(), maxW = SW * S;
    // 노선도
    g.fillStyle = '#7a2222'; g.fillRect(PAD + 40, PAD + 8, maxW - 80, 4); g.font = '12px Galmuri11, monospace'; g.textAlign = 'center';
    ST.forEach((q, i) => { const x = PAD + 40 + i * (maxW - 80) / 4; g.fillStyle = '#2a241c'; g.fillRect(x - 7, PAD + 3, 14, 14); g.fillStyle = i === s ? '#c02020' : '#e2dac0'; g.fillRect(x - 4, PAD + 6, 8, 8); if (gs === i && Math.sin(t * 5) > 0) { g.strokeStyle = '#a01e1e'; g.lineWidth = 2; g.strokeRect(x - 11, PAD - 1, 22, 22); } g.fillStyle = '#4a4030'; g.fillText(known[i] ? q.name : '?', x, PAD + 34); });
    g.textAlign = 'left'; const obj = story.objective(), go = goal && (far || gs === s) && goal.f !== me ? `  →  ${FLOOR_NAMES[goal.f]}` : ''; drawGoal(g, obj && obj + go, story.reason(), PAD, PAD + 62, maxW - 20);
    for (let i = 0; i < 2; i++) { const x = PAD + i * 74, sel = i === f; g.fillStyle = sel ? '#2a241c' : '#b8ae90'; g.fillRect(x, OY - 28, 68, 22); g.fillStyle = sel ? '#e2dac0' : '#4a4030'; g.font = '12px Galmuri11, monospace'; g.fillText(FLOOR_NAMES[i], x + 8, OY - 12); if (i === me) { g.fillStyle = '#c02020'; g.fillRect(x + 56, OY - 20, 7, 7); } }
    if (f === 0 && tr.here && tr.st === s) { const [x, y] = this.pt(ST[s].ox + DOCK.x, ST[s].oz + DOCK.z + .3, s); g.fillStyle = '#5a6a7a'; g.fillRect(x, y, 32.5 * S, 3.4 * S); g.fillStyle = '#e2dac0'; g.textAlign = 'center'; g.fillText('막차', x + 14 * S, y + 36); g.textAlign = 'left'; }
    const may = far ? null : story.area(); if (may) drawMaybe(g, may.filter(o => o.st === s && o.f === f).map(o => this.pt(o.pos.x, o.pos.z, s)));
    this.pathT -= 1 / 30; if (goal && (far || gs === s) && !may && (this.pathT <= 0 || this.pg !== goal)) { this.pathT = .5; this.pg = goal; const pts = findPath({ x: P.pos.x, y: P.pos.y + .2, z: P.pos.z }, { x: goal.pos.x, y: goal.f * FH + .2, z: goal.pos.z }); let lf = me; this.path = pts && pts.map(q => { if (q.f !== undefined) lf = q.f; return { x: q.x, z: q.z, f: lf }; }); } if (!goal || !(far || gs === s) || may) this.path = null;
    if (this.path) { g.strokeStyle = 'rgba(170,30,30,.75)'; g.lineWidth = 3; g.setLineDash([7, 6]); g.lineDashOffset = -t * 20; g.beginPath(); let pen = false; this.path.forEach((q, i) => { if (q.f !== f) { pen = false; return; } const [x, y] = i === 0 && me === f ? this.pt(P.pos.x, P.pos.z, s) : this.pt(q.x, q.z, s); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }); g.stroke(); g.setLineDash([]); }
    if (goal && (far || gs === s) && goal.f === f && !may) { const [x, y] = this.pt(goal.pos.x, goal.pos.z, s); g.strokeStyle = 'rgba(160,30,30,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7 + (Math.sin(t * 5) + 1) * 3, 0, 7); g.stroke(); }
    if (f === me && Math.sin(t * 8) > -.6) { const [x, y] = this.pt(P.pos.x, P.pos.z, s), a = -Math.sin(P.yaw), b = -Math.cos(P.yaw); g.fillStyle = '#c02020'; g.strokeStyle = '#2a0000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + a * 10, y + b * 10); g.lineTo(x - a * 5 + b * 6, y - b * 5 - a * 6); g.lineTo(x - a * 2, y - b * 2); g.lineTo(x - a * 5 - b * 6, y - b * 5 + a * 6); g.closePath(); g.fill(); g.stroke(); }
  }
}
