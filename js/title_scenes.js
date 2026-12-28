// 처음 화면 배경 세 가지: 분필 칠판(1장) / 별자리(2장) / 네온 간판(3장). 제목은 장면 안에 직접 쓴다
import * as THREE from '../lib/three.module.min.js';
import { layout, lengthOf, pointAt, chalkSeg, write, rngOf } from './science/hand.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return [c.getContext('2d'), t]; }
// 화면 비율이 달라도 제목이 다 보이게: 가로 폭 W 가 화면의 k 만큼 차지하는 세로 화각
const fovFor = (cam, W, d, k, min) => Math.max(min, 2 * Math.atan(W / k / 2 / d / cam.aspect) * 180 / Math.PI);
function lens(cam, fov, up) { cam.fov = fov; const h = 1000, w = h * cam.aspect; cam.setViewOffset(w, h, 0, h * up, w, h); }
function done(cam, list) { for (const o of list) { o.visible = false; o.userData.gone = true; } cam.clearViewOffset(); cam.fov = 72; cam.updateProjectionMatrix(); }

/* 1장: 손전등이 비추는 2학년 3반 칠판 */
export function boardScene({ scene, camera, flash, nearGlow, room, FH, ghost }) {
  const b = room.f * FH, zc = (room.z0 + room.z1) / 2, x0 = room.x0, [g, tex] = canvas(320, 94), r = rngOf(4021);
  g.fillStyle = '#22392c'; g.fillRect(0, 0, 320, 94); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(215,228,218,${.02 + r() * .05})`; g.fillRect(r() * 320 | 0, r() * 94 | 0, 8 + r() * 46 | 0, 1 + r() * 4 | 0); }
  write(g, '수능 D-68', 10, 7, 16, { seed: 11, w: 1.5, wob: .5 }); write(g, '떠든 사람 한서연', 178, 72, 16, { seed: 23, w: 1.5, wob: .5 }); tex.minFilter = THREE.LinearFilter;
  const L = layout('야간자율학습', 26, 27, 41, { seed: 40, wob: .8 }).filter(q => q.pts).map(q => ({ ...q, len: lengthOf(q.pts) })); let k = 0, d = 0;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.68, 1.29), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(x0 + .05, b + 1.55, zc); m.rotation.y = Math.PI / 2; m.userData.floor = 99; scene.add(m);
  let off = 9, seen = 0; const eye = V(x0 + 6.3, b + 1.5, zc + .25), aim = V(x0, b + 1.5, zc), dir = V(0, 0, 0);
  return {
    update(t, dt) {
      let n = dt * 150; while (k < L.length && n > .01) { const q = L[k], e = Math.min(q.len, d + n); chalkSeg(g, q.pts, d, e, 3.7, '236,238,226', r); n -= e - d; d = e; if (d >= q.len) { k++; d = 0; n -= 5; } tex.needsUpdate = true; }
      lens(camera, fovFor(camera, 4.8, 6.3, .74, 46), .17);
      camera.position.copy(eye); camera.position.x += Math.sin(t * .21) * .05; camera.position.y += Math.sin(t * .9) * .008; camera.lookAt(aim); camera.updateMatrixWorld();
      off -= dt; let I = 46 + Math.sin(t * 3.1) * 1.2; if (off < .55 && off > 0) I *= Math.random() < .5 ? .12 : .9; else if (off <= 0 && off > -.5) I = 0; else if (off <= -.5 && off > -.75) I *= Math.random() < .5 ? .3 : 1; else if (off < -3) { off = 13 + Math.random() * 12; seen++; }
      if (ghost) { const on = seen % 2 === 0 && off <= -.1 && off > -2.2; if (on && !ghost.visible) { ghost.position.set(x0 + 1.0, b, room.z0 + 1.75); ghost.rotation.y = 1.2; } ghost.visible = on; if (off <= -2.0 && off > -2.35) I *= Math.random() < .6 ? .06 : 1; }
      flash.angle = .5; flash.intensity = I; flash.position.set(eye.x + .1, b + 1.35, zc + .5); dir.set(x0, b + 1.42 + Math.sin(t * .43) * .06, zc + Math.sin(t * .31) * .16); flash.target.position.copy(dir); nearGlow.intensity = 0;
    },
    end() { done(camera, [m]); if (ghost) ghost.visible = false; flash.angle = .44; flash.intensity = 0; tex.dispose(); },
  };
}

/* 2장: 천문대 위에 별을 이어 쓴 제목. 가끔 별 하나가 떨어진다 */
export function starScene({ scene, camera, flash, nearGlow, eye, aim, at, size }) {
  const W = 420, H = 84, [g, tex] = canvas(W, H), r = rngOf(817), S = [], ln = [];
  for (const q of layout('별이 지는 학교', 16, 14, 50, { seed: 17, wob: .55 })) { if (!q.pts) continue; const len = lengthOf(q.pts), n = Math.max(1, Math.round(len / 7.5)), p = []; for (let i = 0; i <= n; i++) { const [x, y] = pointAt(q.pts, len * i / n); p.push([x, y]); S.push({ x, y, b: i === 0 || i === n ? 1 : .55 + r() * .3, ph: r() * 6.28, sp: .7 + r() * 2.2, fall: 0 }); } ln.push(p); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(at); m.lookAt(eye); m.userData.floor = 99; m.renderOrder = 5; scene.add(m);
  let next = 3, tk = 0;
  return {
    eye, aim, m,
    update(t, dt) {
      lens(camera, fovFor(camera, size, eye.distanceTo(at), .78, 52), .02); camera.position.copy(eye); camera.position.x += Math.sin(t * .12) * .12; camera.lookAt(aim); camera.updateMatrixWorld(); flash.intensity = 0; nearGlow.intensity = 0;
      next -= dt; if (next <= 0) { next = 2.5 + Math.random() * 4; const s = S[Math.random() * S.length | 0]; if (!s.fall) s.fall = .001; }
      tk -= dt; if (tk > 0) return; tk = .06; g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(130,160,235,.5)'; g.lineWidth = 1.4; for (const p of ln) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x + .5, y + .5) : g.moveTo(x + .5, y + .5)); g.stroke(); }
      for (const s of S) {
        if (s.fall) { s.fall += .06; const k = s.fall, x = s.x + k * 26, y = s.y + k * k * 60; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,236,190,${Math.max(0, (1 - i / 9) * (1 - k / 1.1))})`; g.fillRect(x - i * 1.6 | 0, y - i * 2.6 * k - i | 0, i ? 1 : 2, i ? 1 : 2); } if (k > 7) s.fall = 0; continue; }
        const a = Math.min(1, s.b * 1.25) * (.8 + .2 * Math.sin(t * s.sp + s.ph)), z = s.b === 1 ? 3 : 2; g.fillStyle = `rgba(244,240,222,${a})`; g.fillRect(Math.round(s.x - z / 2 + .5), Math.round(s.y - z / 2 + .5), z, z);
        if (s.b === 1) { g.fillStyle = `rgba(190,205,255,${a * .35})`; g.fillRect(Math.round(s.x) - 2, Math.round(s.y), 6, 1); g.fillRect(Math.round(s.x), Math.round(s.y) - 2, 1, 6); }
      }
      tex.needsUpdate = true;
    },
    end() { done(camera, [m]); tex.dispose(); },
  };
}

/* 3장: 길에서 올려다본 네온 간판. '오' 자만 접촉이 나쁘다 */
export function neonScene({ scene, camera, flash, nearGlow, eye, aim, at, size, hide = [] }) {
  const W = 264, H = 84, [g, tex] = canvas(W, H), L = layout('해오름 모텔', 15, 20, 43, { seed: 33, wob: .25, gap: .02 }).filter(q => q.pts), was = hide.map(o => o.visible);
  const grp = new THREE.Group(); grp.position.copy(at); grp.lookAt(eye.x, at.y, eye.z); grp.userData.floor = 99; scene.add(grp);
  const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * H / W, .3), new THREE.MeshLambertMaterial({ color: 0x3a2c28 })), face = new THREE.Mesh(new THREE.PlaneGeometry(size * .97, size * H / W * .92), new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.z = .16; grp.add(box, face);
  const lamp = new THREE.PointLight(0xff3a28, 0, 16, 1.2); lamp.position.z = 1.6; grp.add(lamp); scene.userData.newLights = true;
  let o = 1, ot = 2, all = 1, at2 = 6, last = '';
  const draw = () => {
    g.fillStyle = '#140907'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const tube = (pts, v, c) => { for (const [w, s] of v > .3 ? [[9, `rgba(${c},.16)`], [5.5, `rgba(${c},.4)`], [3, `rgb(${c})`], [1, 'rgb(255,226,205)']] : [[3, 'rgb(62,30,28)'], [1, 'rgb(84,46,40)']]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } };
    for (const q of L) tube(q.pts, all * (q.i === 1 ? o : 1), '255,58,40'); tube([[7, 7], [W - 7, 7], [W - 7, H - 7], [7, H - 7], [7, 7]], all, '255,150,60'); tex.needsUpdate = true;
  };
  return {
    eye, aim, grp,
    update(t, dt) {
      ot -= dt; if (ot <= 0) { o = o ? 0 : 1; ot = o ? (Math.random() < .5 ? .05 : .5 + Math.random() * 2.5) : (Math.random() < .6 ? .06 : 1 + Math.random() * 2.5); }
      at2 -= dt; if (at2 <= 0) { all = all ? 0 : 1; at2 = all ? (Math.random() < .5 ? .08 : 7 + Math.random() * 9) : .05 + Math.random() * .12; }
      const k = o + '' + all; if (k !== last) { last = k; draw(); } lamp.intensity = all * (o ? 26 : 22);
      hide.forEach(q => q.visible = false);
      lens(camera, fovFor(camera, size, eye.distanceTo(at), .6, 54), .02); camera.position.copy(eye); camera.position.y += Math.sin(t * .8) * .01; camera.position.x += Math.sin(t * .17) * .06; camera.lookAt(aim); camera.updateMatrixWorld(); flash.intensity = 0; nearGlow.intensity = 0;
    },
    end() { lamp.intensity = 0; done(camera, [grp]); hide.forEach((q, i) => q.visible = was[i]); tex.dispose(); },
  };
}

/* 4장: 승강장 전광판. 점이 하나씩 켜지면서 제목이 뜬다 */
export function ledScene({ scene, camera, flash, nearGlow, eye, at }) {
  const W = 132, H = 40, Z = 4, [g, tex] = canvas(W * Z, H * Z), src = document.createElement('canvas'); src.width = W; src.height = H; const s = src.getContext('2d', { willReadFrequently: true });
  const dots = (f) => { s.fillStyle = '#000'; s.fillRect(0, 0, W, H); f(); const d = s.getImageData(0, 0, W, H).data, o = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4] > 110) o.push([x, y]); return o; };
  const T = dots(() => { s.fillStyle = '#fff'; s.font = '24px Galmuri11, monospace'; s.textAlign = 'center'; s.fillText('막차', W / 2, 25); }), msg = '이번 열차는 마지막 열차입니다.   주무시는 분은 깨워 드리지 않습니다.   ';
  s.font = '8px Galmuri9, Galmuri11, monospace'; const mw = Math.ceil(s.measureText(msg).width), long = document.createElement('canvas'); long.width = mw * 2 + W; long.height = 10; const l = long.getContext('2d', { willReadFrequently: true }); l.fillStyle = '#fff'; l.font = '8px Galmuri9, Galmuri11, monospace'; l.fillText(msg, W, 8); l.fillText(msg, W + mw, 8); const ld = l.getImageData(0, 0, long.width, 10).data;
  const grp = new THREE.Group(), w = 2.5, h = w * H / W, box = new THREE.Mesh(new THREE.BoxGeometry(w + .14, h + .14, .16), new THREE.MeshLambertMaterial({ color: 0x1a1c1e })), face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false })); face.position.z = .085; grp.add(box, face); for (const x of [-.9, .9]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.03, .6, .03), box.material); r.position.set(x, h / 2 + .3, 0); grp.add(r); } grp.position.copy(at); grp.lookAt(eye.x, at.y, eye.z); grp.userData.floor = 99; grp.userData.dynamic = true; scene.add(grp);
  let k = 0, off = 5, tk = 0, bad = 0;
  return {
    eye, grp, update(t, dt) {
      tk -= dt; k += dt * 330; off -= dt; if (off < 0) { bad = bad ? 0 : 1; off = bad ? .07 + Math.random() * .2 : 3 + Math.random() * 6; }
      if (tk <= 0) { tk = .045; g.fillStyle = '#0b0907'; g.fillRect(0, 0, W * Z, H * Z); g.fillStyle = '#1d140b'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.fillRect(x * Z + 1, y * Z + 1, 2, 2); g.fillStyle = bad ? '#5a3510' : '#ffa534'; const n = Math.min(T.length, k | 0); for (let i = 0; i < n; i++) { const [x, y] = T[i * 7919 % T.length]; if (bad && y % 3) continue; g.fillRect(x * Z, y * Z, Z - 1, Z - 1); } const sc = (t * 16 | 0) % mw; g.fillStyle = '#d8581e'; for (let y = 0; y < 10; y++) for (let x = 0; x < W; x++) if (ld[(y * long.width + x + sc) * 4 + 3] > 110) g.fillRect(x * Z, (y + 29) * Z, Z - 1, Z - 1); tex.needsUpdate = true; }
      lens(camera, fovFor(camera, w, eye.distanceTo(at), .4, 50), .13); camera.position.copy(eye); camera.position.x += Math.sin(t * .16) * .08; camera.position.y += Math.sin(t * .8) * .008; camera.lookAt(at.x - .9, at.y - .35, at.z); camera.updateMatrixWorld(); flash.intensity = 0; nearGlow.intensity = 0;
    },
    end() { done(camera, [grp]); scene.remove(grp); tex.dispose(); },
  };
}

/* 5장: 골목 전봇대에 붙은 방 전단. 전화번호 조각이 바람에 흔들리고 가끔 하나씩 떨어진다 */
export function flyerScene({ scene, camera, flash, nearGlow }) {
  const Y = -24, G = new THREE.Group(), rnd = rngOf(515), lam = (t, o = {}) => new THREE.MeshLambertMaterial({ map: t, ...o }); G.position.set(0, Y, 0); G.userData.dynamic = true; scene.add(G);
  // 전봇대
  const [pg, pt] = canvas(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const k = 96 + rnd() * 16 - (rnd() < .02 ? 24 : 0); pg.fillStyle = `rgb(${k | 0},${k * .98 | 0},${k * .92 | 0})`; pg.fillRect(x, y, 1, 1); } for (let i = 0; i < 16; i++) { pg.fillStyle = `rgba(204,198,180,${.1 + rnd() * .3})`; pg.fillRect(20 + rnd() * 80 | 0, 40 + rnd() * 170 | 0, 4 + rnd() * 16 | 0, 3 + rnd() * 10 | 0); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.285, .285, 5, 24, 1, true), lam(pt)); pole.position.y = 1.5; G.add(pole);
  // 전단
  const W = 176, H = 214, [g, ft] = canvas(W, H); g.fillStyle = '#d9d2bb'; g.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(90,72,40,${rnd() * .1})`; g.fillRect(rnd() * W | 0, rnd() * H | 0, 1 + rnd() * 4 | 0, 1); } const ink = (s, x, y, z, w, c = '24,24,30') => write(g, s, x, y, z, { pen: 1, color: c, w, wob: .7, seed: 31 + y });
  ink('싼 방', 20, 14, 58, 7, '150,24,20'); ink('보증금 30, 월 15', 16, 92, 16, 2); ink('짐만 들고 오세요', 18, 121, 17, 1.9); ink('혼자 사는 분만', 18, 148, 17, 1.9); ink('집주인 직통', 72, 184, 14, 1.6); g.fillStyle = 'rgba(214,196,140,.75)'; g.fillRect(0, 0, 26, 10); g.fillRect(W - 26, 0, 26, 10); g.fillStyle = 'rgba(40,30,16,.14)'; g.fillRect(0, 107, W, 1);
  const A = 1.62, R0 = .305, flyer = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, .58, 24, 1, true, -A / 2, A), lam(ft)); flyer.position.y = 1.62; G.add(flyer);
  // 찢어 가는 전화번호 조각
  const tabs = [], N = 9, h = .17; for (let i = 0; i < N; i++) { if (i === 1 || i === 6 || i === 7) continue; const [c, t] = canvas(18, 40); c.fillStyle = '#d6cfb7'; c.fillRect(0, 0, 18, 40); c.fillStyle = 'rgba(60,50,36,.4)'; c.fillRect(0, 0, 1, 40); c.save(); c.translate(14, 4); c.rotate(Math.PI / 2); write(c, '싼 방', 0, 0, 10, { pen: 1, color: '24,24,30', w: 1, seed: i + 3 }); c.restore(); const a = -A / 2 + (i + .5) * A / N, p = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(R0 * A / N * .95, h), lam(t, { side: THREE.DoubleSide })); m.position.y = -h / 2; p.add(m); p.position.set(Math.sin(a) * (R0 + .002), 1.33, Math.cos(a) * (R0 + .002)); p.rotation.order = 'YXZ'; p.rotation.y = a; G.add(p); tabs.push({ p, a, ph: rnd() * 6, fall: 0, vy: 0 }); }
  // 골목 건너 달빛빌라. 창 하나만 켜져 있다
  const [bg, bt] = canvas(160, 112), win = (lit, who) => { bg.fillStyle = '#33302b'; bg.fillRect(0, 0, 160, 112); for (let y = 0; y < 112; y += 5) { bg.fillStyle = 'rgba(0,0,0,.28)'; bg.fillRect(0, y, 160, 1); for (let x = (y % 10) * 1.2; x < 160; x += 12) bg.fillRect(x, y, 1, 5); } for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const x = 12 + q * 38, y = 10 + r * 34, on = lit && r === 1 && q === 2; bg.fillStyle = '#1a1917'; bg.fillRect(x - 2, y - 2, 28, 22); bg.fillStyle = on ? '#d8a850' : '#0c0d10'; bg.fillRect(x, y, 24, 18); if (on && who) { bg.fillStyle = '#1c1410'; bg.fillRect(x + 9, y + 4, 6, 6); bg.fillRect(x + 6, y + 10, 12, 8); } bg.fillStyle = '#1a1917'; bg.fillRect(x + 11, y, 1, 18); } bt.needsUpdate = true; }; win(1, 0);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 6.3), new THREE.MeshBasicMaterial({ map: bt, fog: false, color: 0x8a8a92 })); back.position.set(-2.4, 2.3, -5.5); G.add(back);
  const eye = V(-.34, Y + 1.56, 1.62), at = V(-.2, Y + 1.46, .1); let st = 0, sT = 5, next = 7; const amb = scene.children.filter(o => o.isAmbientLight || o.isHemisphereLight), old = amb.map(l => l.intensity); amb.forEach(l => l.intensity = .3);
  return {
    eye, grp: G, update(t, dt) {
      if ((sT -= dt) < 0) { st = (st + 1) % 4; sT = [6, 5, 2.5, 5][st]; win(st < 2, st === 1); } if ((next -= dt) < 0) { next = 9 + Math.random() * 8; const L = tabs.filter(q => !q.fall); if (L.length > 3) L[Math.random() * L.length | 0].fall = .01; }
      const gust = .5 + .5 * Math.sin(t * .7) * Math.sin(t * .31 + 1); for (const q of tabs) { if (q.fall) { q.fall += dt; q.vy = Math.min(.5, q.vy + dt * .5); q.p.position.y -= q.vy * dt; q.p.position.x += Math.sin(q.fall * 4) * .25 * dt + .12 * dt; q.p.position.z += .1 * dt; q.p.rotation.x = Math.sin(q.fall * 5) * 1.1; q.p.rotation.y += dt * 1.6; if (q.fall > 4) q.p.visible = false; } else q.p.rotation.x = -(.05 + gust * (.28 + .22 * Math.sin(t * 6 + q.ph) + .1 * Math.sin(t * 13 + q.ph * 2))); }
      lens(camera, fovFor(camera, .6, 1.5, .33, 46), .12); camera.position.copy(eye); camera.position.x += Math.sin(t * .2) * .02; camera.position.y += Math.sin(t * .8) * .004; camera.lookAt(at); camera.updateMatrixWorld();
      flash.angle = .6; flash.position.set(.9, Y + 3.7, 2.1); flash.target.position.set(0, Y + 1.45, .2); flash.target.updateMatrixWorld(); flash.intensity = 30 * (Math.sin(t * 2.1) * Math.sin(t * 7.3) > .93 ? .55 : 1); nearGlow.intensity = 0;
    },
    end() { done(camera, [G]); scene.remove(G); flash.angle = .46; flash.intensity = 0; amb.forEach((l, i) => l.intensity = old[i]); for (const x of [pt, ft, bt]) x.dispose(); },
  };
}
