// 학교 안내도 (M / Tab 누르고 있는 동안 표시). 한 번에 한 층, 1~4 / 휠로 층 넘기기
import { grid, rooms, doors, stairs, W, H, C, WALL, WIN, DOOR, STAIR, NF, idx, floorOfY } from './level.js';
import { inter, hides, frags } from './world.js';
import { goal as storyGoal, objective as storyObjective, reason as storyReason } from './story.js';
import { drawGoal } from './why.js';

const S = 10;                 // 1m = 10px
const MW = W * C * S, MH = H * C * S;
const PAD = 14, TAB = 76;
const OY = PAD + TAB;         // 평면도 위쪽

export class MapView {
  constructor(cv) {
    this.cv = cv; cv.width = MW + PAD * 2; cv.height = OY + MH + 24;
    this.g = cv.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.base = [];
    this.view = null;           // null = 내가 있는 층
  }
  // 지도는 남쪽(현관)이 아래로 오게 뒤집어 그림
  pt(x, z) { return [PAD + x * S, OY + (H * C - z) * S]; }
  buildBase(f) {
    const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height;
    const g = cv.getContext('2d');
    g.fillStyle = '#cfc6a8'; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * cv.width | 0, Math.random() * cv.height | 0, 2, 2); }
    const s = C * S;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const t = grid[f][idx(i, j)], x = PAD + i * s, y = OY + (H - 1 - j) * s;
      if (t === WALL || t === WIN) {
        // 열린 칸과 닿은 벽만 진하게
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const ni = i + a, nj = j + b; return ni >= 0 && nj >= 0 && ni < W && nj < H && grid[f][idx(ni, nj)] !== WALL && grid[f][idx(ni, nj)] !== WIN; });
        if (edge) { g.fillStyle = t === WIN ? '#5a6a7a' : '#2a241c'; g.fillRect(x, y, s, s); }
      } else if (t === STAIR) {
        g.fillStyle = '#b8ae90'; g.fillRect(x, y, s, s);
        g.fillStyle = '#7a6e56'; if (j % 2 === 0) g.fillRect(x, y, s, 1);
      } else if (t === DOOR) { g.fillStyle = '#8a6a3a'; g.fillRect(x, y, s, s); }
      else { g.fillStyle = '#e2dac0'; g.fillRect(x, y, s, s); }
    }
    g.fillStyle = '#4a4030'; g.font = '11px Galmuri11, monospace'; g.textAlign = 'center';
    for (const r of rooms) {
      if (r.f !== f || r.name.includes('복도')) continue;
      const name = r.name.replace(/^\d층 /, '').replace(/(\d)학년 (\d)반/, '$1-$2');
      const [x, y] = this.pt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); g.fillText(name, x, y + 4);
    }
    for (const st of stairs) { const [x, y] = this.pt((st.x0 + st.x1) / 2, (st.zLand + st.zTop) / 2); g.fillText('계단', x, y + 4); }
    g.textAlign = 'left';
    for (const h of hides) if (h.data.f === f) { const [x, y] = this.pt(h.data.x, h.data.z); g.fillStyle = '#4a6a5a'; g.fillRect(x - 3, y - 3, 6, 6); }
    // 범례
    g.font = '10px Galmuri11, monospace';
    const ly = cv.height - 7;
    g.fillStyle = '#4a6a5a'; g.fillRect(PAD, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('청소함(숨는 곳)', PAD + 10, ly);
    g.fillStyle = '#8a1a1a'; g.fillRect(PAD + 120, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('찾은 단서', PAD + 130, ly);
    g.fillStyle = '#5a6a7a'; g.fillRect(PAD + 210, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('창문', PAD + 220, ly);
    g.fillStyle = '#2a6ab0'; g.fillRect(PAD + 260, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('기억 조각', PAD + 270, ly);
    g.textAlign = 'right'; g.fillText('1~4 / 휠: 층 보기', cv.width - PAD, ly);
    this.base[f] = cv;
  }
  goal() { return storyGoal(); }
  scroll(d) { this.view = Math.min(NF - 1, Math.max(0, (this.view ?? this.myFloor ?? 0) + d)); }
  draw(P, G, t) {
    const me = floorOfY(P.pos.y + 0.2); this.myFloor = me;
    const f = this.view ?? me;
    if (!this.base[f]) this.buildBase(f);
    const g = this.g;
    g.drawImage(this.base[f], 0, 0);
    const goal = this.goal(G);
    // 층 탭
    g.font = '13px Galmuri11, monospace';
    for (let k = 0; k < NF; k++) {
      const x = PAD + k * 78, sel = k === f;
      g.fillStyle = sel ? '#2a241c' : '#b8ae90'; g.fillRect(x, PAD, 70, 22);
      g.fillStyle = sel ? '#e2dac0' : '#4a4030'; g.fillText(`${k + 1}층`, x + 10, PAD + 16);
      if (k === me) { g.fillStyle = '#c02020'; g.fillRect(x + 50, PAD + 8, 7, 7); }                       // 내가 있는 층
      if (frags.some(o => o.active && o.f === k)) { g.fillStyle = '#2a6ab0'; g.fillRect(x + 40, PAD + 8, 7, 7); }   // 기억 조각 남은 층
      if (goal && goal.f === k && Math.sin(t * 5) > 0) { g.strokeStyle = '#a01e1e'; g.lineWidth = 2; g.strokeRect(x + 1, PAD + 1, 68, 20); }
    }
    g.fillStyle = '#4a4030'; g.font = '11px Galmuri11, monospace'; g.textAlign = 'right';
    g.fillText(f === me ? '현재 위치' : `현재 위치: ${me + 1}층`, this.cv.width - PAD, PAD + 16); g.textAlign = 'left';
    drawGoal(g, storyObjective(), storyReason(), PAD, PAD + 38, MW);
    // 잠긴 문
    for (const d of doors) if (d.locked && d.f === f) { g.fillStyle = '#a02020'; const [x, y] = this.pt(d.x0, d.z1); g.fillRect(x, y, (d.x1 - d.x0) * S, (d.z1 - d.z0) * S); }
    // 찾은 단서
    g.font = 'bold 11px Galmuri11, monospace'; g.textAlign = 'center';
    for (const o of inter) {
      if (o.kind !== 'note' || o.f !== f || o.data.clue === undefined || G.digits[o.data.clue] === null) continue;
      const [x, y] = this.pt(o.pos.x, o.pos.z);
      g.strokeStyle = '#8a1a1a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke();
      g.fillStyle = '#8a1a1a'; g.fillText(String(G.digits[o.data.clue]), x, y + 4);
    }
    // 남은 기억 조각 (방송 뒤)
    for (const o of frags) {
      if (!o.active || o.f !== f) continue;
      const [x, y] = this.pt(o.pos.x, o.pos.z), r = 5 + (Math.sin(t * 3 + o.data.i) + 1) * 2.5;
      g.fillStyle = 'rgba(60,130,210,.25)'; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill();
      g.fillStyle = '#2a6ab0'; g.strokeStyle = '#0e2a4a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 5, y); g.lineTo(x, y + 7); g.lineTo(x - 5, y); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#0e2a4a'; g.font = 'bold 11px Galmuri11, monospace'; g.fillText('기억', x, y - 11);
    }
    g.textAlign = 'left';
    if (goal && goal.f === f) {
      const [x, y] = this.pt(goal.pos.x, goal.pos.z), r = 7 + (Math.sin(t * 5) + 1) * 4;
      g.strokeStyle = 'rgba(160,30,30,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    }
    // 나
    if (f === me && Math.sin(t * 8) > -0.6) {
      const [x, y] = this.pt(P.pos.x, P.pos.z), fx = -Math.sin(P.yaw), fz = Math.cos(P.yaw);
      g.fillStyle = '#c02020'; g.strokeStyle = '#2a0000'; g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x + fx * 9, y + fz * 9);
      g.lineTo(x - fx * 5 + fz * 6, y - fz * 5 - fx * 6);
      g.lineTo(x - fx * 2, y - fz * 2);
      g.lineTo(x - fx * 5 - fz * 6, y - fz * 5 + fx * 6);
      g.closePath(); g.fill(); g.stroke();
    }
  }
}
