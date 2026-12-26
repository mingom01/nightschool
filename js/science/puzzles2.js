// 2장 퍼즐 화면 2: 학교에 실제로 있을 법한 것들 (시력검사, 노크, 녹음기, 도서 검색대, 서가, 파일, 현미경 대조, 찢어진 포스터, 식판, 조명 큐시트, 증거 대조, 사진 판별)
const CW = 560, CH = 380;
export function moreTypes(E) {
  const { txt, rect, line, dot, INK, DIM, RED, GRN } = E.pen, G = () => E.g(), C = () => E.C(), rng = E.rng, R = Math.random;
  const wrap = (s, x, y, w, c, sz = 13, lh = 19) => { const g = G(); let l = '', n = 0; g.font = `${sz}px Galmuri11, monospace`; for (const ch of s) { if (ch === '\n' || g.measureText(l + ch).width > w) { txt(l, x, y + n++ * lh, c, sz); l = ch === '\n' || ch === ' ' ? '' : ch; } else l += ch; } if (l) txt(l, x, y + n++ * lh, c, sz); return n; };
  const move = (s, k, n, key = 'i') => { if (k !== 'U' && k !== 'D') return false; s[key] = (s[key] + (k === 'D' ? 1 : n - 1)) % n; return true; };
  const T = {};

  /* ---------- 시력검사: 보건 선생님 목소리가 부르는 자리의 고리가 어느 쪽으로 뚫렸는지 ---------- */
  const EY = [48, 104, 152, 193, 228, 257], ES = [25, 18, 13, 9.5, 7.5, 6], EV = ['0.1', '0.2', '0.4', '0.6', '0.8', '1.0'], EX = (r, c) => 280 + (c - r / 2) * [0, 92, 78, 66, 56, 48][r], NTH = ['첫', '두', '세', '네', '다섯', '여섯'];
  T.eyetest = {
    help: '← ↑ → ↓ 고리가 뚫린 쪽을 대답하기',
    init(s, p) { s.n = 0; s.fl = 0; s.rows = [1, 2, 3, 4, 5, 6].map(n => Array.from({ length: n }, () => R() * 4 | 0)); T.eyetest.next(s, p); },
    next(s, p) {
      if (s.n >= p.count) { s.last = 1; s.say = '이번엔 뭐가 보여?'; C().snd.voice(1.6, .5, .3, 1.2); return; }
      const r = Math.min(5, [0, 1, 2, 3, 4, 5, 5, 4][s.n]), c = R() * (r + 1) | 0, right = s.n > 2 && R() < .5; s.r = r; s.c = c; s.t = 0;
      s.say = r === 0 ? '제일 위에 큰 거. 어느 쪽?' : `${EV[r]} 줄, ${right ? '오른쪽' : '왼쪽'}에서 ${NTH[right ? r - c : c]} 번째. 어느 쪽?`; C().snd.voice(1.1, 1.5, .16, 1);
    },
    tick(s, p, dt) { s.t = (s.t || 0) + dt; s.fl = Math.max(0, s.fl - dt); },
    draw(s, p, t) {
      const g = G(), dim = s.fl > 0 && R() < .5; rect(120, 8, 320, 282, dim ? '#3a3a36' : '#d9d8ce', '#6a6a62'); const DX = [-1, 0, 1, 0], DY = [0, -1, 0, 1];
      s.rows.forEach((row, r) => { txt(EV[r], 132, EY[r] + 4, '#8a2020', 11); row.forEach((d, c) => {
        const sw = Math.max(0, s.n - 3) * .7, x = EX(r, c) + Math.sin(t * 1.3 + r * 2 + c) * sw, y = EY[r] + Math.cos(t * 1.7 + c) * sw * .5, q = ES[r];
        if (s.last) { g.fillStyle = '#efece2'; g.beginPath(); g.ellipse(x, y, q * 1.25, q * .72, 0, 0, 7); g.fill(); g.strokeStyle = '#2a1414'; g.lineWidth = 1.5; g.stroke(); dot(x + Math.sin(t * .8) * q * .2, y + q * .08, q * .42, '#101010'); return; }
        const a = Math.atan2(DY[d], DX[d]); g.strokeStyle = '#161616'; g.lineWidth = q * .42; g.beginPath(); g.arc(x, y, q * .79, a + .3, a + Math.PI * 2 - .3); g.stroke();
      }); });
      if (!s.last && s.n < 2) { const x = EX(s.r, s.c), y = EY[s.r]; line(x + ES[s.r] + 60, y + 46, x + ES[s.r] + 5, y + 6, '#6a4a2c', 4); }
      txt(`"${s.say}"`, CW / 2, 322, s.last ? '#e07060' : INK, 15, 'center'); for (let i = 0; i < p.count; i++) dot(CW / 2 - (p.count - 1) * 9 + i * 18, 346, 4, i < s.n ? '#c8a040' : '#3a3629');
    },
    key(k, s, p) {
      const d = 'LURD'.indexOf(k); if (d < 0 || k.length !== 1) return; if (s.last) return 'ok';
      if (s.rows[s.r][s.c] !== d) { s.fl = .8; s.n = Math.max(0, s.n - 2); T.eyetest.next(s, p); return 'bad'; }
      s.n++; s.rows[s.r][s.c] = R() * 4 | 0; T.eyetest.next(s, p); return 'mv';
    },
  };

  /* ---------- 노크: 밖에서 두드린 대로 따라 두드리기 ---------- */
  const kt = (seq) => { const o = []; let t = .7; for (const n of seq) { for (let i = 0; i < n; i++) { o.push(t); t += .36; } t += .85; } return o; };
  T.knock = {
    help: '[Space] 두드리기 · [R] 다시 듣기',
    init(s) { s.r = 0; s.ph = 0; s.t = 0; s.k = 0; s.me = []; s.idle = 0; s.hit = 0; },
    tick(s, p, dt) {
      s.hit = Math.max(0, s.hit - dt * 3.5); s.t += dt;
      if (s.ph === 0) { const L = kt(p.seq[s.r]); while (s.k < L.length && s.t >= L[s.k]) { s.k++; s.hit = 1; p.knock && p.knock(s.r); } if (s.k >= L.length && s.t > L[L.length - 1] + .7) { s.ph = 1; s.me = []; s.idle = 0; } return; }
      if (!s.me.length) return; s.idle += dt; if (s.idle < 1.5) return;
      const ok = s.me.join() === p.seq[s.r].join(); s.t = -.6; s.k = 0; s.ph = 0; if (!ok) return 'bad'; s.r++; if (s.r >= p.seq.length) { s.r--; return 'ok'; } C().snd.breath(C().P.pos, .8); return 'mv';
    },
    draw(s, p, t) {
      const g = G(), j = s.hit * 5, x = 180 + (R() - .5) * j; rect(0, 0, CW, CH, '#0b0a09'); rect(x - 12, 14, 224, 366, '#2c2620'); rect(x, 26, 200, 354, '#4a3a2a', '#1a140e'); rect(x + 46, 60, 108, 92, '#07080a', '#2a221a'); rect(x + 172, 206, 12, 34, '#8a8478');
      if (s.r > 0 && s.ph === 0 && Math.sin(t * 2.2) > .7) { g.fillStyle = 'rgba(120,128,122,.35)'; g.beginPath(); g.ellipse(x + 100, 112, 24, 30, 0, 0, 7); g.fill(); dot(x + 91, 108, 4, '#000'); dot(x + 110, 108, 4, '#000'); }
      if (s.hit > 0) { g.strokeStyle = `rgba(220,210,180,${s.hit * .5})`; g.lineWidth = 2; for (const q of [30, 55]) { g.beginPath(); g.arc(x + 100, 260, q * (1.4 - s.hit * .4), 0, 7); g.stroke(); } }
      txt(s.ph === 0 ? '밖에서 두드린다.' : '들은 대로 두드려 보자.', 20, 34, s.ph ? '#e8d870' : INK, 13); let q = 24; for (const n of s.me) { for (let i = 0; i < n; i++) { dot(q, 62, 5, '#c8a040'); q += 15; } q += 18; }
      for (let i = 0; i < p.seq.length; i++) dot(24 + i * 18, 356, 5, i < s.r ? GRN : '#3a3629');
    },
    key(k, s, p) { if (k === 'KeyR') { s.ph = 0; s.k = 0; s.t = 0; return 'mv'; } if (k !== 'OK' || s.ph !== 1) return; if (!s.me.length || s.idle > .66) s.me.push(1); else s.me[s.me.length - 1]++; s.idle = 0; s.hit = 1; p.mine && p.mine(); },
  };

  /* ---------- 카세트: 회의 녹음. 도어락 누르는 소리의 높낮이가 바늘에 보인다 ---------- */
  T.cassette = {
    help: '[Space] 재생 / 멈춤 · [Backspace] 되감기',
    init(s) { s.t = 0; s.on = 0; s.k = 0; s.bars = []; s.v = 0; },
    tick(s, p, dt) { s.v = Math.max(.04, s.v - dt * 2.4); if (!s.on) return; s.t += dt; while (s.k < p.lines.length && s.t >= p.lines[s.k][0]) { const [, w, b, pt] = p.lines[s.k++]; if (b) { s.bars.push(b); s.v = b / 10; C().snd.beep(420 + b * 95, .13, .07); } else { s.say = w; const q = /"(.*)"/.exec(w || ''); if (q) s.talk = C().snd.voice(3.6, pt || .8, .26, 1, q[1]) || 0; } }
      if (s.talk > 0) { s.talk -= dt; s.v = Math.max(s.v, .35 + Math.random() * .4); } if (s.t > p.len) { s.on = 0; s.t = 0; s.k = 0; const f = !s.done; s.done = 1; if (f) return 'ok'; } },
    draw(s, p, t) {
      const g = G(); rect(60, 26, 440, 236, '#26282b', '#4a4c50'); rect(120, 50, 320, 126, '#111214', '#3a3c40'); rect(150, 66, 260, 84, '#7a6a50', '#2a241a'); txt(p.label, CW / 2, 84, '#2a2018', 12, 'center');
      for (const x of [215, 345]) { dot(x, 120, 22, '#1a1816'); dot(x, 120, 9, '#d8d2bc'); const a = s.t * 2.6; for (let i = 0; i < 3; i++) line(x, 120, x + Math.cos(a + i * 2.09) * 20, 120 + Math.sin(a + i * 2.09) * 20, '#5a5546', 2); }
      rect(80, 190, 150, 58, '#d8d2bc', '#111'); txt('LEVEL', 90, 206, '#4a4436', 10); { const a = -1.1 + Math.min(1, s.v) * 2.2; line(155, 246, 155 + Math.sin(a) * 38, 246 - Math.cos(a) * 38, '#a02020', 2); }
      txt('녹음된 버튼 소리', 262, 204, DIM, 11); for (let i = 0; i < 4; i++) { rect(262 + i * 50, 212, 40, 36, '#111214'); const b = s.bars[i + Math.max(0, s.bars.length - 4)]; if (b) rect(262 + i * 50, 248 - b * 3.4, 40, b * 3.4, '#6fb070'); }
      wrap(s.say || (s.on ? '(지직)' : '테이프가 들어 있다.'), 50, 294, 460, s.on ? '#e8d870' : INK, 14, 21);
    },
    key(k, s) { if (k === 'OK') { s.on ^= 1; return 'mv'; } if (k === 'Backspace') { s.t = 0; s.k = 0; s.bars = []; s.say = ''; return 'mv'; } },
  };

  /* ---------- 도서 검색대: 학번으로 대출 기록 조회, 책 고르면 있는 곳 ---------- */
  T.library = {
    help: '학번 숫자 입력 후 [Space] · ↑ ↓ 책 · [Backspace] 다시 입력',
    init(s) { s.v = ''; s.who = null; s.i = 0; },
    draw(s, p) {
      rect(0, 0, CW, CH, '#0c1a26'); rect(0, 0, CW, 28, '#1c3a54'); txt('한결 책도랑  대출 조회', 14, 19, '#d8e4ec', 13); const u = p.db[s.who];
      if (!u) { txt('학번 다섯 자리', CW / 2, 110, '#a8c0d0', 13, 'center'); for (let i = 0; i < 5; i++) { rect(165 + i * 48, 132, 40, 46, '#081018', '#3a6a8a'); if (s.v[i]) txt(s.v[i], 185 + i * 48, 163, '#fff', 22, 'center'); } txt('예) 1학년 2반 7번 → 10207', CW / 2, 208, '#6a8a9e', 12, 'center'); if (s.err) txt(s.err, CW / 2, 246, '#e08070', 13, 'center'); return; }
      txt(`${s.who}  ${u.name}   ${u.note}`, 14, 50, '#e8d870', 13); txt('빌린 날', 20, 74, '#7a9ab0', 11); txt('반납', 104, 74, '#7a9ab0', 11); txt('책', 186, 74, '#7a9ab0', 11);
      u.loans.forEach(([o, b, t], i) => { const y = 82 + i * 27; rect(10, y, 540, 24, i === s.i ? '#24506e' : i % 2 ? '#0e2130' : '#102838'); txt(o, 20, y + 17, '#c8d8e2', 13); txt(b, 104, y + 17, '#c8d8e2', 13); txt(t, 186, y + 17, '#fff', 13); });
      rect(10, 330, 540, 40, '#081018', '#3a6a8a'); txt('지금 있는 곳', 20, 354, '#7a9ab0', 11); txt(p.where[u.loans[s.i][2]], 116, 355, '#ffe0a0', 13);
    },
    key(k, s, p) {
      if (/^\d$/.test(k)) { if (s.who) { s.who = null; s.v = ''; } if (s.v.length < 5) s.v += k; s.err = ''; return 'mv'; } if (k === 'Backspace') { if (s.who) { s.who = null; s.v = ''; } else s.v = s.v.slice(0, -1); return 'mv'; }
      if (s.who) { if (move(s, k, p.db[s.who].loans.length)) return 'mv'; return; } if (k === 'OK') { if (p.db[s.v]) { s.who = s.v; s.i = 0; p.onView(s.v); return 'mv'; } s.err = s.v.length < 5 ? '다섯 자리를 다 넣어야 한다' : '등록되지 않은 학번'; return 'mv'; }
    },
  };

  /* ---------- 서가: 청구기호 순서로 꽂힌 책등 ---------- */
  T.shelf = {
    help: '방향키로 책 고르기 · [Space] 꺼내 보기',
    init(s, p) { s.i = 0; s.n = Math.ceil(p.books.length / 3); s.note = ''; },
    draw(s, p) {
      const g = G(), w = 520 / s.n; rect(0, 0, CW, CH, '#21170f'); const SP = ['#5a2a28', '#2a3f5c', '#38503a', '#6a5a30', '#4a3450', '#3a3a3e', '#7a4a2c'];
      p.books.forEach((b, i) => { const r = i / s.n | 0, c = i % s.n, on = i === s.i, h = 72 + (i * 37 % 13), x = 20 + c * w + 2, y = 92 + r * 92 - h - (on ? 6 : 0); rect(x, y, w - 4, h, SP[(i * 5 + 3) % 7], on ? '#ffe0a0' : '#120c08'); rect(x + 3, y + h - 26, w - 10, 18, '#cfcabc'); txt(b[0], x + (w - 4) / 2, y + h - 13, '#2a2018', 10, 'center'); g.save(); g.translate(x + w / 2 + 2, y + 6); g.rotate(Math.PI / 2); g.beginPath(); g.rect(0, -10, h - 36, 20); g.clip(); txt(b[1], 0, 4, '#d8c8a0', 10); g.restore(); });
      for (let r = 0; r < 3; r++) rect(12, 92 + r * 92, 536, 7, '#4a3320'); const b = p.books[s.i]; txt(`${b[0]}  ${b[1]}`, CW / 2, 318, '#ffe0a0', 15, 'center'); txt(s.note, CW / 2, 344, DIM, 13, 'center');
    },
    key(k, s, p) { const n = p.books.length, m = { L: -1, R: 1, U: -s.n, D: s.n }[k]; if (m) { const j = s.i + m; if (j >= 0 && j < n) { s.i = j; s.note = ''; } return 'mv'; } if (k === 'OK') { const r = p.onPick(p.books[s.i]); if (r === true) return 'ok'; s.note = r; C().snd.paper(); } },
  };

  /* ---------- 파일 열어 보기: 필요한 파일을 다 읽으면 끝 ---------- */
  T.files = {
    help: '↑ ↓ 고르기 · [Space] 열기 / 돌아가기',
    init(s) { s.i = 0; s.open = 0; s.seen = {}; },
    draw(s, p) {
      rect(0, 0, CW, CH, '#1a2430'); rect(0, 0, CW, 28, '#2e4460'); txt(p.path, 14, 19, '#d8e4ec', 12);
      if (s.open) { const f = p.files[s.i]; rect(40, 46, 480, 312, '#d9d6ca', '#8a8678'); txt(f[1], 58, 72, '#30506e', 13); line(58, 82, 502, 82, '#a8a494'); let y = 108; for (const l of f[2]) y += 21 * wrap(l.replace(/^!/, ''), 58, y, 440, l[0] === '!' ? '#a02020' : '#26221c', 13, 21); return; }
      p.files.forEach((f, i) => { const y = 38 + i * 32; rect(10, y, 540, 28, i === s.i ? '#365a7e' : '#1f2d3c'); txt(f[0], 22, y + 19, '#8aa4b8', 12); txt(f[1], 148, y + 19, s.seen[i] ? '#9ab0be' : '#fff', 13); });
    },
    key(k, s, p) { if (s.open) { if (k === 'OK' || k === 'Backspace') { s.open = 0; if (p.need.every(i => s.seen[i])) return 'ok'; return 'mv'; } return; } if (move(s, k, p.files.length)) return 'mv'; if (k === 'OK') { s.open = 1; s.seen[s.i] = 1; return 'mv'; } },
  };

  /* ---------- 전자현미경: 시료와 섬유 표본 대조 ---------- */
  const fib = (x, y, w, h, q, seed, t = 0) => {
    const g = G(), r = rng(seed); rect(x, y, w, h, '#0d0f11'); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const cy = y + h / 2, th = h * .3, P = 46; for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(190,196,200,${r() * .16})`; g.fillRect(x + r() * w, y + r() * h, 1, 1); }
    if (q.fuzz) for (let i = 0; i < 34; i++) { const a = x + r() * w, u = r() < .5 ? -1 : 1; line(a, cy + u * th * .9, a + (r() - .5) * 34, cy + u * (th + 8 + r() * 26), 'rgba(170,178,184,.55)', 1.4); }
    const col = ['#8f979c', '#b6bcc0', '#747c82', '#a2a9ae']; for (let u = -P; u < w + P * 2; u += P / q.n) { const k = Math.round((u + P) / (P / q.n)) % q.n, s = q.dir * th * .95; g.strokeStyle = col[k]; g.lineWidth = P / q.n * 1.02; g.beginPath(); g.moveTo(x + u - s, cy - th); g.quadraticCurveTo(x + u, cy, x + u + s, cy + th); g.stroke(); g.strokeStyle = 'rgba(10,12,14,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + u - s + P / q.n / 2, cy - th); g.quadraticCurveTo(x + u + P / q.n / 2, cy, x + u + s + P / q.n / 2, cy + th); g.stroke(); }
    if (q.ring) for (let u = 20; u < w; u += 74) { g.fillStyle = 'rgba(226,230,232,.8)'; g.fillRect(x + u, cy - th - 2, 9, th * 2 + 4); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, cy + th * .55, w, th * .5); g.restore();
  };
  T.fiber = {
    help: '← → 표본 넘기기 · [Space] 같은 섬유로 판정',
    init(s) { s.i = 0; },
    draw(s, p) { txt('시료: 하람의 손에 쥐어져 있던 파란 실', 20, 24, INK, 13); fib(20, 34, 520, 128, p.ref[p.answer], 91); txt(`섬유 표본집  ${s.i + 1} / ${p.ref.length}`, 20, 190, INK, 13); fib(20, 200, 520, 128, p.ref[s.i], 17 + s.i * 5); txt('배율 x 400', 470, 154, '#c8d0d4', 11); },
    key(k, s, p) { if (k === 'L' || k === 'R') { s.i = (s.i + (k === 'R' ? 1 : p.ref.length - 1)) % p.ref.length; return 'mv'; } if (k === 'OK') return s.i === p.answer ? 'ok' : 'bad'; },
  };

  /* ---------- 찢어진 포스터 아홉 조각 ---------- */
  T.jigsaw = {
    help: '방향키 이동 · [Space] 조각 집기 / 바꾸기',
    init(s, p) { s.v = p.shuffle.slice(); s.i = 0; s.h = -1; const c = document.createElement('canvas'); c.width = c.height = 330; p.paint(c.getContext('2d'), 330); s.c = c; },
    draw(s, p) { const g = G(); rect(0, 0, CW, CH, '#5a4430'); s.v.forEach((v, i) => { const x = 112 + (i % 3) * 113, y = 14 + (i / 3 | 0) * 113; const r = rng(v * 77 + 5); g.save(); g.beginPath(); for (let k = 0; k < 24; k++) { const e = k / 6 | 0, u = (k % 6) / 6 * 110, j = r() * 3, q = [[u, j], [110 - j, u], [110 - u, 110 - j], [j, 110 - u]][e]; k ? g.lineTo(x + q[0], y + q[1]) : g.moveTo(x + q[0], y + q[1]); } g.closePath(); g.clip(); g.drawImage(s.c, (v % 3) * 110, (v / 3 | 0) * 110, 110, 110, x, y, 110, 110); g.restore(); if (i === s.i || i === s.h) { g.strokeStyle = i === s.h ? '#ff9040' : '#ffe0a0'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, 108, 108); } }); },
    key(k, s) { const m = { L: -1, R: 1, U: -3, D: 3 }[k]; if (m) { const j = s.i + m; if (j >= 0 && j < 9 && !(k === 'L' && s.i % 3 === 0) && !(k === 'R' && s.i % 3 === 2)) s.i = j; return 'mv'; } if (k !== 'OK') return; if (s.h < 0) { s.h = s.i; return 'mv'; } [s.v[s.h], s.v[s.i]] = [s.v[s.i], s.v[s.h]]; s.h = -1; C().snd.paper(); return s.v.every((v, i) => v === i) ? 'ok' : 'mv'; },
  };

  /* ---------- 식판 차리기 ---------- */
  T.tray = {
    help: '방향키 고르기 · [Space] 담기 / 빼기 · [R] 식판 내려놓기',
    init(s) { s.i = 0; s.v = []; },
    draw(s, p) {
      rect(0, 0, CW, CH, '#23211d'); txt('배식대에 남은 음식', 20, 26, INK, 13); p.dishes.forEach((d, i) => { const x = 20 + (i % 2) * 150, y = 40 + (i >> 1) * 72, on = s.v.includes(i); rect(x, y, 142, 62, on ? '#4a3a18' : '#2f2c26', i === s.i ? '#ffe0a0' : '#4a4436'); dot(x + 26, y + 31, 17, '#8a8c8e'); dot(x + 26, y + 31, 13, d.c); wrap(d.n, x + 50, y + (d.n.length > 7 ? 26 : 36), 88, INK, 12, 17); });
      rect(336, 60, 206, 230, '#9a9ea0', '#5a5e60'); const S = [[350, 74], [446, 74], [350, 182], [446, 182]]; S.forEach(([x, y], k) => { rect(x, y, 82, 94, '#7e8284', '#6a6e70'); const v = s.v[k]; if (v !== undefined) { dot(x + 41, y + 40, 28, p.dishes[v].c); txt(p.dishes[v].n.slice(0, 7), x + 41, y + 86, '#16181a', 11, 'center'); } }); txt(`${s.v.length} / 4`, 439, 316, DIM, 13, 'center');
    },
    key(k, s, p) { const m = { L: -1, R: 1, U: -2, D: 2 }[k]; if (m) { const j = s.i + m; if (j >= 0 && j < p.dishes.length) s.i = j; return 'mv'; } if (k === 'OK') { const j = s.v.indexOf(s.i); if (j >= 0) s.v.splice(j, 1); else if (s.v.length < 4) s.v.push(s.i); C().snd.clunk(); return; } if (k === 'KeyR') { if (s.v.length < 4) return 'mv'; return s.v.every(i => !p.dishes[i].bad) ? 'ok' : 'bad'; } },
  };

  /* ---------- 무대 조명: 큐시트대로 여섯 채널을 켜고 끔 ---------- */
  T.cues = {
    help: '← → 채널 · ↑ ↓ 켜기 / 끄기 · [Space] 큐 실행',
    init(s, p) { s.i = 0; s.q = p.from || 0; s.v = p.ch.map(() => 0); },
    draw(s, p, t) {
      const g = G(); rect(0, 0, CW, 224, '#07070a'); rect(70, 150, 420, 46, '#3a2616'); rect(70, 196, 420, 28, '#20140c'); rect(388, 104, 34, 48, '#5a3a22'); for (let i = 0; i < 12; i++) { g.fillStyle = '#0c0c10'; g.fillRect(84 + i * 34, 206, 20, 18); }
      const L = { 앞: () => { for (const x of [150, 280, 410]) cone(x, 4, x, 190, 60); }, 뒤: () => { g.fillStyle = 'rgba(120,150,255,.26)'; g.fillRect(70, 40, 420, 112); }, 핀: () => cone(300, 0, 405, 150, 26, .42), 객석: () => { g.fillStyle = 'rgba(255,226,170,.28)'; g.fillRect(0, 198, CW, 26); }, 막: () => { g.fillStyle = 'rgba(190,40,40,.42)'; for (const x of [70, 440]) g.fillRect(x, 20, 50, 132); }, 스크린: () => { rect(196, 34, 140, 80, '#cfd8e0'); g.fillStyle = '#3a4650'; dot(266, 64, 12, '#3a4650'); g.fillRect(252, 78, 28, 30); } };
      const cone = (x, y, x2, y2, w, a = .22) => { g.fillStyle = `rgba(255,232,180,${a})`; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x2 + w, y2); g.lineTo(x2 - w, y2); g.fill(); };
      p.ch.forEach((c, i) => { if (s.v[i]) L[c[0]](); }); if (s.q > 0) for (let i = 0; i < s.q * 4 + 2; i++) { const x = 90 + (i * 97 % 390); dot(x, 208, 5, '#000'); g.fillStyle = '#000'; g.fillRect(x - 6, 211, 12, 13); }
      p.ch.forEach((c, i) => { const x = 40 + i * 82; rect(x, 236, 70, 92, '#26282b', i === s.i ? '#ffe0a0' : '#3a3c40'); rect(x + 31, 248, 8, 56, '#0c0d0e'); rect(x + 20, s.v[i] ? 248 : 292, 30, 12, s.v[i] ? '#e8b040' : '#6a6c70'); rect(x + 4, 310, 62, 16, c[1] ? '#cfcabc' : '#3a352c'); txt(c[1] || '(떨어짐)', x + 35, 322, c[1] ? '#2a2018' : '#7a7466', 10, 'center'); });
      txt(`큐 ${s.q + 1} / ${p.cues.length}`, 20, 356, '#e8d870', 14);
    },
    key(k, s, p) { const n = p.ch.length; if (k === 'L' || k === 'R') { s.i = (s.i + (k === 'R' ? 1 : n - 1)) % n; return 'mv'; } if (k === 'U' || k === 'D') { s.v[s.i] = k === 'U' ? 1 : 0; C().snd.clunk(); return; } if (k === 'OK') { const w = p.cues[s.q]; if (!p.ch.every((c, i) => !!s.v[i] === w.includes(c[0]))) return 'bad'; p.onCue(s.q); s.q++; if (s.q >= p.cues.length) { s.q--; return 'ok'; } return 'mv'; } },
  };

  /* ---------- 진술서: 거짓말마다 맞서는 증거 ---------- */
  T.evidence = {
    help: '↑ ↓ 증거 고르기 · [Space] 들이대기',
    init(s, p) { s.q = p.from || 0; s.i = 0; },
    draw(s, p) {
      const S = p.st[s.q]; rect(14, 12, 532, 92, '#d3cebf', '#8a8678'); txt(S.who, 28, 34, '#6a2020', 12); wrap(`"${S.t}"`, 28, 60, 500, '#1e1a14', 15, 23); txt(`${s.q + 1} / ${p.st.length}`, 532, 34, '#6a6454', 11, 'right');
      p.ev.forEach((e, i) => { const y = 114 + i * 25; rect(14, y, 300, 23, i === s.i ? '#4a3a18' : '#26231c', i === s.i ? '#c8a040' : null); txt(e[1], 26, y + 17, INK, 13); }); rect(326, 114, 220, 25 * 8 - 2, '#1c1a15', '#3a3629'); wrap(p.ev[s.i][2], 338, 138, 200, '#d8c890', 12, 19);
      txt(s.bad ? '그걸로는 말이 안 된다.' : '이 말이 거짓인 걸 보여 주는 것은?', 20, 344, s.bad ? RED : DIM, 13);
    },
    key(k, s, p) { if (move(s, k, p.ev.length)) { s.bad = 0; return 'mv'; } if (k === 'OK') { if (!p.st[s.q].a.includes(p.ev[s.i][0])) { s.bad = 1; return 'bad'; } p.onHit && p.onHit(s.q); s.q++; if (s.q >= p.st.length) { s.q--; return 'ok'; } return 'mv'; } },
  };

  /* ---------- AI융합교실 판별기: 흐린 사진에서 본 특징을 넣기 ---------- */
  T.profile = {
    help: '↑ ↓ 항목 · ← → 바꾸기 · [Space] 판별',
    init(s, p) { s.i = 0; s.v = p.q.map(() => 0); s.r = null; },
    draw(s, p, t) {
      rect(0, 0, CW, CH, '#101418'); rect(14, 14, 236, 300, '#000', '#2e4a5a'); p.photo(E.pen, 14, 14, 236, 300, t, G()); txt('옥상 계단 23:31', 24, 306, '#9ac0a0', 11);
      p.q.forEach((q, i) => { const y = 20 + i * 38; rect(262, y, 284, 33, i === s.i ? '#24404e' : '#182228', i === s.i ? '#7ac0d8' : null); txt(q[0], 272, y + 21, '#8aa8b4', 12); txt(`◀ ${q[1][s.v[i]]} ▶`, 536, y + 21, INK, 13, 'right'); });
      if (s.r) s.r.forEach(([n, v], i) => { const y = 218 + i * 25; txt(n, 272, y + 12, INK, 12); rect(340, y + 2, 150, 12, '#0a0d10'); rect(340, y + 2, 1.5 * v, 12, v > 94 ? '#c85a40' : '#5a8a9a'); txt(v + '%', 546, y + 13, INK, 12, 'right'); });
    },
    key(k, s, p) {
      if (move(s, k, p.q.length)) return 'mv'; if (k === 'L' || k === 'R') { const n = p.q[s.i][1].length; s.v[s.i] = (s.v[s.i] + (k === 'R' ? 1 : n - 1)) % n; s.r = null; return 'mv'; }
      if (k === 'OK') { s.r = p.who.map(([n, f]) => { let m = 0; f.forEach((x, i) => { if (x === s.v[i]) m++; }); return [n, [3, 11, 28, 49, 72, 97][m]]; }).sort((a, b) => b[1] - a[1]); return s.r[0][1] > 94 && s.r[0][0] === p.answer ? 'ok' : 'bad'; }
    },
  };
  return T;
}
