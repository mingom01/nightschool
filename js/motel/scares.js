// 3장 깜놀 포인트: 딸(하은)의 출몰, 엘리베이터, 프런트 벨·전화, TV, 노래방 기계, 세탁기, 자동차 경보, 욕조 속 손,
// 얼굴에 붙는 거미줄, 쥐, 저절로 닫히는 문, 빗소리·천둥, 엄마의 자장가
import * as THREE from '../../lib/three.module.min.js';
import { GF } from './config.js';
import { webs, ratRuns, props, inter } from './world.js';
import { doors, roomOf, floorOfY, FH, navWalk, cellOf, inStair, lineOfSight } from '../level.js';
import { buildMonsterModel } from '../monster.js';

let C, girl, momClone, rain, hand;
const rats = [];
const once = {};
const $ = (id) => document.getElementById(id);

export function initScares(ctx) {
  C = ctx;
  const { scene, T } = ctx;
  girl = buildMonsterModel(T, 'child'); girl.g.visible = false; scene.add(girl.g);
  momClone = buildMonsterModel(T, 'mother'); momClone.g.visible = false; scene.add(momClone.g);
  // 쥐 (몸통 + 꼬리)
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x3a3430 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.2), m); body.position.y = 0.04; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.07), m); head.position.set(0, 0.045, 0.12); g.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.22), new THREE.MeshLambertMaterial({ color: 0x6a4a40 })); tail.position.set(0, 0.03, -0.2); g.add(tail);
    g.visible = false; scene.add(g); rats.push({ g, run: null });
  }
  // 욕조 속 손
  hand = new THREE.Group(); const hm = new THREE.MeshLambertMaterial({ color: 0xc8beb4 });
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.07), hm); arm.position.y = 0.25; hand.add(arm);
  for (let k = 0; k < 4; k++) { const fgr = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.015), hm); fgr.position.set(-0.025 + k * 0.017, 0.55, 0); hand.add(fgr); }
  hand.visible = false; scene.add(hand);
}

/* ---------- 얼굴에 걸린 거미줄: 방사형 실 + 처진 나선, 한 가닥씩 떨어져 나감 ---------- */
let webCv = null, web = null;
function webFace() {
  if (!webCv) { webCv = document.createElement('canvas'); webCv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;image-rendering:pixelated'; document.body.appendChild(webCv); }
  const W = webCv.width = Math.ceil(innerWidth / 2), H = webCv.height = Math.ceil(innerHeight / 2), rn = (a, b) => a + Math.random() * (b - a);
  // 얼굴에 들러붙은 거미줄: 찢어지고 구겨진 그물 + 얼굴 가로지르는 끈적한 가닥 (가까워서 흐릿함)
  const cx = W * rn(0.2, 0.8), cy = H * rn(0.15, 0.6), R = Math.hypot(W, H) * 0.6;
  const n = 8 + (Math.random() * 4 | 0), ang = [], strands = [];
  for (let i = 0; i < n; i++) ang.push((i + rn(-0.3, 0.3)) / n * Math.PI * 2);
  const life = () => rn(1.4, 4.6);
  const wob = (x, y, k) => [x + rn(-k, k), y + rn(-k, k)];
  for (const a of ang) {
    const r = R * rn(0.45, 1.1), [ex, ey] = wob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 18), [mx, my] = wob(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5 + 10, 16);
    strands.push({ p: [cx + rn(-4, 4), cy + rn(-4, 4), mx, my, ex, ey], w: rn(0.7, 1.3), a: rn(0.35, 0.6), end: life() + 0.8 });
  }
  for (let r = 8; r < R * 0.8; r += 7 + r * rn(0.12, 0.25)) for (let i = 0; i < n; i++) {
    if (Math.random() < 0.45) continue;     // 찢어진 칸
    const a0 = ang[i], a1 = ang[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0), r0 = r * rn(0.85, 1.15), r1 = r * rn(0.85, 1.15);
    const x0 = cx + Math.cos(a0) * r0, y0 = cy + Math.sin(a0) * r0, x1 = cx + Math.cos(a1) * r1, y1 = cy + Math.sin(a1) * r1;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, sag = rn(0.1, 0.35);
    strands.push({ p: [x0, y0, mx + (cx - mx) * sag + rn(-5, 5), my + (cy - my) * sag + r * 0.06 + rn(0, 6), x1, y1], w: rn(0.5, 0.9), a: rn(0.25, 0.5), end: life() });
  }
  // 화면을 가로지르는 끈적한 긴 가닥 (눈앞이라 두껍고 흐림)
  for (let k = 0; k < 9; k++) {
    const x0 = rn(-0.1, 0.5) * W, y0 = rn(-0.1, 1.1) * H, x1 = x0 + rn(0.4, 1.0) * W, y1 = y0 + rn(-0.5, 0.5) * H;
    strands.push({ p: [x0, y0, (x0 + x1) / 2 + rn(-40, 40), (y0 + y1) / 2 + rn(10, 50), x1, y1], w: rn(1.2, 2.6), a: rn(0.15, 0.3), end: life() + 0.6, near: true });
  }
  // 끊어져 늘어진 가닥
  for (let k = 0; k < 8; k++) { const x = Math.random() * W, y = Math.random() * H * 0.5, l = rn(20, 90); strands.push({ p: [x, y, x + rn(-14, 14), y + l * 0.6, x + rn(-24, 24), y + l], w: rn(0.6, 1.1), a: rn(0.3, 0.5), end: life() + 1 }); }
  const dew = []; for (let k = 0; k < 30; k++) { const s = strands[Math.random() * strands.length | 0]; const t = Math.random(); const P = s.p; dew.push({ x: (1 - t) * (1 - t) * P[0] + 2 * (1 - t) * t * P[2] + t * t * P[4], y: (1 - t) * (1 - t) * P[1] + 2 * (1 - t) * t * P[3] + t * t * P[5], s, r: rn(0.5, 1.2) }); }
  const spider = Math.random() < 0.55 ? { a: Math.random() * Math.PI * 2, t0: 0.6 } : null;
  web = { t: 0, strands, dew, cx, cy, spider, W, H };
}
function webDraw(dt) {
  if (!web) return;
  const w = web, g = webCv.getContext('2d'); w.t += dt;
  g.clearRect(0, 0, w.W, w.H);
  const slap = Math.max(0, 1 - w.t / 0.18), sc = 1 + slap * 0.35, sw = Math.sin(w.t * 1.7) * 2;
  g.save(); g.translate(w.cx, w.cy); g.scale(sc, sc); g.translate(-w.cx + sw, -w.cy + Math.sin(w.t * 1.3) * 1.5);
  g.lineCap = 'round'; let alive = 0;
  const film = Math.max(0, 1 - w.t / 3.5); if (film > 0) { const gr = g.createRadialGradient(w.cx, w.cy, 0, w.cx, w.cy, w.W * 0.5); gr.addColorStop(0, `rgba(220,222,228,${0.1 * film})`); gr.addColorStop(1, 'rgba(220,222,228,0)'); g.fillStyle = gr; g.fillRect(0, 0, w.W, w.H); }
  for (const s of w.strands) {
    const k = Math.min(1, (s.end - w.t) / 0.7); if (k <= 0) continue; alive++;
    const droop = w.t > s.end - 0.7 ? (1 - k) * 14 : 0;   // 떨어질 때 아래로 처짐
    g.beginPath(); g.moveTo(s.p[0], s.p[1]); g.quadraticCurveTo(s.p[2], s.p[3] + droop, s.p[4], s.p[5] + droop * 0.5);
    g.strokeStyle = `rgba(210,214,222,${s.a * k * 0.22})`; g.lineWidth = s.w * (s.near ? 4 : 3); g.stroke();   // 번짐
    g.strokeStyle = `rgba(232,234,240,${s.a * k * (s.near ? 0.6 : 1)})`; g.lineWidth = s.w; g.stroke();
  }
  for (const d of w.dew) { const k = Math.min(1, (d.s.end - w.t) / 0.7); if (k <= 0) continue; g.fillStyle = `rgba(240,242,248,${0.7 * k})`; g.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); }
  g.restore();
  // 얼굴 위를 기어가는 거미
  const sp = w.spider;
  if (sp && w.t > sp.t0 && w.t < sp.t0 + 2.6) {
    const u = (w.t - sp.t0) / 2.6, x = w.cx + Math.cos(sp.a) * u * w.W * 0.55, y = w.cy + Math.sin(sp.a) * u * w.H * 0.55, leg = Math.sin(w.t * 30) * 1.5;
    g.save(); g.translate(x, y); g.rotate(sp.a + Math.PI / 2); g.strokeStyle = '#120e0c'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, -1 + i * 1.4); g.lineTo(sd * 4, -3 + i * 2 + (i % 2 ? leg : -leg)); g.lineTo(sd * 6, -1 + i * 2.6); g.stroke(); }
    g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(0, 0, 2, 2.6, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 3.6, 2.8, 3.4, 0, 0, 7); g.fill();
    g.restore();
  }
  if (!alive) { web = null; g.clearRect(0, 0, w.W, w.H); }
}

/* ---------- 2층 숨바꼭질 ---------- */
export const testWeb = () => webFace();
export function girlSeek(spot) {
  if (!spot) { if (girlState && girlState.mode === 'seek') { girl.g.visible = false; girlState = null; } return; }
  girl.g.visible = true; girl.g.position.set(spot.x, spot.f * FH, spot.z);
  girl.faceMat.map = C.T.face; girl.faceMat.needsUpdate = true;
  for (const s of girl.strands) s.visible = true;
  girl.legL.rotation.x = girl.legR.rotation.x = 0;
  girlState = { mode: 'seek', t: 0 };
}

/* ---------- 딸 하은 ---------- */
export function girlHead() { return girl.g.visible ? girl.g.position.clone().add(new THREE.Vector3(0, 1.35, 0)) : null; }
export function girlAppear(spot, on) {
  girl.g.visible = on; girlState = on ? { mode: 'scene', t: 0 } : null;
  if (on) {
    girl.g.position.set(spot.x, spot.f * FH + 0.45, spot.z); girl.g.rotation.y = 0;
    girl.faceMat.map = C.T.faceCalm; girl.faceMat.needsUpdate = true;
    for (const s of girl.strands) s.visible = false;
    girl.legL.rotation.x = girl.legR.rotation.x = -1.4;
  } else {
    girl.faceMat.map = C.T.face; girl.faceMat.needsUpdate = true;
    for (const s of girl.strands) s.visible = true;
    girl.legL.rotation.x = girl.legR.rotation.x = 0;
  }
}
let girlState = null, girlT = 45;
function girlUpdate(dt) {
  const { P, G, snd } = C, f = G.flags;
  if (girlState && girlState.mode === 'seek') {
    girlState.t += dt; girl.g.rotation.y = Math.atan2(P.pos.x - girl.g.position.x, P.pos.z - girl.g.position.z); girl.neck.rotation.z = Math.sin(girlState.t * 2) * 0.35;
    return;
  }
  if (girlState && girlState.mode === 'scene') {
    // 504호: 곰인형을 안고 앉아 플레이어를 바라봄
    girl.g.rotation.y = Math.atan2(P.pos.x - girl.g.position.x, P.pos.z - girl.g.position.z);
    return;
  }
  if (!['search', 'together', 'finale'].includes(f.phase)) return;
  if (!girlState) {
    girlT -= dt;
    if (girlT > 0 || G.state !== 'play' || P.hidden) return;
    girlT = 40 + Math.random() * 35;
    // 앞쪽 10~15m 지점 (같은 층, 걸어갈 수 있는 곳)에 나타남
    const pf = floorOfY(P.pos.y + 0.2);
    for (let k = 0; k < 12; k++) {
      const d = 9 + Math.random() * 6, a = (Math.random() - 0.5) * 0.5;
      const dx = P.lookDir.x * Math.cos(a) - P.lookDir.z * Math.sin(a), dz = P.lookDir.z * Math.cos(a) + P.lookDir.x * Math.sin(a);
      const x = P.pos.x + dx * d, z = P.pos.z + dz * d;
      if (!navWalk(pf, cellOf(x), cellOf(z)) || inStair(x, z)) continue;
      if (!lineOfSight({ x: P.pos.x, y: P.pos.y + 1.5, z: P.pos.z }, { x, y: pf * FH + 1, z })) continue;
      girl.g.position.set(x, pf * FH, z); girl.g.rotation.y = Math.atan2(P.pos.x - x, P.pos.z - z); girl.g.visible = true;
      girlState = { mode: 'watch', t: 0, seen: 0 };
      setTimeout(() => snd.voice(0.7, 2.0, 0.22), 300);
      return;
    }
    return;
  }
  // 바라보고 서 있다가, 오래 보면 웃으며 엄마를 부르고 사라짐
  const s = girlState, gp = girl.g.position;
  s.t += dt;
  const head = { x: gp.x, y: gp.y + 1.2, z: gp.z }, d = Math.hypot(P.pos.x - gp.x, P.pos.z - gp.z);
  if (P.lookingAt(head, 0.35)) s.seen += dt;
  girl.g.rotation.y = Math.atan2(P.pos.x - gp.x, P.pos.z - gp.z);
  girl.neck.rotation.z = Math.sin(s.t * 3) * 0.3;
  if (d < 5 || s.seen > 2.2 || s.t > 9) {
    girl.g.visible = false; girlState = null; C.lightsFlicker(0.6);
    if (s.seen > 2.2) {
      snd.voice(1.1, 2.2, 0.35); C.sub('"엄마아... 여기 있어..."', 2.5);
      C.noise({ x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }, 45);
      const mom = C.monsters[0]; if (mom.state !== 'dormant' && mom.state !== 'chase') mom.goTo({ x: P.pos.x, y: P.pos.y, z: P.pos.z }, 'investigate', 2.6);
    } else snd.whisper({ x: P.pos.x - P.lookDir.x, y: P.pos.y + 1.4, z: P.pos.z - P.lookDir.z });
  }
}

/* ---------- 504호에 들어감 ---------- */
export function at504() {
  const { snd, sub, P } = C;
  setTimeout(() => { snd.whisper({ x: P.pos.x - P.lookDir.x, y: P.pos.y + 1.4, z: P.pos.z - P.lookDir.z }); }, 900);
  setTimeout(() => sub('(아이 목소리) "초가 없어. 엄마가 식당 아줌마한테 받아 온댔는데..."', 4), 1300);
}
/* ---------- 5층 노래방 기계 (스토리가 켬) ---------- */
export function karaoke(dur = 6, loud = 0.35) {
  const { snd } = C, k = props.karaoke;
  karaT = dur; k.mesh.visible = true; k.mesh.userData.gone = false;
  // 생일 축하 노래 첫 소절
  [67, 67, 69, 67, 72, 71, 67, 67, 69, 67, 74, 72].forEach((n, i) => setTimeout(() => snd.piano(k, n, loud), 200 + i * 380));
  setTimeout(() => snd.voice(2.2, 1.7, loud * 0.6), 900);
}
/* ---------- 504호: 아이는 케이크에 불이 켜지면 나타남 ---------- */
export function girlOn504() { const gs = props.girlSpot; girlAppear(gs, true); C.snd.voice(0.9, 2.0, 0.2); }
/* ---------- 프런트 전화 ---------- */
let phoneT = 0;
export function answerPhone() {
  const { snd, sub } = C; phoneT = 0;
  setTimeout(() => { snd.voice(1.0, 2.1, 0.25); sub('(수화기 너머) "오빠, 숨바꼭질 하자. 엄마가 술래야."', 3.5); }, 600);
  setTimeout(() => { snd.beep(440, 1.2, 0.05); sub('뚜. 뚜.', 1.5); }, 4400);
}

/* ---------- 빗소리 ---------- */
function rainInit() {
  const s = C.snd; if (!s.ctx || rain) return;
  const src = s.src(s.white, true), bp = s.filt('bandpass', 2200, 0.4), lp = s.filt('lowpass', 5000, 0.5), g = s.gain(0, s.master);
  src.connect(bp); bp.connect(lp); lp.connect(g); src.start();
  rain = g;
}

/* ======================= 매 프레임 ======================= */
let slamT = 50, boltT = 60, hummT = 6, tvOn = null, karaT = -1, washT = -1, alarmT = -1, handT = -1;
export function update(dt) {
  const { G, P, snd, sub } = C, f = G.flags;
  rainInit(); webDraw(dt);
  const inside = !(P.pos.x < 11 || P.pos.x > 65 || P.pos.z < 11 || P.pos.z > 35), pf = floorOfY(P.pos.y + 0.2);
  if (rain) rain.gain.setTargetAtTime(inside ? (pf >= GF ? 0.05 : 0.015) : 0.22, snd.t, 0.5);
  girlUpdate(dt);
  if (G.state !== 'play') return;
  const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2), rn = r ? r.name : '';
  const creepy = !['intro', 'withFriend'].includes(f.phase);

  // --- 거미줄: 문에 걸린 거미줄을 지나가면 얼굴에 붙음 ---
  for (const w of webs) {
    if (!w.door || w.torn || w.f !== pf) continue;
    if (Math.hypot(P.pos.x - w.pos.x, P.pos.z - w.pos.z) < 0.55) {
      w.torn = true; w.mesh.visible = false; w.mesh.userData.gone = true;
      snd.paper(); webFace(); C.G.shake = Math.max(C.G.shake || 0, 0.12);
      if (!once.webSub) { once.webSub = 1; sub('윽, 거미줄이 얼굴에... 퉤, 퉤.', 2.4); }
    }
  }
  // --- 쥐 ---
  for (const run of ratRuns) {
    if (run.f !== pf || (run.cool || 0) > G.time) continue;
    if (Math.hypot(P.pos.x - run.a.x, P.pos.z - run.a.z) < 5 && Math.random() < dt * 0.8) {
      const rt = rats.find(r => !r.run); if (!rt) break;
      run.cool = G.time + 70; rt.run = { run, t: 0 }; rt.g.visible = true; rt.g.position.set(run.a.x, run.f * FH, run.a.z);
      rt.g.rotation.y = Math.atan2(run.b.x - run.a.x, run.b.z - run.a.z);
      for (let k = 0; k < 4; k++) setTimeout(() => snd.beep(3200 + Math.random() * 1200, 0.03, 0.04), k * 110);
      snd.step(0.15);
    }
  }
  for (const rt of rats) if (rt.run) {
    const { run } = rt.run, d = Math.hypot(run.b.x - run.a.x, run.b.z - run.a.z);
    rt.run.t += dt * 4.5 / d;
    const t = Math.min(1, rt.run.t); rt.g.position.set(run.a.x + (run.b.x - run.a.x) * t, run.f * FH, run.a.z + (run.b.z - run.a.z) * t);
    rt.g.position.y += Math.abs(Math.sin(rt.run.t * 60)) * 0.02;
    if (t >= 1) { rt.g.visible = false; rt.run = null; }
  }
  if (!creepy) return;

  // --- 엄마가 가까우면 자장가 흥얼거림 ---
  const mom = C.monsters[0];
  hummT -= dt;
  if (hummT <= 0 && mom.state !== 'dormant' && mom.state !== 'chase' && mom.dist(P.pos) < 16) { hummT = 7 + Math.random() * 5; snd.voice(2.2, 0.85, 0.12); }

  // --- 엘리베이터 문이 열리고 엄마가 서 있음 (2~4층, 한 번) ---
  if (!once.elev && pf >= GF + 1 && pf <= GF + 3 && !(f.phase === 'together' && pf === GF + 3) && Math.hypot(P.pos.x - 20, P.pos.z - 24) < 6 && P.lookDir.z > 0.2) {
    once.elev = 1;
    const d = props.elevDoors.find(d => d.f === pf);
    momClone.g.visible = true; momClone.g.position.set(20, pf * FH, 26.8); momClone.g.rotation.y = Math.PI;
    snd.beep(1320, 0.25, 0.08); setTimeout(() => snd.beep(990, 0.4, 0.08), 260);
    d.target = 1; snd.door({ x: 20, y: pf * FH + 1, z: 25.25 }, true);
    setTimeout(() => { snd.jolt(1); }, 700);
    setTimeout(() => { d.target = 0; snd.door({ x: 20, y: pf * FH + 1, z: 25.25 }, false); }, 2600);
    setTimeout(() => { momClone.g.visible = false; }, 3400);
  }
  // --- 프런트: 벨이 저절로, 전화가 울림 ---
  if (pf === GF && rn === '로비') {
    if (!once.bell && f.phase === 'search') { once.bell = 1; snd.beep(2100, 0.6, 0.1); setTimeout(() => snd.beep(2100, 0.6, 0.1), 900); sub('딩. 아무도 없는 프런트에서 벨이 울렸다.', 3); }
    if (!once.phone && f.phase === 'search' && once.bell && G.time > 0) {
      once.phone = 1; phoneT = 12; snd.phone(props.phone); setTimeout(() => { if (phoneT > 0) snd.phone(props.phone); }, 6000);
      const ph = inter.find(o => o.kind === 'phone'); ph.active = true;
    }
  }
  if (phoneT > 0) {
    phoneT -= dt;
    if (phoneT <= 0) { const ph = inter.find(o => o.kind === 'phone'); if (ph) ph.active = false; }
  }
  // --- 객실 TV 가 지직거리며 켜짐 ---
  for (const tv of props.tvs || []) if (!tv.done && tv.room === r) {
    tv.done = true; tvOn = { tv, t: 5 }; tv.mesh.visible = true; tv.mesh.userData.gone = false;
    snd.click(); sub('TV가 혼자 켜졌다. 지지직...', 2.5);
  }
  if (tvOn) { tvOn.t -= dt; tvOn.tv.mesh.material.map.offset.set(Math.random(), Math.random()); if (Math.random() < dt * 6) snd.spray(); if (tvOn.t <= 0) { tvOn.tv.mesh.visible = false; tvOn.tv.mesh.userData.gone = true; snd.click(); tvOn = null; } }
  // --- 5층 라운지 노래방 기계 ---
  if (karaT > 0) { karaT -= dt; if (karaT <= 0) { props.karaoke.mesh.visible = false; props.karaoke.mesh.userData.gone = true; } }
  // --- 지하 1층 세탁기 ---
  if (rn === '세탁실' && !once.wash) { once.wash = 1; washT = 5; sub('쿵, 쿵. 세탁기 하나가 돌아가기 시작했다.', 3); }
  if (washT > 0) { washT -= dt; if (Math.random() < dt * 4) snd.thud(props.washer, 0.6); }
  // --- 지하 주차장 자동차 경보 ---
  if (rn === '지하 주차장' && !once.alarm && Math.hypot(P.pos.x - props.car.x, P.pos.z - props.car.z) < 6) { once.alarm = 1; alarmT = 4; C.G.shake = 0.3; }
  if (alarmT > 0) { const prev = alarmT; alarmT -= dt; if (Math.floor(prev * 3) !== Math.floor(alarmT * 3)) snd.beep(Math.floor(alarmT * 3) % 2 ? 880 : 660, 0.25, 0.12); }
  // --- 욕조 속 손 ---
  if (!once.hand && r && r.name.endsWith('욕실')) {
    const tub = (props.tubs || []).find(t => rn.startsWith(t.room.name));
    if (tub) { once.hand = 1; handT = 2.2; hand.visible = true; hand.userData.by = tub.f * FH; hand.position.set(tub.x + 0.3, tub.f * FH - 0.1, tub.z); snd.spray(); setTimeout(() => snd.jolt(0.8), 400); }
  }
  if (handT > 0) { handT -= dt; const k = handT > 1.2 ? Math.min(1, (2.2 - handT) * 2) : Math.max(0, handT / 1.2); hand.position.y = hand.userData.by - 0.15 + k * 0.5; if (handT <= 0) hand.visible = false; }
  // --- 안 보이는 곳의 문이 쾅 ---
  slamT -= dt;
  if (slamT <= 0) {
    slamT = 40 + Math.random() * 40;
    const cand = doors.filter(d => d.f === pf && !d.locked && d.open > 0.9 && !d.slideParts && !d.roll).map(d => ({ d, c: new THREE.Vector3((d.x0 + d.x1) / 2, d.f * FH + 1.2, (d.z0 + d.z1) / 2) }))
      .filter(o => { const dist = o.c.distanceTo(P.pos); return dist > 5 && dist < 15 && !P.lookingAt(o.c, 0.7); });
    const pick = cand[Math.random() * cand.length | 0];
    if (pick) { pick.d.target = 0; snd.slam(pick.c); C.G.shake = 0.15; }
  }
  // --- 천둥 (창문이 번쩍) ---
  boltT -= dt;
  if (boltT <= 0) {
    boltT = 45 + Math.random() * 50;
    const wm = C.mats.window, e0 = wm.emissive.clone(), i0 = wm.emissiveIntensity;
    const on = (k) => { wm.emissive.setRGB(0.75, 0.82, 1); wm.emissiveIntensity = k; }, off = () => { wm.emissive.copy(e0); wm.emissiveIntensity = i0; };
    on(2); G.white = inside ? 0.08 : 0.35; setTimeout(off, 90); setTimeout(() => on(1.4), 200); setTimeout(off, 330);
    snd.thunder(0.8 + Math.random());
  }
}
