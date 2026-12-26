// 학교 안내도 (M / Tab 누르고 있는 동안). 층 번호 1~4 / 휠로 넘기기. 북쪽(실험동)이 위
import { grid, roomAt, rooms, stairs, noDraw, W, H, C, WALL, WIN, DOOR, STAIR, AIR, FENCE, NF, idx, floorOfY, findPath, FH } from '../level.js';
import { hides } from './world.js';
import { goal as storyGoal, objective as storyObjective, area as storyArea, reason as storyReason } from './story.js';
import { VIEWS, viewOf, floorName, LAB_Z, mx, mz } from './config.js';

const S = 8, MW = W * C * S, MH = H * C * S, PAD = 14, TAB = 58, OY = PAD + TAB;

export class MapView {
  constructor(cv) {
    this.cv = cv; cv.width = MW + PAD * 2; cv.height = OY + MH + 24;
    this.g = cv.getContext('2d'); this.g.imageSmoothingEnabled = false;
    this.base = []; this.view = null; this.seenB = false; this.path = null; this.pathT = 0; this.pathGoal = null;
  }
  pt(x, z) { return [PAD + x * S, OY + z * S]; }
  buildBase(v) {
    const V = VIEWS[v], f = V.f;
    const inView = (z) => V.part === 'B' ? z < LAB_Z : V.part === 'H' ? z >= LAB_Z - 0.5 : true;
    const cv = document.createElement('canvas'); cv.width = this.cv.width; cv.height = this.cv.height;
    const g = cv.getContext('2d');
    g.fillStyle = '#cfc6a8'; g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * cv.width | 0, Math.random() * cv.height | 0, 2, 2); }
    const s = C * S;
    for (const r of rooms) if (r.f === f && r.outdoor && inView(r.z0) && r.name !== '중정 언덕') { const [x0, y0] = this.pt(r.x0, r.z0), [x1, y1] = this.pt(r.x1, r.z1); g.fillStyle = r.floorTex === 'grass' ? 'rgba(90,120,60,0.35)' : 'rgba(80,110,90,0.25)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const t = grid[f][idx(i, j)], x = PAD + i * s, y = OY + j * s;
      if (t === AIR || !inView(j * C)) continue;
      if (t === FENCE) { g.fillStyle = noDraw[f][idx(i, j)] ? '#7a9ab0' : (i + j) % 2 ? '#5a7a5e' : '#8aa08c'; g.fillRect(x, y, s, s); continue; }
      if (t === WALL || t === WIN) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= W || nj >= H) return false; const u = grid[f][idx(ni, nj)]; return u !== WALL && u !== WIN && u !== AIR; });
        if (edge) { g.fillStyle = t === WIN ? '#5a6a7a' : '#2a241c'; g.fillRect(x, y, s, s); }
      } else if (t === STAIR) { g.fillStyle = '#b8ae90'; g.fillRect(x, y, s, s); g.fillStyle = '#7a6e56'; if (j % 2 === 0) g.fillRect(x, y, s, 1); }
      else if (t === DOOR) { g.fillStyle = '#8a6a3a'; g.fillRect(x, y, s, s); }
      else {
        const r = rooms[roomAt[f][idx(i, j)]];
        if (r && r.outdoor) { if (r.name === '중정 언덕') { g.fillStyle = 'rgba(90,120,60,0.35)'; g.fillRect(x, y, s, s); } continue; }
        g.fillStyle = r && /복도|홀/.test(r.name) ? '#d6ceb2' : r && /사이언스/.test(r.name) ? '#e6cfa8' : '#e8e0c6'; g.fillRect(x, y, s, s);
      }
    }
    // 건물 이름 (크게, 흐리게)
    g.fillStyle = 'rgba(60,50,30,0.13)'; g.font = 'bold 40px Galmuri11, monospace'; g.textAlign = 'center';
    if (V.part !== 'H' && f < 3) { const [x, y] = this.pt(mx(42), mz(f === 0 ? 30 : 26)); g.fillText(f === 0 ? '실험동 지하' : '실험동', x, y); }
    if (V.part !== 'B') { const [x, y] = this.pt(mx(48), mz(66)); g.fillText(f === 3 ? '옥상' : '학습동', x, y); }
    if (f === 1 || f === 2) { const [x, y] = this.pt(mx(82), mz(26)); g.font = 'bold 22px Galmuri11, monospace'; g.fillText('별관', x, y); }
    g.fillStyle = '#3a3020'; g.font = '10px Galmuri11, monospace';
    const done = new Set();
    for (const r of rooms) {
      if (r.f !== f || !inView(r.z0 + 0.5) || (r.x1 - r.x0) * (r.z1 - r.z0) < 5 || /복도|홀|엘리베이터|중정 언덕/.test(r.name) || done.has(r.name + Math.round(r.x0 / 4) + Math.round(r.z0 / 4))) continue;
      done.add(r.name + Math.round(r.x0 / 4) + Math.round(r.z0 / 4));
      let n = r.name.split(' · ')[0].replace(' 교실', '');
      const w = (r.x1 - r.x0) * S;
      if (r.name === '옥상' && r.z0 < mz(57)) continue;
      const at = { 뒤뜰: [30, 4.5], 중정: [64, 48], 옥상: [28, 66] }[r.name];      // 넓은 바깥은 건물과 안 겹치는 자리에
      const [x, y] = at ? this.pt(mx(at[0]), mz(at[1])) : this.pt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      g.font = (g.measureText(n).width > w - 4 && w < 50 ? '8px' : '10px') + ' Galmuri11, monospace';
      if (g.measureText(n).width > w + 6 && n.length > 4) { const h = Math.ceil(n.length / 2); g.fillText(n.slice(0, h), x, y - 2); g.fillText(n.slice(h), x, y + 9); }
      else g.fillText(n, x, y + 4);
    }
    g.font = '9px Galmuri11, monospace';
    for (const st of stairs) { if (f < st.f0 || f > st.f1 || !inView(st.zMin)) continue; const [x, y] = this.pt((st.x0 + st.x1) / 2, (st.zLand + st.zTop) / 2); g.fillText('계단', x, y + 4);
      const az = st.zBot + st.sg * 0.8; if (f < st.f1) { const q = this.pt((st.xa0 + st.xa1) / 2, az); g.fillText('▲', q[0], q[1] + 3); } if (f > st.f0) { const q = this.pt((st.xb0 + st.xb1) / 2, az); g.fillText('▼', q[0], q[1] + 3); } }
    g.textAlign = 'left';
    for (const h of hides) if (h.data.f === f && inView(h.data.z)) { const [x, y] = this.pt(h.data.x, h.data.z); g.fillStyle = '#4a6a5a'; g.fillRect(x - 3, y - 3, 6, 6); }
    // 나침반
    g.fillStyle = '#4a4030'; g.font = '10px Galmuri11, monospace'; g.fillText('▲ 북 (언덕 · 실험동)', cv.width - PAD - 130, OY + 12);
    const ly = cv.height - 7;
    g.fillStyle = '#4a6a5a'; g.fillRect(PAD, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('숨는 곳', PAD + 10, ly);
    g.fillStyle = '#5a6a7a'; g.fillRect(PAD + 70, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('창문', PAD + 80, ly);
    g.fillStyle = '#8a6a3a'; g.fillRect(PAD + 120, ly - 7, 6, 6); g.fillStyle = '#4a4030'; g.fillText('문', PAD + 130, ly);
    g.textAlign = 'right'; g.fillText('숫자 / 휠: 층 보기', cv.width - PAD, ly);
    this.base[v] = cv;
  }
  tabs() { return VIEWS.map((_, k) => k).filter(k => k > 0 || this.seenB); }
  select(n) { const t = this.tabs(); if (n >= 0 && n < t.length) this.view = t[n]; }
  scroll(d) { const t = this.tabs(), k = t.indexOf(this.view ?? this.myView ?? 1); this.view = t[Math.min(t.length - 1, Math.max(0, k + d))]; }
  draw(P, G, t) {
    const me = floorOfY(P.pos.y + 0.2), myV = viewOf(me, P.pos.z); this.myView = myV;
    if (myV === 0) this.seenB = true;
    const v = this.view ?? myV, f = VIEWS[v].f;
    if (!this.base[v]) this.buildBase(v);
    const g = this.g; g.drawImage(this.base[v], 0, 0);
    const goal = storyGoal(), cand = storyArea();
    g.font = '11px Galmuri11, monospace'; g.textAlign = 'left';
    this.tabs().forEach((k, n) => {
      const x = PAD + n * 100, sel = k === v;
      g.fillStyle = sel ? '#2a241c' : '#b8ae90'; g.fillRect(x, PAD, 94, 22);
      g.fillStyle = sel ? '#e2dac0' : '#4a4030'; g.fillText(`${n + 1} ${VIEWS[k].tab}`, x + 6, PAD + 15);
      if (k === myV) { g.fillStyle = '#c02020'; g.fillRect(x + 84, PAD + 8, 7, 7); }
      if (goal && viewOf(goal.f, goal.pos.z) === k && Math.sin(t * 5) > 0) { g.strokeStyle = '#a01e1e'; g.lineWidth = 2; g.strokeRect(x + 1, PAD + 1, 92, 20); }
    });
    g.textAlign = 'right'; g.fillStyle = '#2a241c'; g.fillText(VIEWS[v].title, this.cv.width - PAD, PAD + 40); g.textAlign = 'left';
    const obj = storyObjective();
    g.fillStyle = '#6a1414'; g.font = '12px Galmuri11, monospace';
    let line = obj ? '목표: ' + obj : '';
    if (goal && goal.f !== me) line += `   →  ${floorName(goal.f, goal.pos.x, goal.pos.z)}`;
    if (cand) line += '   (? 중에서 직접 찾기)'; g.fillText(line, PAD, PAD + 36);
    { const w = storyReason(); if (w) { g.fillStyle = '#4a4030'; g.font = '11px Galmuri11, monospace'; g.fillText(w, PAD, PAD + 51); } }
    this.pathT -= 1 / 30;
    if (goal && (this.pathT <= 0 || this.pathGoal !== goal)) {
      this.pathT = 0.5; this.pathGoal = goal;
      const pts = findPath({ x: P.pos.x, y: P.pos.y + 0.2, z: P.pos.z }, { x: goal.pos.x, y: goal.f * FH + 0.2, z: goal.pos.z });
      if (pts) { let lf = me; this.path = pts.map(q => { if (q.f !== undefined) lf = q.f; return { x: q.x, z: q.z, f: lf }; }); } else this.path = null;
    }
    if (!goal || cand) this.path = null;
    if (this.path) {
      g.strokeStyle = 'rgba(170,30,30,0.75)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.lineDashOffset = -t * 20;
      g.beginPath(); let pen = false;
      for (let k = 0; k < this.path.length; k++) {
        const q = this.path[k]; if (q.f !== f || viewOf(q.f, q.z) !== v) { pen = false; continue; }
        const [x, y] = k === 0 && me === f ? this.pt(P.pos.x, P.pos.z) : this.pt(q.x, q.z);
        if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
      }
      g.stroke(); g.setLineDash([]);
    }
    if (cand) { g.fillStyle = '#a01e1e'; g.font = 'bold 15px Galmuri11, monospace'; g.textAlign = 'center'; for (const o of cand) if (viewOf(o.f, o.pos.z) === v) { const [x, y] = this.pt(o.pos.x, o.pos.z); g.fillText('?', x, y + 5); } g.textAlign = 'left'; }
    else if (goal && viewOf(goal.f, goal.pos.z) === v) { const [x, y] = this.pt(goal.pos.x, goal.pos.z), r = 6 + (Math.sin(t * 5) + 1) * 3; g.strokeStyle = 'rgba(160,30,30,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    if (v === myV && Math.sin(t * 8) > -0.6) {
      const [x, y] = this.pt(P.pos.x, P.pos.z), fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      g.fillStyle = '#c02020'; g.strokeStyle = '#2a0000'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x + fx * 8, y + fz * 8); g.lineTo(x - fx * 4 + fz * 5, y - fz * 4 - fx * 5); g.lineTo(x - fx * 2, y - fz * 2); g.lineTo(x - fx * 4 - fz * 5, y - fz * 4 + fx * 5); g.closePath(); g.fill(); g.stroke();
    }
  }
}
