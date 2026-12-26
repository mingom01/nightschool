// 절차적 픽셀 텍스처 (캔버스로 그림, NearestFilter)
import { write, chalkSeg } from './science/hand.js';
import * as THREE from '../lib/three.module.min.js';

let seed = 1337;
export function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function skip(n) { while (n--) rnd(); }   // 그림을 바꿔도 뒤에 놓이는 물건 자리는 그대로
function rgb(r, g, b) { return `rgb(${r | 0},${g | 0},${b | 0})`; }
function shade(c, k) { return rgb(c[0] * k, c[1] * k, c[2] * k); }

function make(w, h, draw, rep = [1, 1]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.canvas = cv;
  return t;
}

// 한 칸씩 노이즈 섞어 칠하기 (디더 느낌)
function noiseFill(g, x, y, w, h, c, amt = 0.12) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
    const k = 1 - amt + rnd() * amt * 2;
    g.fillStyle = shade(c, k); g.fillRect(i, j, 1, 1);
  }
}
function grime(g, w, h, n, alpha = 0.18) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w | 0, y = rnd() * h | 0, s = 1 + (rnd() * 3 | 0), a = alpha * rnd(), l = s + (rnd() * 6 | 0);
    for (let k = 0; k < s * l * .7; k++) { g.fillStyle = `rgba(20,16,10,${a * (.35 + Math.random() * .5)})`; g.fillRect((x + (Math.random() + Math.random() - 1) * (s + 1)) | 0, (y + (Math.random() + Math.random() - .6) * l) | 0, 1, 1); }
  }
}

// 벽: 1m 폭 × 3.2m 높이 (32 × 102px). 아래 초록 페인트 + 위 크림색
const PX = 32;
function wallBase(g, w, h, lowerM = 1.1, lowCol = [58, 98, 80], upCol = [196, 188, 160]) {
  const lp = Math.round(lowerM * PX);
  noiseFill(g, 0, 0, w, h - lp, upCol, 0.06);
  noiseFill(g, 0, h - lp, w, lp, lowCol, 0.08);
  g.fillStyle = shade(lowCol, 0.55); g.fillRect(0, h - lp - 2, w, 2);   // 몰딩
  g.fillStyle = shade(lowCol, 0.45); g.fillRect(0, h - 4, w, 4);        // 걸레받이
  // 페인트 벗겨짐
  for (let i = 0; i < 3; i++) {
    const x = rnd() * w | 0, y = h - lp + (rnd() * (lp - 8) | 0);
    g.fillStyle = shade(upCol, 0.85); g.fillRect(x, y, 2 + (rnd() * 3 | 0), 1 + (rnd() * 2 | 0));
  }
  grime(g, w, h, 18, 0.2);
  // 아래쪽 물때 줄
  for (let i = 0; i < w; i += 1) if (rnd() < 0.25) { g.fillStyle = 'rgba(10,20,10,0.15)'; g.fillRect(i, h - 6 - (rnd() * 10 | 0), 1, 6); }
}

export function buildTextures() {
  seed = 1337;
  const T = {};
  T.wall = make(PX, 102, (g, w, h) => wallBase(g, w, h));
  T.wallDark = make(PX, 102, (g, w, h) => wallBase(g, w, h, 1.1, [70, 60, 52], [150, 146, 130]));
  // 창문 벽 (외벽)
  T.window = make(PX, 102, (g, w, h) => {
    wallBase(g, w, h);
    const top = 102 - Math.round(2.75 * PX), bot = 102 - Math.round(1.15 * PX);
    // 유리
    for (let y = top; y < bot; y++) for (let x = 0; x < w; x++) {
      const t = (y - top) / (bot - top);
      const k = 0.85 + rnd() * 0.3;
      g.fillStyle = rgb((14 + t * 10) * k, (22 + t * 14) * k, (46 + t * 20) * k);
      g.fillRect(x, y, 1, 1);
    }
    // 달빛 반사 줄
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(160,180,220,0.18)'; g.fillRect(4 + i, top + 6 + i * 2, 1, 5); }
    g.fillStyle = 'rgba(160,180,220,0.1)'; g.fillRect(20, top + 20, 1, 12);
    // 샷시
    g.fillStyle = '#6d6f72'; g.fillRect(0, top - 2, w, 3); g.fillRect(0, bot - 1, w, 3);
    g.fillRect(0, top, 2, bot - top); g.fillRect(w - 2, top, 2, bot - top); g.fillRect(15, top, 2, bot - top);
    g.fillStyle = '#8b8d90'; g.fillRect(0, top - 2, w, 1);
    g.fillStyle = '#3b3c3e'; g.fillRect(0, bot + 1, w, 1);
  });
  // 화장실 타일 벽
  T.tileWall = make(PX * 2, 204, (g, w, h) => {
    const R = Math.random; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = .95 + R() * .09; g.fillStyle = rgb(178 * k, 176 * k, 166 * k); g.fillRect(x, y, 1, 1); }
    const lp = 102, tone = {};
    for (let y = h - lp; y < h; y++) for (let x = 0; x < w; x++) {
      const yy = y - (h - lp), line = x % 8 === 0 || yy % 8 === 0, id = (x >> 3) + ',' + (yy >> 3), t = tone[id] ??= .93 + R() * .09, k = (line ? 1 : t) * (.98 + R() * .04);
      g.fillStyle = line ? rgb(152 * k, 155 * k, 148 * k) : rgb(202 * k, 209 * k, 205 * k); g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = rgb(120, 126, 122); g.fillRect(0, h - lp - 2, w, 2);
    for (let i = 0; i < 26; i++) { const x = (R() * 8 | 0) * 8, y = h - 4 - R() * 60; g.fillStyle = `rgba(60,50,24,${.08 + R() * .16})`; g.fillRect(x, y, 1, 4 + R() * 14); }   // 줄눈에 낀 물때
  });
  skip(5061);
  T.floorHall = make(64, 64, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [112, 116, 104], 0.07);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.5 ? '#d8d6cc' : '#4a4c46'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
    g.fillStyle = '#5c5e56'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(0, 32, w, 1); g.fillRect(32, 0, 1, h);
    grime(g, w, h, 20, 0.15);
  }, [1, 1]);
  // 교실 바닥 (나무)
  // 마루: 2m 칸에 폭 12.5cm 널 16줄. 널마다 색이 조금씩 다르고 이음매는 줄마다 하나
  T.floorWood = make(128, 128, (g, w, h) => {
    const R = Math.random;
    for (let r = 0; r < 16; r++) {
      const cut = (r * 53 + (R() * 30 | 0)) % 128, tone = [.9 + R() * .2, .9 + R() * .2], grain = Array.from({ length: 8 }, () => .95 + R() * .09);
      for (let y = 0; y < 8; y++) { let run = 1; for (let x = 0; x < w; x++) { if (R() < .06) run = .93 + R() * .12; const k = tone[x < cut ? 0 : 1] * grain[y] * run * (.98 + R() * .04) * (y === 0 ? .66 : 1); g.fillStyle = shade([122, 84, 50], k); g.fillRect(x, r * 8 + y, 1, 1); } }
      g.fillStyle = 'rgba(28,18,10,.55)'; g.fillRect(cut, r * 8 + 1, 1, 7);
      if (R() < .3) { const x = R() * 120 | 0; g.fillStyle = 'rgba(50,30,16,.45)'; g.fillRect(x, r * 8 + 3, 3, 2); }
    }
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(214,190,150,.13)'; let x = R() * 128, y = R() * 128; const a = R() * 6.28; for (let k = 0; k < 14; k++) g.fillRect((x += Math.cos(a)) | 0, (y += Math.sin(a)) | 0, 1, 1); }   // 의자 끌린 자국
  });
  skip(4304);
  // 타일: 4m 칸에 33cm 타일 12줄, 줄눈은 2cm
  T.floorTile = make(192, 192, (g, w, h) => {
    const R = Math.random;
    for (let ty = 0; ty < 12; ty++) for (let tx = 0; tx < 12; tx++) {
      const k0 = .93 + R() * .1, old = R() < .07 ? .88 : 1;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const line = !x || !y, k = line ? .92 + R() * .12 : k0 * old * (.98 + R() * .04) * (x === 1 || y === 1 ? 1.05 : 1); g.fillStyle = line ? rgb(98 * k, 101 * k, 96 * k) : rgb(150 * k, 156 * k, 150 * k); g.fillRect(tx * 16 + x, ty * 16 + y, 1, 1); }
      if (R() < .06) { g.fillStyle = 'rgba(40,42,38,.55)'; let x = tx * 16 + 1 + R() * 12, y = ty * 16 + 1; for (let k = 0; k < 14; k++) { g.fillRect(x | 0, y++, 1, 1); x += R() * 1.6 - .5; } }   // 금 간 타일
    }
    for (let i = 0; i < 46; i++) { const x = R() * 192 | 0, y = R() * 192 | 0, q = 2 + R() * 6; g.fillStyle = `rgba(24,24,16,${R() * .1})`; for (let k = 0; k < 9; k++) g.fillRect((x + (R() - .5) * q * 2) | 0, (y + (R() - .5) * q * 2) | 0, 2 + R() * 3 | 0, 1 + R() * 2 | 0); }
  });
  skip(1094);
  T.ceiling = make(40, 40, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [170, 168, 156], 0.05);
    for (let i = 0; i < 90; i++) { g.fillStyle = '#8c8a80'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
    g.fillStyle = '#6e6c64'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
    g.fillStyle = 'rgba(90,70,30,0.3)'; g.fillRect(10, 14, 9, 7); g.fillRect(12, 12, 5, 11);
  });
  T.board = make(128, 48, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [34, 58, 44], 0.1);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(220,230,220,${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * w | 0, rnd() * h | 0, 6 + rnd() * 20 | 0, 1 + rnd() * 3 | 0); }
    g.fillStyle = '#6b4a2a'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
  }, [1, 1]);
  T.deskTop = make(16, 16, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [168, 128, 80], 0.08);
    g.fillStyle = '#7d5a34'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1);
    g.fillStyle = 'rgba(40,30,20,0.35)'; g.fillRect(3, 5, 4, 1); g.fillRect(9, 10, 3, 1);
  });
  T.metal = make(64, 64, (g, w, h) => {   // 결이 있는 스테인리스
    const R = Math.random; for (let y = 0; y < h; y++) { const l = .95 + R() * .08; for (let x = 0; x < w; x++) { const k = l * (.985 + R() * .03) * (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? .7 : 1); g.fillStyle = rgb(122 * k, 127 * k, 129 * k); g.fillRect(x, y, 1, 1); } }
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(210,216,220,.12)'; const x = R() * 50, y = R() * 64 | 0; g.fillRect(x, y, 5 + R() * 14, 1); }
  });
  skip(552);
  T.metalDoor = make(64, 128, (g, w, h) => {   // 회색 철문: 테두리, 환기 창살, 손잡이, 발에 차인 자국
    const R = Math.random; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = .97 + R() * .06 - Math.max(0, (y - 104) / 24) * .14; g.fillStyle = rgb(108 * k, 114 * k, 114 * k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#565b5c'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    for (const [y, l] of [[10, 34], [70, 44]]) { g.fillStyle = 'rgba(40,44,46,.55)'; g.fillRect(9, y, w - 18, 1); g.fillRect(9, y, 1, l); g.fillStyle = 'rgba(190,198,200,.28)'; g.fillRect(9, y + l, w - 18, 1); g.fillRect(w - 9, y, 1, l + 1); }
    for (let i = 0; i < 6; i++) { g.fillStyle = '#3c4142'; g.fillRect(16, 82 + i * 4, 32, 2); g.fillStyle = 'rgba(180,188,190,.35)'; g.fillRect(16, 84 + i * 4, 32, 1); }
    g.fillStyle = '#2e3132'; g.fillRect(52, 58, 6, 12); g.fillStyle = '#b4b4aa'; g.fillRect(47, 61, 10, 3); g.fillStyle = '#17191a'; g.fillRect(54, 66, 2, 2);
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(30,28,24,.2)'; g.fillRect(4 + R() * 52, 106 + R() * 18, 2 + R() * 6, 1); }
  });
  T.cabinet = make(32, 64, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [104, 116, 108], 0.06);
    g.fillStyle = '#4b544f'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(15, 0, 2, h); g.fillRect(0, h - 1, w, 1);
    g.fillStyle = '#2a2f2c';
    for (let i = 0; i < 5; i++) { g.fillRect(4, 6 + i * 3, 8, 1); g.fillRect(20, 6 + i * 3, 8, 1); }
    g.fillStyle = '#c9c9b8'; g.fillRect(12, 30, 2, 5); g.fillRect(18, 30, 2, 5);
    grime(g, w, h, 20, 0.3);
  });
  // 미닫이 교실 문 (1m × 2.1m)
  T.door = make(32, 68, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [150, 112, 70], 0.08);
    g.fillStyle = '#6e4e2c'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    // 유리창
    for (let y = 6; y < 30; y++) for (let x = 5; x < 27; x++) { const k = 0.8 + rnd() * 0.3; g.fillStyle = rgb(18 * k, 22 * k, 30 * k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#5a3e22'; g.fillRect(4, 5, 24, 1); g.fillRect(4, 30, 24, 1); g.fillRect(4, 5, 1, 26); g.fillRect(27, 5, 1, 26); g.fillRect(15, 6, 1, 24);
    g.fillStyle = 'rgba(160,180,220,0.2)'; g.fillRect(8, 9, 1, 6); g.fillRect(10, 8, 1, 4);
    g.fillStyle = '#3a2a18'; g.fillRect(24, 36, 3, 8);
    grime(g, w, h, 20, 0.2);
  });
  T.doorOffice = make(32, 68, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [96, 70, 48], 0.08);
    g.fillStyle = '#4e3620'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    g.fillStyle = '#3d2a18'; g.fillRect(5, 6, 22, 24); g.fillRect(5, 36, 22, 26);
    g.fillStyle = shade([96, 70, 48], 1.1); g.fillRect(6, 7, 20, 22); g.fillRect(6, 37, 20, 24);
    g.fillStyle = '#222'; g.fillRect(3, 34, 5, 9); g.fillStyle = '#4a8a4a'; g.fillRect(4, 35, 1, 1);
  });
  T.glassDoor = make(32, 68, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 0.8 + rnd() * 0.3; g.fillStyle = rgb(16 * k, 24 * k, 40 * k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#707478'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 5, w, 5); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    g.fillStyle = 'rgba(150,170,210,0.25)'; for (let i = 0; i < 8; i++) g.fillRect(6 + i, 10 + i * 2, 1, 6);
    g.fillStyle = '#9a9ea2'; g.fillRect(24, 28, 2, 14);
  });
  T.exitSign = make(32, 12, (g, w, h) => {
    g.fillStyle = '#0f8f3a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8ffe0';
    // 달리는 사람
    [[3, 2], [4, 2], [4, 3], [3, 4], [4, 4], [5, 4], [4, 5], [3, 6], [5, 6], [2, 7], [6, 7], [6, 8]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    g.fillStyle = '#ffffff'; g.fillRect(9, 3, 1, 6);
    g.font = '6px monospace'; g.fillText('EXIT', 12, 9);
    g.fillStyle = '#0a5a24'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1);
  });
  // 시멘트 바닥·운동장: 네모난 얼룩 대신 둥글고 옅은 얼룩과 잔 알갱이
  T.concrete = make(128, 128, (g, w, h) => {
    const R = Math.random, q = Array.from({ length: 30 }, () => [R() * w, R() * h, 7 + R() * 26, (R() - .55) * 12]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0; for (const [a, b, r, k] of q) { let dx = Math.abs(x - a), dy = Math.abs(y - b); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = Math.hypot(dx, dy) / r; if (d < 1) v += k * (1 - d * d); }
      const p = R(); v += (R() - .5) * 8 + (p < .012 ? -26 : p > .988 ? 18 : 0); g.fillStyle = rgb(118 + v, 116 + v, 108 + v); g.fillRect(x, y, 1, 1);
    }
  });
  skip(1124);
  T.step = make(32, 16, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [128, 128, 118], 0.08);
    g.fillStyle = '#3e3a30'; g.fillRect(0, 0, w, 2);
    g.fillStyle = '#8a6d2c'; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, 1);
  });
  T.shoeRack = make(32, 32, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [110, 116, 120], 0.05);
    g.fillStyle = '#2c2f31';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
    g.fillStyle = '#d8d8d0'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (rnd() < 0.35) g.fillRect(x * 8 + 2, y * 8 + 5, 4, 2);
  });
  T.books = make(96, 96, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [46, 34, 22], 0.08); const P = [[74, 34, 30], [40, 50, 66], [48, 58, 44], [112, 100, 72], [78, 74, 68], [52, 40, 52], [92, 66, 40], [120, 114, 100], [34, 34, 38]];
    for (let row = 0; row < 5; row++) {
      const y0 = row * 19 + 2, bot = y0 + 16; g.fillStyle = '#120d08'; g.fillRect(2, y0, w - 4, 16); let x = 3, c = P[rnd() * 9 | 0];
      while (x < w - 5) {
        if (rnd() < .07) { x += 2 + rnd() * 7 | 0; continue; } if (rnd() < .55) c = P[rnd() * 9 | 0]; const bw = 2 + (rnd() * 3 | 0), bh = 10 + (rnd() * 5 | 0), k = .65 + rnd() * .5;
        g.fillStyle = shade(c, k); g.fillRect(x, bot - bh, bw, bh); g.fillStyle = shade(c, k * .6); g.fillRect(x + bw - 1, bot - bh, 1, bh); if (bw > 2 && rnd() < .6) { g.fillStyle = 'rgba(210,200,170,.45)'; g.fillRect(x, bot - bh + 2 + (rnd() * 3 | 0), bw - 1, 1); if (rnd() < .5) g.fillRect(x, bot - 4, bw - 1, 2); }
        x += bw;
      }
      g.fillStyle = '#4a3622'; g.fillRect(0, bot, w, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(2, y0, w - 4, 3);
    }
    g.fillStyle = '#4a3622'; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h); g.fillRect(0, 0, w, 2);
  });
  T.stall = make(64, 128, (g, w, h) => {   // 화장실 칸막이: 매끈한 판, 아래쪽 물때, 긁힌 자국
    const R = Math.random; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = .975 + R() * .05 - Math.max(0, (y - 96) / 32) * .16 * (.6 + R() * .4); g.fillStyle = rgb(120 * k, 139 * k, 148 * k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#3d4a50'; g.fillRect(0, 0, w, 3); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(190,205,212,.22)'; let x = R() * 60, y = 40 + R() * 70; const d = R() * 2 - 1; for (let k = 0; k < 9; k++) g.fillRect((x += d) | 0, (y += .6) | 0, 1, 1); }
  });
  skip(562);
  T.mirror = make(32, 32, (g, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 0.85 + rnd() * 0.2; g.fillStyle = rgb(40 * k, 48 * k, 54 * k); g.fillRect(x, y, 1, 1); }
    g.fillStyle = 'rgba(200,220,230,0.15)'; for (let i = 0; i < 10; i++) g.fillRect(4 + i, 4 + i * 2, 1, 4);
    g.fillStyle = '#8a8c8e'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
  });
  T.curtain = make(16, 32, (g, w, h) => { for (let x = 0; x < w; x++) { const k = 0.7 + ((x % 4) / 4) * 0.4; for (let y = 0; y < h; y++) { g.fillStyle = rgb(150 * k, 170 * k, 170 * k); g.fillRect(x, y, 1, 1); } } grime(g, w, h, 8, 0.2); });
  T.bed = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [200, 200, 196], 0.05); g.fillStyle = 'rgba(120,20,20,0.5)'; g.fillRect(9, 6, 3, 2); g.fillRect(10, 8, 1, 3); });
  T.piano = make(16, 16, (g, w, h) => noiseFill(g, 0, 0, w, h, [24, 20, 20], 0.15));
  T.keys = make(52, 4, (g, w, h) => {
    g.fillStyle = '#d8d4c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#555'; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h);
    g.fillStyle = '#111'; for (let x = 0; x < w; x += 2) if ([1, 2, 4, 5, 6].includes((x / 2 | 0) % 7)) g.fillRect(x - 1, 0, 1, 2);
  });
  T.monitor = make(16, 12, (g, w, h) => { g.fillStyle = '#1a1c1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#0c1014'; g.fillRect(1, 1, w - 2, h - 3); });
  T.lab = make(16, 16, (g, w, h) => noiseFill(g, 0, 0, w, h, [30, 32, 34], 0.15));
  T.fluor = make(8, 4, (g, w, h) => { g.fillStyle = '#e8f0ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); });
  T.poster = make(24, 32, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [200, 196, 176], 0.05);
    g.fillStyle = '#9c2a2a'; g.fillRect(2, 2, w - 4, 6);
    g.fillStyle = '#555'; for (let i = 0; i < 7; i++) g.fillRect(3, 11 + i * 3, 6 + rnd() * 14 | 0, 1);
    grime(g, w, h, 10, 0.3);
  });
  T.clock = make(16, 16, (g, w, h) => {
    g.fillStyle = '#222'; g.beginPath(); g.arc(8, 8, 8, 0, 7); g.fill();
    g.fillStyle = '#dcd8c8'; g.beginPath(); g.arc(8, 8, 7, 0, 7); g.fill();
    g.fillStyle = '#111'; g.fillRect(8, 3, 1, 5); g.fillRect(8, 8, 3, 1); g.fillStyle = '#a00'; g.fillRect(7, 8, 1, 5);
  });
  T.keypad = make(8, 12, (g, w, h) => {
    g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#394f39'; g.fillRect(1, 1, 6, 2);
    g.fillStyle = '#777'; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) g.fillRect(1 + x * 2, 4 + y * 2, 1, 1);
  });
  // 괴물
  T.face = make(16, 16, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [206, 200, 190], 0.06);
    g.fillStyle = '#050505'; g.fillRect(3, 5, 3, 4); g.fillRect(10, 5, 3, 4);
    g.fillStyle = '#b80000'; g.fillRect(4, 7, 1, 1); g.fillRect(11, 7, 1, 1);
    g.fillStyle = '#1a0606'; g.fillRect(5, 11, 6, 4); g.fillStyle = '#0a0000'; g.fillRect(6, 12, 4, 3);
    g.fillStyle = 'rgba(60,40,40,0.5)'; g.fillRect(3, 9, 1, 4); g.fillRect(12, 9, 1, 5);
  });
  T.hair = make(16, 16, (g, w, h) => {
    for (let x = 0; x < w; x++) { const k = rnd() * 14; for (let y = 0; y < h; y++) { g.fillStyle = rgb(k, k * 0.9, k * 0.9); g.fillRect(x, y, 1, 1); } }
  });
  T.uniform = make(16, 16, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [28, 32, 52], 0.1);
    g.fillStyle = '#d8d8d0'; g.fillRect(6, 0, 4, 5); g.fillStyle = '#7a1a1a'; g.fillRect(7, 1, 2, 6);
    g.fillStyle = 'rgba(90,0,0,0.6)'; g.fillRect(3, 9, 3, 5); g.fillRect(4, 13, 1, 3);
  });
  T.skin = make(8, 8, (g, w, h) => noiseFill(g, 0, 0, w, h, [196, 188, 180], 0.1));
  T.skirt = make(8, 8, (g, w, h) => { noiseFill(g, 0, 0, w, h, [40, 40, 58], 0.1); g.fillStyle = '#1e1e30'; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h); });
  // 루미놀 반응 (흰색으로 그리고 재질 색으로 파랗게)
  T.foot = make(16, 32, (g) => {
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(8, 20, 4.5, 9, 0, 0, 7); g.fill();
    for (const [x, y, r] of [[4, 7, 1.6], [7, 5, 1.8], [10, 5.5, 1.6], [12.5, 7, 1.3], [14, 9.5, 1.1]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    for (let i = 0; i < 30; i++) { g.clearRect(Math.random() * 16 | 0, Math.random() * 32 | 0, 1, 1); }
  });
  T.hand = make(32, 32, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 21, 8, 8, 0, 0, 7); g.fill();
    for (const [x, a] of [[8, -0.5], [12, -0.15], [16, 0], [20, 0.15]]) { g.save(); g.translate(x + 1, 14); g.rotate(a); g.fillRect(-1.5, -11, 3.5, 12); g.restore(); }
    g.save(); g.translate(24, 20); g.rotate(0.9); g.fillRect(-1.5, -8, 3.5, 9); g.restore();
    for (let i = 0; i < 6; i++) g.fillRect(14 + (Math.random() - 0.5) * 8 | 0, 28, 1, 3 + Math.random() * 4 | 0);
  });
  T.glow = make(32, 32, (g) => {
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(200,230,255,0.6)'); gr.addColorStop(1, 'rgba(120,180,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  });
  T.faceCalm = make(16, 16, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [214, 204, 192], 0.04);
    g.fillStyle = '#2a2020'; g.fillRect(3, 7, 3, 1); g.fillRect(10, 7, 3, 1);
    g.fillStyle = '#8a5a5a'; g.fillRect(6, 12, 4, 1); g.fillRect(5, 11, 1, 1); g.fillRect(10, 11, 1, 1);
    g.fillStyle = 'rgba(200,120,120,0.35)'; g.fillRect(2, 9, 2, 2); g.fillRect(12, 9, 2, 2);
  });
  T.panel = make(16, 24, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [130, 134, 128], 0.06);
    g.fillStyle = '#2a2c2a'; g.fillRect(2, 4, 12, 14);
    g.fillStyle = '#c8c0a0'; for (let k = 0; k < 3; k++) g.fillRect(3 + k * 4, 8, 2, 5);
    g.fillStyle = '#c8b020'; g.fillRect(3, 19, 10, 3); g.fillStyle = '#111'; g.fillRect(7, 19, 2, 3);
  });
  /* ---------- 3장 폐모텔 ---------- */
  T.dress = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [200, 196, 186], 0.08); g.fillStyle = 'rgba(110,10,10,0.75)'; g.fillRect(4, 6, 5, 7); g.fillRect(6, 12, 2, 4); g.fillRect(10, 3, 2, 3); grime(g, w, h, 10, 0.3); });
  T.overall = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [62, 58, 50], 0.12); g.fillStyle = '#2a2620'; g.fillRect(3, 0, 2, 16); g.fillRect(11, 0, 2, 16); g.fillStyle = 'rgba(90,10,10,0.7)'; g.fillRect(6, 8, 4, 5); });
  T.childDress = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [196, 176, 96], 0.1); g.fillStyle = '#e8e0c8'; g.fillRect(5, 0, 6, 3); g.fillStyle = 'rgba(90,40,20,0.5)'; g.fillRect(3, 10, 4, 4); grime(g, w, h, 12, 0.35); });
  // 모텔 벽지: 아래는 갈색 나무 판넬, 위는 바랜 꽃무늬 + 곰팡이 + 벗겨짐
  T.wallpaper = make(PX, 102, (g, w, h) => {
    const lp = Math.round(0.9 * PX);
    for (let y = 0; y < h - lp; y++) for (let x = 0; x < w; x++) { const k = 0.85 + rnd() * 0.12; g.fillStyle = rgb(168 * k, 150 * k, 118 * k); g.fillRect(x, y, 1, 1); }
    for (let y = 4; y < h - lp; y += 12) for (let x = (y / 12 % 2) * 8; x < w; x += 16) { g.fillStyle = 'rgba(120,70,60,0.35)'; g.fillRect(x + 2, y, 3, 3); g.fillRect(x + 1, y + 1, 5, 1); g.fillStyle = 'rgba(70,90,60,0.3)'; g.fillRect(x + 3, y + 3, 1, 3); }
    noiseFill(g, 0, h - lp, w, lp, [92, 62, 40], 0.1); g.fillStyle = '#3e2818'; g.fillRect(0, h - lp - 2, w, 2); for (let x = 0; x < w; x += 8) g.fillRect(x, h - lp, 1, lp);
    for (let i = 0; i < 3; i++) { const x = rnd() * w | 0, y = rnd() * 50 | 0; g.fillStyle = 'rgba(40,50,30,0.35)'; g.fillRect(x, y, 4 + rnd() * 8 | 0, 3 + rnd() * 10 | 0); }
    if (rnd() < 0.8) { const x = rnd() * 20 | 0, y = 10 + rnd() * 30 | 0; g.fillStyle = '#8a8478'; g.fillRect(x, y, 6 + rnd() * 8 | 0, 4 + rnd() * 6 | 0); }
    for (let x = 0; x < w; x++) if (rnd() < 0.3) { g.fillStyle = 'rgba(60,40,20,0.2)'; g.fillRect(x, 0, 1, 10 + rnd() * 30 | 0); }
    grime(g, w, h, 30, 0.3);
  });
  T.wallBare = make(PX, 102, (g, w, h) => { noiseFill(g, 0, 0, w, h, [110, 108, 100], 0.12); grime(g, w, h, 40, 0.35); for (let x = 0; x < w; x++) if (rnd() < 0.25) { g.fillStyle = 'rgba(30,30,20,0.25)'; g.fillRect(x, rnd() * 40 | 0, 1, 20 + rnd() * 40 | 0); } });
  T.exterior = make(PX, 102, (g, w, h) => { noiseFill(g, 0, 0, w, h, [128, 122, 110], 0.1); for (let x = 0; x < w; x++) if (rnd() < 0.35) { g.fillStyle = 'rgba(30,26,20,0.3)'; g.fillRect(x, rnd() * 30 | 0, 1, 30 + rnd() * 60 | 0); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, w, 2); grime(g, w, h, 30, 0.3); });
  T.carpet = make(64, 64, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [92, 30, 32], 0.12);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(160,120,60,0.25)'; g.fillRect(x + 6, y + 2, 4, 12); g.fillRect(x + 2, y + 6, 12, 4); }
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(20,10,5,0.35)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, 0, 7); g.fill(); }
    grime(g, w, h, 40, 0.3);
  });
  T.grass = make(64, 64, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [62, 58, 42], 0.15);
    for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.6 ? 'rgba(70,90,40,0.6)' : 'rgba(40,36,26,0.6)'; g.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1 + rnd() * 3 | 0); }
  });
  T.fence = make(32, 102, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(130,134,138,0.95)';
    for (let k = -h; k < w + h; k += 8) for (let y = 14; y < h; y++) { const x1 = k + (y - 14) * 0.5, x2 = k - (y - 14) * 0.5; if (x1 >= 0 && x1 < w && (y % 1 === 0)) g.fillRect(x1 | 0, y, 1, 1); if (x2 >= 0 && x2 < w) g.fillRect(x2 | 0, y, 1, 1); }
    g.fillStyle = '#5a5e62'; g.fillRect(0, 12, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 12, 2, h - 12);
    // 윗부분 가시철사
    g.fillStyle = '#6e7276'; for (const y of [3, 8]) { g.fillRect(0, y, w, 1); for (let x = 2; x < w; x += 6) { g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); } }
    for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(120,60,30,0.6)'; g.fillRect(rnd() * w | 0, 14 + rnd() * (h - 16) | 0, 1, 2); }
  });
  T.web = make(64, 64, (g, w, h) => {
    // 모서리 거미줄: 고르지 않은 방사 실 + 처진 가로 실, 군데군데 찢어짐
    g.clearRect(0, 0, w, h); g.lineWidth = 1;
    const ts = []; for (let a = 0; a < 7; a++) ts.push((a + 0.15 + rnd() * 0.7) / 7 * Math.PI / 2);
    for (const t of ts) { g.strokeStyle = 'rgba(225,225,220,0.6)'; g.beginPath(); g.moveTo(0, 0); const L = 46 + rnd() * 20; g.quadraticCurveTo(Math.cos(t) * L * 0.5 + 2, Math.sin(t) * L * 0.5 + 3, Math.cos(t) * L, Math.sin(t) * L); g.stroke(); }
    for (let r = 5; r < 60; r += 4 + r * 0.08) for (let i = 0; i < ts.length - 1; i++) {
      if (rnd() < (r > 38 ? 0.45 : 0.15)) continue;
      const r0 = r + (rnd() - 0.5) * 3, r1 = r + (rnd() - 0.5) * 3, x0 = Math.cos(ts[i]) * r0, y0 = Math.sin(ts[i]) * r0, x1 = Math.cos(ts[i + 1]) * r1, y1 = Math.sin(ts[i + 1]) * r1;
      g.strokeStyle = `rgba(220,220,215,${0.3 + rnd() * 0.3})`; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 * 0.9, (y0 + y1) / 2 * 0.9 + 1.5, x1, y1); g.stroke();
    }
    for (let k = 0; k < 3; k++) { const x = 20 + rnd() * 30, y = 20 + rnd() * 30; g.strokeStyle = 'rgba(220,220,215,0.35)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y + 8 + rnd() * 12); g.stroke(); }
  });
  T.motelDoor = make(32, 68, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [74, 52, 36], 0.1);
    g.fillStyle = '#3a2618'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    g.fillStyle = '#2a1c10'; g.fillRect(5, 8, 22, 20); g.fillRect(5, 34, 22, 26); g.fillStyle = shade([74, 52, 36], 1.1); g.fillRect(6, 9, 20, 18); g.fillRect(6, 35, 20, 24);
    g.fillStyle = '#c8b070'; g.fillRect(24, 34, 3, 4); g.fillStyle = '#111'; g.fillRect(15, 4, 2, 2);
    grime(g, w, h, 30, 0.35);
  });
  T.sheet = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [176, 170, 156], 0.08); g.fillStyle = 'rgba(110,80,40,0.35)'; g.fillRect(3, 4, 6, 5); g.fillStyle = 'rgba(90,10,10,0.4)'; g.fillRect(10, 9, 3, 3); });
  T.tvStatic = make(32, 24, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = rnd() * 220 | 0; g.fillStyle = rgb(v, v, v); g.fillRect(x, y, 1, 1); } });
  T.rust = make(16, 16, (g, w, h) => { noiseFill(g, 0, 0, w, h, [96, 70, 50], 0.2); grime(g, w, h, 10, 0.4); });
  return T;
}

// 칠판/메모 등에 글씨 쓰는 텍스처
// ①②③④ + 숫자를 손으로 쓴 것
export function circled(g, mark, digit, x, y, s, color, o = {}) {
  const n = '①②③④'.indexOf(mark) + 1, r = s * .3; write(g, String(n), x + r * .42, y + s * .5 - r * .62, r * 1.3, { color, w: Math.max(1.3, s * .05), ...o }); chalkSeg(g, Array.from({ length: 19 }, (_, i) => { const a = -1 + i * .37; return [x + r + Math.cos(a) * r * (1 + i * .006), y + s * .5 + Math.sin(a) * r * .98]; }), 0, r * 6.6, Math.max(1.3, s * .05), color, Math.random);
  write(g, String(digit), x + s * .95, y, s, { color, w: s * .1, ...o });
}
export function textTexture(w, h, bg, draw) {
  return make(w, h, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } draw(g); });
}
export function boardWithText(lines, big) {
  seed = 777;
  return make(256, 96, (g, w, h) => {
    noiseFill(g, 0, 0, w, h, [34, 58, 44], 0.1);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(220,230,220,${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * w | 0, rnd() * h | 0, 6 + rnd() * 30 | 0, 1 + rnd() * 3 | 0); }
    lines.forEach((l, i) => write(g, l, 9, 7 + i * 17, 14, { w: 1.25, seed: 11 + i }));
    if (big) { const q = big.text.match(/^([①②③④]) (\d)$/), c = big.rgb || '214,84,70'; if (q) circled(g, q[1], q[2], big.x || 122, big.y || 34, 40, c); else write(g, big.text, big.x || 118, big.y || 34, 38, { color: c, seed: 31 }); }
    g.fillStyle = '#6b4a2a'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 4, w, 4); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
  });
}
