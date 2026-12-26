// 모텔 안내도 (M / Tab 누르고 있는 동안). 한 번에 한 층, 1~7 / 휠로 층 넘기기
import { grid, rooms, stairs, W, H, C, WALL, WIN, DOOR, STAIR, AIR, FENCE, NF, idx, floorOfY, findPath, FH } from '../level.js';
import { inter, hides } from './world.js';
import { goal as storyGoal, objective as storyObjective, reason as storyReason, area as storyArea } from './story.js';
import { drawGoal, drawMaybe } from '../why.js';
import { FLOOR_SHORT, FLOOR_NAMES } from './config.js';

const S = 8, MW = W * C * S, MH = H * C * S, PAD = 14, TAB = 76, OY = PAD + TAB;

export class MapView {
  constructor(cv) {
    this.cv = cv; cv.width = MW + PAD * 2; cv.height = OY + MH + 24;
    this.g = cv.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.base = []; this.view = null; this.path = null; this.pathT = 0; this.pathGoal = null;
  }
  pt(x, z) { return [PAD + x * S, OY + (H * C - z) * S]; }
  buildBase(f) {
    const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height;
    const g = cv.getContext('2d');
    g.fillStyle = '#cfc6a8'; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * cv.width | 0, Math.random() * cv.height | 0, 2, 2); }
    const s = C * S;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const t = grid[f][idx(i, j)], x = PAD + i * s, y = OY + (H - 1 - j) * s;
      if (t === AIR) continue;
      if (t === FENCE) { g.fillStyle = (i + j) % 2 ? '#6a6e72' : '#9a9ea2'; g.fillRect(x, y, s, s); continue; }
      if (t === WALL || t === WIN) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= W || nj >= H) return false; const u = grid[f][idx(ni, nj)]; return u !== WALL && u !== WIN && u !== AIR; });
        if (edge) { g.fillStyle = t === WIN ? '#5a6a7a' : '#2a241c'; g.fillRect(x, y, s, s); }
      } else if (t === STAIR) { g.fillStyle = '#b8ae90'; g.fillRect(x, y, s, s); g.fillStyle = '#7a6e56'; if (j % 2 === 0) g.fillRect(x, y, s, 1); }
      else if (t === DOOR) { g.fillStyle = '#8a6a3a'; g.fillRect(x, y, s, s); }
      else { const r = grid[f] && rooms[0] ? null : null; g.fillStyle = '#e2dac0'; g.fillRect(x, y, s, s); }
    }
    // 마당은 풀색
    for (const r of rooms) if (r.f === f && r.outdoor) { const [x0, y1] = this.pt(r.x0, r.z0), [x1, y0] = this.pt(r.x1, r.z1); g.fillStyle = 'rgba(90,110,60,0.35)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    g.fillStyle = '#4a4030'; g.font = '10px Galmuri11, monospace'; g.textAlign = 'center';
    const done = new Set();
    for (const r of rooms) {
      if (r.f !== f || r.name.includes('복도') || r.name.includes('욕실') || done.has(r.name)) continue;
      if (r.outdoor) { if (done.has('공터')) continue; done.add('공터'); const [x, y] = this.pt(38, 6); g.fillText('공터 (철조망)', x, y); continue; }
      done.add(r.name);
      const [x, y] = this.pt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2 + (r.z0 < 20 ? 1.5 : -1)); g.fillText(r.name, x, y + 4);
    }
    for (const st of stairs) { const [x, y] = this.pt((st.x0 + st.x1) / 2, (st.zLand + st.zTop) / 2); g.fillText('계단', x, y + 4); }
    g.textAlign = 'left';
    for (const h of hides) if (h.data.f === f) { const [x, y] = this.pt(h.data.x, h.data.z); g.fillStyle = '#4a6a5a'; g.fillRect(x - 3, y - 3, 6, 6); }
    g.font = '10px Galmuri11, monospace';
    const ly = cv.height - 7;
    g.fillStyle = '#4a6a5a'; g.fillRect(PAD, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('숨는 곳', PAD + 10, ly);
    g.fillStyle = '#5a6a7a'; g.fillRect(PAD + 70, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('창문', PAD + 80, ly);
    g.textAlign = 'right'; g.fillText('1~7 / 휠: 층 보기', cv.width - PAD, ly);
    this.base[f] = cv;
  }
  scroll(d) { this.view = Math.min(NF - 1, Math.max(0, (this.view ?? this.myFloor ?? 0) + d)); }
  draw(P, G, t) {
    const me = floorOfY(P.pos.y + 0.2); this.myFloor = me;
    const f = this.view ?? me;
    if (!this.base[f]) this.buildBase(f);
    const g = this.g; g.drawImage(this.base[f], 0, 0);
    const goal = storyGoal();
    g.font = '12px Galmuri11, monospace';
    for (let k = 0; k < NF; k++) {
      const x = PAD + k * 62, sel = k === f;
      g.fillStyle = sel ? '#2a241c' : '#b8ae90'; g.fillRect(x, PAD, 56, 22);
      g.fillStyle = sel ? '#e2dac0' : '#4a4030'; g.fillText(FLOOR_SHORT[k], x + 8, PAD + 16);
      if (k === me) { g.fillStyle = '#c02020'; g.fillRect(x + 40, PAD + 8, 7, 7); }
      if (goal && goal.f === k && Math.sin(t * 5) > 0) { g.strokeStyle = '#a01e1e'; g.lineWidth = 2; g.strokeRect(x + 1, PAD + 1, 54, 20); }
    }
    // 목표 문구 + 다른 층이면 안내
    const obj = storyObjective();
    g.textAlign = 'left'; g.fillStyle = '#6a1414'; g.font = '12px Galmuri11, monospace';
    const go = goal && goal.f !== me ? `   →  ${FLOOR_NAMES[goal.f]}${goal.f > me ? ' (계단으로 올라가기)' : ' (계단으로 내려가기)'}` : '';
    drawGoal(g, obj && obj + go, storyReason(), PAD, PAD + 38, MW);
    const maybe = storyArea();
    if (maybe) drawMaybe(g, maybe.filter(o => o.f === f).map(o => this.pt(o.pos.x, o.pos.z)));
    // 가는 길 (0.5초마다 다시 계산)
    this.pathT -= 1 / 30;
    if (goal && (this.pathT <= 0 || this.pathGoal !== goal)) {
      this.pathT = 0.5; this.pathGoal = goal;
      const pts = findPath({ x: P.pos.x, y: P.pos.y + 0.2, z: P.pos.z }, { x: goal.pos.x, y: goal.f * FH + 0.2, z: goal.pos.z });
      if (pts) { let lf = me; this.path = pts.map(q => { if (q.f !== undefined) lf = q.f; return { x: q.x, z: q.z, f: lf }; }); } else this.path = null;
    }
    if (!goal) this.path = null;
    if (this.path) {
      g.strokeStyle = 'rgba(170,30,30,0.75)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.lineDashOffset = -t * 20;
      g.beginPath(); let pen = false;
      const start = [P.pos.x, P.pos.z];
      for (let k = 0; k < this.path.length; k++) {
        const q = this.path[k];
        if (q.f !== f) { pen = false; continue; }
        const [x, y] = k === 0 && me === f ? this.pt(start[0], start[1]) : this.pt(q.x, q.z);
        if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
      }
      g.stroke(); g.setLineDash([]);
    }
    if (goal && goal.f === f) { const [x, y] = this.pt(goal.pos.x, goal.pos.z), r = 6 + (Math.sin(t * 5) + 1) * 3; g.strokeStyle = 'rgba(160,30,30,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    if (f === me && Math.sin(t * 8) > -0.6) {
      const [x, y] = this.pt(P.pos.x, P.pos.z), fx = -Math.sin(P.yaw), fz = Math.cos(P.yaw);
      g.fillStyle = '#c02020'; g.strokeStyle = '#2a0000'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x + fx * 8, y + fz * 8); g.lineTo(x - fx * 4 + fz * 5, y - fz * 4 - fx * 5); g.lineTo(x - fx * 2, y - fz * 2); g.lineTo(x - fx * 4 - fz * 5, y - fz * 4 + fx * 5); g.closePath(); g.fill(); g.stroke();
    }
  }
}
