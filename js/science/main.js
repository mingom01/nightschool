// 2장 과학고 — 메인 루프, 플레이어, HUD (맵 확인 단계: 귀신 없음)
import { floorName } from './config.js';                 // 반드시 맨 먼저 (맵 크기 설정)
import * as THREE from '../../lib/three.module.min.js';
import { buildTextures } from '../textures.js';
import { buildWorld, inter, start, doorAnim, props } from './world.js';
import { makeSky } from '../sky.js';
import { SKY } from './puzzles.js';
import { collide, groundAt, lineOfSight, doors, roomOf, floorOfY, FH, rooms } from '../level.js';
import { Monster, buildMonsterModel } from '../monster.js';
import { Sound, pairScares, scareTick } from '../audio.js';
import { Post } from '../post.js';
import { MapView } from './map.js';
import * as story from './story.js';
import { addCull, cull, cullInfo } from './cull.js';
import { renderMirror, mirrorState } from './mirror.js';
import { lightPool, warmUp } from '../warm.js';
import { showTitle } from '../title.js';
import { starScene } from '../title_scenes.js';


const $ = (id) => document.getElementById(id);
const snd = new Sound();
let mapView = null;

/* ---------------- 렌더러 ---------------- */
// ?nogl: 테스트용 (GPU 없는 환경에서 로직만 돌림)
const NOGL = /[?&]nogl/.test(location.search);
const renderer = NOGL ? { domElement: document.createElement('canvas'), shadowMap: {}, setPixelRatio() { }, setSize() { }, setRenderTarget() { }, render() { }, clear() { } }
  : new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
$('view').appendChild(renderer.domElement);
const post = new Post(renderer);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020306);
scene.fog = new THREE.FogExp2(0x020306, 0.09);
const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.08, 3400);
scene.add(camera);
const ambient = new THREE.AmbientLight(0x6a70a0, 0.13); scene.add(ambient);
const hemi = new THREE.HemisphereLight(0x405078, 0x100c08, 0.14); scene.add(hemi);
const flash = new THREE.SpotLight(0xfff0d0, 0, 24, 0.44, 0.55, 1.1);
flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.camera.near = 0.1; flash.shadow.camera.far = 24; flash.shadow.bias = -0.0008;
scene.add(flash); scene.add(flash.target);
const nearGlow = new THREE.PointLight(0xffe8c0, 0, 2.2, 1.5); scene.add(nearGlow);

const SIGN_AT = { orion: [115, 30], cassi: [343, 64], pegasus: [257, 55], pleiades: [110, 64], cygnus: [301, 28], gemini: [70, 23.5] }   // 망원경 퍼즐과 같은 자리;
const sky = makeSky(scene, { vista: { rect: [0, 0, NS_LEVEL.w, NS_LEVEL.h], y: (x, z) => z < 60.5 ? 3.2 : 0, roadX: 26, town: [230, 800] }, signs: Object.keys(SIGN_AT).map(k => ({ p: SKY[k].p, az: SIGN_AT[k][0], el: SIGN_AT[k][1] })) });
let skyK = 0; const baseFog = { c: new THREE.Color(0x020306), d: 0.09 };
// 하늘이 보이는 자리면 안개를 걷어 멀리까지 보이게
function skyUpdate(dt) {
  const c = camera.position, r = roomOf(c.x, c.z, c.y - 1.3), open = !r ? c.y > 1 : r.outdoor || r.noCeil || /사이언스 카페/.test(r.name); skyK = Math.max(0, Math.min(1, skyK + (open ? 1 : -1) * dt / .35)); if (dt > .5) skyK = open ? 1 : 0;
  const c2 = r && !open && (r.f > 0 || r.z0 > 45); sky.glass(!(open || skyK > 0)); scene.fog.density = baseFog.d * (1 - .82 * skyK); scene.fog.color.copy(baseFog.c).lerp(sky.ground, skyK); scene.background.copy(scene.fog.color); sky.update(camera, dt, open || skyK > 0 || !!c2);
}

function resize() {
  const w = Math.max(320, innerWidth), h = Math.max(200, innerHeight);
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h, 300);
}
addEventListener('resize', resize); resize();

/* ---------------- 상태 ---------------- */
let T, mats, ready = false, pool = null;
const monsters = [];                 // [엄마, 사장]
const saved = story.loadSave();
const ACTIVE = ['play', 'note', 'keypad', 'puzzle'];
const floorObjs = [];
const G = {
  state: 'title', time: 0, playT: 0, paused: false,
  flags: { deaths: 0 }, entry: '',
  fear: 0, jolt: 0, hunt: 0, red: 0, black: 1, white: 0, shake: 0, flashFlicker: 0, unlock: 0,
};
pairScares(snd, G);
const P = {
  pos: new THREE.Vector3(), yaw: 0, pitch: 0, eye: 1.6, crouch: false, run: false, flash: true, battery: 100, stamina: 1,
  hidden: null, bob: 0, stepD: 0, vel: new THREE.Vector3(), lookDir: new THREE.Vector3(0, 0, -1),
  lookingAt(p, tol) {
    const v = new THREE.Vector3(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z).normalize();
    return v.dot(this.lookDir) > Math.cos(tol);
  }
};

async function init() {
  try { await document.fonts.load('11px Galmuri11'); await document.fonts.load('bold 22px Galmuri11'); } catch (e) { }
  T = buildTextures();
  ({ mats } = buildWorld(scene, T));
  // 귀신은 스토리 단계에서 추가 (지금은 맵 확인용)
  mapView = new MapView($('mapCv'));
  story.initStory({
    G, P, snd, scene, camera, T, mats, ambient, hemi, keys, sub, showNote, noise, monsters, lightsFlicker, respawnPlayer,
    focus: () => focus, setFog, openKeypad, sky,
  });
  for (const o of scene.children) {
    if (monsters.some(m => m.M.g === o) || o === camera || o.userData.dynamic || !(o.isMesh || o.isGroup)) continue;
    o.userData.floor ??= Math.min(3, Math.max(0, Math.floor((o.position.y + 0.05) / FH)));
    floorObjs.push(o); addCull(o);
  }
  pool = lightPool(scene, [nearGlow]);
  await warmUp(renderer, scene, camera, post.rt);
  ready = true;
  respawnPlayer(start);
  scene_ = starScene({ scene, camera, flash, nearGlow, eye: new THREE.Vector3(92, 10.5, 50), aim: new THREE.Vector3(78, 14.2, 65), at: new THREE.Vector3(70.5, 26.5, 74), size: 26 });
  G.black = 1; showTitle(begin); titleTick(.016);
}
function respawnPlayer(at) {
  P.pos.set(at.x, at.y, at.z); P.yaw = at.yaw ?? 0; P.pitch = -0.05; P.hidden = null; P.crouch = false; P.climb = null; P.roll = 0;
  P.battery = Math.max(P.battery, 60); P.stamina = 1; P.vel.set(0, 0, 0);
}
function setFog(color, density) { baseFog.c.set(color); baseFog.d = density; }

/* ---------------- 입력 ---------------- */
const keys = {};
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') e.preventDefault();
  if (G.state === 'title' || G.state === 'loading') return;
  keys[e.code] = true;
  if (story.key(e)) return;
  if (G.state === 'keypad') return keypadKey(e);
  if (G.state === 'note') { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'KeyQ') closeNote(); return; }
  if (G.state === 'dead') { if (G.deadT > 2.2 && (e.code === 'KeyE' || e.code === 'Space')) revive(); return; }
  if (G.state !== 'play') return;
  if ((e.code === 'KeyM' || e.code === 'Tab') && !e.repeat) mapView.view = null;
  if ((keys['KeyM'] || keys['Tab']) && /^Digit[1-5]$/.test(e.code)) { mapView.select(+e.code.slice(5) - 1); return; }
  if (e.code === 'KeyF' && !P.hidden) { P.flash = !P.flash; snd.click(); }
  if (e.code === 'KeyE') interactPressed();
  if (e.code === 'KeyC' || e.code === 'ControlLeft') P.crouch = !P.crouch;
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('wheel', (e) => { if (G.state === 'play' && (keys['KeyM'] || keys['Tab']) && mapView) mapView.scroll(e.deltaY > 0 ? -1 : 1); }, { passive: true });
let mSkip = 0, mAvg = 0;
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || G.state === 'dead' || G.state === 'cut' || G.state === 'puzzle') return;
  // 포인터락 튐 방지: 잠근 직후 몇 이벤트 무시, 평소보다 터무니없이 큰 값은 버림
  if (mSkip > 0) { mSkip--; return; }
  const mx = e.movementX || 0, my = e.movementY || 0, mag = Math.max(Math.abs(mx), Math.abs(my));
  if (mag > 400 || (mag > 70 && mag > mAvg * 7 + 45)) { mAvg += (mag - mAvg) * 0.15; return; }
  mAvg += (mag - mAvg) * 0.25;
  const s = +($('sens').value || 1) * 0.0022;
  P.yaw -= mx * s; P.pitch -= my * s;
  P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch));
  if (P.hidden) { const f = P.hidden.data.face; P.yaw = f + Math.max(-0.7, Math.min(0.7, wrap(P.yaw - f))); P.pitch = Math.max(-0.4, Math.min(0.3, P.pitch)); }
});
renderer.domElement.addEventListener('click', () => lock());
// 난이도·감도·장 고르기는 title.js
$('pause').addEventListener('click', () => lock());
$('dead').addEventListener('click', () => { if (G.deadT > 2.2) revive(); });
$('end').addEventListener('click', () => location.reload());
function lock() {
  // 가공 안 된 마우스 입력(가속 없음)을 먼저 시도: 크롬의 순간 튐이 대부분 사라짐
  const el = renderer.domElement, plain = () => { try { const q = el.requestPointerLock(); if (q && q.catch) q.catch(() => { }); } catch (e) { } };
  try { const p = el.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(plain); } catch (e) { plain(); }
}
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (locked) { mSkip = 3; mAvg = 0; }
  G.paused = !locked && ACTIVE.includes(G.state);
  $('pause').style.display = G.paused ? 'flex' : 'none';
});
// 처음 화면: 장면 안에 제목을 쓰고 카메라를 천천히 움직인다
let scene_ = null;
function titleTick(dt) { G.time += dt; G.dt = dt; G.black = Math.max(0, G.black - dt * .9); scene_.update(G.time, dt); skyUpdate(dt); cull(camera, 3, true, scene.fog.density, dt, false); renderOnce(); }
function begin(cont) {
  snd.init(); lock(); if (scene_) { scene_.end(); scene_ = null; }
  $('title').style.display = 'none'; $('hud').style.display = 'block';
  G.black = 1;
  story.begin(cont && saved ? saved : null);
}

/* ---------------- 상호작용 ---------------- */
let focus = null;
function findFocus() {
  if (P.climb) return null;
  if (P.hidden) return P.hidden;
  let best = null, bs = 1e9;
  const cp = camera.position;
  for (const o of inter) {
    if (!o.active) continue;
    const d = cp.distanceTo(o.pos);
    if (d > 2.2) continue;
    const v = o.pos.clone().sub(cp).normalize(), dot = v.dot(P.lookDir);
    const tol = o.kind === 'door' ? (d < 1.4 ? 0.85 : 0.55) : 0.8;
    if (dot < Math.cos(tol)) continue;
    const score = d * 0.5 + (1 - dot) * 10;
    if (score >= bs) continue;
    const a = o.pos.clone().lerp(cp, 0.35);
    if (!lineOfSight({ x: cp.x, y: cp.y, z: cp.z }, { x: a.x, y: a.y, z: a.z })) continue;
    best = o; bs = score;
  }
  return best;
}
function promptFor(o) {
  const sp = story.prompt(o); if (sp) return sp;
  switch (o.kind) {
    case 'door': { const d = o.data.door; if (d.kind === 'window') return d.target > 0.5 ? (P.pos.z < d.z0 ? '[E] 창문 넘어 들어가기' : '[E] 창문 넘어 나가기') : '[E] 창문 열기'; return `[E] ${d.name} 문 ${d.target > 0.5 ? '닫기' : '열기'}`; }
    case 'hide': return P.hidden ? '[E] 나가기' : `[E] ${o.label}에 숨기`;
    case 'battery': return '[E] 건전지 줍기';
    case 'note': return `[E] ${o.label} 살펴보기`;
  }
  return '[E] ' + o.label;
}
function interactPressed() {
  const o = focus; if (!o) return;
  if (story.interact(o)) return;
  switch (o.kind) {
    case 'door': {
      const d = o.data.door;
      if (d.kind === 'keypad' && d.locked) { openKeypad(d.locked); return; }
      if (d.locked) { snd.rattle(); sub(`${d.name}: 잠겨 있다.`, 2); return; }
      if (d.kind === 'window' && d.target > 0.5) { startClimb(d); return; }
      d.target = d.target > 0.5 ? 0 : 1;
      snd.door({ x: o.pos.x, y: o.pos.y, z: o.pos.z }, d.target > 0.5);
      noise(o.pos, 8);
      break;
    }
    case 'hide': P.hidden ? leaveHide() : enterHide(o); break;
    case 'battery':
      o.active = false; o.data.mesh.visible = false; o.data.mesh.userData.gone = true; P.battery = Math.min(100, P.battery + 55); snd.pickup(); sub('건전지를 주웠다. 손전등이 밝아졌다.', 2.5); break;
    case 'note': snd.paper(); showNote(o.label, o.data.text); story.onNote(o); break;
  }
}
// 창문 넘기: 창턱을 짚고 올라가 → 몸을 숙여 통과 → 반대편 바닥으로
function startClimb(d) {
  const c = d.climb, dir = P.pos.z < c.z ? 1 : -1, b = d.f * FH;
  P.climb = { t: 0, dir, b, sill: c.sill, x0: P.pos.x, z0: P.pos.z, x: c.x, zA: c.z - dir * 0.62, zB: c.z + dir * 0.75, yaw0: P.yaw, yaw1: P.yaw + wrap((dir > 0 ? Math.PI : 0) - P.yaw), p0: P.pitch, s: 0 };
  P.crouch = false; P.vel.set(0, 0, 0); snd.step(0.3); noise(P.pos, 5);
}
function updateClimb(dt) {
  const c = P.climb; c.t += dt; const t = c.t, e = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const a = e(0, 0.45), up = e(0.4, 1.15), thru = e(0.95, 1.75), dn = e(1.6, 2.15);
  P.pos.x = c.x0 + (c.x - c.x0) * a;
  P.pos.z = c.z0 + (c.zA - c.z0) * a + (c.zB - c.zA) * thru;
  P.pos.y = c.b + (c.sill + 0.02) * up * (1 - dn);
  P.eye = 1.6 - 1.0 * up * (1 - dn);
  P.yaw = c.yaw0 + (c.yaw1 - c.yaw0) * a; P.pitch = c.p0 * (1 - a) - 0.22 * up * (1 - dn); P.roll = Math.sin(Math.min(1, thru) * Math.PI) * 0.09;
  if (c.s === 0 && t > 0.7) { c.s = 1; snd.creak({ x: c.x, y: c.b + 1, z: c.zA }); }
  if (c.s === 1 && t > 2.0) { c.s = 2; snd.step(0.6, true); noise(P.pos, 6); G.shake = Math.max(G.shake, 0.12); }
  if (t >= 2.2) { P.pos.y = c.b; P.roll = 0; P.eye = 1.6; P.climb = null; }
}
function enterHide(o) {
  P.hidden = o; P.hiddenT = 0; P.flash = false; snd.door(o.pos, false); noise(o.pos, 3);
  P.yaw = o.data.face; P.pitch = 0;
  $('slits').style.display = 'block';
}
function leaveHide() {
  const o = P.hidden; P.hidden = null; snd.door(o.pos, true); noise(o.pos, 4);
  P.pos.x = o.data.out.x; P.pos.z = o.data.out.z; P.grace = 2.5;      // 나오자마자 잡히지 않게
  $('slits').style.display = 'none';
}
function noise(p, r) { const n = { x: p.x, y: floorOfY(p.y - 0.8) * FH, z: p.z, r }; for (const m of monsters) m.hear(n); }
function lightsFlicker(dur = 1.5) { G.flashFlicker = dur; }

/* ---------------- 잡힘 / 다시 ---------------- */
G.onSpotted = () => { snd.alarm(1); G.fear = 1; story.spotted(); };
function caught(m, fromHide) {
  if (!ACTIVE.includes(G.state)) return false;
  if (P.hidden) { if (m) { m.state = 'search'; m.t = 0; m.path = null; m.targetHide = null; } return false; }   // 청소함 안에서는 어떤 경우에도 안 잡힌다
  if (m && m.tame) { story.touched(); return false; }
  for (const id of ['note', 'keypad', 'pz']) { const el = $(id); if (el) el.style.display = 'none'; }
  $('map').style.display = 'none';
  G.state = 'dead'; G.deadT = 0; G.flags.deaths++; G.catcher = m;
  if (fromHide) $('slits').style.display = 'none';
  P.flash = true; G.flashFlicker = 0;
  snd.scream(); G.shake = 1;
}
function revive() {
  G.state = 'play'; G.black = 1; $('dead').style.display = 'none';
  P.hidden = null; $('slits').style.display = 'none';
  if (G.catcher) for (const st of G.catcher.M.strands) st.visible = true;
  story.onRevive();
}

/* ---------------- UI ---------------- */
let subT = 0;
function sub(text, dur = 3) { $('sub').textContent = text; $('sub').style.opacity = 1; subT = dur; }
function showNote(title, text) { G.state = 'note'; $('noteTitle').textContent = title; $('noteBody').innerHTML = text.replace(/\n/g, '<br>'); $('note').style.display = 'flex'; }
function closeNote() { G.state = 'play'; $('note').style.display = 'none'; }
function openKeypad(kind = 'boss') { G.kpFor = kind; G.state = 'keypad'; G.entry = ''; drawKeypad(); $('kpNote').textContent = story.keypadNote(kind); $('keypad').style.display = 'flex'; snd.beep(900, 0.05); }
function closeKeypad() { G.state = 'play'; $('keypad').style.display = 'none'; }
function drawKeypad(msg) { $('kpScreen').textContent = msg || (G.entry.padEnd(4, '_').split('').join(' ')); }
function keypadKey(e) {
  if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'Escape') return closeKeypad();
  const m = e.code.match(/^(Digit|Numpad)(\d)$/);
  if (m && G.entry.length < 4) { G.entry += m[2]; snd.beep(420 + +m[2] * 95, 0.09); drawKeypad(); }
  if (e.code === 'Backspace') { G.entry = G.entry.slice(0, -1); drawKeypad(); }
  if (G.entry.length === 4) {
    if (story.keypadCode(G.kpFor, G.entry)) {
      snd.beep(1500, 0.1); setTimeout(() => snd.beep(2000, 0.15), 120); drawKeypad('OPEN');
      setTimeout(closeKeypad, 500);
    } else {
      snd.buzz(); drawKeypad('ERROR'); G.entry = ''; noise(P.pos, 16);
      setTimeout(() => G.state === 'keypad' && drawKeypad(), 700);
    }
  }
}
let lastRoom = '', roomT = 0;
function hud(dt) {
  const showMap = G.state === 'play' && (keys['KeyM'] || keys['Tab']);
  $('map').style.display = showMap ? 'flex' : 'none';
  if (showMap) mapView.draw(P, G, G.time);
  $('obj').textContent = story.objective();
  $('bat').style.width = P.battery + '%'; $('bat').style.background = P.battery < 20 ? '#a33' : '#cfc9a8';
  $('sta').style.width = P.stamina * 100 + '%'; $('staBox').style.opacity = P.stamina < 0.99 ? 1 : 0.25;
  $('prompt').textContent = focus && G.state === 'play' ? promptFor(focus) : '';
  $('dot').style.opacity = focus ? 1 : 0.35;
  $('crouchI').style.display = P.crouch ? 'block' : 'none';
  if (subT > 0) { subT -= dt; if (subT <= 0) $('sub').style.opacity = 0; }
  const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2);
  const name = r ? (r.name === '계단' ? '' : r.name) : '';
  if (name && name !== lastRoom) { $('room').textContent = name; $('room').style.opacity = 1; roomT = 2; }
  lastRoom = name || lastRoom;
  if (roomT > 0) { roomT -= dt; if (roomT <= 0) $('room').style.opacity = 0; }
  $('floorI').textContent = r && r.outdoor && r.f < 2 ? r.name : floorName(Math.min(3, Math.max(0, Math.floor((P.pos.y + 0.9) / FH))), P.pos.x, P.pos.z);
  $('unlockBox').style.display = G.unlock > 0 ? 'block' : 'none'; $('unlock').style.width = Math.min(100, G.unlock / (G.unlockMax || 1.2) * 100) + '%';
  story.hud();
}

/* ---------------- 업데이트 ---------------- */
const fwd = new THREE.Vector3(), flashDir = new THREE.Vector3(0, 0, -1);
const isOutside = () => { const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2); return !!(r && r.outdoor) || /사이언스 카페/.test(r?.name || ''); };
function update(dt) {
  G.time += dt;
  if (G.state === 'play') G.playT += dt;
  if (ACTIVE.includes(G.state)) updatePlayer(dt);
  // 문: 정문/엘리베이터는 미닫이, 객실 문은 경첩
  for (const d of doors) {
    if (d.open !== d.target) d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.4);
    doorAnim(d);
  }
  if (ACTIVE.includes(G.state)) for (const m of monsters) m.update(dt, P, { onSpotted: G.onSpotted, caught, onLeave: () => sub('발소리가 점점 멀어진다.', 3) });
  story.update(dt);
  if (props.slideRoof) { const r = props.slideRoof, d = r.target - r.open; if (d) { r.open += Math.sign(d) * Math.min(Math.abs(d), dt / 6); const k = r.open; r.g.position.x = r.x0 - r.dist * k * k * (3 - 2 * k); } }
  if (props.swings) for (const w of props.swings) w.seat.rotation.x = Math.sin(G.time * (props.wild > 0 ? 2.4 : 0.9) + w.ph) * (0.07 + Math.min(0.45, Math.max(0, props.wild || 0) * 0.12));
  if (props.wild > 0) props.wild -= dt;
  updateEvents(dt);
  updateCamera(dt);
  skyUpdate(dt);
  // 지금 층 ±1 만 그림 (바깥에선 건물 전체 외벽이 보여야 하니 1층 위로 다)
  const cf = floorOfY(camera.position.y - 1.4), out = isOutside() || G.state === 'cut';
  cull(camera, cf, out, scene.fog.density, dt, false);
  // 공포 수치 (가장 가까운 귀신)
  let md = 99, chase = false;
  for (const m of monsters) if (m.state !== 'dormant') { md = Math.min(md, m.dist(P.pos)); if (m.state === 'chase') chase = true; }
  const tgt = chase ? 1 : md < 14 ? (1 - md / 14) * 0.8 : 0;
  G.fear += (tgt - G.fear) * Math.min(1, dt * (tgt > G.fear ? 3 : 0.4));
  G.nearMonster = md; scareTick(G, dt, chase);
  snd.update(dt, G.fear, chase ? 1 : 0, 0);
  camera.getWorldDirection(fwd); snd.listener(camera.position, fwd);
  if (ACTIVE.includes(G.state) || G.state === 'cut') hud(dt);
}
function updatePlayer(dt) {
  if (P.grace > 0) P.grace -= dt;
  if (P.climb) updateClimb(dt);
  else if (P.hidden) {
    const o = P.hidden;
    P.pos.set(o.data.x, o.data.f * FH, o.data.z); P.eye = 1.55; P.hiddenT = (P.hiddenT || 0) + dt; P.stamina = Math.min(1, P.stamina + dt * 0.3);
  } else {
    const k = (c) => G.state === 'play' && keys[c];
    let mx = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), mz = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0);
    const moving = mx || mz;
    P.run = k('ShiftLeft') && moving && mz >= 0 && P.stamina > 0.05 && !P.crouch;
    if (P.run) P.stamina = Math.max(0, P.stamina - dt / 6); else P.stamina = Math.min(1, P.stamina + dt / (moving ? 9 : 5));
    if (P.stamina <= 0.05) P.tired = 1.5;
    if (P.tired > 0) { P.tired -= dt; P.run = false; }
    const sp = P.run ? 4.4 : P.crouch ? 1.3 : 2.3;
    const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
    let vx = (-sn * mz + cs * mx), vz = (-cs * mz - sn * mx); const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l;
    P.vel.x += ((moving ? vx * sp : 0) - P.vel.x) * Math.min(1, dt * 10);
    P.vel.z += ((moving ? vz * sp : 0) - P.vel.z) * Math.min(1, dt * 10);
    const ox = P.pos.x, oz = P.pos.z;
    P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
    collide(P.pos, 0.28, P.pos.y + 0.2);
    P.pos.y = groundAt(P.pos.x, P.pos.z, P.pos.y + 0.2);
    const moved = Math.hypot(P.pos.x - ox, P.pos.z - oz);
    P.eye += ((P.crouch ? 1.0 : 1.6) - P.eye) * Math.min(1, dt * 10);
    P.bob += moved * (P.run ? 2.2 : 2.6);
    P.stepD += moved;
    const stride = P.run ? 1.35 : P.crouch ? 0.8 : 1.0;
    if (P.stepD > stride) {
      P.stepD = 0;
      if (!P.crouch) { snd.step(P.run ? 0.55 : 0.28, P.run); noise(P.pos, P.run ? 12 : 3.5); }
      else snd.step(0.08);
    }
  }
  if (P.flash) P.battery = Math.max(0, P.battery - dt * 0.4);
  if (P.battery <= 0 && P.flash) { P.flash = false; sub('배터리가 다 됐다.', 2.5); }
}
function updateCamera(dt) {
  const t = G.time;
  const ov = story.cameraOverride(camera);
  if (ov) {
    if (ov === 'jump') { camera.getWorldDirection(P.lookDir); flash.position.copy(camera.position).add(new THREE.Vector3(0, -0.3, 0)); flash.target.position.copy(camera.position).add(P.lookDir); flash.intensity = 30; }
    else if (ov.flash) { flash.position.copy(camera.position); camera.getWorldDirection(fwd); flash.target.position.copy(camera.position).add(fwd); flash.intensity = ov.flash; }
    else flash.intensity = 0;
    nearGlow.intensity = 0; camera.getWorldDirection(P.lookDir); return;
  }
  let bobY = 0, bobX = 0;
  if (!P.hidden && G.state !== 'dead') { bobY = Math.sin(P.bob * 2) * 0.035 * (P.run ? 1.6 : 1); bobX = Math.cos(P.bob) * 0.02; }
  camera.position.set(P.pos.x, P.pos.y + P.eye + bobY, P.pos.z);
  camera.position.x += Math.cos(P.yaw) * bobX; camera.position.z -= Math.sin(P.yaw) * bobX;
  camera.rotation.set(0, 0, 0); camera.rotation.order = 'YXZ';
  camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
  if (G.shake > 0) { G.shake -= dt; const s = G.shake * 0.05; camera.rotation.x += (Math.random() - 0.5) * s; camera.rotation.y += (Math.random() - 0.5) * s; }
  camera.rotation.z = (P.run ? Math.sin(P.bob) * 0.012 : 0) + (P.roll || 0);
  camera.updateMatrixWorld();
  camera.getWorldDirection(P.lookDir);
  // 점프스케어 (잡은 귀신 모델)
  if (G.state === 'dead') {
    G.deadT += dt;
    const m = G.catcher || monsters[0], Mo = m.M, g = Mo.g, f = P.lookDir.clone(); f.y = 0; f.normalize();
    const dd = Math.max(0.5, 1.1 - G.deadT * 3), sc = g.scale.y;
    g.visible = true;
    g.position.set(camera.position.x + f.x * dd, camera.position.y - 2.12 * sc + Math.sin(t * 40) * 0.01, camera.position.z + f.z * dd);
    for (const st of Mo.strands) st.visible = false;
    g.rotation.y = Math.atan2(-f.x, -f.z);
    Mo.neck.rotation.set(-0.2, 0, Math.sin(t * 30) * 0.12); Mo.body.rotation.x = 0.1; Mo.armL.rotation.set(-0.55, 0, -0.35); Mo.armR.rotation.set(-0.55, 0, 0.35);
    if (Mo.variant === 'man') Mo.armR.rotation.set(-2.4, 0, 0.2);   // 망치를 치켜듦
    camera.rotation.x += (Math.random() - 0.5) * 0.06; camera.rotation.y += (Math.random() - 0.5) * 0.06; camera.updateMatrixWorld();
    G.red = Math.min(1, G.deadT * 1.2) * 0.7;
    if (G.deadT > 1.5) { G.black = Math.min(1, (G.deadT - 1.5) * 2); if (G.deadT > 1.9) $('dead').style.display = 'flex'; }
    flash.intensity = 30; flash.position.copy(camera.position); flash.target.position.copy(camera.position).add(P.lookDir);
    return;
  }
  G.red = Math.max(0, G.red - dt);
  flashDir.lerp(P.lookDir, Math.min(1, dt * 12)).normalize();
  const rt = new THREE.Vector3().crossVectors(P.lookDir, new THREE.Vector3(0, 1, 0)).normalize();
  flash.position.copy(camera.position).addScaledVector(rt, 0.18).add(new THREE.Vector3(0, -0.15, 0));
  flash.target.position.copy(flash.position).add(flashDir);
  let inten = 0;
  if (P.flash) {
    inten = P.battery < 20 ? 12 + P.battery * 0.75 : 27;
    if (P.battery < 15 && Math.random() < 0.08) inten *= 0.2;
    const md = G.nearMonster ?? 99;
    if (md < 9 && Math.random() < (1 - md / 9) * 0.35) inten *= Math.random() * 0.4;
    if (G.flashFlicker > 0) { G.flashFlicker -= dt; if (Math.random() < 0.5) inten *= Math.random() * 0.3; }
  }
  flash.intensity = inten;
  nearGlow.intensity = P.flash ? inten * 0.02 : 0; nearGlow.position.copy(camera.position);
}
function updateEvents(dt) {
  if (G.state !== 'dead') G.black = Math.max(0, G.black - dt * 0.6);
  G.white = Math.max(0, G.white - dt * 0.9);
  if (G.state !== 'play') return;
  if (Math.random() < dt / 22 && story.creepy()) {
    const r = Math.random(), p = { x: P.pos.x + (Math.random() - 0.5) * 16, y: P.pos.y + 1.5, z: P.pos.z + (Math.random() - 0.5) * 16 };
    if (r < 0.4) snd.creak(p); else if (r < 0.7) snd.knock(p, 2 + (Math.random() * 3 | 0)); else snd.whisper({ x: P.pos.x - P.lookDir.x * 1.2, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z * 1.2 });
  }
}

/* ---------------- 루프 ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'title' && scene_) return titleTick(dt);
  if (G.state === 'title' || G.state === 'loading' || !ready) return;
  if (G.paused || G.state === 'end') { renderOnce(); return; }
  step(dt);
}
function step(dt) {
  G.dt = dt;
  if (ACTIVE.includes(G.state)) focus = findFocus(); else focus = null;
  update(dt);
  renderOnce();
}
function renderOnce() {
  post.u.time.value = G.time; post.u.fear.value = G.fear; post.u.jolt.value = G.jolt; post.u.hunt.value = G.hunt; post.u.red.value = G.red; post.u.black.value = G.black; post.u.white.value = G.white;
  if (ready && G.state !== 'title') renderMirror(renderer, scene, camera);
  if (pool) pool.update(camera, G.dt || .016);
  post.render(scene, camera);
}
requestAnimationFrame(frame);
init();

window.__ns = {
  get shot() { return scene_; },
  title(n = 1, dt = .033) { for (let i = 0; i < n && scene_; i++) titleTick(dt); },
  setFog, sky,
  G, P, monsters, renderer, scene, camera, snd, mirror: mirrorState, cullInfo, inter, doors, story, keys, props,
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); },
  tp(x, y, z, yaw) { P.pos.set(x, y, z); if (yaw !== undefined) P.yaw = yaw; },
  focusObj: () => (focus = findFocus()), interact: () => { focus = findFocus(); interactPressed(); }, focus: () => (focus = findFocus()) && promptFor(focus),
};
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
