// 3장 해오름 모텔 — 진행
// 인트로(철문 쾅) → 도윤이와 1층 → 헤어짐 → 혼자 찾기(노숙자, 캠코더, 지하) → 지하 2층에서 구출 → 곰인형·사장실·504호 → 마스터키 → 마당 탈출(개구멍)
import { stamp, markDone } from '../chapters.js';
import * as THREE from '../../lib/three.module.min.js';
import { GF, FLOOR_NAMES } from './config.js';
import { inter, props, holes, start, cam504Canvas } from './world.js';
import { doors, roomOf, floorOfY, FH, rooms, randomNavPoint, findPath, navWalk, cellOf, inStair, groundAt, lineOfSight } from '../level.js';
import * as scares from './scares.js';
import { journalKey } from '../why.js';

let C;
const F = () => C.G.flags;
const SAVE_KEY = 'nightschool_ch3b';
const $ = (id) => document.getElementById(id);

/* ======================= 비밀번호 =======================
   새로 시작할 때마다 바뀜. 사장실 = 청소 이씨가 린넨 장부 수건 칸(2~5층)에 몰래 적어 둔 네 자리,
   금고 = 504호에 처음 들어온 날(명부·일기 날짜), 개구멍 = 흉가 체험 방명록에 적힌 자리 */
export const codes = { boss: '', safe: '', tw: [], tb: [], mon: 11, day: 3, hole: 0 };
const HOLE_AT = ['건물 뒤쪽 담, 건물을 마주 보고 오른편', '건물 뒤쪽 담, 건물을 마주 보고 왼편', '건물을 마주 보고 오른쪽 옆 담', '건물을 마주 보고 왼쪽 옆 담', '정문 옆, 버려진 차를 지나서 나오는 담'];
const noteOf = (label) => inter.find(o => o.kind === 'note' && o.label === label);
function setCodes(k) {
  Object.assign(codes, newCodes(), k || { mon: 11, day: 3 }); const { tw, tb, mon, day } = codes, d2 = (n) => String(n).padStart(2, '0');
  codes.boss = tw.join(''); codes.safe = d2(mon) + d2(day);
  const put = (o, key, fn) => { o.data0 = o.data0 || { ...o.data }; o.data[key] = fn(o.data0[key]); };
  const td = (c, h) => `<td style="border:1px solid #8a806a;padding:1px 14px;${h ? 'font-size:11px' : ''}">${c}</td>`;
  put(noteOf('린넨 장부'), 'text', () => '<b>2009년 12월 넷째 주</b>  (담당: 청소 이씨)\n<table style="margin:8px auto;border-collapse:collapse;text-align:center"><tr>' + ['', '시트', '수건', '베갯잇'].map(c => td(c, 1)).join('') + '</tr>' + tw.map((n, i) => '<tr>' + [`${i + 2}층`, tb[i][0], n, tb[i][1]].map(c => td(c)).join('') + '</tr>').join('') + '</table>시트와 베갯잇은 연필로, 수건 칸만 볼펜으로 꾹꾹 눌러 썼다.');
  put(noteOf('방명록'), 'text', (s) => s.replace('HOLE', HOLE_AT[codes.hole]));
  put(noteOf('투숙객 명부'), 'text', (s) => s.replace('11/03  504호', codes.safe.slice(0, 2) + '/' + codes.safe.slice(2) + '  504호'));
  const dy = inter.find(o => o.kind === 'note' && o.data.diary === 0); for (const key of ['title', 'text']) put(dy, key, (s) => s.replace('2009. 11. 3.', `2009. ${mon}. ${day}.`));
}
function newCodes() {
  const n = Math.floor(Math.random() * 39), late = n > 21;   // 10월 10일 ~ 11월 17일
  const r9 = () => 1 + Math.floor(Math.random() * 9), tw = [...'123456789'].map(Number).sort(() => Math.random() - 0.5).slice(0, 4);
  return { tw, tb: tw.map(() => [r9() + 2, r9() + 2]), hole: Math.floor(Math.random() * HOLE_AT.length), mon: late ? 11 : 10, day: late ? n - 21 : n + 10 };
}

/* ======================= 저장 ======================= */
export function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function save() {
  const { G, P } = C;
  if (['intro', 'ending'].includes(F().phase)) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ flags: G.flags, battery: P.battery, playT: G.playT, ...stamp(objective()) })); } catch (e) { }
}

/* ======================= 친구 도윤 ======================= */
const friend = { state: 'hidden', pos: new THREE.Vector3(), yaw: 0, path: null, pi: 0, repath: 0, walkPh: 0, chatT: 30, speed: 0 };
function buildPerson(kind) {
  const g = new THREE.Group(), L = (c, map) => new THREE.MeshLambertMaterial(map ? { map } : { color: c });
  const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
  c.fillStyle = kind === 'homeless' ? '#a88a70' : '#d9b89a'; c.fillRect(0, 0, 16, 16);
  c.fillStyle = '#1a1412'; c.fillRect(0, 0, 16, kind === 'homeless' ? 3 : 4); c.fillStyle = '#101010'; c.fillRect(4, 7, 2, 2); c.fillRect(10, 7, 2, 2);
  c.fillStyle = '#7a5a4a'; c.fillRect(6, 11, 4, 1);
  if (kind === 'homeless') { c.fillStyle = '#4a3a30'; c.fillRect(3, 11, 10, 5); c.fillStyle = '#2a2020'; c.fillRect(6, 12, 4, 1); }
  const ft = new THREE.CanvasTexture(cv); ft.magFilter = THREE.NearestFilter; ft.colorSpace = THREE.SRGBColorSpace;
  const top = kind === 'homeless' ? L(0x4a3a28) : L(0x6a6c70), legs = kind === 'homeless' ? L(0x2a2a24) : L(0x2a3450), skin = L(kind === 'homeless' ? 0xa88a70 : 0xd9b89a), hair = L(kind === 'homeless' ? 0x2a2420 : 0x1a1412);
  const box = (m, w, h, d, x, y, z, p = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; p.add(b); return b; };
  const piv = (x, y, z, p = g) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const P = { g };
  P.legL = piv(-0.1, 0.9, 0); box(legs, 0.14, 0.9, 0.14, 0, -0.45, 0, P.legL);
  P.legR = piv(0.1, 0.9, 0); box(legs, 0.14, 0.9, 0.14, 0, -0.45, 0, P.legR);
  P.body = piv(0, 0.9, 0); box(top, 0.42, 0.62, 0.24, 0, 0.31, 0, P.body);
  P.armL = piv(-0.27, 0.58, 0, P.body); box(top, 0.11, 0.6, 0.11, 0, -0.28, 0, P.armL);
  P.armR = piv(0.27, 0.58, 0, P.body); box(top, 0.11, 0.6, 0.11, 0, -0.28, 0, P.armR);
  P.head = piv(0, 0.68, 0, P.body);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.22), [skin, skin, hair, skin, L(0, ft), hair]); hd.position.y = 0.13; P.head.add(hd);
  if (kind === 'friend') { box(top, 0.26, 0.12, 0.26, 0, 0.21, -0.03, P.head); const cam = box(L(0x1a1a1c), 0.09, 0.08, 0.16, 0, -0.62, 0.06, P.armR); const led = box(new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0.02, 0.02, 0.02, 0.03, -0.57, 0.14, P.armR); P.led = led; }
  if (kind === 'homeless') box(L(0x5a2020), 0.24, 0.1, 0.24, 0, 0.27, 0, P.head);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return P;
}
function animPerson(Pm, dt, moving, speed) {
  Pm.ph = (Pm.ph || 0) + dt * (moving ? 3 + speed * 1.8 : 0);
  const a = moving ? Math.min(0.75, 0.3 + speed * 0.12) : 0;
  Pm.legL.rotation.x = Math.sin(Pm.ph) * a; Pm.legR.rotation.x = -Math.sin(Pm.ph) * a;
  Pm.armL.rotation.x = -Math.sin(Pm.ph) * a * 0.7; Pm.armR.rotation.x = Math.sin(Pm.ph) * a * 0.7 - (Pm.holdCam ? 0.8 : 0);
}
let FR = null, HL = null;   // 친구 / 노숙자 모델
const bubble = { el: null, t: 0, who: null };
function say(text, dur = 3.2, who = 'friend') {
  bubble.t = dur; bubble.who = who; bubble.text = text;
  bubble.el.textContent = text; bubble.el.dataset.name = who === 'friend' ? '도윤' : who === 'homeless' ? '박씨' : who === 'girl' ? '하은' : '';
}
function bubbleUpdate(dt) {
  const el = bubble.el;
  if (bubble.t <= 0) { el.style.opacity = 0; return; }
  bubble.t -= dt;
  let src = null;
  if (bubble.who === 'friend' && friend.state !== 'hidden') src = friend.pos.clone().add(new THREE.Vector3(0, friend.sit ? 1.45 : 2.1, 0));
  if (bubble.who === 'homeless' && HL && HL.g.visible) src = HL.g.position.clone().add(new THREE.Vector3(0, 2.0, 0));
  if (bubble.who === 'girl') src = scares.girlHead();
  let shown = false;
  if (src) {
    const v = src.clone().project(C.camera);
    if (v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && C.camera.position.distanceTo(src) < 16) {
      el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; el.classList.remove('sub'); shown = true;
    }
  }
  if (!shown) { el.classList.add('sub'); el.style.left = '50%'; el.style.top = (innerHeight - 175) + 'px'; }
  el.style.opacity = bubble.t > 0.3 ? 1 : bubble.t / 0.3;
}
function friendPlace(x, y, z, yaw = 0) { friend.pos.set(x, y, z); friend.yaw = yaw; friend.path = null; FR.g.position.copy(friend.pos); FR.g.rotation.y = yaw; }
function friendShow(on) { FR.g.visible = on; if (!on) friend.state = 'hidden'; }
function friendSit(on) {
  friend.sit = on;
  if (on) { FR.legL.rotation.x = FR.legR.rotation.x = -1.45; FR.body.position.y = 0.48; FR.legL.position.y = FR.legR.position.y = 0.48; FR.armL.rotation.set(0.5, 0, 0.3); FR.armR.rotation.set(0.5, 0, -0.3); }
  else { FR.body.position.y = 0.9; FR.legL.position.y = FR.legR.position.y = 0.9; FR.armL.rotation.set(0, 0, 0); FR.armR.rotation.set(0, 0, 0); }
}
function friendGoto(target, speed, done) { friend.state = 'goto'; friend.target = target; friend.speed = speed; friend.done = done; friend.path = findPath(friend.pos, target); friend.pi = 1; }
function friendUpdate(dt) {
  if (!FR || friend.state === 'hidden' || friend.state === 'tied') { if (FR && friend.state === 'tied') FR.g.position.copy(friend.pos); return; }
  const P = C.P;
  let moving = false, spd = 0;
  if (friend.state === 'follow') {
    const d = friend.pos.distanceTo(P.pos);
    // 너무 멀거나 다른 층이면 플레이어 뒤로 순간이동 (안 보일 때만)
    if ((d > 22 || Math.abs(friend.pos.y - P.pos.y) > 2.5) && !P.lookingAt(friend.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0.9)) {
      const bx = P.pos.x - P.lookDir.x * 2.2, bz = P.pos.z - P.lookDir.z * 2.2, pf = floorOfY(P.pos.y + 0.2);
      if (navWalk(pf, cellOf(bx), cellOf(bz)) && !inStair(bx, bz)) friendPlace(bx, pf * FH, bz, P.yaw);
    }
    friend.repath -= dt;
    if (d > 2.4) {
      if (friend.repath <= 0) { friend.path = findPath(friend.pos, P.pos); friend.pi = 1; friend.repath = 0.6; }
      spd = Math.min(4.6, 1.6 + (d - 2.4) * 1.2);
    } else friend.path = null;
  } else if (friend.state === 'goto') spd = friend.speed;
  if (friend.path && friend.pi < friend.path.length && spd > 0) {
    const tp = friend.path[friend.pi], vx = tp.x - friend.pos.x, vz = tp.z - friend.pos.z, dd = Math.hypot(vx, vz);
    if (dd < 0.2) friend.pi++;
    else { const st = Math.min(dd, spd * dt); friend.pos.x += vx / dd * st; friend.pos.z += vz / dd * st; moving = true; let w = Math.atan2(vx, vz) - friend.yaw; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; friend.yaw += w * Math.min(1, dt * 8); }
    // 지나가는 길의 닫힌 문은 열고 감
    const f = floorOfY(friend.pos.y + 0.3);
    for (const d of doors) if (d.f === f && !d.locked && d.target < 1 && Math.hypot((d.x0 + d.x1) / 2 - friend.pos.x, (d.z0 + d.z1) / 2 - friend.pos.z) < 1.3) { d.target = 1; C.snd.door({ x: (d.x0 + d.x1) / 2, y: d.f * FH + 1, z: (d.z0 + d.z1) / 2 }, true); }
  } else if (friend.state === 'goto' && friend.done) { const cb = friend.done; friend.done = null; cb(); }
  else if (friend.state === 'follow') { let w = Math.atan2(P.pos.x - friend.pos.x, P.pos.z - friend.pos.z) - friend.yaw; while (w > Math.PI) w -= 2 * Math.PI; while (w < -Math.PI) w += 2 * Math.PI; friend.yaw += w * Math.min(1, dt * 3); }
  friend.pos.y = groundAt(friend.pos.x, friend.pos.z, friend.pos.y + 0.3);
  FR.g.position.copy(friend.pos); FR.g.rotation.y = friend.yaw;
  animPerson(FR, dt, moving, spd);
  if (FR.led) FR.led.visible = Math.sin(C.G.time * 4) > 0;
  // 따라올 때 가끔 혼잣말
  if (friend.state === 'follow' && bubble.t <= 0) {
    friend.chatT -= dt;
    if (friend.chatT <= 0) { friend.chatT = 28 + Math.random() * 25; say(CHAT[F().phase === 'together' ? 1 : 0][Math.random() * 4 | 0], 3); }
  }
}
const CHAT = [
  ['와... 공기가 진짜 차갑다.', '방금 무슨 소리 났지?', '구독자들 이거 보면 기절한다 ㅋㅋ', '야 손전등 좀 이쪽도 비춰봐.'],
  ['너 뒤에 아무것도 없지?', '나 아까 거기서 계속 자장가 들었어. 지금도 들리는 것 같아.', '빨리 끝내자. 진짜로.', '그 꼬마애... 계속 우리 보고 있는 것 같아.'],
];

/* ======================= 초기화 ======================= */
export function initStory(ctx) {
  C = ctx;
  Object.assign(C.G.flags, {
    phase: 'intro', inside: false, ledger: false, split: false, called: 0, reply: false, homeless: false, camcorder: false,
    boltcutter: false, padlockCut: false, friendFree: false, bear: false, keybox: false, sticky: false, calendar: false, bossOpen: false,
    key504: false, open504: false, bearGiven: false, master: false, frontOpen: false, finale: false, checked: [], realHole: -1, cp: null,
    frontSlam: false, enteredT: 0, readyT: 0, cctv: false, dphone: false, shutterSeen: false, roster: false, memo: false, karaoke: 0, keyring: false, keyDrop: null,
    shutterOpen: false, candles: false, cakeLit: false, diary: [],
    gbook: false, kmemo: false, linen: false, bdiary: false, fmemo: false, seek: 0, vipKey: false, vipOpen: false, vipSeen: false, safeOpen: false, tape: false, elevRide: false, today: false, safeHint: 0, codes: null,
  });
  FR = buildPerson('friend'); FR.holdCam = true; FR.g.userData.dynamic = true; C.scene.add(FR.g); FR.g.visible = false;
  elevLamp = new THREE.PointLight(0xffe0b0, 0, 5, 1.4); elevLamp.position.set(20, -20, 26.8); elevLamp.userData.dynamic = true; C.scene.add(elevLamp);
  HL = buildPerson('homeless'); HL.g.userData.dynamic = true; C.scene.add(HL.g); HL.g.visible = false;
  injectUI();
}
function injectUI() {
  const css = document.createElement('style');
  css.textContent = `
  #bubble { position: fixed; transform: translate(-50%, -100%); max-width: 360px; background: #e8e2cc; color: #221a14; font: 13px 'Galmuri11', monospace; padding: 8px 12px; border: 2px solid #221a14; box-shadow: 3px 3px 0 #000; pointer-events: none; opacity: 0; z-index: 3; text-align: center; transition: opacity .2s; }
  #bubble::before { content: attr(data-name); display: block; font-size: 10px; color: #8a2222; margin-bottom: 2px; }
  #bubble::after { content: ''; position: absolute; left: 50%; bottom: -8px; border: 6px solid transparent; border-top-color: #221a14; transform: translateX(-50%); }
  #bubble.sub { transform: translate(-50%, 0); background: rgba(10,8,6,.85); color: #e8e2cc; border-color: #5a4a3a; }
  #bubble.sub::after { display: none; }
  #inv { position: absolute; right: 18px; bottom: 18px; text-align: right; font-size: 12px; line-height: 1.9; color: #b8b09a; text-shadow: 2px 2px 0 #000; }
  #inv .h { color: #6a6454; font-size: 10px; }
  #hud.cine > *:not(#sub) { display: none !important; }
  #chap { position: fixed; left: 0; right: 0; top: 28%; text-align: center; pointer-events: none; opacity: 0; transition: opacity 1.2s; z-index: 4; font-family: 'Galmuri11', monospace; text-shadow: 3px 3px 0 #000; }
  #chap .n { font-size: 14px; letter-spacing: 8px; color: #8a2222; } #chap .t { font-size: 34px; letter-spacing: 10px; color: #d8d2bc; margin-top: 8px; }
  `;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', '<div id="bubble"></div><div id="chap"><div class="n"></div><div class="t"></div></div>');
  $('hud').insertAdjacentHTML('beforeend', '<div id="inv"></div>');
  bubble.el = $('bubble');
}
function card(n, t) { $('chap').querySelector('.n').textContent = n; $('chap').querySelector('.t').textContent = t; $('chap').style.opacity = 1; setTimeout(() => $('chap').style.opacity = 0, 3200); }

/* ======================= 시작 ======================= */
export function begin(sv) {
  const { G } = C;
  if (sv) { applySave(sv); G.state = 'play'; C.sub('다시 정신을 차렸다.', 3); card('제 3 장', '해오름 모텔'); return; }
  clearSave();
  setCodes(G.flags.codes = newCodes()); G.flags.realHole = codes.hole;
  startIntro();
}
function applySave(sv) {
  const { G, P } = C, f = G.flags;
  Object.assign(f, sv.flags); { const old = sv.flags.codes; if (old && !old.tw) delete old.add; setCodes(old); const { tw, tb, mon, day, hole } = codes; f.codes = { tw, tb, mon, day, hole }; if (!(f.realHole >= 0)) f.realHole = hole; } P.battery = sv.battery ?? 100; G.playT = sv.playT || 0;
  const hideK = (k) => inter.filter(o => o.kind === k).forEach(o => { o.active = false; if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; } });
  if (sv.flags.bdiary === undefined && f.vipKey) f.bdiary = true;      // 예전 저장
  closeGate(true);
  if (f.split) { lockFront(true); props.dragMarks.forEach(m => { m.userData.gone = false; m.visible = true; }); wakeMom(); }
  if (f.boltcutter) hideK('boltcutter');
  if (f.padlockCut) { const d = doors.find(d => d.kind === 'padlock'); d.locked = null; d.open = d.target = 1; }
  if (f.bossOpen) { const d = doors.find(d => d.kind === 'keypad'); d.locked = null; }
  if (f.key504) hideK('key504');
  if (f.bear) hideK('bear');
  if (f.open504) { const d = doors.find(d => d.kind === 'key504'); d.locked = null; }
  if (f.homeless) props.homeless.lantern.intensity = 0;
  if (f.friendFree) { friendShow(true); friendSit(false); friend.state = 'follow'; }
  if (f.frontSlam) lockFront(true);
  if (f.split && !f.friendFree) { const kd = doors.find(d => d.kind === 'jam'); kd.locked = 'jam'; kd.open = kd.target = 0; }
  if (f.cctv) hideK('cctv');
  if (f.dphone) hideK('dphone');
  if (f.karaoke === 1) inter.find(o => o.kind === 'karaoke').active = true;
  if (f.camcorder === true) hideK('camcorder');
  if (f.homeless && !f.keyring && f.keyDrop) dropKeyring(f.keyDrop.x, f.keyDrop.z);
  if (f.shutterOpen) for (const d of doors) if (d.kind === 'shutter') { d.locked = null; d.open = d.target = 1; }
  if (f.candles) hideK('candles');
  if (f.cakeLit) { props.cake.group.visible = true; props.cake.group.userData.gone = false; props.cake.light.intensity = 1.4; hideK('cake'); if (!f.bearGiven) scares.girlOn504(); }
  for (const o of inter) if (o.kind === 'note' && o.data.diary !== undefined && f.diary.includes(o.data.diary) && o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; }
  if (f.frontOpen) lockFront(false);
  if (f.vipKey) hideK('vipkey');
  if (f.vipOpen) { const d = doors.find(d => d.kind === 'vipkey'); d.locked = null; }
  if (f.vipSeen) vipScreens(true);
  if (f.tape) inter.find(o => o.kind === 'bossbox').active = false;
  if (f.open504) inter.find(o => o.kind === 'spycam').active = true;
  respawnAtCheckpoint();
}

/* ---------- 인트로: 정문으로 들어가자 철문이 쾅 ---------- */
let cut = null;
function runCut(events, camFn) { cut = { t: 0, events: events.slice(), camFn }; C.G.state = 'cut'; $('hud').classList.add('cine'); }
function endCut() { cut = null; C.G.state = 'play'; $('hud').classList.remove('cine'); }
function startIntro() {
  const { G, snd } = C, b = GF * FH;
  G.flags.phase = 'intro';
  friendShow(true); friendPlace(36.6, b, -11.5, 0);
  // 정문 반쯤 열림
  props.gate.left.rotation.y = -1.25; props.gate.right.rotation.y = 1.25;
  C.setFog(0x05070c, 0.045);
  let fz = -11.5;
  const ev = [
    [0.6, () => say('여기다. 해오름 모텔. 2009년에 문 닫은 데.', 3.6)],
    [4.4, () => C.sub('"진짜 들어가?"', 2.4)],
    [6.6, () => say('구독자 만 명 가려면 이 정도는 해야지. 카메라 돈다?', 3.2)],
    [10.2, () => say('어? 정문 열려 있네. 운 좋다 ㅋㅋ', 2.6)],
    [14.2, () => { snd.slam({ x: 38, y: b + 1.2, z: 1.2 }); snd.rattle(); C.G.shake = 0.6; gateSlam = 0.01; }],
    [14.8, () => { snd.rattle(); }],
    [15.6, () => say('바, 바람이겠지?', 2.4)],
    [17.6, () => { snd.rattle(); C.sub('철문에 쇠사슬이 감겨 있다. 아까는 없었는데.', 3.4); }],
    [21.2, () => say('나갈 땐 개구멍으로 나가면 돼. 다녀간 사람들 다 그랬대. 들어가자.', 3.2)],
    [23.5, () => { endCut(); G.flags.phase = 'withFriend'; friend.state = 'follow'; C.respawnPlayer({ x: 38, y: b, z: 4.6, yaw: Math.PI }); card('제 3 장', '해오름 모텔'); save(); }],
  ];
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  runCut(ev, (t, cam) => {
    // 길에서 정문 → 마당 안으로 걸어 들어감, 14초에 뒤돌아 철문을 봄
    const z = t < 10 ? -12 + t * 1.05 : t < 13 ? -1.5 + (t - 10) * 2 : 4.5;
    pos.set(38.6, b + 1.6 + (t < 13 ? Math.abs(Math.sin(t * 6)) * 0.03 : 0), z);
    let back = 0; if (t > 13.9) back = Math.min(1, (t - 13.9) / 0.5); if (t > 20) back = Math.max(0, 1 - (t - 20) / 1.5);
    look.set(38.6 - Math.sin(back * Math.PI) * 0.3, b + 1.5 + (t < 8 ? 1.2 : 0.3), z + (back > 0.5 ? -10 : 10) * (1 - Math.abs(back - 0.5) * 0) );
    if (back > 0 && back < 1) look.set(38.6 + Math.sin(back * Math.PI) * 8, b + 1.4, z + Math.cos(back * Math.PI) * 10);
    cam.position.copy(pos); cam.lookAt(look);
    // 친구는 앞서 걸어감
    const tf = Math.min(t, 13); fz = t < 13 ? -11 + tf * 1.15 : 6.5;
    friend.pos.set(37.2, b, Math.min(fz, 6.5)); friend.yaw = t > 14 && t < 21 ? Math.PI : 0;
    FR.g.position.copy(friend.pos); FR.g.rotation.y = friend.yaw; animPerson(FR, 1 / 30, t < 13, 1.2);
    return { flash: 22 };
  });
}
let gateSlam = 0;
function closeGate(instant) { props.gate.left.rotation.y = 0; props.gate.right.rotation.y = 0; }
function lockFront(on) { const d = props.frontDoor; d.locked = on ? 'master' : null; if (on) d.target = 0; if (on && instantClose) d.open = 0; }
let instantClose = true;

/* ---------- 헤어짐 ---------- */
function startSplit() {
  const { G, snd } = C, f = G.flags, b = GF * FH;
  f.split = true;
  say('야, 나 저쪽 식당 좀 찍고 올게. 넌 카운터 쪽 봐.', 3.4);
  friendGoto({ x: 40, y: b, z: 30 }, 2.2, () => {
    friend.state = 'idle';
    setTimeout(() => {
      // 식당 문이 쾅, 비명, 친구 사라짐
      const kd = doors.find(d => d.room && d.room.name === '식당'); kd.target = 0;
      snd.slam({ x: 36.7, y: b + 1, z: 25.2 }); snd.distantScream({ x: 40, y: b + 1.5, z: 30 }); C.G.shake = 0.5; C.lightsFlicker(2.5);
      friendShow(false);
      kd.locked = 'jam';
      props.dragMarks.forEach(m => { m.userData.gone = false; m.visible = true; });
      setTimeout(() => { C.sub('"도윤아?!"', 2.5); f.phase = 'search'; wakeMom(); setCP({ x: 38, y: b, z: 19, yaw: Math.PI }); card('', '도윤이를 찾아서'); save(); }, 2600);
    }, 4200);
  });
}
function wakeMom() {
  const mom = C.monsters[0];
  if (mom.state !== 'dormant') return;
  const r = rooms.find(r => r.name === '503호'); mom.wake(randomNavPoint(r.f, r)); mom.wait = 4;
}

/* ---------- 노숙자 ---------- */
let hl = null;
function homelessUpdate(dt) {
  const { P, G, snd } = C, f = G.flags, H = props.homeless;
  if (f.homeless || f.phase !== 'search' || !H || f.karaoke < 2 || ambushT > 0) return;
  if (!hl) {
    // 침낭에 누워 있음
    HL.g.visible = true; HL.g.position.set(H.bed.x, H.f * FH + 0.12, H.bed.z); HL.g.rotation.set(-Math.PI / 2, 0, 0, 'YXZ');
    hl = { state: 'sleep', t: 0 };
  }
  const d = Math.hypot(P.pos.x - H.bed.x, P.pos.z - H.bed.z), sameF = floorOfY(P.pos.y + 0.2) === H.f;
  if (hl.state === 'sleep') {
    hl.t += dt; if (sameF && d < 9 && hl.t > 3) { hl.t = 0; snd.breath({ x: H.bed.x, y: H.f * FH + 0.4, z: H.bed.z }, 0.6); }
    if (sameF && d < 3.2) {
      hl.state = 'wake'; hl.t = 0;
      HL.g.rotation.set(0, Math.atan2(P.pos.x - H.bed.x, P.pos.z - H.bed.z), 0); HL.g.position.y = H.f * FH;
      snd.jolt(1); C.G.shake = 0.5;
      say('누, 누구야!! 그, 그 여자 데려왔어?!', 2.4, 'homeless');
    }
  } else if (hl.state === 'wake') {
    hl.t += dt;
    if (hl.t > 1.3) {
      hl.state = 'run'; hl.t = 0;
      hl.path = findPath({ x: HL.g.position.x, y: H.f * FH, z: HL.g.position.z }, { x: 59, y: H.f * FH, z: 23.5 }); hl.pi = 1;
      say('오지 마! 열쇠는 못 줘!! 아무도 내려가면 안 돼!!', 2.6, 'homeless');
      snd.step(0.6, true);
    }
  } else if (hl.state === 'run') {
    hl.t += dt;
    const p = HL.g.position;
    if (hl.path && hl.pi < hl.path.length) {
      const tp = hl.path[hl.pi], vx = tp.x - p.x, vz = tp.z - p.z, dd = Math.hypot(vx, vz);
      if (dd < 0.2) hl.pi++; else { const st = Math.min(dd, 4.3 * dt); p.x += vx / dd * st; p.z += vz / dd * st; HL.g.rotation.y = Math.atan2(vx, vz); }
      for (const dr of doors) if (dr.f === H.f && dr.target < 1 && !dr.locked && Math.hypot((dr.x0 + dr.x1) / 2 - p.x, (dr.z0 + dr.z1) / 2 - p.z) < 1.3) dr.target = 1;
      animPerson(HL, dt, true, 4);
      if (Math.random() < dt * 3) snd.step(0.4, true);
    }
    // 모퉁이를 돌자 비명과 함께 사라짐
    if (hl.pi >= (hl.path ? hl.path.length : 0) || hl.t > 9) {
      f.homeless = true;
      snd.distantScream({ x: p.x, y: p.y + 1.6, z: p.z }); C.G.white = 0.25; C.lightsFlicker(2);
      const lp = p.clone(); HL.g.visible = false;
      setTimeout(() => C.sub('비명이 뚝 끊겼다. 복도 끝에 뭔가 떨어져 있다.', 3.5), 900);
      // 떨어뜨린 랜턴
      H.lantern.position.set(lp.x, H.f * FH + 0.2, lp.z); H.lanternMesh.position.copy(H.lantern.position); H.lantern.intensity = 0.8;
      const o = { kind: 'lantern', pos: new THREE.Vector3(lp.x, H.f * FH + 0.3, lp.z), f: H.f, label: '랜턴', data: {}, active: true }; inter.push(o);
      f.keyDrop = { x: lp.x + 0.5, z: lp.z }; dropKeyring(lp.x + 0.5, lp.z);
      setCP({ x: 56, y: H.f * FH, z: 23.5, yaw: Math.PI / 2 }); save();
    }
  }
}
function dropKeyring(x, z) {
  const H = props.homeless, y = H.f * FH, g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x8a7a50, emissive: 0x201808 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 8), m); ring.rotation.x = Math.PI / 2; g.add(ring);
  for (let k = 0; k < 5; k++) { const kk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.1), m); kk.position.set(Math.cos(k) * 0.08, 0, Math.sin(k) * 0.08); kk.rotation.y = k; g.add(kk); }
  g.position.set(x, y + 0.02, z); g.userData.dynamic = true; C.scene.add(g);
  inter.push({ kind: 'keyring', pos: new THREE.Vector3(x, y + 0.25, z), f: H.f, label: '열쇠꾸러미', data: { mesh: g }, active: true });
}
function spawnCamcorder() {
  const F3 = GF + 2, b = F3 * FH, r = rooms.find(r => r.name === '308호');
  if (!r || inter.some(o => o.kind === 'camcorder')) return;
  const x = (r.x0 + r.x1) / 2 + 1, z = 17.5;
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.18), new THREE.MeshLambertMaterial({ color: 0x1a1a1c })); g.add(body);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2020 })); led.position.set(0.03, 0.05, 0.08); g.add(led);
  g.position.set(x, b + 0.05, z); g.rotation.y = 0.7; C.scene.add(g);
  inter.push({ kind: 'camcorder', pos: new THREE.Vector3(x, b + 0.2, z), f: F3, label: '캠코더', data: { mesh: g, led }, active: true });
  C.G.flags.camcorder = C.G.flags.camcorder || 'spawn';
}

/* ---------- 마당 탈출 ---------- */
function startFinale() {
  const { G, snd } = C, f = G.flags, mom = C.monsters[0];
  f.phase = 'finale'; f.finale = true;
  if (f.realHole < 0) f.realHole = Math.random() * holes.length | 0;
  for (const h of holes) h.active = true;
  mom.allowOutdoor = true; mom.hunt = true; mom.calmT = 4;
  if (mom.state === 'dormant' || mom.dist(C.P.pos) > 30) { mom.respawn({ x: 38, y: GF * FH, z: 18 }); mom.M.g.visible = true; mom.wait = 3; }
  say(f.gbook ? '정문 잠겼어! 개구멍! 방명록에 적혀 있던 데로 가!!' : '정문 잠겼어! 로비 방명록에 개구멍 얘기 있었는데... 일단 담 따라 찾아!!', 3.6);
  C.setFog(0x05070c, 0.05);
  setCP({ x: 38, y: GF * FH, z: 8.5, yaw: 0 });
  card('', '탈출');
  save();
}

/* ======================= 상호작용 ======================= */
let hold = null;    // {o, need, t, kind}
export function prompt(o) {
  const f = F();
  switch (o.kind) {
    case 'door': {
      const d = o.data.door;
      if (d.locked === 'padlock') return f.boltcutter ? '[E 누르고 있기] 볼트커터로 자물쇠 끊기' : '[E] 비밀방 (자물쇠)';
      if (d.locked === 'key504') return f.key504 ? '[E] 504호 열쇠로 열기' : '[E] 504호 (잠김)';
      if (d.locked === 'master') return f.master ? '[E 누르고 있기] 마스터키로 열기' : '[E] 현관문 (잠김)';
      if (d.locked === 'elev') return '[E] 엘리베이터';
      if (d.locked === 'shutter') return f.keyring ? '[E 누르고 있기] 열쇠로 셔터 올리기' : '[E] 방화셔터';
      if (d.locked === 'jam') return '[E] 식당 문';
      if (d.locked === 'keypad') return '[E] 사장실 (도어락)';
      if (d.locked === 'vipkey') return f.vipKey ? '[E] VIP실 열쇠로 열기' : '[E] VIP 대기실 (잠김)';
      return null;
    }
    case 'gate': return '[E] 정문';
    case 'keybox': return '[E] 열쇠 보관함';
    case 'key504': return '[E] 504호 열쇠 챙기기';
    case 'boltcutter': return '[E] 볼트커터 줍기';
    case 'bear': return '[E] 곰인형 챙기기';
    case 'girlbed': return f.bear && !f.bearGiven && f.cakeLit ? '[E] 곰인형 내려놓기' : null;
    case 'cctv': return '[E] CCTV 모니터 켜기';
    case 'dphone': return '[E] 휴대폰 줍기';
    case 'memo': return '[E] 수첩 읽기';
    case 'karaoke': return '[E] 노래방 화면 보기';
    case 'keyring': return '[E] 열쇠꾸러미 줍기';
    case 'candles': return '[E] 생일초 챙기기';
    case 'cake': return f.candles ? '[E] 초를 꽂고 불 붙이기' : '[E] 생일 케이크';
    case 'hole': return f.checked.includes(o.data.i) ? '막혀 있다' : '[E 누르고 있기] 개구멍 살펴보기';
    case 'camcorder': return '[E] 캠코더 줍기';
    case 'lantern': return '[E] 랜턴 줍기';
    case 'masterkey': return '[E] 마스터키 줍기';
    case 'friend': return '[E 누르고 있기] 밧줄 풀기';
    case 'phone': return '[E] 수화기 들기';
    case 'vipkey': return '[E] 열쇠 챙기기';
    case 'vipcrt': return '[E] 모니터 들여다보기';
    case 'safe': return f.safeOpen ? '빈 금고' : '[E] 금고 도어락';
    case 'bossbox': return '[E] 상자 열어 보기';
    case 'spycam': return '[E] 감지기 살펴보기';
  }
  return null;
}
export function interact(o) {
  const { G, P, snd, sub, showNote } = C, f = G.flags;
  const hideObj = () => { o.active = false; if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; } };
  switch (o.kind) {
    case 'door': {
      const d = o.data.door;
      if (d.locked === 'padlock') { if (!f.boltcutter) { snd.rattle(); sub('굵은 자물쇠가 걸려 있다. 끊을 게 필요하다.', 2.5); } else startHold(o, 2.2, 'padlock'); return true; }
      if (d.locked === 'key504') { if (!f.key504) { snd.rattle(); sub('504호. 잠겨 있다. 문틈으로 아이 웃음소리가...', 3); } else { d.locked = null; d.target = 1; f.open504 = true; snd.clunk(); setTimeout(() => snd.door(o.pos, true), 200); inter.find(o => o.kind === 'spycam').active = true; save(); scares.at504(); if (friend.state === 'follow') setTimeout(() => say(f.fmemo ? '아무도 없네. 케이크에 초가 없어. 식당 메모에 초는 김씨가 챙긴다고 써 있었는데.' : '아무도 없네. 저 케이크, 초가 하나도 없어. 식당에 있으려나.', 4), 5200); } return true; }
      if (d.locked === 'master') { if (!f.master) { snd.rattle(); sub(f.split ? '현관문이 잠겼다. 안쪽에 열쇠 구멍이 있다.' : '안 열린다. 밖에서 누가 잡고 있는 것처럼 꿈쩍도 안 한다.', 2.5); } else startHold(o, 1.4, 'front'); return true; }
      if (d.locked === 'elev') { snd.rattle(); sub(f.split && !f.friendFree ? '엘리베이터 앞에서 핏자국이 끊겼다. 층 표시등이 "B2"에서 깜빡인다.' : '엘리베이터. 버튼을 눌러도 반응이 없다.', 3); return true; }
      if (d.locked === 'shutter') {
        if (!f.keyring) { snd.rattle(); if (!f.shutterSeen) { f.shutterSeen = true; save(); } sub('방화셔터가 잠겨 있다. 옆에 안내판. "열쇠: 시설 관리 담당. 담당자는 관리실 근무표 참고"', 4.4); }
        else startHold(o, 1.6, 'shutter');
        return true;
      }
      if (d.locked === 'vipkey') {
        if (!f.vipKey) { snd.rattle(); sub('"VIP 대기실: 관계자 외 출입 금지". 잠겨 있다. 문틈으로 퀴퀴한 담배 냄새가...', 3.2); }
        else { d.locked = null; d.target = 1; f.vipOpen = true; snd.clunk(); setTimeout(() => snd.door(o.pos, true), 200); setCP({ x: 46.5, y: (GF + 4) * FH, z: 23.5, yaw: Math.PI }); save(); }
        return true;
      }
      if (d.locked === 'jam') { snd.rattle(); snd.thud(o.pos, 0.6); sub('안에서 뭔가가 문을 막고 있다. 꿈쩍도 안 한다.', 2.5); return true; }
      return false;
    }
    case 'gate': snd.rattle(); sub(f.finale ? '쇠사슬이 꽉 감겨 있다. 다른 길을 찾아야 한다!' : '정문에 쇠사슬이... 저절로 감겨 있다.', 2.5); return true;
    case 'cctv': {
      o.active = false; f.cctv = true; snd.click(); setTimeout(() => { snd.jolt(0.9); }, 500);
      showNote('CCTV: CAM 07 · 5층 복도', `<img src="${cctvImg()}" style="width:100%;image-rendering:pixelated;border:2px solid #1a1a1a;margin-bottom:8px">\n지직거리던 화면이 한순간 또렷해졌다.\n5층 복도 끝에 <b>흰 옷을 입은 여자</b>가 서 있다.\n\n여자가 천천히 고개를 돌려: <b>카메라를 본다.</b>\n화면이 꺼졌다.`);
      if (f.phase === 'withFriend') setTimeout(() => say('야... 방금 봤지? 저거 찍혔지?! 5층이래, 5층...', 3.4), 700);
      save(); return true;
    }
    case 'dphone': {
      hideObj(); f.dphone = true; snd.pickup();
      showNote('도윤이 휴대폰', '액정이 깨져 있다. 부재중 전화 <b>14통</b>: 전부 나다.\n\n<b>[음성 메모 01:52]</b>\n(거친 숨소리) "야... 나 어딘지 모르겠어. 누가 내 발목을 잡고 끌었어.\n엘리베이터가 혼자 내려가. 숫자가 B... B2...\n여기 누가 있어. 여자가 자장가를 불러..." (뚝)\n\n<b>[사진 01:49]</b>\n식당에서 찍은 셀카. 도윤이 어깨 너머 어둠 속에\n<b>노란 옷의 여자아이</b>가 서 있다.');
      setTimeout(() => { snd.voice(1.6, 2.1, 0.22); sub('(어디선가 아이 목소리) "오빠 친구 찾아? 나랑 숨바꼭질 해 주면 알려 줄게."', 4.5); }, 900);
      setTimeout(() => { snd.voice(1.6, 2.1, 0.22); sub(`(아이 목소리) "${SEEK[0].say}"`, 5); }, 5800);
      setCP({ x: 41, y: (GF + 1) * FH, z: 23.5, yaw: Math.PI / 2 }); save(); return true;
    }
    case 'memo': {
      const first = !f.memo; f.memo = true; snd.paper();
      showNote('박종수의 수첩', '<b>2009. 12. 24. 밤 11시</b>\n사장님이 보일러실 열쇠를 달라고 했다.\n얼마 뒤 지하에서 망치 소리가 났다. 아이 우는 소리도.\n나는 방문을 잠그고 귀를 막았다.\n\n<b>2010. 1. 9.</b>\n사장님이 지하 2층 비밀방 앞에서 목을 맸다.\n경찰은 그 방 자물쇠도 안 따 보고 갔다.\n\n<b>(최근 글씨)</b>\n17년째 여기 있다. 그 자물쇠를 끊으려고 <b>볼트커터</b>를 사다 <b>지하 기계실</b>에 뒀는데, 매번 문 앞에서 돌아섰다.\n이제는 셔터를 잠그고 <b>열쇠를 내가 갖고 다닌다.</b> 망치 소리가 아직 나는데 누가 내려가면 안 된다.\n밤마다 <b>5층 노래방</b>이 혼자 켜진다. 켜지면 바로 끄러 올라가야 한다. 그 여자가 노래를 듣고 나온다.\n\n그날 문을 열고 나갔어야 했다. 미안합니다.');
      if (first) { memoT = 3.5; setCP({ x: 47, y: (GF + 2) * FH, z: 23.5, yaw: Math.PI / 2 }); save(); }
      return true;
    }
    case 'karaoke': {
      o.active = false; f.karaoke = 2; scares.karaoke(5, 0.45);
      showNote('노래방 화면', '파란 화면에 하얀 글씨.\n\n<b>♪ 생일 축하합니다 ♪</b>\n[예약] 504호: 하은이 일곱 번째 생일 ♥  2009.12.24 20:00\n\n가사가 나와야 할 자리에 같은 줄이 끝없이 올라간다.\n\n<b>엄마 여기 있어  엄마 여기 있어  엄마 여기 있어\n엄마 여기 있어  엄마 여기 있어  엄마 여기 있어</b>\n\n기계 위에 놓인 종이컵이 아직 따뜻하다. 박씨가 방금까지 여기 있었다.');
      ambushPending = true; save(); return true;
    }
    case 'keyring': {
      hideObj(); f.keyring = true; snd.pickup();
      showNote('관리인 열쇠꾸러미', '녹슨 열쇠 열댓 개. 꼬리표: "보일러실" "물탱크" "옥상"... 그리고 <b>"지하 셔터"</b>.\n\n꾸러미 사이에 빛바랜 사진 한 장이 끼워져 있다.\n젊은 관리인 아저씨와 노란 원피스의 여자아이가 로비에서 웃고 있다.\n\n뒷면: <b>"하은이 생일 축하해: 박 아저씨가"</b>');
      setTimeout(() => sub('이걸로 1층 방화셔터를 열 수 있다. 지하로.', 3.2), 400);
      setCP({ x: 38, y: GF * FH, z: 23.5, yaw: Math.PI / 2 }); save(); return true;
    }
    case 'keybox':
      f.keybox = true; snd.rattle();
      showNote('열쇠 보관함', '객실 열쇠가 번호대로 걸려 있다.\n<b>504호</b> 고리만 비어 있다.\n\n고리 아래 붙은 꼬리표:\n<b>"504: 사장님 보관"</b>\n\n사장실은 1층 복도 동쪽 끝이다.');
      if (f.phase === 'together') say('사장실이면... 저 복도 끝 도어락 달린 방.', 3);
      save(); return true;
    case 'key504': hideObj(); f.key504 = true; snd.pickup(); sub('504호 열쇠를 챙겼다. 5층으로.', 2.5); C.monsters[0].mul = 1.08; setCP({ x: 54, y: GF * FH, z: 23.5, yaw: 0 }); save(); return true;
    case 'boltcutter': hideObj(); f.boltcutter = true; snd.pickup(); sub('볼트커터를 주웠다. 자물쇠 정도는 끊을 수 있다. 지하 2층으로.', 3); setCP({ x: 14, y: (GF - 1) * FH, z: 23.5, yaw: -Math.PI / 2 }); save(); return true;
    case 'bear':
      hideObj(); f.bear = true; snd.pickup();
      showNote('곰인형', '낡은 곰인형. 목에 이름표가 달려 있다.\n\n<b>"하은이 꺼 ♥ 엄마가"</b>');
      if (f.friendFree) setTimeout(() => say('그거 그 애가 말한 곰돌이야. 504호 열쇠부터 찾자. 로비 카운터 뒤에 열쇠 보관함 있었잖아.', 4), 400);
      save(); return true;
    case 'candles':
      hideObj(); f.candles = true; snd.pickup();
      sub('생일초 일곱 개와 성냥. 상자에 삐뚤빼뚤 "하은이 꺼".', 3);
      if (friend.state === 'follow') setTimeout(() => say('17년 동안 여기 있었네. 식당 아주머니가 못 준 거야. 케이크에 꽂아 주자.', 3.4), 600);
      save(); return true;
    case 'cake':
      if (!f.candles) { sub('썩어 버린 생일 케이크. 초를 꽂을 자리만 비어 있다.', 2.8); return true; }
      lightCake(); return true;
    case 'girlbed':
      if (!f.bear || f.bearGiven || !f.cakeLit) return false;
      giveBear(); return true;
    case 'hole':
      if (f.checked.includes(o.data.i)) { sub('여긴 막혀 있다.', 1.5); return true; }
      startHold(o, o.data.i === f.realHole ? 2.4 : 1.1, 'hole'); return true;
    case 'camcorder': {
      hideObj(); f.camcorder = true; snd.pickup();
      showNote('도윤이 캠코더: 마지막 녹화', '<b>REC 02:41</b>\n\n도윤: "야... 어디 있어? 여기 식당인데..."\n(화면이 심하게 흔들린다)\n(누군가 낮게 자장가를 흥얼거린다)\n도윤: "누구세요? 잠깐, 잠깐만 !!"\n(화면이 바닥을 긁으며 끌려간다. 엘리베이터. 아래로. 아래로.)\n\n<b>REC 02:47</b>\n(화면 가득, 노란 옷의 여자아이 얼굴)\n"오빠 찾아? <b>더 밑에 있어.</b> 아저씨 방에.\n근데 문에 <b>큰 자물쇠</b>가 있어. 아저씨가 잠갔어."');
      setTimeout(() => sub(f.memo ? '지하 2층, 큰 자물쇠. 박씨 수첩에 볼트커터가 있었다. 지하 1층 기계실이다.' : '더 밑이면 지하 2층이다. 자물쇠를 끊을 게 필요하다.', 4), 400);
      setCP({ x: 30, y: (GF - 1) * FH, z: 23.5, yaw: Math.PI / 2 }); save(); return true;
    }
    case 'lantern': o.active = false; props.homeless.lantern.intensity = 0; props.homeless.lanternMesh.visible = false; props.homeless.lanternMesh.userData.gone = true; P.battery = 100; snd.pickup(); sub('박씨의 랜턴. 배터리를 빼서 손전등에 넣었다.', 3); return true;
    case 'masterkey': hideObj(); f.master = true; snd.pickup(); sub('마스터키! 1층 현관문으로!', 3); lockFront(true); momRage(); save(); return true;
    case 'friend': startHold(o, 2.4, 'untie'); return true;
    case 'phone': scares.answerPhone(); o.active = false; return true;
    case 'vipkey':
      hideObj(); f.vipKey = true; snd.pickup();
      sub('"VIP" 꼬리표가 달린 열쇠. 5층 라운지 옆, VIP 대기실이다.', 3.2);
      if (friend.state === 'follow') setTimeout(() => say(f.bdiary ? '일기에 504호 열쇠는 VIP실 금고에 넣었다고 했어. 5층이야.' : 'VIP면 5층 라운지 옆방이야. 근데 책상에 일기 펼쳐져 있는데, 안 봐?', 3.6), 900);
      setCP({ x: 52.5, y: GF * FH, z: 23.5, yaw: 0 }); save(); return true;
    case 'vipcrt':
      snd.click(); setTimeout(() => { snd.jolt(0.8); }, 600);
      showNote('504호 모니터', `<img src="${cam504URL()}" style="width:100%;image-rendering:pixelated;border:2px solid #1a1a1a;margin-bottom:8px">\n위에서 내려다보는 504호. 큰 침대, 아이 침대, 케이크가 놓인 탁자.\n아이 침대 위에 노란 옷의 아이가 앉아 있다.\n\n화면 구석의 날짜는 <b>2009-12-24 19:58</b>.\n아이가 천천히 고개를 들어: <b>카메라를 본다.</b>`);
      if (friend.state === 'follow') setTimeout(() => say('녹화 날짜가 그날이야. 생일날 저녁.', 3), 700);
      return true;
    case 'safe':
      if (f.safeOpen) { sub('텅 빈 금고. 돈 봉투 몇 개만 굴러다닌다.', 2.5); return true; }
      C.openKeypad('safe'); return true;
    case 'bossbox': {
      o.active = false; f.tape = true; snd.pickup();
      showNote('"504" 상자', '상자 안에 노란 원피스가 곱게 개어져 있다.\n일기에 적혀 있던, 세탁실에서 없어졌다던 바로 그 원피스.\n그 밑에 머리핀 하나, 몰래 찍은 사진 묶음.\n\n그리고 VHS 테이프 하나. 라벨:\n<b>"504 12/24"</b>\n\n17년 동안 아무도 보지 못한 그날 밤이 여기 있다.');
      if (friend.state === 'follow') setTimeout(() => say('이거 가져가자. 이게 증거야. 장부는 내가 다 찍어 놨어. 이젠 아무도 못 덮어.', 3.6), 600);
      setTimeout(() => sub(f.master ? '테이프를 챙겼다. 이제 1층 현관으로!' : '12/24 테이프를 챙겼다.', 3), 400);
      save(); return true;
    }
    case 'spycam':
      o.active = false; snd.click();
      sub('연기감지기... 가 아니다. 가운데에 작은 렌즈가 박혀 있다.', 3);
      if (friend.state === 'follow') setTimeout(() => say('VIP실 그 모니터... 이거였어. 17년 내내 이 방을 찍고 있었던 거야.', 3.4), 900);
      return true;
  }
  return false;
}
let cam504 = null;
function cam504URL() { return cam504 || (cam504 = cam504Canvas(true).toDataURL()); }
function vipScreens(on) { for (const m of props.vip.screens) { m.visible = on; m.userData.gone = !on; } }
export function onSafeOpen() {
  const { G, snd } = C, f = G.flags;
  f.safeOpen = true; f.key504 = true; snd.clunk(); C.monsters[0].mul = 1.08;
  C.showNote('금고 안', '504호 열쇠. 빨간 꼬리표에 "504".\n돈 봉투 몇 개. 봉투마다 "강"이라고 적혀 있다.\n\n그 밑에 사장이 쓴 테이프 목록:\n504  11/20 ~ 12/23  :  VIP실 선반\n<b>504  12/24  :  지하 1층 창고, "504" 상자</b>\n\n12/24 줄에만 밑줄이 세 번 그어져 있다.');
  if (friend.state === 'follow') setTimeout(() => say('504호 열쇠 찾았다. 12월 24일 테이프만 따로 숨겼네. 지하 창고. 나중에 꼭 챙기자.', 3.4), 600);
  setCP({ x: 50, y: (GF + 4) * FH, z: 23.5, yaw: -Math.PI / 2 }); save();
}
let camT = 1.5;   // 지하에서 되풀이되는 캠코더 소리
let memoT = -1, ringT = 0, ambushPending = false, ambushT = 0, cctvURL = null;
function cctvImg() {
  if (cctvURL) return cctvURL;
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#141614'; g.fillRect(0, 0, 160, 96);
  // 복도 원근
  g.strokeStyle = '#3a3e3a'; g.beginPath(); for (const [x, y] of [[0, 0], [160, 0], [0, 96], [160, 96]]) { g.moveTo(x, y); g.lineTo(80 + (x - 80) * 0.18, 44 + (y - 44) * 0.18); } g.stroke();
  g.fillStyle = '#0a0b0a'; g.fillRect(66, 33, 28, 22);
  for (let k = 0; k < 4; k++) { const t = 0.3 + k * 0.17, x0 = 80 - 80 * (1 - t), h = 70 * (1 - t); g.fillStyle = '#262a26'; g.fillRect(x0 + 2, 44 - h * 0.35, 6 * (1 - t) + 2, h * 0.75); }
  // 흰 옷의 여자
  g.fillStyle = '#d8d8d0'; g.fillRect(77, 36, 6, 16); g.fillRect(75, 44, 10, 9);
  g.fillStyle = '#0a0a0a'; g.fillRect(77, 31, 6, 7); g.fillStyle = '#c8c0b0'; g.fillRect(79, 33, 2, 3);
  // 노이즈 + 글씨
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(200,210,200,${Math.random() * 0.12})`; g.fillRect(Math.random() * 160 | 0, Math.random() * 96 | 0, 1, 1); }
  for (let y = 0; y < 96; y += 2) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, 160, 1); }
  g.fillStyle = '#e8e8d8'; g.font = '7px monospace'; g.fillText('CAM07 5F', 4, 9); g.fillText('2026-12-24 01:47:13', 4, 92); g.fillStyle = '#d02020'; g.fillText('● REC', 126, 9);
  return (cctvURL = cv.toDataURL());
}
function lightCake() {
  const { G, snd, sub } = C, f = G.flags;
  f.cakeLit = true; snd.click();
  props.cake.group.visible = true; props.cake.group.userData.gone = false; props.cake.light.intensity = 1.4;
  const o = inter.find(o => o.kind === 'cake'); if (o) o.active = false;
  sub('초 일곱 개를 꽂고 불을 붙였다.', 2.5);
  setTimeout(() => { C.lightsFlicker(1.2); scares.girlOn504(); sub('침대 위에 아이가 앉아 있다.', 3); }, 2200);
  setTimeout(() => say('엄마가 사 온 케이크다. 일곱 개.', 3, 'girl'), 3600);
  setTimeout(() => say('내 곰돌이... 갖고 왔어?', 3, 'girl'), 7000);
  setCP({ x: 58, y: (GF + 4) * FH, z: 18, yaw: 0 }); save();
}
function startHold(o, need, kind) { hold = { o, need, t: 0, kind }; C.G.unlockMax = need; }
function holdDone(h) {
  const { G, snd, sub } = C, f = G.flags;
  if (h.kind === 'padlock') {
    const d = h.o.data.door; d.locked = null; d.target = 1; f.padlockCut = true; snd.clunk(); snd.rattle(); C.noise(h.o.pos, 14);
    sub('철컥. 자물쇠가 끊어졌다.', 2.5); save();
  } else if (h.kind === 'front') {
    const d = h.o.data.door; d.locked = null; d.target = 1; snd.clunk(); snd.door(h.o.pos, true); f.frontOpen = true;
    sub('현관문이 열렸다! 밖으로!', 2.5);
    if (!f.tape) setTimeout(() => say('테이프는?! 아냐, 일단 살고 보자!', 2.4), 500);
  } else if (h.kind === 'untie') freeFriend(h.o);
  else if (h.kind === 'shutter') {
    for (const d of doors) if (d.kind === 'shutter') { d.locked = null; d.target = 1; }
    f.shutterOpen = true; snd.clunk(); for (let k = 0; k < 5; k++) setTimeout(() => snd.rattle(), k * 250); C.noise(h.o.pos, 16);
    sub('끼기기긱. 셔터가 말려 올라간다. 지하로 가는 길이 열렸다.', 3); camT = 4.2; save();
  }
  else if (h.kind === 'hole') {
    const i = h.o.data.i;
    if (i === f.realHole) escapeHole(h.o);
    else { f.checked.push(i); snd.rattle(); C.noise(h.o.pos, 10); sub('막혀 있다! 철사로 단단히 묶여 있다.', 2.2); if (f.checked.length === 1) setTimeout(() => say('여기도 아냐! 다른 쪽!!', 2), 600); }
  }
}

/* ---------- 구출 ---------- */
function freeFriend(o) {
  const { G, snd } = C, f = G.flags;
  o.active = false; f.friendFree = true; f.phase = 'together'; snd.rattle();
  const kd = doors.find(d => d.kind === 'jam'); if (kd) kd.locked = null;
  friendSit(false); friend.state = 'idle';
  const lines = [
    [0.2, '야! 너냐? 살았다... 진짜 살았다.'], [3.4, '정신 차려 보니까 여기 의자에 묶여 있었어.'],
    [6.8, '망치 소리가 다가올 때마다 어떤 여자가 자장가를 불렀어. 그럼 소리가 멀어지더라.'], [10.4, '그리고 꼬마애... 노란 옷 입은 애가 구석에서 날 계속 쳐다봤어.'],
    [14.2, '그 애가 그랬어. "내 곰돌이 찾아주면 열쇠 줄게. 504호에 있어."'], [18.2, '곰인형... 저 선반 위에 있는 거 아냐? 챙기고 빨리 나가자.'],
  ];
  for (const [t, l] of lines) setTimeout(() => say(l, 3.3), t * 1000);
  setTimeout(() => { friend.state = 'follow'; }, 21500);
  setCP({ x: 39, y: 0, z: 28, yaw: 0 }); card('', '함께'); save();
}
/* ---------- 504호: 곰인형을 돌려줌 ---------- */
function giveBear() {
  const { G, snd } = C, f = G.flags, gs = props.girlSpot;
  f.bearGiven = true;
  scares.girlAppear(gs, true);
  snd.whisper({ x: gs.x, y: gs.f * FH + 1, z: gs.z });
  const L = [[0.6, '찾았다. 내 곰돌이.'], [3.6, '고마워, 오빠.'], [6.4, '엄마는 아직도 화가 나 있어. 아무도 우리를 안 찾아 줬으니까.'], [10, '이거. 아저씨가 숨겨둔 열쇠야.'],
    [13.4, f.tape ? '그 테이프, 오빠가 갖고 있지? 다들 봤으면 좋겠어.' : '아저씨가 찍은 테이프... 지하 창고에 있어. 다들 봤으면 좋겠어.'], [17, '엄마가 와. 빨리 가!']];
  for (const [t, l] of L) setTimeout(() => say(l, 3, 'girl'), t * 1000);
  setTimeout(() => {
    // 마스터키 등장
    const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 8), new THREE.MeshLambertMaterial({ color: 0xc8a040, emissive: 0x403010 })); g.add(ring);
    for (let k = 0; k < 4; k++) { const kk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.01), ring.material); kk.position.set(-0.05 + k * 0.03, -0.1, 0); kk.rotation.z = (k - 1.5) * 0.25; g.add(kk); }
    g.position.set(gs.keyAt.x, gs.keyAt.y, gs.keyAt.z); C.scene.add(g);
    inter.push({ kind: 'masterkey', pos: new THREE.Vector3(gs.keyAt.x, gs.keyAt.y + 0.1, gs.keyAt.z), f: gs.f, label: '마스터키', data: { mesh: g }, active: true });
  }, 10400);
  setTimeout(() => { scares.girlAppear(gs, false); C.lightsFlicker(2); snd.distantScream({ x: 20, y: gs.f * FH + 1.5, z: 23 }); }, 18200);
  setCP({ x: 58, y: (GF + 4) * FH, z: 18, yaw: 0 });
}
function momRage() {
  const mom = C.monsters[0], P = C.P;
  mom.hunt = true; mom.calmT = 2; mom.mul = 1.05;
  if (mom.dist(P.pos) < 14 || mom.state === 'dormant') { mom.respawn({ x: 14, y: (GF + 4) * FH, z: 23.5 }); mom.M.g.visible = true; }
  mom.wait = 0;
  say('가자 가자!! 뛰어!!', 2);
}
function escapeHole(o) {
  const { G, snd } = C;
  G.flags.phase = 'ending'; clearSave(); markDone(3);
  for (const m of C.monsters) { m.state = 'dormant'; m.hunt = false; }
  const start = C.P.pos.clone(), dir = new THREE.Vector3(o.pos.x - start.x, 0, o.pos.z - start.z).normalize(), b = GF * FH;
  const ev = [
    [0.2, () => { snd.rattle(); C.sub('철조망을 비집고 기어나간다.', 2.5); }],
    [2.4, () => { say('나도! 나도 잡아줘!!', 2); }],
    [3.6, () => { snd.distantScream({ x: start.x, y: start.y + 1.6, z: start.z }); C.G.shake = 0.5; }],
    [4.4, () => say('됐다. 나왔다. 나왔어!!', 2.6)],
    [7.4, () => { C.G.black = 1; C.sub('', 0.01); }],
    [8.2, () => endScreen()],
  ];
  runCut(ev, (t, cam) => {
    const k = Math.min(1, t / 2.4);
    cam.position.set(start.x + dir.x * (1.6 * k), b + 0.45 + (t > 3 ? Math.min(1.1, (t - 3) * 0.8) : 0), start.z + dir.z * (1.6 * k));
    cam.lookAt(cam.position.x + dir.x * 5, cam.position.y - 0.1 + (t > 3 ? 0.3 : 0), cam.position.z + dir.z * 5);
    return {};
  });
}
function endScreen() {
  const { G } = C, t = G.playT | 0, f = G.flags, n = (f.diary || []).length;
  G.state = 'end'; document.exitPointerLock && document.exitPointerLock();
  $('hud').style.display = 'none';
  $('endTime').textContent = `플레이 시간 ${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')} · 잡힌 횟수 ${f.deaths} · 엄마의 일기 ${n}/7 · 12/24 테이프 ${f.tape ? 'O' : 'X'}`;
  const ps = $('end').querySelectorAll('p:not(#endTime)');
  if (f.tape && n < 7) {
    ps[0].innerHTML = '차에 타자마자 도윤이는 가방에서 VHS 테이프를 꺼냈다. <b>"504 12/24"</b>.<br>"이건 유튜브에 올릴 게 아니야. 경찰서로 가자. 그 사람 없는 데로."';
  }
  if (n >= 7) {
    $('end').querySelector('h2').textContent = '탈출했다 (진엔딩)';
    ps[0].innerHTML = '차에 타자마자 도윤이는 캠코더를 되감았다.<br>마지막 녹화 화면. 철조망 너머 모텔 현관 앞에 두 사람이 서 있었다.';
    ps[1].innerHTML = '흰 원피스의 여자가 노란 옷의 아이 손을 잡고 있다.<br>아이가 곰인형을 흔들었다. 여자는... 우리를 향해 고개를 숙였다.';
    ps[2].innerHTML = '사흘 뒤, 지하 2층 비밀방 벽 안에서 두 사람의 유골이 발견되었다.<br>일기장 일곱 장은 하은이 엄마의 이름으로 함께 묻혔다.' + (f.tape ? '<br><br>테이프와 접대 장부가 뉴스에 나간 날, 17년 전 사건을 덮었던 경찰서장은 옷을 벗었다.' : '');
  } else if (ps[3]) ps[3].innerHTML = `제 3 장 끝 · 엄마의 일기 ${n}/7. 일곱 장을 모두 찾으면 다른 결말 · 클릭해서 타이틀로`;
  $('end').style.display = 'flex';
}


/* ======================= 체크포인트 / 다시 ======================= */
function setCP(p) { F().cp = p; }
function respawnAtCheckpoint() {
  const { P } = C, f = F();
  const cp = f.cp || { x: 38, y: GF * FH, z: 19, yaw: Math.PI };
  C.respawnPlayer(cp);
  if (friend.state === 'follow' || f.friendFree) { friendShow(true); friend.state = 'follow'; friendPlace(cp.x + 0.8, cp.y, cp.z + 0.8, cp.yaw); }
}
export function onRevive() {
  const f = F(), [mom, man] = C.monsters;
  respawnAtCheckpoint();
  // 귀신들은 먼 곳에서 다시
  const far = (m, names) => { const r = rooms.find(r => names.includes(r.name)); const p = r && randomNavPoint(r.f, r); if (p) m.respawn(p); m.wait = 6; };
  if (mom.state !== 'dormant' || f.split) far(mom, f.phase === 'finale' ? ['공터'] : C.P.pos.y > (GF + 2) * FH ? ['102호'] : ['503호']);
  if (f.phase === 'finale') { mom.hunt = true; mom.allowOutdoor = true; mom.calmT = 5; mom.respawn({ x: 70, y: GF * FH, z: 40 }); }
  if (man.state !== 'dormant') far(man, ['물탱크실', '배관실']);
  if (mom.hunt && f.phase !== 'finale' && f.master) mom.calmT = 6;
  if (ambushT > 0 || ambushPending) { ambushT = 0; ambushPending = false; if (!f.master) mom.hunt = false; }
  C.sub('다시 정신을 차렸다.', 3);
}
export function onNote(o) {
  const f = F();
  if (o.label === '사장의 일기') f.bdiary = true;
  if (o.label === '식당 메모') f.fmemo = true;
  if (!f.jTip) { f.jTip = true; setTimeout(() => C.sub('읽은 건 수첩에 적어 둔다. [J]', 3), 8600); }
  if (o.data.roster && !f.roster) { f.roster = true; setTimeout(() => C.sub('박종수... 306호. 셔터 열쇠를 가진 사람이다. 3층으로.', 3.2), 300); save(); }
  if (o.data.diary !== undefined && !f.diary.includes(o.data.diary)) {
    f.diary.push(o.data.diary); const n = f.diary.length;
    if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; }
    setTimeout(() => C.sub(n >= 7 ? '엄마의 일기를 모두 찾았다. 하은이 엄마가 무엇을 지키려 했는지... 이제 안다.' : `엄마의 일기 ${n}/7`, 3.2), 300); save();
  }
  if (o.label === '방명록' && !f.gbook) { f.gbook = true; if (f.phase === 'withFriend') setTimeout(() => say('개구멍 저기 있네. 기억해 둬. 나갈 때 쓰자.', 3), 500); save(); }
  if (o.data.kmemo && !f.kmemo) { f.kmemo = true; setTimeout(() => friend.state === 'follow' ? say('수건 장수에 숨겨 놨대. 이 아줌마 머리 좋다. 4층 린넨실!', 3.4) : C.sub('4층 린넨실 장부, 수건 칸.', 3), 400); save(); }
  if (o.data.linen && !f.linen) {
    f.linen = true; setTimeout(() => f.kmemo && friend.state === 'follow' ? say(`수건 칸... ${codes.tw.join(', ')}. 외웠다.`, 3.2) : C.sub('수건 칸만 볼펜으로 꾹꾹 눌러 썼다. 왜 이것만?', 3), 400);
    if (!f.calendar) setTimeout(() => C.sub('바로 옆에 달력이 걸려 있다. 빨간 동그라미가 하나 쳐져 있다.', 3.4), 4200); save();
  }
  if (o.label === '투숙객 명부' && !f.ledger) { f.ledger = true; if (f.phase === 'withFriend') setTimeout(() => say('504호... 엄마랑 딸? 12월 24일 이후로 기록이 없네.', 3.4), 500); if (f.phase === 'withFriend' && !f.cctv) setTimeout(() => { if (!f.cctv) say('야, 저 모니터 아직 불 들어와 있는데?', 3); }, 5000); }
  if (o.label === '달력') {
    f.calendar = true; setTimeout(() => C.sub('12월 24일... 하은이 생일.', 2.5), 300);
    if (!f.today) { f.today = true; setTimeout(() => C.sub('잠깐. 오늘이 며칠이지?', 2.4), 3000); setTimeout(() => { if (friend.state === 'follow') say('12월 24일. 오늘이잖아. 그 애 생일이 오늘이야.', 3.4); else C.sub('12월 24일. 오늘이다.', 3); C.G.fear = 0.8; }, 5600); }
  }
  if (o.data.ledgerVip && friend.state === 'follow') setTimeout(() => say('강 경위... 이 사람 지금 경찰서장이야. 뉴스에서 봤어. 미친...', 3.4), 500);
  if (o.data.news) setTimeout(() => { if (friend.state === 'follow') say('담당이 강 경위... 신고를 받고도 덮은 거야. 처음부터.', 3.2); else C.sub('담당 경찰... 강○○.', 2.5); }, 500);
  if (o.data.noose && friend.state === 'follow') setTimeout(() => say('사장이 여기서. 그래서 이 밑에 아직도 그 사람이 돌아다니는 거야.', 3.4), 500);
  if (o.label === '문에 붙은 쪽지') { f.sticky = true; if (f.phase === 'together') setTimeout(() => say('번호 아는 사람이 식당 김씨랑 청소 이씨네. 식당부터 뒤져 보자.', 3.4), 400); }
}
export function onBossOpen() { F().bossOpen = true; if (F().phase === 'together') setTimeout(() => say('윽... 냄새. 여기 사장이 살던 데야.', 2.6), 600); save(); }
export function creepy() { return F().phase !== 'intro' && F().phase !== 'withFriend'; }

/* ======================= 키 ======================= */
let callT = 0;
export function key(e) {
  const st = C.G.state;
  if (st === 'cut') return true;
  if (journalKey(e, C, cur, clues)) return true;
  if (st === 'play' && e.code === 'KeyQ' && !e.repeat) { callFriend(); return true; }
  return false;
}
function callFriend() {
  const { G, P, snd, sub } = C, f = G.flags;
  if (callT > 0) return; callT = 3;
  if (f.phase === 'withFriend' || f.phase === 'together' || f.phase === 'finale') { sub('"도윤아!"', 1.5); if (friend.state === 'follow') setTimeout(() => say('어, 여기 있어.', 1.6), 600); return; }
  if (f.phase !== 'search') return;
  sub('"도윤아!!"', 1.8); C.noise(P.pos, 18); f.called++;
  if (!f.reply) {
    f.reply = true;
    setTimeout(() => { snd.voice(1.4, 0.75, 0.25); sub('(위층 어딘가에서) "여기야... 위에..."', 3.4); }, 2200);
  } else if (f.called % 3 === 0) setTimeout(() => { snd.whisper({ x: P.pos.x - P.lookDir.x, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z }); sub('(바로 뒤에서) "여기."', 2.4); }, 1600);
  else setTimeout(() => sub('대답이 없다.', 2), 1800);
}

/* ======================= 매 프레임 ======================= */
export function update(dt) {
  const { G, P, keys, snd } = C, f = G.flags;
  if (cut) {
    cut.t += dt; while (cut && cut.events.length && cut.events[0][0] <= cut.t) cut.events.shift()[1]();
    if (gateSlam > 0) { gateSlam = Math.min(1, gateSlam + dt * 8); props.gate.left.rotation.y = -1.25 * (1 - gateSlam); props.gate.right.rotation.y = 1.25 * (1 - gateSlam); }
  }
  callT -= dt;
  friendUpdate(dt); bubbleUpdate(dt);
  if (G.state !== 'play') return;
  const pf = floorOfY(P.pos.y + 0.2), inside = !(P.pos.x < 11 || P.pos.x > 65 || P.pos.z < 11 || P.pos.z > 35);
  // 바깥/안 분위기
  if (inside !== f.inside) { f.inside = inside; C.setFog(inside ? 0x020306 : 0x05070c, inside ? 0.09 : 0.045); }
  if (f.phase === 'withFriend') {
    if (inside && !f.frontSlam && P.pos.z > 13.2 && pf === GF) frontSlam();
    if (f.ledger && f.cctv && !f.readyT) f.readyT = G.playT;
    if (f.frontSlam && !f.split && friend.state === 'follow' && pf === GF && bubble.t <= 0 && ((f.readyT && G.playT - f.readyT > 10) || G.playT - f.enteredT > 150)) startSplit();
  }
  floorGate(dt); hintUpdate(dt);
  seekUpdate(dt); elevUpdate(dt);
  // VIP 대기실에 처음 들어서면: 냄새, 혼자 켜지는 504호 모니터
  if (!f.vipSeen && f.vipOpen && pf === GF + 4) { const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2); if (r && r.name === 'VIP 대기실') vipEnter(); }
  if (f.phase === 'search') {
    homelessUpdate(dt);
    // 2층 복도에서 도윤이 폰이 울림
    if (f.reply && !f.dphone) { ringT -= dt; if (ringT <= 0) { ringT = 6.5; snd.phone(props.dphone); const sm = props.dphone.screen.material; sm.color.setHex(0xd0e8ff); setTimeout(() => sm.color.setHex(0x6a8ac0), 2200); } }
    // 수첩을 읽고 나면 5층에서 생일 노래
    if (memoT > 0) { memoT -= dt; if (memoT <= 0 && !f.karaoke) { f.karaoke = 1; inter.find(o => o.kind === 'karaoke').active = true; scares.karaoke(9, 0.9); C.lightsFlicker(1); setTimeout(() => C.sub('위에서 생일 축하 노래가 켜졌다. 5층 노래방. 박씨가 끄러 갔을 거다.', 4), 1200); save(); } }
    // 주차장에 떨어진 캠코더가 마지막 녹화를 되풀이해서 튼다
    if (f.shutterOpen && f.camcorder !== true && pf <= GF && pf >= GF - 1) { camT -= dt; if (camT <= 0) { camT = 8; const o = inter.find(o => o.kind === 'camcorder' && o.active); if (o) { const d = Math.hypot(P.pos.x - o.pos.x, P.pos.z - o.pos.z) + (pf === GF ? 18 : 0); snd.voice(2.6, 0.78, 0.05 + 0.25 * Math.max(0, 1 - d / 34), 1, '야, 어디 있어? 여기 식당인데.'); if (!f.camHeard) { f.camHeard = true; C.sub('(지하에서 도윤이 목소리) "야, 어디 있어? 여기 식당인데."', 4); } } } }
    if (ambushPending) ambush();
    if (ambushT > 0) { ambushT -= dt; if (ambushT <= 0) { C.monsters[0].hunt = false; { const H = props.homeless; snd.door({ x: H.bed.x, y: H.f * FH + 1, z: 21.7 }, false); } C.sub('발소리가 멀어졌다. 3층에서 문 닫는 소리. 박씨가 방으로 돌아갔다.', 4); setCP({ x: 49.6, y: (GF + 2) * FH, z: 23.5, yaw: Math.PI / 2 }); save(); } }
  }
  // 지하 2층에 처음 내려가면 사장이 깨어남
  const man = C.monsters[1];
  if (pf === 0 && man.state === 'dormant') { const r = rooms.find(r => r.name === '물탱크실'); man.wake(randomNavPoint(r.f, r)); man.wait = 3; setTimeout(() => C.sub('어디선가 망치를 질질 끄는 소리가 난다.', 3.5), 1500); }
  // 묶인 친구
  if (f.phase === 'search' && f.padlockCut && !f.friendFree && friend.state === 'hidden') {
    const t = props.friendTied; friendShow(true); friendPlace(t.x, t.y, t.z, Math.PI); friendSit(true); friend.state = 'tied';
    inter.push({ kind: 'friend', pos: new THREE.Vector3(t.x, t.y + 1.0, t.z), f: 0, label: '도윤', data: {}, active: true });
    setTimeout(() => say('으, 으읍!! (재갈 너머로 무언가 외친다)', 3), 300);
  }
  // 현관 밖으로 나가면 마지막 탈출
  if (f.master && f.frontOpen && !f.finale && !inside) startFinale();
  // 누르고 있기
  if (hold) {
    const fo = C.focus();
    if (keys.KeyE && fo === hold.o) { G.unlock += dt; if (Math.random() < dt * 3) snd.rattle(); if (G.unlock >= hold.need) { const h = hold; hold = null; G.unlock = 0; holdDone(h); } }
    else { G.unlock = Math.max(0, G.unlock - dt * 2); if (G.unlock <= 0) hold = null; }
  } else G.unlock = Math.max(0, G.unlock - dt * 2);
}

/* ---------- 2층 숨바꼭질 (도윤이 폰 뒤) ---------- */
// 아이가 숨은 방 + 말해 준 것 + 그 말에 맞는 방들(안내도에는 ? 로만). 낙서 = 203·207·212, 욕조 = 202·205·208·210
const SEEK = [
  { at: '203호', say: '벽에 빨간 낙서 있는 방에 숨을래.', rooms: ['203호', '207호', '212호'] },
  { at: '211호', say: '이번엔 복도 건너편! 욕조 있는 방은 무서워. 낙서도 싫어.', rooms: ['209호', '211호'] },
  { at: '206호', say: '마지막이야. 다시 정문 보이는 쪽. 욕조도 낙서도 없는 방.', rooms: ['201호', '204호', '206호'] },
];
const roomSpot = (n) => { const r = rooms.find(r => r.name === n); return { f: r.f, pos: new THREE.Vector3((r.x0 + r.x1) / 2, r.f * FH + 1, (r.z0 + r.z1) / 2) }; };
function seekSpot(i) { const r = rooms.find(r => r.name === SEEK[Math.min(i, 2)].at); const south = r.z0 < 22; return { f: r.f, x: r.x0 + 3.2, z: south ? r.z0 + 7.7 : r.z1 - 7.7 }; }
let seekCur = null;
function seekUpdate(dt) {
  const { P, snd } = C, f = F();
  const on = f.phase === 'search' && f.dphone && f.seek < 3 && !f.keyring && ambushT <= 0 && C.G.state === 'play';
  if (!on) { if (seekCur) { scares.girlSeek(null); seekCur = null; } return; }
  if (!seekCur) { const sp = seekSpot(f.seek); seekCur = { sp, t: 0, cue: 2 }; scares.girlSeek(sp); }
  const sp = seekCur.sp, pf = floorOfY(P.pos.y + 0.2), head = { x: sp.x, y: sp.f * FH + 1.1, z: sp.z };
  seekCur.t += dt; seekCur.cue -= dt;
  if (seekCur.cue <= 0 && pf === sp.f) { seekCur.cue = 5.5; snd.whisper(head); if (Math.random() < 0.5) snd.piano(head, [79, 76, 79, 76][Math.random() * 4 | 0], 0.12); }
  const d = Math.hypot(P.pos.x - sp.x, P.pos.z - sp.z);
  if (pf === sp.f && d < 3.2 && P.lookingAt(head, 0.6) && lineOfSight({ x: P.pos.x, y: P.pos.y + 1.5, z: P.pos.z }, head)) {
    scares.girlSeek(null); seekCur = null; f.seek++; C.lightsFlicker(0.4); snd.voice(0.7, 2.3, 0.25);
    if (f.seek === 1) C.sub(`(키득키득) "들켰다! ${SEEK[1].say}"`, 5.5);
    else if (f.seek === 2) C.sub(`(키득) "또 들켰네. ${SEEK[2].say}"`, 5.5);
    else {
      const L = [[0.4, '오빠 잘 찾는다. 약속이니까 알려 줄게.'], [3.8, '오빠 친구는 맨 밑에 있어. 망치 아저씨가 데려갔어. 우리 때처럼.'], [7.4, '계단은 셔터로 잠겨 있어. 열쇠는 박 아저씨가 갖고 있어.'], [11, '근데 박 아저씨는 엄마가 무서워서 맨날 숨어 다녀.'], [14.6, '나는 망치 아저씨가 무서워.']];
      for (const [t, l] of L) setTimeout(() => { say(l, 3.3, 'girl'); snd.voice(1.2, 2.1, 0.18); }, t * 1000);
      setTimeout(() => C.sub('맨 밑... 지하 2층이다. 1층 계단 셔터부터 보자.', 3.4), 18400);
      setCP({ x: (sp.x), y: sp.f * FH, z: 23.5, yaw: 0 });
    }
    save();
  }
}
/* ---------- 4층 엘리베이터 (달력을 본 뒤, 하은이가 태워 줌) ---------- */
let elev = null, elevLamp = null;
function elevUpdate(dt) {
  const { P, snd, G } = C, f = F();
  if (f.phase !== 'together' || !(f.calendar || f.linen) || f.bossOpen || f.elevRide || G.state !== 'play') return;
  const pf = floorOfY(P.pos.y + 0.2), y = (GF + 3) * FH;
  if (!elev) {
    if (pf !== GF + 3 || Math.hypot(P.pos.x - 20, P.pos.z - 23.6) > 7) return;
    const d = doors.find(d => d.kind === 'elevator' && d.f === GF + 3);
    elev = { d, t: 0 }; d.target = 1;
    snd.beep(1320, 0.25, 0.08); setTimeout(() => snd.beep(990, 0.4, 0.08), 260); snd.door({ x: 20, y: y + 1, z: 25.25 }, true);
    setTimeout(() => { snd.voice(1.2, 2.1, 0.2); C.sub('(엘리베이터 안에서 아이 목소리) "타. 1층 데려다 줄게."', 3.6); }, 900);
    setTimeout(() => { if (friend.state === 'follow') say('저걸 타라고? 미쳤어? 근데 계단보단 빠르긴 하겠다.', 3.4); }, 4600);
    return;
  }
  elev.t += dt;
  const inside = pf === GF + 3 && P.pos.x > 18.6 && P.pos.x < 21.4 && P.pos.z > 25.75 && P.pos.z < 27.9;
  if (inside && elev.d.open > 0.9) return elevRide();
  if (elev.t > 30) { elev.d.target = 0; snd.door({ x: 20, y: y + 1, z: 25.25 }, false); f.elevRide = true; elev = null; save(); }
}
function elevRide() {
  const { G, P, snd } = C, f = G.flags, d4 = elev.d, d1 = doors.find(d => d.kind === 'elevator' && d.f === GF);
  elev = null; f.elevRide = true;
  const inPos = () => ({ x: P.pos.x, y: P.pos.y + 1, z: P.pos.z });
  friend.state = 'idle'; friendShow(true); friendPlace(19.3, P.pos.y, 27.3, Math.PI);
  P.pos.x = 20.4; P.pos.z = 27.1; P.yaw = 0;
  const lamp = elevLamp; lamp.intensity = 1.1; lamp.position.set(20, P.pos.y + 2.6, 26.8);
  const ev = [
    [0.1, () => { d4.target = 0; snd.door(inPos(), false); }],
    [1.2, () => { snd.thud(inPos(), 0.5); G.shake = 0.15; C.sub('▼ 4', 1.1); }],
    [2.4, () => { snd.creak(inPos()); C.sub('▼ 3', 1.1); }],
    [3.6, () => { C.sub('▼ 2', 1.1); }],
    [4.4, () => { snd.clunk(); G.shake = 0.5; C.lightsFlicker(1.5); }],
    [5.4, () => { snd.knock({ x: 20, y: P.pos.y + 1.2, z: 25.3 }, 3); C.sub('(문 너머에서) 쿵, 쿵, 쿵.', 2.4); }],
    [8.0, () => { snd.voice(2.4, 0.8, 0.25); C.sub('(문 너머 여자 목소리) "하은아? 거기 있니? 엄마야."', 3.6); }],
    [4.6, () => { lamp.intensity = 0.25; }], [5.1, () => { lamp.intensity = 0.9; }],
    [11.6, () => { G.black = 0.95; lamp.intensity = 0; snd.whisper(inPos()); }],
    [12.6, () => say('숨 쉬지 마. 아무 소리도 내지 마.', 2.6)],
    [15.4, () => { G.black = 0; lamp.intensity = 1.1; snd.beep(1320, 0.25, 0.08); C.sub('▼ 1', 1.4); G.shake = 0.2; }],
    [16.4, () => {
      P.pos.y = GF * FH; lamp.position.y = GF * FH + 2.6; setTimeout(() => { lamp.intensity = 0; }, 5000); friendPlace(19.3, GF * FH, 27.3, Math.PI); d1.target = 1; snd.door({ x: 20, y: GF * FH + 1, z: 25.25 }, true);
      endCut(); friend.state = 'follow'; setCP({ x: 20, y: GF * FH, z: 23.5, yaw: Math.PI / 2 }); save();
      setTimeout(() => say(f.kmemo ? '살았다. 다신 안 타. 사장실 가자. 수건 장수 그대로 누르면 돼.' : '살았다. 다신 안 타. 사장실로 가자.', 3), 800);
      setTimeout(() => { d1.target = 0; }, 7000);
    }],
  ];
  runCut(ev, (t, cam) => {
    const sh = t > 1 && t < 16 ? Math.sin(t * 37) * 0.006 + (t > 4.3 && t < 4.8 ? Math.sin(t * 90) * 0.03 : 0) : 0;
    cam.position.set(P.pos.x, P.pos.y + 1.6 + sh, P.pos.z); cam.lookAt(P.pos.x - 0.2, P.pos.y + 1.5, P.pos.z - 5);
    return {};
  });
}
function vipEnter() {
  const { G, snd } = C, f = G.flags;
  f.vipSeen = true; save();
  C.sub('퀴퀴한 담배 냄새. 17년이 지났는데도 벽에 누렇게 배어 있다.', 3.4);
  setTimeout(() => { vipScreens(true); snd.click(); snd.jolt(0.8); C.lightsFlicker(0.6); C.sub('모니터 세 대가 혼자 켜졌다. 화면 전부... 504호다.', 3.4); }, 2800);
  setTimeout(() => { if (friend.state === 'follow') say('야. 여기 VIP 대기실 아니야. 504호를 훔쳐보던 방이야.', 3.4); }, 6400);
  setTimeout(() => { if (friend.state === 'follow') say(f.bdiary ? '저 탁자 위 장부 좀 봐. 그리고 금고. 일기에 번호가 "그 여자가 처음 온 날"이랬지.' : '저 탁자 위 장부 좀 봐. 금고 번호는 사장이 어디 적어 놨을 텐데. 사장실 책상에 일기 있었잖아.', 4); }, 10400);
}

/* ======================= 카메라 / HUD ======================= */
export function cameraOverride(camera) {
  if (!cut || !cut.camFn) return false;
  const r = cut.camFn(cut.t, camera); camera.updateMatrixWorld();
  return r || {};
}
// 지금 할 일 [목표, 이유, 안내도 표시, 후보]. 이유는 이미 읽거나 들은 것만 적는다. 후보가 있으면 안내도에 ? 로만 뜬다
function cur() {
  const f = F(), find = (k) => inter.find(o => o.kind === k && o.active), door = (k) => inter.find(o => o.kind === 'door' && o.data.door.kind === k), label = (l) => inter.find(o => o.label === l);
  switch (f.phase) {
    case 'withFriend':
      if (!f.inside) return ['도윤이와 모텔 안으로 들어가기', '도윤: 구독자 만 명 가려면 이 정도는 해야지.', door('front')];
      if (!f.ledger) return ['1층 관리실에서 투숙객 명부 찾기', '도윤: 관리실 가면 열쇠나 명부 같은 거 있을 거야.', label('투숙객 명부')];
      if (!f.cctv) return ['관리실 CCTV 켜 보기', '책상 위 모니터 한 대에 아직 불이 들어와 있다.', find('cctv')];
      return ['도윤이와 1층 더 둘러보기', '도윤: 식당 쪽도 찍어야 해.'];
    case 'search':
      if (!f.reply) return ['도윤이 부르기  [Q]', '식당 쪽에서 비명이 들리고 도윤이가 사라졌다.'];
      if (!f.dphone) return ['2층에서 전화벨 소리 따라가기', '도윤이 목소리는 바로 위층에서 났다. 이제 전화벨만 울린다.', find('dphone')];
      if (f.seek < 3 && !f.keyring) return [`숨바꼭질: 2층 객실에서 아이 찾기 (${f.seek}/3)`, '아이: ' + SEEK[f.seek].say, null, SEEK[f.seek].rooms.map(roomSpot)];
      if (!f.shutterSeen && !f.roster && !f.keyring) return ['1층 계단에서 지하로 내려가 보기', '하은: 오빠 친구는 맨 밑에 있어. 계단은 셔터로 잠겨 있어.', door('shutter')];
      if (!f.roster && !f.keyring) return ['1층 관리실에서 직원 근무표 찾기', '셔터 안내판: 열쇠는 시설 관리 담당. 담당자는 관리실 근무표를 볼 것.', label('직원 근무표')];
      if (!f.memo && !f.keyring) return ['3층 306호, 박종수 방 가 보기', '직원 근무표: 지하 셔터 열쇠는 박종수가 관리. 306호에서 지낸다.', find('memo')];
      if (f.karaoke < 2 && !f.keyring) return f.karaoke === 1 ? ['5층 라운지에서 박씨 찾기', '박씨 수첩: 5층 노래방이 켜지면 끄러 올라간다. 방금 노래가 켜졌다.', find('karaoke')] : ['306호 살펴보기', '박씨 수첩: 셔터 열쇠는 늘 갖고 다닌다. 지금은 방에 없다.', find('memo')];
      if (ambushT > 0) return ['도망치기!! 옷장에 숨거나 계단으로!', ''];
      if (!f.homeless) { const H = props.homeless; return ['306호로 돌아가 보기', '아래층에서 문 닫는 소리가 났다. 노래방 종이컵도 아직 따뜻했다. 박씨가 돌아온 거다.', { f: H.f, pos: new THREE.Vector3(H.bed.x, H.f * FH + 0.5, H.bed.z) }]; }
      if (!f.keyring) return ['3층 복도 끝에 떨어진 것 줍기', '박씨 비명이 끊긴 자리에 뭔가 떨어졌다.', find('keyring')];
      if (!f.shutterOpen) return ['1층 방화셔터 열기  [E 누르고 있기]', '열쇠 꼬리표: 지하 셔터.', door('shutter')];
      if (f.camcorder !== true) return ['지하 1층에서 도윤이 목소리 나는 곳 찾기', '셔터를 올리자 지하에서 도윤이 목소리가 들렸다. 같은 말만 되풀이한다.', find('camcorder')];
      if (!f.boltcutter) return ['지하 1층 기계실에서 볼트커터 찾기', '박씨 수첩: 자물쇠를 끊으려고 사 둔 볼트커터가 지하 기계실에 있다.', find('boltcutter')];
      if (f.padlockCut) return ['도윤이 밧줄 풀기  [E 누르고 있기]', '의자에 묶여 있다.', find('friend')];
      return ['지하 2층 비밀방 자물쇠 끊기', '캠코더 속 아이: 더 밑에, 아저씨 방에 있어. 큰 자물쇠가 있어.', door('padlock')];
    case 'together':
      if (!f.bear) return ['선반 위 곰인형 챙기기', '도윤: 그 애가 곰돌이를 찾아 주면 열쇠를 준댔어. 504호에 있대.', find('bear')];
      if (!f.keybox && !f.bossOpen && !f.key504) return ['1층 로비 열쇠 보관함에서 504호 열쇠 찾기', '도윤: 객실 열쇠는 로비 카운터 뒤 보관함에 걸려 있었어.', find('keybox')];
      if (!f.key504) {
        if (!f.bossOpen) {
          if (!f.sticky) return ['1층 사장실 가 보기', '열쇠 보관함 꼬리표: 504호 열쇠는 사장님 보관.', label('문에 붙은 쪽지')];
          if (!f.kmemo) return ['1층 식당 뒤져 보기', '사장실 문 쪽지: 번호는 식당 김씨와 청소 이씨에게만 말로 전했다.', label('이씨가 남긴 쪽지')];
          if (!f.linen) return ['4층 린넨실에서 린넨 장부 보기', '이씨 쪽지: 번호를 장부 수건 칸에 몰래 적어 뒀다. 2층부터 5층까지.', label('린넨 장부')];
          return ['1층 사장실 도어락 열기', '이씨 쪽지: 수건 장수를 2층부터 5층까지 그대로 누른다. 장부에는 ' + codes.tw.join(', ') + '.', door('keypad')];
        }
        if (!f.vipKey) return f.bdiary ? ['사장 책상의 열쇠 챙기기', '사장의 일기: 504호 열쇠는 VIP실 금고에 넣었다.', find('vipkey')] : ['사장 책상 뒤져 보기', '504호 열쇠는 사장이 갖고 있다고 했다. 책상에 일기가 펼쳐져 있다.', label('사장의 일기')];
        if (!f.vipOpen) return ['5층 VIP 대기실 열기', f.bdiary ? '사장의 일기: 504호 열쇠는 VIP실 금고에 넣었다.' : '열쇠 꼬리표에 VIP라고 적혀 있다. 5층 라운지 옆방이다.', door('vipkey')];
        return f.bdiary ? ['VIP실 금고 열기', '사장의 일기: 번호는 그 여자가 처음 온 날. 관리실 투숙객 명부에 날짜가 있다.', find('safe')] : ['금고 번호 알아내기', '사장이 정한 번호다. 1층 사장실 책상에 일기가 펼쳐져 있었다.', label('사장의 일기')];
      }
      if (!f.open504) return ['5층 504호 열기', '하은이가 504호에서 곰돌이를 기다린다고 했다.', door('key504')];
      if (!f.candles) return ['1층 식당에서 생일초 찾기', f.fmemo ? '케이크에 초가 없다. 식당 메모: 하은이 생일초 7개는 김씨가 챙겨 두기로 했다.' : '케이크에 초가 없다. 식당이라면 초를 챙겨 뒀을 거다.', find('candles')];
      if (!f.cakeLit) return ['504호 케이크에 초 꽂기', '노래방 예약: 하은이 일곱 번째 생일, 12월 24일 저녁 8시. 그날 못 켠 초다.', find('cake')];
      if (!f.bearGiven) return ['하은이에게 곰인형 돌려주기', '하은: 내 곰돌이, 갖고 왔어?', find('girlbed')];
      if (!f.master) return ['침대 옆 열쇠 줍기', '하은: 아저씨가 숨겨 둔 열쇠야.', find('masterkey')];
      if (!f.tape) return ['지하 1층 창고에서 504 상자 찾기 (바로 현관으로 나가도 된다)', '금고 속 목록: 12월 24일 테이프는 지하 1층 창고 504 상자. 하은이는 다들 봤으면 좋겠다고 했다.', find('bossbox')];
      return ['1층 현관으로 나가기', '마스터키면 현관문도 열린다.', door('front')];
    case 'finale': return f.gbook ? ['개구멍으로 나가기: ' + HOLE_AT[f.realHole], '로비 방명록: 다른 구멍은 다 철사로 막혀 있다.', holes.find(h => h.data.i === f.realHole)] : [`철망 밑 개구멍 찾기 (${f.checked.length}/${holes.length - 1} 막힘)`, '도윤: 다녀간 사람들은 다 개구멍으로 나갔대.', null, holes.filter(h => !f.checked.includes(h.data.i))];
  }
  return ['', ''];
}
export const objective = () => cur()[0];
export const reason = () => cur()[1];
export const goal = () => cur()[2] || null;
export const area = () => cur()[3] || null;
// 수첩에 적히는 단서. 다 쓴 단서는 빠진다
function clues() {
  const f = F(), s = f.phase === 'search', to = f.phase === 'together';
  return [
    [f.gbook, '로비 방명록: ' + HOLE_AT[Math.max(0, f.realHole)] + ' 철망 밑에 개구멍.'],
    [f.ledger && !f.safeOpen, `투숙객 명부: 504호 윤미경과 딸, ${codes.mon}월 ${codes.day}일부터. 12월 24일 뒤로 기록 없음.`],
    [f.cctv && s && f.karaoke < 2, 'CCTV: 5층 복도에 흰 옷 입은 여자.'],
    [f.dphone && s, '도윤이 음성 메모: 엘리베이터가 혼자 B2로 내려간다.'],
    [f.roster && !f.shutterOpen, '직원 근무표: 지하 셔터 열쇠는 박종수, 306호.'],
    [f.memo && !f.shutterOpen, '박씨 수첩: 셔터 열쇠는 늘 갖고 다닌다. 5층 노래방이 켜지면 끄러 올라간다.'],
    [f.memo && !f.padlockCut, '박씨 수첩: 볼트커터는 지하 기계실.'],
    [f.camcorder === true && s, '캠코더: 도윤이는 더 밑, 큰 자물쇠가 걸린 아저씨 방에 있다.'],
    [f.sticky && !f.bossOpen, '사장실 문 쪽지: 번호를 아는 사람은 식당 김씨, 청소 이씨.'],
    [f.kmemo && !f.bossOpen, '이씨 쪽지: 4층 린넨실 장부 수건 칸, 2층부터 5층까지.'],
    [f.linen && !f.bossOpen, '린넨 장부 수건 칸: ' + codes.tw.join(', ')],
    [f.fmemo && !f.cakeLit, '식당 메모: 12월 24일은 하은이 생일. 초 7개는 김씨가 챙긴다.'],
    [f.bdiary && !f.safeOpen, '사장의 일기: 504호 열쇠는 VIP실 금고. 번호는 그 여자가 처음 온 날.'],
    [f.safeOpen && to && !f.tape, '금고 속 목록: 12월 24일 테이프는 지하 1층 창고, 504 상자.'],
  ];
}
export function hud() {
  const f = F(), it = [];
  if (f.keyring && !f.shutterOpen) it.push('관리인 열쇠꾸러미');
  if (f.boltcutter && !f.padlockCut) it.push('볼트커터');
  if (f.bear && !f.bearGiven) it.push('곰인형');
  if (f.vipKey && !f.vipOpen) it.push('VIP실 열쇠');
  if (f.key504 && !f.open504) it.push('504호 열쇠');
  if (f.tape) it.push('VHS 테이프 "504 12/24"');
  if (f.candles && !f.cakeLit) it.push('생일초');
  if (f.master) it.push('마스터키');
  if (f.diary && f.diary.length) it.push(`엄마의 일기 ${f.diary.length}/7`);
  $('inv').innerHTML = it.length ? '<div class="h">소지품</div>' + it.join('<br>') : '';
}

/* ======================= 길 막기 / 힌트 ======================= */
const gate = { ok: new THREE.Vector3(), t: 0 };
function floorGate(dt) {
  const { P, G } = C, f = G.flags; gate.t -= dt;
  if (P.hidden) return;
  let lim = null;
  if (f.phase === 'withFriend') lim = { up: GF, down: GF, fr: true, mu: ['야야, 위층은 나중에 가자... 1층부터 보자.', '위는 나중에. 카운터랑 관리실부터 찍자.'], md: ['지하는... 나중에 가자. 거긴 진짜 아닌 것 같아.'] };
  else if (f.phase === 'search' && !f.roster && !f.keyring) lim = { up: GF + 1, down: 0, fr: false, mu: f.dphone ? ['위가 아니야... 도윤이는 지하에 있어.', '위층이 아니다. 지하로 가야 한다.'] : ['목소리는 바로 위층이었다. 2층부터 찾아보자.'], md: [''] };
  if (!lim) { gate.ok.copy(P.pos); return; }
  const over = P.pos.y > lim.up * FH + 0.5, under = P.pos.y < lim.down * FH - 0.5;
  if (over || under) {
    P.pos.copy(gate.ok); P.vel.set(0, 0, 0);
    if (gate.t <= 0) { gate.t = 4; const arr = over ? lim.mu : lim.md, t = arr[Math.random() * arr.length | 0]; if (t) { if (lim.fr && friend.state === 'follow') say(t, 2.8); else C.sub(t, 2.8); } }
  } else gate.ok.copy(P.pos);
}
const idle = { t: 0, ref: new THREE.Vector3(), objT: 0, obj: '', next: 15, n: 0 };
function hintUpdate(dt) {
  const { P, G } = C, f = G.flags;
  if (!['withFriend', 'search', 'together', 'finale'].includes(f.phase) || P.hidden || hold) { idle.t = 0; return; }
  const ob = objective();
  if (ob !== idle.obj) { idle.obj = ob; idle.objT = 0; }
  idle.objT += dt; idle.next -= dt;
  if (P.pos.distanceTo(idle.ref) > 2.5) { idle.ref.copy(P.pos); idle.t = 0; } else idle.t += dt;
  if (idle.next > 0) return;
  if (idle.t > 20 || idle.objT > 140) { idle.next = 45; idle.t = 0; giveHint(); }
}
function hintText() {
  const f = F();
  switch (f.phase) {
    case 'withFriend':
      if (!f.inside) return '야, 뭐 해? 현관 저기 있잖아. 들어가자.';
      if (!f.ledger) return '관리실부터 보자. 로비 지나서 복도 동쪽. 명부 같은 거 있을걸?';
      if (!f.cctv) return '관리실에 CCTV 모니터 있던데. 켜지나 볼래?';
      return '조금만 더 둘러보자. 식당 쪽도 찍어야 하는데...';
    case 'search':
      if (!f.reply) return '도윤이를 불러 보자. (Q)';
      if (!f.dphone) return '목소리는 위층이었다. 2층 복도 어딘가에서 전화벨이...';
      if (f.seek < 3 && !f.keyring) return `아이가 그랬다. "${SEEK[f.seek].say}" 문을 열고 둘러보자.`;
      if (!f.shutterSeen && !f.keyring) return '도윤이는 지하에 있다. 1층 계단에서 지하로 내려가 보자.';
      if (!f.roster && !f.keyring) return '셔터 열쇠는 관리인이... 1층 관리실 벽에 직원 정보가 있지 않을까.';
      if (!f.memo && !f.keyring) return '관리인은 3층 306호에서 지냈다고 했다. 3층으로.';
      if (f.karaoke < 2) return f.karaoke === 1 ? '박씨는 노래방이 켜지면 끄러 간다고 했다. 5층 라운지다.' : '306호 침낭 옆에 수첩이 있다.';
      if (ambushT > 0) return '숨어! 옷장에 숨거나 계단으로 도망쳐!';
      if (!f.homeless) return '박씨가 306호로 돌아갔다. 3층으로.';
      if (!f.keyring) return '박씨가 사라진 복도 끝에 뭔가 떨어져 있었다.';
      if (!f.shutterOpen) return '열쇠꾸러미로 1층 계단 방화셔터를 열자. E를 꾹.';
      if (f.camcorder !== true) return '도윤이 목소리가 되풀이된다. 지하 1층 주차장 쪽이다.';
      if (!f.boltcutter) return '박씨가 볼트커터를 지하 1층 기계실에 뒀다고 했다.';
      if (!f.padlockCut) return '지하 2층 비밀방. 볼트커터로 자물쇠를 끊자. E를 꾹.';
      return '도윤이 밧줄을 풀어 주자. E를 꾹 누르고 있기.';
    case 'together':
      if (!f.bear) return '그 곰인형! 선반 위에 있는 거 챙겨.';
      if (!f.keybox) return '504호 열쇠... 1층 로비 카운터 뒤에 열쇠 보관함 있었잖아.';
      if (!f.key504) { if (!f.bossOpen) { if (!f.sticky) return '사장실 가 보자. 1층 복도 동쪽 끝, 도어락 달린 방.'; if (!f.kmemo) return '번호 아는 사람이 식당 김씨랑 청소 이씨라며. 식당에 뭐 남아 있을 거야.'; if (!f.linen) return '이씨 장부는 4층 린넨실이래. 수건 칸.'; return `수건 장수, 2층부터 5층. ${codes.boss} 눌러 봐.`; }
        if (!f.vipKey) return '사장실 책상 위 어딘가에 열쇠가 있을 거야.';
        if (!f.vipOpen) return 'VIP 대기실... 5층 라운지 옆방이야. 그 열쇠로 열자.';
        return f.safeHint++ < 1 ? '그 여자가 처음 온 날이면... 관리실 명부에 504호 들어온 날 있었잖아.' : `명부에 ${codes.mon}월 ${codes.day}일이라고 써 있었어. ${codes.safe} 눌러 봐.`;
      }
      if (!f.open504) return '5층 504호. 열쇠 갖고 올라가자.';
      if (!f.candles) return '생일초... 1층 식당에 있을 거야. 이제 문 열리잖아.';
      if (!f.cakeLit) return '504호 케이크에 초 꽂아 주자.';
      if (!f.bearGiven) return '곰인형 돌려줘. 침대 위에 그 애한테.';
      if (!f.master) return '열쇠! 침대 옆에 떨어진 거 주워!';
      if (!f.tape) return '지하 1층 창고에 "504" 상자! 엄마는 지하엔 안 내려오는 것 같아. 테이프 챙기고 현관으로.';
      return '현관! 1층 현관으로 뛰어!!';
    case 'finale': return f.gbook ? HOLE_AT[f.realHole] + '! 거기 개구멍!' : '담장 따라 돌아! 철조망 아래 구멍이 있을 거야!';
  }
  return null;
}
function giveHint() {
  const t = hintText(); if (!t) return;
  idle.n++;
  const g = goal(), pf = floorOfY(C.P.pos.y + 0.2);
  const where = g && g.f !== pf ? ` (${FLOOR_NAMES[g.f]})` : '';
  if (friend.state === 'follow' && FR.g.visible) say(t + where, 4); else C.sub(t + where, 4.5);
  if (idle.n % 2 === 1) setTimeout(() => C.sub('[J] 수첩에 지금까지 알아낸 게 적혀 있다', 3), 4700);
}
function frontSlam() {
  const { G, snd } = C, f = G.flags, b = GF * FH;
  f.frontSlam = true; f.enteredT = G.playT;
  if (friend.pos.z < 12.4) friendPlace(37, b, 12.9, Math.PI);
  instantClose = false; lockFront(true); instantClose = true;
  setTimeout(() => { snd.slam({ x: 38, y: b + 1, z: 11.25 }); snd.jolt(0.8); C.G.shake = 0.6; C.lightsFlicker(1.2); }, 380);
  setTimeout(() => say('으악!! 뭐, 뭐야. 문이 왜 닫혀?', 2.6), 1000);
  setTimeout(() => { snd.rattle(); C.sub('현관문이 꿈쩍도 안 한다. 밖에서 누가 잠근 것처럼.', 3); }, 3700);
  setTimeout(() => say('바람이야, 바람. 관리실 가면 열쇠나 명부 같은 거 있을 거야. 거기부터 보자.', 3.6), 7000);
  save();
}
function ambush() {
  const { G, snd } = C, mom = C.monsters[0];
  ambushPending = false; ambushT = 28;
  C.lightsFlicker(2.5); snd.alarm(1); G.fear = 1;
  if (mom.state === 'dormant') wakeMom();
  mom.respawn({ x: 61, y: (GF + 4) * FH, z: 23.5 }); mom.M.g.visible = true; mom.hunt = true; mom.calmT = 1.5; mom.wait = 0;
  C.sub('노래가 뚝 끊겼다. 복도 끝에서... 맨발 소리가 달려온다. 도망쳐!!', 3.5);
}
export const debug = { seekSpot, vipEnter, elevRide: () => { elev = { d: doors.find(d => d.kind === 'elevator' && d.f === GF + 3), t: 0 }; elev.d.target = 1; elev.d.open = 1; elevRide(); }, friend, startSplit, startFinale, freeFriend: () => freeFriend({ active: true }), giveBear, ambush: () => ambush(), st: () => ({ ambushT, memoT, hold: !!hold }) };
