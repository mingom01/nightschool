// 2장 퍼즐 화면. 마우스가 잠겨 있으니 전부 키보드로 조작 (방향키/WASD, Space 확인, Q 닫기)
import { moreTypes } from './puzzles2.js';
const CW = 560, CH = 380;
let C = null, cv, g, box, cur = null, raf = 0;
const INK = '#d8d2bc', DIM = '#7d7763', RED = '#c04040', GRN = '#7fd08a', BG = '#14130f', FONT = 'Galmuri11, monospace';

export function initPuzzles(ctx) {
  C = ctx;
  const css = document.createElement('style');
  css.textContent = `#pz { background: rgba(0,0,0,.68); z-index: 5; } #pz .pzb { background: #1a1814; border: 3px solid #4a4436; padding: 14px 16px 10px; box-shadow: 6px 6px 0 #000; }
  #pzT { font-size: 14px; color: #e0d6b8; margin-bottom: 10px; letter-spacing: 1px; } #pzC { width: min(560px, 92vw, calc(66vh * 1.47)); display: block; image-rendering: pixelated; border: 2px solid #000; }
  #pzH { font-size: 11px; color: #8d8872; margin-top: 8px; }`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', '<div id="pz" class="full"><div class="pzb"><div id="pzT"></div><canvas id="pzC" width="560" height="380"></canvas><div id="pzH"></div></div></div>');
  box = document.getElementById('pz'); cv = document.getElementById('pzC'); g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
}
export const isOpen = () => !!cur;
// p: {type, title, ...}  ok(st): 풀었을 때, bad(st): 틀렸을 때
export function openPuzzle(p, ok, bad) {
  const T = TYPES[p.type]; cur = { p, T, st: {}, ok, bad, msg: '', msgT: 0, t0: performance.now(), done: false };
  T.init && T.init(cur.st, p);
  C.G.state = 'puzzle'; box.style.display = 'flex';
  document.getElementById('pzT').textContent = p.title || '';
  document.getElementById('pzH').textContent = (p.help || T.help || '') + '   ·   [Q] 닫기';
  C.snd.beep(700, 0.04, 0.05); draw();
}
export function closePuzzle(silent) { if (!cur) return; const c = cur; cur = null; box.style.display = 'none'; if (C.G.state === 'puzzle') C.G.state = 'play'; if (!silent && c.p.onClose) c.p.onClose(); }
export function tick(dt) { if (!cur) return; if (cur.msgT > 0) cur.msgT -= dt; if (cur.T.tick && !cur.done) result(cur.T.tick(cur.st, cur.p, dt)); if (cur) draw(); }
function draw() {
  const t = (performance.now() - cur.t0) / 1000;
  g.fillStyle = BG; g.fillRect(0, 0, CW, CH); g.textAlign = 'left'; g.lineWidth = 1; g.setLineDash([]);
  cur.T.draw(cur.st, cur.p, t);
  if (cur.msgT > 0) { txt(cur.msg, CW / 2, CH - 12, cur.msgBad ? RED : GRN, 14, 'center'); }
}
function say(m, bad) { if (!cur) return; cur.msg = m; cur.msgBad = bad; cur.msgT = 1.6; }
function result(r) {
  if (!r || !cur) return; const c = cur;
  if (r === 'ok') { c.done = true; say(c.p.okMsg || '딸깍.', false); C.snd.beep(1200, 0.08); setTimeout(() => C.snd.beep(1700, 0.14), 110); setTimeout(() => { if (cur === c) closePuzzle(true); c.ok && c.ok(c.st); }, 750); }
  else if (r === 'bad') { say(c.p.badMsg || '아니다. 뒤에서 숨소리가 났다.', true); C.snd.buzz(); c.bad && c.bad(c.st); }
  else if (r === 'mv') C.snd.click();
}
const MAP = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', Space: 'OK', Enter: 'OK', KeyE: 'OK' };
export function key(e) {
  if (!cur) return false; if (e.code === 'KeyQ') { closePuzzle(); return true; }
  if (cur.done) return true;
  const n = e.code.match(/^(?:Digit|Numpad)(\d)$/);
  result(cur.T.key && cur.T.key(MAP[e.code] || (n ? n[1] : e.code), cur.st, cur.p, e)); return true;
}
function txt(s, x, y, c = INK, sz = 12, al = 'left') { g.fillStyle = c; g.font = `${sz}px ${FONT}`; g.textAlign = al; g.fillText(s, x, y); g.textAlign = 'left'; }
function rect(x, y, w, h, c, o) { g.fillStyle = c; g.fillRect(x, y, w, h); if (o) { g.strokeStyle = o; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); } }
function line(x0, y0, x1, y1, c, w = 1) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
function dot(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
export const pen = { txt, rect, line, dot, INK, DIM, RED, GRN };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

const TYPES = {
  /* 글자 돌림판: wheels [[...],...], answer [...], lines 설명, pic 위쪽 그림 */
  wheels: {
    help: '← → 칸 · ↑ ↓ 돌리기 · [Space] 열기',
    init(s, p) { s.i = 0; s.v = p.wheels.map((w, k) => (k * 2 + 1) % w.length); },
    draw(s, p) {
      if (p.pic) p.pic(pen, CW, CH);
      (p.lines || []).forEach((l, i) => txt(l, CW / 2, 30 + i * 20, DIM, 12, 'center'));
      const n = p.wheels.length, w = Math.min(96, (CW - 40) / n), x0 = CW / 2 - n * w / 2, y = p.pic ? 292 : 200;
      p.wheels.forEach((W, k) => {
        const on = k === s.i, L = W.length, c = (d) => W[(s.v[k] + d + L) % L], x = x0 + k * w;
        rect(x + 4, y - 42, w - 8, 84, '#2a2720', on ? '#c8a040' : '#4a4436');
        const sw = p.colors && p.colors[c(0)];
        txt(c(-1), x + w / 2, y - 24, '#5a5546', 11, 'center'); txt(c(1), x + w / 2, y + 34, '#5a5546', 11, 'center');
        if (sw) rect(x + w / 2 - 14, y - 12, 28, 12, sw); txt(c(0), x + w / 2, y + (sw ? 16 : 8), on ? '#fff0c0' : INK, c(0).length > 2 ? 15 : 22, 'center');
      });
    },
    key(k, s, p) {
      const n = p.wheels.length;
      if (k === 'L' || k === 'R') { s.i = (s.i + (k === 'R' ? 1 : n - 1)) % n; return 'mv'; }
      if (k === 'U' || k === 'D') { const L = p.wheels[s.i].length; s.v[s.i] = (s.v[s.i] + (k === 'D' ? 1 : L - 1)) % L; return 'mv'; }
      if (k === 'OK') return p.wheels.every((w, i) => w[s.v[i]] === p.answer[i]) ? 'ok' : 'bad';
    },
  },
  /* 그림만 보는 화면 */
  image: { draw(s, p, t) { p.draw(pen, CW, CH, t, g); }, key(k) { if (k === 'OK') { closePuzzle(); } } },
  /* 피아노: 1~8 = 도~높은 도 */
  piano: {
    help: '숫자 1~8 = 도 레 미 파 솔 라 시 도 · [Backspace] 처음부터',
    init(s) { s.b = []; s.hit = -1; s.ht = 0; },
    tick(s, p, dt) { s.ht -= dt; },
    draw(s, p) {
      (p.lines || []).forEach((l, i) => txt(l, CW / 2, 30 + i * 20, DIM, 12, 'center'));
      for (let k = 0; k < 8; k++) { rect(60 + k * 55, 120, 53, 180, s.ht > 0 && s.hit === k ? '#c8b880' : '#d8d2bc', '#2a2720'); txt(String(k + 1), 86 + k * 55, 285, '#6a6454', 14, 'center'); }
      for (const k of [0, 1, 3, 4, 5]) rect(97 + k * 55, 120, 32, 105, '#1a1814');
      for (let k = 0; k < p.answer.length; k++) rect(CW / 2 - p.answer.length * 13 + k * 26, 84, 18, 18, k < s.b.length ? '#c8a040' : '#2a2720', '#4a4436');
    },
    key(k, s, p) {
      if (k === 'Backspace') { s.b = []; return 'mv'; }
      if (/^[1-8]$/.test(k)) {
        const i = +k - 1; s.hit = i; s.ht = 0.25; C.snd.piano({ x: C.P.pos.x, y: C.P.pos.y + 1, z: C.P.pos.z - 0.5 }, 60 + [0, 2, 4, 5, 7, 9, 11, 12][i], 0.6); s.b.push(+k);
        if (s.b.length === p.answer.length) { const ok = s.b.every((v, j) => v === p.answer[j]); s.b = ok ? s.b : []; return ok ? 'ok' : 'bad'; }
      }
    },
  },
  /* 레이저: 거울(/ \)을 돌려 렌즈를 모두 지나 과녁에 */
  laser: {
    help: '방향키 이동 · [Space] 거울 돌리기',
    init(s, p) { s.x = 0; s.y = 0; s.m = { ...p.mirrors }; },
    trace(m, p) {
      let [x, y, dx, dy] = p.src; const pts = [[x - dx * 0.5, y - dy * 0.5]], got = new Set(); let end = null;
      for (let k = 0; k < 80; k++) {
        if (x < 0 || y < 0 || x >= p.w || y >= p.h) { pts.push([x - dx * 0.5, y - dy * 0.5]); break; }
        const id = x + ',' + y; if (p.block.includes(id)) { pts.push([x - dx * 0.4, y - dy * 0.4]); break; }
        if (p.lens.includes(id)) got.add(id); if (id === p.goal) { end = id; pts.push([x, y]); break; }
        if (m[id]) { pts.push([x, y]); const t = dx; if (m[id] === '/') { dx = -dy; dy = -t; } else { dx = dy; dy = t; } }
        x += dx; y += dy;
      }
      return { pts, ok: !!end && got.size === p.lens.length, got };
    },
    draw(s, p) {
      const z = 46, ox = CW / 2 - p.w * z / 2, oy = 34, P = (x, y) => [ox + (x + 0.5) * z, oy + (y + 0.5) * z], r = TYPES.laser.trace(s.m, p);
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const [a, b] = P(x, y), id = x + ',' + y; rect(a - z / 2 + 1, b - z / 2 + 1, z - 2, z - 2, p.block.includes(id) ? '#4a4436' : '#1e1c17'); }
      p.lens.forEach(id => { const [x, y] = id.split(',').map(Number), [a, b] = P(x, y); g.strokeStyle = r.got.has(id) ? GRN : '#5a7a90'; g.lineWidth = 3; g.beginPath(); g.ellipse(a, b, 7, 16, 0, 0, 7); g.stroke(); });
      { const [x, y] = p.goal.split(',').map(Number), [a, b] = P(x, y); dot(a, b, 13, r.ok ? GRN : '#5a2020'); txt(r.ok ? p.digit : '?', a, b + 6, '#000', 16, 'center'); }
      for (const id in s.m) { const [x, y] = id.split(',').map(Number), [a, b] = P(x, y), q = s.m[id] === '/' ? 1 : -1; line(a - 15, b + 15 * q, a + 15, b - 15 * q, '#a8b8c0', 4); }
      g.strokeStyle = '#ff4030'; g.lineWidth = 2; g.beginPath(); r.pts.forEach((q, i) => { const [a, b] = P(...q); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke();
      { const [a, b] = P(s.x, s.y); g.strokeStyle = '#c8a040'; g.lineWidth = 2; g.strokeRect(a - z / 2 + 2, b - z / 2 + 2, z - 4, z - 4); }
    },
    key(k, s, p) {
      if (k === 'L') s.x = Math.max(0, s.x - 1); else if (k === 'R') s.x = Math.min(p.w - 1, s.x + 1); else if (k === 'U') s.y = Math.max(0, s.y - 1); else if (k === 'D') s.y = Math.min(p.h - 1, s.y + 1);
      else if (k === 'OK') { const id = s.x + ',' + s.y; if (s.m[id]) { s.m[id] = s.m[id] === '/' ? '\\' : '/'; if (TYPES.laser.trace(s.m, p).ok) return 'ok'; return 'mv'; } }
    },
  },
  /* 학교 지진계: 세 곳의 바늘이 P파, S파를 받은 시각 차이로 어디가 울렸는지 */
  quake: {
    help: '방향키로 자리 옮기기 · [Space] 여기다',
    init(s) { s.x = 5; s.y = 4; },
    draw(s, p) {
      const z = 28, ox = 16, oy = 46, B = (a, b, c, d, n) => { rect(ox + a * z, oy + b * z, (c - a) * z, (d - b) * z, '#3a3629', '#5a5546'); txt(n, ox + (a + c) / 2 * z, oy + (b + d) / 2 * z + 4, '#9a937c', 10, 'center'); };
      txt('학교 배치도 (모눈 한 칸 = 10 m)', ox, 26, DIM, 11); rect(ox, oy, 10 * z, 8 * z, '#1a1d18');
      B(1, .8, 7.2, 4.3, '실험동'); B(7.6, 1.3, 9.1, 3.6, '별관'); B(3.8, 4.3, 4.6, 5.8, '다리'); B(1.7, 5.8, 8.2, 7.1, '학습동'); { const x = ox + 7.75 * z, y = oy + 6.45 * z; g.strokeStyle = '#9a937c'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); }
      for (let i = 0; i <= 10; i++) line(ox + i * z, oy, ox + i * z, oy + 8 * z, 'rgba(120,115,95,.28)'); for (let i = 0; i <= 8; i++) line(ox, oy + i * z, ox + 10 * z, oy + i * z, 'rgba(120,115,95,.28)');
      p.st.forEach((q, i) => { const x = ox + q[0] * z, y = oy + q[1] * z; g.fillStyle = '#80b0d8'; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y + 5); g.lineTo(x - 7, y + 5); g.fill(); txt('가나다'[i], x + 9, y - 3, '#a0d0f0', 12); });
      { const x = ox + s.x * z, y = oy + s.y * z; line(x - 10, y, x + 10, y, '#ffb040', 2); line(x, y - 10, x, y + 10, '#ffb040', 2); }
      const X = 316, W = 230;
      p.st.forEach((q, i) => { const y = 76 + i * 98, sc = W / 1.4, P0 = q[3], S0 = q[3] + q[2] * .1; txt('지진계 ' + '가나다'[i], X, y - 34, INK, 11); g.strokeStyle = GRN; g.lineWidth = 1; g.beginPath(); const r = rng(77 + i * 31);
        for (let x = 0; x <= W; x++) { const t = x / sc, a = t < P0 ? 1 : t < S0 ? 6 * Math.exp(-(t - P0) * 2) + 2 : 25 * Math.exp(-(t - S0) * 3.2) + 2, v = y + (r() - .5) * 2 * a; x ? g.lineTo(X + x, v) : g.moveTo(X, v); } g.stroke();
        for (let k = 0; k <= 14; k++) { line(X + k * sc / 10, y + 29, X + k * sc / 10, y + (k % 5 ? 33 : 38), DIM); if (k % 5 === 0) txt((k / 10).toFixed(1), X + k * sc / 10, y + 49, DIM, 9, 'center'); } line(X + P0 * sc, y - 26, X + P0 * sc, y + 28, 'rgba(120,180,220,.6)'); line(X + S0 * sc, y - 26, X + S0 * sc, y + 28, 'rgba(230,120,90,.6)'); txt('P', X + P0 * sc - 9, y - 19, '#90c0e0', 10); txt('S', X + S0 * sc + 3, y - 19, '#e89070', 10); });
      txt('S가 P보다 0.1초 늦으면 10 m', X, 366, DIM, 11);
    },
    key(k, s, p) { if (k === 'L') s.x = Math.max(0, s.x - 1); else if (k === 'R') s.x = Math.min(10, s.x + 1); else if (k === 'U') s.y = Math.max(0, s.y - 1); else if (k === 'D') s.y = Math.min(8, s.y + 1); else if (k === 'OK') return s.x === p.answer[0] && s.y === p.answer[1] ? 'ok' : 'bad'; else return; return 'mv'; },
  },
  /* 배전반: 비상 발전기 용량 안에서 필요한 것만 */
  breakers: {
    help: '↑ ↓ 고르기 · ← → 내리기 / 올리기 · [Space] 주 차단기 올리기',
    init(s, p) { s.i = 0; s.on = p.items.map(() => false); },
    draw(s, p) {
      txt('비상 발전기 용량  ' + p.limit + ' A', 20, 26, INK, 14); txt(s.msg || '', 540, 26, RED, 12, 'right');
      p.items.forEach((it, i) => { const y = 38 + i * 37, on = s.on[i]; rect(20, y, 520, 32, i === s.i ? '#2e2a20' : '#1e1c17', i === s.i ? '#c8a040' : null); txt(it[0], 34, y + 21, INK, 13); txt(it[1] + ' A', 300, y + 21, DIM, 13); rect(440, y + 6, 70, 20, '#0c0b0a', '#4a4436'); rect(on ? 476 : 444, y + 9, 30, 14, on ? '#c8a040' : '#5a5546'); });
    },
    key(k, s, p) {
      const n = p.items.length; if (k === 'U' || k === 'D') { s.i = (s.i + (k === 'D' ? 1 : n - 1)) % n; return 'mv'; } if (k === 'L' || k === 'R') { s.on[s.i] = k === 'R'; C.snd.clunk(); s.msg = ''; return; }
      if (k === 'OK') { const on = p.items.filter((_, i) => s.on[i]), sum = on.reduce((a, b) => a + b[1], 0), names = on.map(o => o[0]); s.msg = names.includes(p.never) ? '사육실에서 불꽃이 튀었다' : sum > p.limit ? '용량을 넘어서 떨어졌다' : p.must.some(m => !names.includes(m)) ? '암실 표시등이 안 들어온다' : ''; return s.msg ? 'bad' : 'ok'; }
    },
  },
  /* 음성 복원: 손잡이 네 개로 파형 맞추기 */
  wave: {
    help: '← → 손잡이 고르기 · ↑ ↓ 돌리기 · [Space] 재생',
    init(s, p) { s.i = 0; s.v = p.answer.map(() => 1); s.msg = ''; },
    // hi 0 = 저음 물결만, 1 = 고음 물결만
    f: (v, x, hi) => hi ? v[3] * 13 * Math.sin(x * v[2] * 0.03 + 1) : v[1] * 13 * Math.sin(x * v[0] * 0.022),
    draw(s, p, t) {
      const hi = s.i > 1 ? 1 : 0, F = TYPES.wave.f, r = rng(9 + (t * 8 | 0)), ok = [0, 1].map(k => s.v[k * 2] === p.answer[k * 2] && s.v[k * 2 + 1] === p.answer[k * 2 + 1]);
      txt(hi ? '고음만 보는 중' : '저음만 보는 중', 20, 24, INK, 13); line(300, 20, 326, 20, '#7fb0c8', 3); txt('휴대폰 소리', 332, 24, DIM, 11); line(420, 20, 446, 20, '#e0b040', 3); txt('내가 맞춘 소리', 452, 24, DIM, 11);
      rect(20, 36, 520, 180, '#100f0d', '#3a3629'); line(20, 126, 540, 126, '#2a2720', 1);
      g.strokeStyle = '#7fb0c8'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 520; x += 2) { const y = 126 + F(p.answer, x, hi) + (r() - 0.5) * 4; x ? g.lineTo(20 + x, y) : g.moveTo(20, y); } g.stroke();
      g.strokeStyle = '#e0b040'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 520; x += 2) { const y = 126 + F(s.v, x, hi); x ? g.lineTo(20 + x, y) : g.moveTo(20, y); } g.stroke();
      ['저음', '고음'].forEach((n, k) => { const x = 150 + k * 260; dot(x - 42, 244, 6, ok[k] ? '#6fc06a' : '#3a3629'); txt(ok[k] ? n + ' 맞음' : n + ' 안 맞음', x - 28, 249, ok[k] ? '#8fd08a' : DIM, 12); });
      ['저음 촘촘하게', '저음 높게', '고음 촘촘하게', '고음 높게'].forEach((n, i) => { const x = 85 + i * 130; dot(x, 300, 20, i === s.i ? '#4a4436' : '#2a2720'); const a = -2.2 + s.v[i] / p.max * 4.4; line(x, 300, x + Math.sin(a) * 17, 300 - Math.cos(a) * 17, '#ffe0a0', 3); txt(n, x, 340, i === s.i ? INK : DIM, 11, 'center'); txt(String(s.v[i]), x + 30, 304, INK, 12); });
    },
    key(k, s, p) {
      if (k === 'L' || k === 'R') { s.i = (s.i + (k === 'R' ? 1 : 3)) % 4; return 'mv'; }
      if (k === 'U') { s.v[s.i] = Math.min(p.max, s.v[s.i] + 1); return 'mv'; } if (k === 'D') { s.v[s.i] = Math.max(1, s.v[s.i] - 1); return 'mv'; }
      if (k === 'OK') return s.v.every((v, i) => v === p.answer[i]) ? 'ok' : 'bad';
    },
  },
  /* 순서 맞추기: items 는 정답 순서, shuffle 은 처음 보이는 순서 */
  order: {
    help: '↑ ↓ 이동 · [Space] 집기/놓기 · [R] 상영',
    init(s, p) { s.i = 0; s.hold = false; s.v = p.shuffle.slice(); },
    draw(s, p) { (p.lines || []).forEach((l, i) => txt(l, CW / 2, 26 + i * 18, DIM, 12, 'center')); s.v.forEach((v, i) => { const y = 56 + i * 41, on = i === s.i; rect(24, y, 512, 35, on && s.hold ? '#4a3a18' : on ? '#2e2a20' : '#1e1c17', on ? '#c8a040' : '#3a3629'); txt(`${i + 1}`, 42, y + 23, DIM, 13); txt(p.items[v], 72, y + 23, INK, 13); }); },
    key(k, s) {
      if (k === 'U' || k === 'D') { const j = s.i + (k === 'D' ? 1 : -1); if (j < 0 || j >= s.v.length) return; if (s.hold) [s.v[s.i], s.v[j]] = [s.v[j], s.v[s.i]]; s.i = j; return 'mv'; }
      if (k === 'OK') { s.hold = !s.hold; return 'mv'; }
      if (k === 'KeyR') return s.v.every((v, i) => v === i) ? 'ok' : 'bad';
    },
  },
  /* 사진 현상: 네 단계에서 바늘이 초록 칸에 왔을 때 멈춤 */
  develop: {
    help: '[Space] 바늘이 초록 칸에 들어왔을 때 건지기',
    init(s, p) { s.ph = 0; s.st = 0; s.x = 0; s.d = 1; s.t = 0; },
    zone: (s) => { const c = [0.62, 0.34, 0.75, 0.5][(s.st + s.ph) % 4], w = 0.15 - s.ph * 0.022; return [c - w / 2, c + w / 2]; },
    tick(s, p, dt) { s.t += dt; s.x += s.d * dt * (0.55 + s.ph * 0.14 + s.st * 0.06); if (s.x > 1) { s.x = 1; s.d = -1; } if (s.x < 0) { s.x = 0; s.d = 1; } },
    draw(s, p) {
      g.fillStyle = 'rgba(120,10,10,0.35)'; g.fillRect(0, 0, CW, CH); txt(`사진 ${s.ph + 1} / ${p.photos}`, CW / 2, 34, '#ff9080', 14, 'center');
      ['현상액', '정지액', '정착액', '수세'].forEach((n, i) => { rect(40 + i * 125, 60, 110, 60, i < s.st ? '#5a2018' : i === s.st ? '#7a3020' : '#2a1410', i === s.st ? '#ff9080' : '#4a2018'); txt(n, 95 + i * 125, 95, i === s.st ? '#ffd0c0' : '#8a5040', 13, 'center'); });
      const k = (s.ph * 4 + s.st) / (p.photos * 4), v = (s.st + 1) / 5; rect(200, 145, 160, 110, `rgb(${60 + v * 40 | 0},${20 + v * 10 | 0},${16 + v * 8 | 0})`, '#5a2018');
      const r = rng(5 + s.ph * 9); for (let i = 0; i < 16 * v; i++) dot(210 + r() * 140, 152 + r() * 60, 1.5, `rgba(255,170,150,${v})`); g.fillStyle = `rgba(10,0,0,${v})`; g.fillRect(262 - s.ph * 6, 205, 12, 42); g.fillRect(292 - s.ph * 9, 203, 12, 44);
      const [a, b] = TYPES.develop.zone(s); rect(60, 290, 440, 24, '#1a0806', '#5a2018'); rect(60 + a * 440, 293, (b - a) * 440, 18, '#4a9a50'); rect(58 + s.x * 440, 284, 5, 36, '#ffd0c0');
    },
    key(k, s, p) {
      if (k !== 'OK') return; const [a, b] = TYPES.develop.zone(s);
      if (s.x >= a - 0.008 && s.x <= b + 0.008) { s.st++; C.snd.beep(500 + s.st * 120, 0.06); if (s.st === 4) { s.st = 0; s.ph++; if (s.ph === p.photos) { s.ph = p.photos - 1; s.st = 3; return 'ok'; } } return; }
      s.st = 0; return 'bad';
    },
  },
  /* 망원경: 밤하늘을 움직여 별자리를 가운데에 */
  sky: {
    help: '방향키로 망원경 돌리기 · [Space] 고정', FW: 1700, FH: 900,
    init(s, p) { s.x = 850; s.y = 450; s.k = {}; },
    tick(s, p, dt) { const K = C.keys, sp = 260 * dt, h = (a, b) => K[a] || K[b]; if (h('ArrowLeft', 'KeyA')) s.x -= sp; if (h('ArrowRight', 'KeyD')) s.x += sp; if (h('ArrowUp', 'KeyW')) s.y -= sp; if (h('ArrowDown', 'KeyS')) s.y += sp; s.x = Math.max(60, Math.min(1660, s.x)); s.y = Math.max(140, Math.min(760, s.y)); },
    draw(s, p, t) {
      g.save(); g.beginPath(); g.arc(CW / 2, CH / 2 - 8, 172, 0, 7); g.clip(); rect(0, 0, CW, CH, '#04060e');
      const ox = CW / 2 - s.x, oy = CH / 2 - 8 - s.y, r = rng(4242); for (let i = 0; i < 760; i++) { const x = r() * 2080 - 190 + ox, y = r() * 900 + oy, b = r(); if (x > 90 && x < 470) { g.fillStyle = `rgba(200,210,240,${0.12 + b * 0.3})`; g.fillRect(x, y, 1, 1); } }
      for (const n in SKY) { const c = SKY[n]; for (const [a, b, m = 2.4] of c.p) dot(c.x + a + ox, c.y + b + oy, m * (0.92 + Math.sin(t * 5 + a) * 0.08), '#e8ecff'); }
      line(CW / 2 - 14, CH / 2 - 8, CW / 2 + 14, CH / 2 - 8, 'rgba(255,90,70,.6)'); line(CW / 2, CH / 2 - 22, CW / 2, CH / 2 + 6, 'rgba(255,90,70,.6)'); g.restore();
      g.strokeStyle = '#3a3629'; g.lineWidth = 6; g.beginPath(); g.arc(CW / 2, CH / 2 - 8, 174, 0, 7); g.stroke();
      txt('방위 ' + (s.x / 1700 * 360 | 0) + '°', 14, 24, DIM, 11); txt('고도 ' + (90 - s.y / 900 * 90 | 0) + '°', 14, 40, DIM, 11); (p.lines || []).forEach((l, i) => txt(l, CW - 12, 24 + i * 16, DIM, 11, 'right'));
    },
    key(k, s, p) { if (k === 'OK') { const c = SKY[p.target]; return Math.hypot(c.x - s.x, c.y - s.y) < 62 ? 'ok' : 'bad'; } },
  },
  /* 고르기 */
  choice: {
    help: '↑ ↓ 고르기 · [Space] 결정',
    init(s) { s.i = 0; },
    draw(s, p) { (p.lines || []).forEach((l, i) => txt(l, 30, 34 + i * 21, l.startsWith('!') ? '#e8d870' : INK, 13)); const y0 = 60 + (p.lines || []).length * 21; p.options.forEach((o, i) => { rect(30, y0 + i * 40, 500, 33, i === s.i ? '#2e2a20' : '#1e1c17', i === s.i ? '#c8a040' : '#3a3629'); txt(o, 46, y0 + 22 + i * 40, INK, 13); }); },
    key(k, s, p) { const n = p.options.length; if (k === 'U' || k === 'D') { s.i = (s.i + (k === 'D' ? 1 : n - 1)) % n; return 'mv'; } if (k === 'OK') return p.answer === undefined || p.answer === s.i ? 'ok' : 'bad'; },
  },
};
// 자리는 11월 3일 23:40 한국 하늘을 계산한 방위·고도 (x = 방위/360*1700, y = 900 - 고도*10). 사자자리는 아직 안 떴다.
// 별자리 (가운데 기준 좌표, 별 크기). 망원경 퍼즐과 성도가 같이 씀
export const SKY = {
  orion: { x: 543, y: 600, n: '사냥꾼', p: [[-34, -62, 3.4], [36, -54, 2.6], [-13, 4, 2.6], [0, 0, 2.6], [13, -5, 2.6], [-28, 62, 2.4], [40, 56, 3.6], [2, -84, 1.8]] },
  cassi: { x: 1620, y: 260, n: '왕비', p: [[-64, -14], [-34, 24, 2.8], [0, -10, 2.8], [32, 26], [66, -20]] },
  pegasus: { x: 1214, y: 350, n: '날개 달린 말', p: [[-46, -44, 2.8], [44, -48, 2.8], [48, 42], [-44, 46], [-88, 74], [-118, 58, 2.8]] },
  pleiades: { x: 519, y: 260, n: '일곱 자매', p: [[-11, -5, 1.9], [-2, -12, 1.9], [7, -7, 1.9], [12, 4, 2.2], [3, 6, 1.9], [-7, 9, 1.7], [-17, 6, 1.7]] },
  cygnus: { x: 1421, y: 620, n: '백조', p: [[0, -62, 3.2], [0, -14, 2.6], [-46, -6], [46, -20], [2, 26], [4, 72]] },
  gemini: { x: 330, y: 665, n: '쌍둥이', p: [[-20, -50, 3], [18, -56, 3], [-26, -8], [20, -12], [-34, 38], [26, 34]] },
  lion: { x: -900, y: 1200, n: '사자', p: [[-30, 24, 3], [-34, -4], [-16, -24], [-2, -36], [-14, -48], [58, 20], [84, 4, 2.8]] },
};
Object.assign(TYPES, moreTypes({ pen, g: () => g, C: () => C, rng }));
export const _types = TYPES;
export const _cur = () => cur;
