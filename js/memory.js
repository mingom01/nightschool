// 기억 조각 회상 장면: 낡은 필름 느낌의 픽셀 그림 + 한 줄씩 나오는 대사
// openMemory(C, mem, n, total, onClose) — mem = { place, date, name, scene, lines[], last }
const W = 160, H = 90;
let ui = null, cur = null;

function inject() {
  const css = document.createElement('style');
  css.textContent = `
  #memUI { position: fixed; inset: 0; z-index: 60; display: none; flex-direction: column; align-items: center; justify-content: center; background: #050403; opacity: 0; transition: opacity .9s; font-family: 'Galmuri11', monospace; }
  #memUI.on { opacity: 1; }
  #memUI .hd { color: #b8a27a; font-size: 13px; letter-spacing: 3px; margin-bottom: 10px; text-align: center; }
  #memUI .hd b { display: block; color: #e8d6a8; font-size: 22px; letter-spacing: 6px; margin-top: 6px; font-family: 'Galmuri14', 'Galmuri11', monospace; font-weight: normal; }
  #memWrap { position: relative; width: min(86vw, 112vh); aspect-ratio: 16 / 9; max-height: 50vh; box-shadow: 0 0 0 3px #1a140c, 0 0 40px rgba(200,160,90,.12); }
  #memCv { width: 100%; height: 100%; image-rendering: pixelated; display: block; filter: sepia(.35) contrast(1.05); animation: memJit .18s steps(1) infinite; }
  #memWrap::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 2px, transparent 2px 4px), radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.75)); }
  @keyframes memJit { 0% { transform: translate(0,0); } 33% { transform: translate(1px,0); } 66% { transform: translate(0,1px); } }
  #memTxt { width: min(86vw, 112vh); min-height: 140px; margin-top: 14px; color: #d8cba8; font-size: 15px; line-height: 1.6; }
  #memTxt p { margin: 0; opacity: .5; } #memTxt p.now { opacity: 1; } #memTxt p .sp { color: #c79a5a; margin-right: 8px; }
  #memTxt p.last { margin-top: 10px; color: #f0e0b8; opacity: 1; font-size: 18px; }
  #memUI .ft { margin-top: 10px; color: #6a604c; font-size: 12px; }
  `;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', `<div id="memUI"><div class="hd"></div><div id="memWrap"><canvas id="memCv" width="${W}" height="${H}"></canvas></div><div id="memTxt"></div><div class="ft"></div></div>`);
  ui = { root: document.getElementById('memUI'), hd: document.querySelector('#memUI .hd'), cv: document.getElementById('memCv'), txt: document.getElementById('memTxt'), ft: document.querySelector('#memUI .ft') };
  ui.g = ui.cv.getContext('2d');
  addEventListener('mousedown', () => { if (cur) advance(); });
}

const MELODY = [79, 79, 81, 81, 79, 79, 76, 76];
export function openMemory(C, mem, n, total, onClose) {
  if (!ui) inject();
  const { G, P } = C;
  cur = { C, mem, onClose, line: -1, chars: 0, t: 0, lineT: 0, done: false, yaw: P.yaw, pitch: P.pitch, closing: 0 };
  G.state = 'mem'; G.white = 1;
  ui.hd.innerHTML = `기억 조각 ${n}/${total} · ${mem.place}<b>${mem.name}</b><span style="color:#8a7a5a">${mem.date}</span>`;
  ui.txt.innerHTML = ''; ui.ft.textContent = '';
  ui.root.style.display = 'flex'; requestAnimationFrame(() => ui.root.classList.add('on'));
  C.snd.whisper(P.pos);
  setTimeout(() => cur && cur.line < 0 && advance(), 1400);
  let last = performance.now();
  const loop = (now) => {
    if (!cur) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    tick(dt); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
export function memoryKey(e) {
  if (!cur) return false;
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') advance();
  return true;
}

function lineHTML(s) {
  const m = s.match(/^([^:：]{1,6}) : (.*)$/);
  return m ? `<span class="sp">${m[1]}</span>${m[2]}` : s;
}
function full(s) { return s.replace(/^([^:：]{1,6}) : /, ''); }
function advance() {
  const c = cur; if (!c || c.closing) return;
  const L = c.mem.lines;
  // 글자가 아직 나오는 중이면 한 줄 다 보여주기
  if (c.line >= 0 && c.line < L.length && c.chars < full(L[c.line]).length) { c.chars = 999; return; }
  if (c.done) { close(); return; }
  c.line++; c.chars = 0; c.lineT = 0;
  const p = c.C.P.pos;
  if (c.line < L.length) c.C.snd.piano({ x: p.x, y: p.y + 1, z: p.z }, MELODY[c.line % MELODY.length], 0.16);
  else { c.done = true; c.C.snd.piano({ x: p.x, y: p.y + 1, z: p.z }, 72, 0.2); }
  render();
}
function render() {
  const c = cur, L = c.mem.lines;
  let h = '';
  for (let i = 0; i <= Math.min(c.line, L.length - 1); i++) {
    const s = L[i];
    if (i === c.line) {
      const m = s.match(/^([^:：]{1,6}) : (.*)$/), body = m ? m[2] : s;
      h += `<p class="now">${m ? `<span class="sp">${m[1]}</span>` : ''}${body.slice(0, Math.floor(c.chars))}</p>`;
    } else h += `<p>${lineHTML(s)}</p>`;
  }
  if (c.done) h += `<p class="last">${c.mem.last}</p>`;
  ui.txt.innerHTML = h;
  ui.ft.textContent = c.done ? '[E] 현재로 돌아가기' : c.line >= 0 ? '[E] / 클릭  다음' : '';
}
function close() {
  const c = cur; c.closing = 1;
  ui.root.classList.remove('on');
  setTimeout(() => {
    ui.root.style.display = 'none';
    const { G, P } = c.C;
    P.yaw = c.yaw; P.pitch = c.pitch; G.state = 'play'; G.white = 0.6;
    cur = null;
    c.onClose && c.onClose();
  }, 900);
}

function tick(dt) {
  const c = cur; c.t += dt; c.lineT += dt;
  const L = c.mem.lines;
  if (c.line >= 0 && c.line < L.length) {
    const len = full(L[c.line]).length;
    if (c.chars < len) { c.chars = Math.min(len, c.chars + dt * 22); render(); }
    else if (c.lineT > len / 22 + 3.2) advance();           // 가만히 있으면 저절로 다음 줄
  }
  const g = ui.g;
  (SCENES[c.mem.scene] || SCENES.class)(g, c.t, Math.max(0, c.line), c.done);
  // 필름 잡티
  for (let i = 0; i < 14; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,210,.25)' : 'rgba(0,0,0,.3)'; g.fillRect(Math.random() * W | 0, Math.random() * H | 0, 1, 1); }
  if (Math.random() < 0.05) { g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(Math.random() * W | 0, 0, 1, H); }
}

/* ---------------- 픽셀 그림 ---------------- */
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
// 사람: x 가운데, y 발끝. sit=앉음, long=긴 머리, hair/top 색
function person(g, x, y, o = {}) {
  const s = o.s || 1, hair = o.hair || '#2a1c14', top = o.top || '#2a3352', skin = o.skin || '#e8c4a0';
  const bh = (o.sit ? 9 : 14) * s, hw = 4 * s, bw = 6 * s;
  if (!o.sit) { R(g, '#1e1a22', x - 2 * s, y - 6 * s, 1.6 * s, 6 * s); R(g, '#1e1a22', x + 0.6 * s, y - 6 * s, 1.6 * s, 6 * s); }
  const by = y - (o.sit ? 3 * s : 6 * s) - bh * 0.55;
  const hy0 = by - hw - 0.5;
  if (o.rim) { R(g, o.rim, x - bw / 2 - 1, by - 1, bw + 2, bh * 0.6 + 1); R(g, o.rim, x - hw / 2 - (o.long ? 2 : 1.5), hy0 - 2, hw + (o.long ? 4 : 3), hw + 2); }
  R(g, top, x - bw / 2, by, bw, bh * 0.6);
  R(g, top, x - bw / 2 - s, by + s, s, bh * 0.45);  R(g, top, x + bw / 2, by + s, s, bh * 0.45);   // 팔
  if (o.skirt) R(g, '#3a3040', x - bw / 2 - 0.5, by + bh * 0.6 - 1, bw + 1, 3 * s);
  const hy = by - hw - 0.5;
  if (o.long) R(g, hair, x - hw / 2 - 1, hy - 1, hw + 2, hw + 5 * s);
  R(g, skin, x - hw / 2, hy, hw, hw);
  R(g, hair, x - hw / 2 - 0.5, hy - 1, hw + 1, 2);
  if (o.bun) R(g, hair, x - 1, hy - 3, 3, 2);
  if (o.tail) R(g, hair, x + hw / 2, hy, 2, 4);
  if (o.back) R(g, hair, x - hw / 2, hy, hw, hw - 1);               // 뒤통수
}
// 3x5 숫자 글꼴
const FONT = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001001001', '8': '111101111101111', '9': '111101111001111', '/': '001001010100100', ':': '000010000010000' };
function pix(g, str, x, y, c, sc = 1) { g.fillStyle = c; for (const ch of str) { const b = FONT[ch]; if (b) for (let k = 0; k < 15; k++) if (b[k] === '1') g.fillRect(x + (k % 3) * sc, y + Math.floor(k / 3) * sc, sc, sc); x += 4 * sc; } }
function grad(g, x, y, r, c0, c1) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); }

const SCENES = {
  // 3학년 3반, 봄 점심시간. 창밖 벚꽃
  class(g, t) {
    R(g, '#d8c39a', 0, 0, W, H); R(g, '#c6ae84', 0, 62, W, 3);
    R(g, '#2f4a3a', 8, 12, 52, 28); R(g, '#6b5232', 7, 11, 54, 1); R(g, '#6b5232', 7, 40, 54, 2);
    pix(g, '4/11', 13, 16, '#d8e0d0', 2);
    for (let i = 0; i < 4; i++) R(g, 'rgba(216,224,208,.6)', 13 + i * 9, 29, 6, 1);
    R(g, 'rgba(216,224,208,.6)', 13, 34, 28, 1);
    // 창문
    R(g, '#f3dcc8', 78, 8, 76, 48);
    for (let i = 0; i < 9; i++) { const bx = 84 + i * 9 + Math.sin(i * 3) * 4, by = 14 + (i % 3) * 7; g.fillStyle = i % 2 ? '#f0b8c4' : '#e8a0b4'; g.beginPath(); g.arc(bx, by, 6 + (i % 2), 0, 7); g.fill(); }
    R(g, '#6a4a3a', 80, 26, 70, 2); R(g, '#6a4a3a', 110, 18, 2, 10);
    R(g, '#8a7050', 77, 7, 78, 2); R(g, '#8a7050', 77, 55, 78, 2); R(g, '#8a7050', 115, 7, 2, 50); R(g, '#8a7050', 77, 7, 2, 50); R(g, '#8a7050', 153, 7, 2, 50);
    // 햇살
    g.fillStyle = 'rgba(255,230,190,.18)'; g.beginPath(); g.moveTo(78, 56); g.lineTo(154, 56); g.lineTo(120, 90); g.lineTo(30, 90); g.fill();
    R(g, '#8a6a48', 0, 70, W, 20);
    // 꽃잎
    for (let i = 0; i < 16; i++) { const k = (t * 0.18 + i * 0.137) % 1, x = 160 - ((i * 37 + t * 14) % 120), y = 8 + k * 82; R(g, '#f4c0cc', x + Math.sin(t * 2 + i) * 3, y, 1.5, 1); }
    // 책상 두 개 + 두 사람
    person(g, 54, 82, { sit: true, long: true, s: 1.8, rim: 'rgba(255,230,190,.5)' });                       // 서연
    person(g, 88, 82, { sit: true, tail: true, s: 1.8, hair: '#3a2418', rim: 'rgba(255,230,190,.5)' });       // 지민
    R(g, '#9a7448', 40, 79, 62, 4); R(g, '#7a5a38', 40, 83, 62, 1); R(g, '#5a4028', 43, 84, 2, 6); R(g, '#5a4028', 97, 84, 2, 6);
    if (Math.sin(t * 3) > 0.3) R(g, '#e0e0d0', 70, 78, 5, 1);                              // 컴퍼스 반짝
  },
  // 2004년 겨울, 거실 피아노와 엄마
  piano(g, t) {
    R(g, '#6a4a30', 0, 0, W, H); grad(g, 118, 22, 70, 'rgba(255,200,120,.55)', 'rgba(0,0,0,0)');
    R(g, '#4a3220', 0, 66, W, 24); R(g, '#5a3c26', 0, 64, W, 2);
    // 스탠드
    R(g, '#3a2a1a', 124, 26, 2, 40); g.fillStyle = '#f0d8a0'; g.beginPath(); g.moveTo(116, 26); g.lineTo(134, 26); g.lineTo(130, 16); g.lineTo(120, 16); g.fill();
    // 창밖 눈
    R(g, '#2a3448', 10, 10, 30, 26); R(g, '#8a6a48', 9, 9, 32, 1); R(g, '#8a6a48', 9, 36, 32, 2); R(g, '#8a6a48', 24, 9, 1, 28);
    for (let i = 0; i < 10; i++) R(g, '#dde4f0', 11 + ((i * 7 + t * 3) % 28), 11 + ((i * 11 + t * 9) % 24), 1, 1);
    // 피아노
    R(g, '#2a1810', 44, 28, 62, 40); R(g, '#3a2418', 46, 30, 58, 14); R(g, '#f0e8d8', 44, 48, 62, 5);
    for (let k = 0; k < 9; k++) if (k % 7 !== 2 && k % 7 !== 6) R(g, '#111', 48 + k * 6.5, 48, 3, 3);
    R(g, '#e8e0c8', 64, 32, 14, 9); R(g, '#555', 66, 34, 10, 1); R(g, '#555', 66, 37, 10, 1);
    R(g, '#3a2418', 52, 66, 46, 4);                                                            // 의자
    person(g, 62, 72, { sit: true, s: 1.7, bun: true, top: '#7a3a3a', hair: '#2a1a12', back: true, rim: 'rgba(255,210,140,.65)' });   // 엄마
    person(g, 84, 72, { sit: true, s: 1.15, top: '#d8c8a0', hair: '#2a1a12', back: true, rim: 'rgba(255,210,140,.65)' });             // 일곱 살
    // 떠오르는 음표
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.25 + i * 0.25) % 1, x = 60 + i * 10 + Math.sin(t * 2 + i) * 4, y = 44 - k * 40;
      g.globalAlpha = 1 - k; R(g, '#f8e8b0', x, y, 2, 2); R(g, '#f8e8b0', x + 1.5, y - 5, 1, 5); g.globalAlpha = 1;
    }
  },
  // 사건 전날 오후, 도서실. 문 쪽으로 나가는 지민
  library(g, t, line) {
    R(g, '#b89c74', 0, 0, W, H);
    for (let s = 0; s < 3; s++) {
      const x0 = 6 + s * 34; R(g, '#5a3e26', x0, 8, 30, 54);
      for (let r = 0; r < 4; r++) for (let b = 0; b < 9; b++) { const h = 9 + ((b * 7 + r * 3 + s) % 3); R(g, ['#7a2a2a', '#2a4a6a', '#5a6a3a', '#8a6a2a', '#4a3a5a'][(b + r + s) % 5], x0 + 2 + b * 3, 9 + r * 13 + (12 - h), 2.5, h); }
    }
    // 문 (오른쪽, 살짝 열림)
    R(g, '#3a2a1c', 120, 14, 30, 54); R(g, '#d8c8a0', 121, 15, 28, 52);
    const ajar = line >= 3 ? 1 : 0.2; R(g, '#7a5a3a', 121, 15, 28 * (1 - ajar * 0.7), 52);
    if (line >= 2 && line < 4) person(g, 140, 68, { s: 1.4, tail: true, hair: '#3a2418', skirt: true, back: true });
    // 책상과 「어린 왕자」
    person(g, 46, 86, { sit: true, long: true, s: 1.8, rim: 'rgba(255,235,200,.45)' });        // 서연
    R(g, '#8a6038', 20, 76, 90, 5); R(g, '#5a3e26', 24, 81, 3, 9); R(g, '#5a3e26', 102, 81, 3, 9);
    R(g, '#f0e4c4', 58, 72, 18, 4); R(g, '#e8d8b0', 67, 72, 1, 4); R(g, '#d0a040', 62, 73, 3, 2);
    if (line >= 4) R(g, '#fffaf0', 69, 70, 7, 3);                                              // 쪽지
    // 먼지
    g.fillStyle = 'rgba(255,240,200,.35)';
    for (let i = 0; i < 12; i++) g.fillRect((i * 29 + t * 3) % W, (i * 17 + Math.sin(t + i) * 6 + 40) % H, 1, 1);
  },
  // 9월 13일 밤, 보건실. 문 유리 너머 손전등
  nurse(g, t, line, done) {
    R(g, '#141a26', 0, 0, W, H); R(g, '#0e121a', 0, 64, W, 26);
    // 달빛 창문
    R(g, '#2a3a5a', 16, 10, 34, 26); R(g, '#3a4a6a', 32, 10, 1, 26);
    g.fillStyle = 'rgba(120,150,200,.12)'; g.beginPath(); g.moveTo(16, 36); g.lineTo(50, 36); g.lineTo(70, 86); g.lineTo(20, 86); g.fill();
    // 침대 + 커튼
    R(g, '#c8ccd8', 12, 56, 50, 8); R(g, '#9aa0b0', 12, 64, 50, 3); R(g, '#e0e4ec', 14, 52, 12, 5);
    const sitUp = line >= 2;
    if (sitUp) person(g, 24, 64, { sit: true, long: true, s: 1.25, top: '#2a3352', skin: '#b8a8a0' });
    else R(g, '#2a1c14', 16, 51, 7, 4);
    R(g, '#6a7088', 66, 6, 3, 66);
    for (let i = 0; i < 5; i++) R(g, i % 2 ? '#3a4058' : '#444a62', 66 + i * 3, 8, 3, 60);
    // 시계 1:40
    g.fillStyle = '#c8ccd8'; g.beginPath(); g.arc(100, 18, 6, 0, 7); g.fill(); g.strokeStyle = '#141a26'; g.lineWidth = 1; g.beginPath(); g.moveTo(100, 18); g.lineTo(102.5, 14.5); g.moveTo(100, 18); g.lineTo(95.5, 21); g.stroke();
    // 문 + 유리창
    R(g, '#2a2620', 116, 14, 30, 54); R(g, '#3a3428', 118, 16, 26, 50); R(g, '#0a0c10', 123, 22, 16, 14);
    if (line >= 3) {
      const sweep = line >= 5 ? 0.5 : (Math.sin(t * 1.4) + 1) / 2, a = line >= 5 ? 0.9 : 0.5;
      g.fillStyle = `rgba(255,240,190,${a})`; R(g, g.fillStyle, 123 + sweep * 12, 22, 4, 14);
      g.fillStyle = `rgba(255,240,190,${a * 0.25})`; g.beginPath(); g.moveTo(130, 68); g.lineTo(146, 68); g.lineTo(150 - sweep * 40, 90); g.lineTo(110 - sweep * 40, 90); g.fill();
    }
    if (line >= 5) { R(g, 'rgba(255,236,180,.85)', 123, 22, 16, 14); R(g, '#050505', 127, 27, 8, 9); R(g, '#050505', 129, 23, 4, 4); }  // 유리 너머 실루엣
    if (done) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H); }
  },
};
