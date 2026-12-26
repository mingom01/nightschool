// 야간자율학습 — 메인 루프, 플레이어, 진행/이벤트, HUD
import * as THREE from '../lib/three.module.min.js';
import { buildTextures } from './textures.js';
import { buildWorld, setCode, inter, hides, flick, start, projector, roof } from './world.js';
import { makeSky } from './sky.js';
import { collide, groundAt, lineOfSight, doors, roomOf, floorOfY, FH, rooms, randomNavPoint } from './level.js';
import { Monster, buildMonsterModel } from './monster.js';
import { Sound, pairScares, scareTick } from './audio.js';
import { Post } from './post.js';
import { MapView } from './map.js';
import * as story from './story.js';
import * as scares from './scares.js';
import { lightPool, warmUp } from './warm.js';
import { showTitle } from './title.js';
import { boardScene } from './title_scenes.js';
let pool = null;

const $ = (id) => document.getElementById(id);
const snd = new Sound();
let mapView = null;

/* ---------------- 렌더러 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
$('view').appendChild(renderer.domElement);
const post = new Post(renderer);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
scene.fog = new THREE.FogExp2(0x000000, 0.085);
const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 3400);
scene.add(camera);
const sky = makeSky(scene, { seed: 913, moon: [.05, .5, -.86], glowAt: [1, -.35], vista: { rect: [0, 0, 61, 22], ring: 46, r0: 3, mount: 0, low: -14, town: [420, -170], roadX: -20, homes: 330, trees: 900, seed: 41 } });
const ambient = new THREE.AmbientLight(0x6a78a0, 0.16); scene.add(ambient);
const hemi = new THREE.HemisphereLight(0x405078, 0x100c08, 0.18); scene.add(hemi);

// 손전등
const flash = new THREE.SpotLight(0xfff0d0, 0, 24, 0.44, 0.55, 1.1);
flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.camera.near = 0.1; flash.shadow.camera.far = 24; flash.shadow.bias = -0.0008;
scene.add(flash); scene.add(flash.target);
const nearGlow = new THREE.PointLight(0xffe8c0, 0, 2.2, 1.5); scene.add(nearGlow);

function resize() {
  const w = Math.max(320, innerWidth), h = Math.max(200, innerHeight);
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h, 300);
}
addEventListener('resize', resize); resize();

/* ---------------- 월드 ---------------- */
let T, monster, M, code, mats;
const saved = story.loadSave();
// 플레이어가 조작 가능한(세상이 돌아가는) 상태들
const ACTIVE = ['play', 'note', 'keypad', 'piano', 'drawers', 'breaker'];
const floorObjs = [];
let shownFloor = -1;
const G = {
  state: 'title', time: 0, playT: 0, paused: false,
  flags: { chain: false, awake: false, officeOpen: false, tease: 0, piano: false, phone: false, deaths: 0 },
  digits: [null, null, null, null], entry: '',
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

// 새 게임마다 다른 번호 (1~9에서 서로 다른 네 자리: 주번·참가 번호·시간·순서로 쓰임)
function newCode() { return [...'123456789'].map(Number).sort(() => Math.random() - 0.5).slice(0, 4); }
async function init() {
  try { await document.fonts.load('11px Galmuri11'); await document.fonts.load('bold 22px Galmuri11'); } catch (e) { }
  T = buildTextures();
  code = newCode();
  ({ mats } = buildWorld(scene, T, code));
  M = buildMonsterModel(T); scene.add(M.g);
  mapView = new MapView($('mapCv'));
  monster = new Monster(M, snd);
  story.initStory({
    G, P, snd, scene, camera, sky, M, T, mats, ambient, hemi, keys, sub, showNote, noise, awaken, lightsFlicker,
    get monster() { return monster; }, code: () => code, focus: () => focus, enraged: 0,
  });
  // 층별 물체 목록 (안 보이는 층은 그리지 않음)
  for (const o of scene.children) {
    if (o === M.g || o === camera || !(o.isMesh || o.isGroup)) continue;
    o.userData.floor ??= Math.min(3, Math.max(0, Math.floor((o.position.y + 0.05) / FH)));
    floorObjs.push(o);
  }
  scares.initScares({ G, P, snd, scene, M, T, mats, sub, noise, lightsFlicker, get monster() { return monster; } });
  pool = lightPool(scene, [nearGlow]);
  await warmUp(renderer, scene, camera, post.rt);
  respawnPlayer();
  scene_ = boardScene({ scene, camera, flash, nearGlow, room: rooms.find(r => r.name === '2학년 3반'), FH, ghost: M.g });
  G.black = 1; showTitle(begin); titleTick(.016);
}
function respawnPlayer() {
  P.pos.set(start.x, start.y, start.z); P.yaw = start.yaw; P.pitch = -0.1; P.hidden = null; P.crouch = false;
  P.battery = Math.max(P.battery, 60); P.stamina = 1;
}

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
  // 안내도: 누를 때마다 내 층부터, 열려 있는 동안 1~4로 층 선택
  if ((e.code === 'KeyM' || e.code === 'Tab') && !e.repeat) mapView.view = null;
  if ((keys['KeyM'] || keys['Tab']) && /^Digit[1-4]$/.test(e.code)) { mapView.view = +e.code.slice(5) - 1; return; }
  if (e.code === 'KeyF' && !P.hidden) { P.flash = !P.flash; snd.click(); }
  if (e.code === 'KeyE') interactPressed();
  if (e.code === 'KeyC' || e.code === 'ControlLeft') P.crouch = !P.crouch;
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('wheel', (e) => { if (G.state === 'play' && (keys['KeyM'] || keys['Tab']) && mapView) mapView.scroll(e.deltaY > 0 ? -1 : 1); }, { passive: true });
let mSkip = 0, mAvg = 0;
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || G.state === 'dead') return;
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
  G.paused = !locked && (ACTIVE.includes(G.state) || G.state === 'mic' || G.state === 'roof');
  $('pause').style.display = G.paused ? 'flex' : 'none';
});

// 처음 화면: 장면 안에 제목을 쓰고 카메라를 천천히 움직인다
let scene_ = null;
function titleTick(dt) { G.time += dt; G.dt = dt; G.black = Math.max(0, G.black - dt * .9); scene_.update(G.time, dt); renderOnce(); }
function begin(cont) {
  snd.init(); lock(); if (scene_) { scene_.end(); scene_ = null; }
  $('title').style.display = 'none'; $('hud').style.display = 'block';
  G.state = 'play'; G.black = 1;
  if (cont && saved) {
    code = saved.code; setCode(code); story.applySave(saved);
    G.flags.tease = 2;
    if (G.flags.awake) { const r = rooms.find(r => r.name === '동아리실'); monster.wake(randomNavPoint(r.f, r)); monster.wait = 6; }
    story.chapter(G.flags.chapter, true);
    sub('2시 13분. 아까 그대로다.', 3);
    return;
  }
  story.clearSave(); story.newOrder();
  sub('깜빡 잠들었다.', 3.5);
  setTimeout(() => sub('불이 다 꺼졌네. 휴대폰 손전등이라도 켜자. [F]', 4), 3800);
  setTimeout(() => sub('책상에 쪽지가 있다. [E]', 4), 8500);
  setTimeout(() => story.chapter(1, true), 300);
}

/* ---------------- 상호작용 ---------------- */
let focus = null;
function findFocus() {
  if (P.hidden) return P.hidden;
  let best = null, bs = 1e9;
  const cp = camera.position;
  for (const o of inter) {
    if (!o.active) continue;
    const d = cp.distanceTo(o.pos);
    if (d > 2.2) continue;
    const v = o.pos.clone().sub(cp).normalize(), dot = v.dot(P.lookDir);
    const tol = o.kind === 'door' ? 0.55 : 0.8;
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
    case 'door': { const d = o.data.door; if (d.locked === 'keypad' && !G.flags.officeOpen) return `[E] ${d.name} (도어락)`; return `[E] ${d.name} 문 ${d.target > 0.5 ? '닫기' : '열기'}`; }
    case 'hide': return P.hidden ? '[E] 나가기' : '[E] 청소함에 숨기';
    case 'battery': return '[E] 건전지 줍기';
    case 'note': return `[E] ${o.label} 살펴보기`;
    case 'key': return '[E] 현관 열쇠 챙기기';
    case 'front': return G.flags.hasKey ? '[E 누르고 있기] 자물쇠 풀기' : '[E] 현관문';
    case 'piano': return '[E] 건반 누르기';
  }
  return '[E]';
}
function interactPressed() {
  const o = focus; if (!o) return;
  if (story.interact(o)) return;
  switch (o.kind) {
    case 'door': {
      const d = o.data.door;
      if (d.locked === 'keypad' && !G.flags.officeOpen) { openKeypad(); return; }
      d.target = d.target > 0.5 ? 0 : 1;
      snd.door({ x: o.pos.x, y: o.pos.y, z: o.pos.z }, d.target > 0.5);
      noise(o.pos, 8);
      break;
    }
    case 'hide': P.hidden ? leaveHide() : enterHide(o); break;
    case 'battery':
      o.active = false; o.data.mesh.visible = false; o.data.mesh.userData.gone = true; P.battery = Math.min(100, P.battery + 55); snd.pickup(); sub('건전지를 주웠다. 손전등이 밝아졌다.', 2.5); break;
    case 'note':
      snd.paper(); showNote(o.label, o.data.text);
      story.onNote(o);
      break;
    case 'key':
      o.active = false; o.data.mesh.visible = false; o.data.mesh.userData.gone = true; G.flags.hasKey = true; snd.pickup(); keyEvent(); break;
    case 'front':
      if (!G.flags.hasKey) {
        snd.rattle();
        if (!G.flags.chain) { G.flags.chain = true; sub('쇠사슬로 칭칭 감겨 있다. 자물쇠... 열쇠가 필요하다.', 3.5); setTimeout(() => { sub('당직 선생님... 교무실에 열쇠가 있을 거야.', 3.5); }, 3600); setTimeout(awaken, 2500); }
        else sub('자물쇠가 잠겨 있다. 교무실의 현관 열쇠가 필요하다.', 2.5);
      }
      break;
    case 'piano': {
      const n = [60, 63, 66, 67, 70][Math.random() * 5 | 0]; snd.piano(o.pos, n, 0.7); noise(o.pos, 18); break;
    }
  }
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

/* ---------------- 소음 ---------------- */
function noise(p, r) { if (monster) monster.hear({ x: p.x, y: floorOfY(p.y - 0.8) * FH, z: p.z, r }); }

/* ---------------- 이벤트 ---------------- */
function lightsFlicker(dur = 1.5) { G.flashFlicker = dur; for (const f of flick) f.t = dur; }
function awaken() {
  if (G.flags.awake) return;
  G.flags.awake = true;
  lightsFlicker(2.2);
  snd.distantScream({ x: 30, y: FH + 1.5, z: 5 });
  setTimeout(() => {
    const far = randomNavPoint(1, rooms.find(r => r.name === '2학년 1반'));
    monster.wake(far);
    sub('위층에서 무언가 끌리는 소리가 난다.', 3.5);
  }, 2600);
}
function keyEvent() {
  sub('현관 열쇠를 챙겼다.', 2.5);
  lightsFlicker(2.5);
  snd.alarm(0.8);
  setTimeout(() => {
    sub('그것이 알아챘다. 빨리 현관으로!', 3);
    if (monster.state !== 'chase') { monster.state = 'patrol'; monster.goTo(P.pos, 'investigate', 2.7); }
  }, 1200);
}
G.onSpotted = () => {};
monsterHooks();
function monsterHooks() {
  G.onSpotted = () => { snd.alarm(1); G.fear = 1; };
}
function caught(m, fromHide) {
  if (!ACTIVE.includes(G.state)) return false;
  if (P.hidden) { if (m) { m.state = 'search'; m.t = 0; m.path = null; m.targetHide = null; } return false; }   // 청소함 안에서는 어떤 경우에도 안 잡힌다
  // 쪽지·도어락·피아노 등 창이 열려 있으면 닫고 잡힘
  for (const id of ['note', 'keypad', 'pianoUI', 'drawerUI', 'breakerUI']) { const el = $(id); if (el) el.style.display = 'none'; }
  $('map').style.display = 'none';
  G.state = 'dead'; G.deadT = 0; G.flags.deaths++;
  if (fromHide) { $('slits').style.display = 'none'; }
  P.flash = true; G.flashFlicker = 0;
  snd.scream(); G.shake = 1;
}
function revive() {
  G.state = 'play'; G.black = 1; $('dead').style.display = 'none';
  P.hidden = null; $('slits').style.display = 'none';
  for (const st of M.strands) st.visible = true;
  respawnPlayer();
  // 괴물은 먼 곳(다른 층 끝)에서 다시
  const r = rooms.find(r => r.name === (Math.random() < 0.5 ? '과학실' : '동아리실')), f = r.f;
  monster.respawn(randomNavPoint(f, r));
  monster.wait = G.flags.chapter >= 2 ? 7 : 3;
  sub('다시, 2시 13분.', 3);
  story.onRevive();
}
function escape() {
  G.state = 'end';
  document.exitPointerLock && document.exitPointerLock();
  const t = G.playT | 0;
  $('endTime').textContent = `탈출 시간 ${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')} · 잡힌 횟수 ${G.flags.deaths}`;
  $('end').style.display = 'flex'; $('hud').style.display = 'none';
}

/* ---------------- UI ---------------- */
let subT = 0;
function sub(text, dur = 3) { $('sub').textContent = text; $('sub').style.opacity = 1; subT = dur; }
function showNote(title, text) { G.state = 'note'; $('noteTitle').textContent = title; $('noteBody').innerHTML = text.replace(/\n/g, '<br>'); $('note').style.display = 'flex'; }
function closeNote() { G.state = 'play'; $('note').style.display = 'none'; }
function openKeypad() { G.state = 'keypad'; G.entry = ''; drawKeypad(); $('keypad').style.display = 'flex'; snd.beep(900, 0.05); }
function closeKeypad() { G.state = 'play'; $('keypad').style.display = 'none'; }
function drawKeypad(msg) { $('kpScreen').textContent = msg || (G.entry.padEnd(4, '_').split('').join(' ')); }
function keypadKey(e) {
  if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'Escape') return closeKeypad();
  const m = e.code.match(/^(Digit|Numpad)(\d)$/);
  if (m && G.entry.length < 4) { G.entry += m[2]; snd.beep(1100 + +m[2] * 40, 0.06); flashKey(m[2]); drawKeypad(); }
  if (e.code === 'Backspace') { G.entry = G.entry.slice(0, -1); drawKeypad(); }
  if (G.entry.length === 4 || e.code === 'Enter') {
    if (G.entry === code.join('')) {
      snd.beep(1500, 0.1); setTimeout(() => snd.beep(2000, 0.15), 120);
      G.flags.officeOpen = true; drawKeypad('OPEN');
      const d = doors.find(d => d.kind === 'office'); d.locked = null; d.target = 1; snd.door({ x: (d.x0 + d.x1) / 2, y: 1.2, z: 10.25 }, true);
      setTimeout(closeKeypad, 500);
    } else if (G.entry.length === 4) {
      snd.buzz(); drawKeypad('ERROR'); G.entry = ''; noise(P.pos, 16);
      setTimeout(() => G.state === 'keypad' && drawKeypad(), 700);
    }
  }
}
function flashKey(k) { const b = document.querySelector(`#kpKeys [data-k="${k}"]`); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); } }
function objective() {
  return story.objective();
  const f = G.flags;
  if (!f.chain) return '1층 중앙 현관으로 가자';
  if (f.hasKey) return '중앙 현관 자물쇠를 풀고 탈출하자!';
  if (!f.officeOpen) return `교무실 도어락 비밀번호를 찾자 (${G.digits.filter(d => d !== null).length}/4)`;
  return '교무실 열쇠함에서 현관 열쇠를 찾자';
}
let lastRoom = '', roomT = 0;
function hud(dt) {
  const showMap = G.state === 'play' && (keys['KeyM'] || keys['Tab']);
  $('map').style.display = showMap ? 'flex' : 'none';
  if (showMap) mapView.draw(P, G, G.time);
  $('obj').textContent = objective();
  $('code').textContent = G.flags.guest && !G.flags.officeOpen ? '비밀번호  ' + G.digits.map(d => d === null ? '_' : d).join(' ') : '';
  $('bat').style.width = P.battery + '%'; $('bat').style.background = P.battery < 20 ? '#a33' : '#cfc9a8';
  $('sta').style.width = P.stamina * 100 + '%'; $('staBox').style.opacity = P.stamina < 0.99 ? 1 : 0.25;
  $('prompt').textContent = focus && G.state === 'play' ? promptFor(focus) : '';
  $('dot').style.opacity = focus ? 1 : 0.35;
  $('crouchI').style.display = P.crouch ? 'block' : 'none';
  if (subT > 0) { subT -= dt; if (subT <= 0) $('sub').style.opacity = 0; }
  const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2); const name = r ? r.name : '';
  if (name && name !== lastRoom && name !== '계단' && G.state !== 'roof') { $('room').textContent = name; $('room').style.opacity = 1; roomT = 2; }
  lastRoom = name || lastRoom;
  if (roomT > 0) { roomT -= dt; if (roomT <= 0) $('room').style.opacity = 0; }
  $('unlockBox').style.display = G.unlock > 0 ? 'block' : 'none'; $('unlock').style.width = (G.unlock / 1.2 * 100) + '%';
  story.hud();
}

/* ---------------- 업데이트 ---------------- */
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), flashDir = new THREE.Vector3(0, 0, -1);
function update(dt) {
  G.time += dt;
  if (G.state === 'play') G.playT += dt;
  if (ACTIVE.includes(G.state)) updatePlayer(dt);
  // 문
  for (const d of doors) {
    if (d.open !== d.target) { d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.6); }
    d.mesh.position.x = d.home + d.open * (d.x1 - d.x0) * 0.9;
  }
  if (ACTIVE.includes(G.state)) monster.update(dt, P, { onSpotted: G.onSpotted, caught, onLeave: () => sub('발소리가 점점 멀어진다.', 3) });
  story.update(dt);
  scares.update(dt);
  updateEvents(dt);
  updateCamera(dt);
  sky.update(camera, dt, !!roof.group?.visible);
  // 지금 층과 바로 위아래 층만 그림 (계단으로 보이는 범위)
  const cf = floorOfY(camera.position.y - 1.4);
  if (cf !== shownFloor) { shownFloor = cf; for (const o of floorObjs) o.visible = !o.userData.gone && (o.userData.floor === 99 || Math.abs(o.userData.floor - cf) <= 1); }
  // 공포 수치
  const md = monster.state === 'dormant' ? 99 : monster.dist(P.pos);
  const tgt = monster.state === 'chase' ? 1 : md < 14 ? (1 - md / 14) * 0.8 : 0;
  G.fear += (tgt - G.fear) * Math.min(1, dt * (tgt > G.fear ? 3 : 0.4));
  let hum = 0; for (const f of flick) if (f.light.intensity > 0) hum = Math.max(hum, 1 - f.light.position.distanceTo(camera.position) / 8);
  const chase = monster.state === 'chase' && ACTIVE.includes(G.state); scareTick(G, dt, chase);
  snd.update(dt, G.fear, chase ? 1 : monster.state === 'search' ? 0.3 : 0, Math.max(0, hum));
  camera.getWorldDirection(fwd); snd.listener(camera.position, fwd);
  if (ACTIVE.includes(G.state) || G.state === 'mic' || G.state === 'cut' || G.state === 'roof') hud(dt);
}

function updatePlayer(dt) {
  if (P.grace > 0) P.grace -= dt;
  if (P.hidden) {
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
  // 배터리
  if (P.flash) P.battery = Math.max(0, P.battery - dt * 0.42);
  if (P.battery <= 0 && P.flash) { P.flash = false; sub('배터리가 다 됐다.', 2.5); }
}

function updateCamera(dt) {
  const t = G.time;
  const ov = story.cameraOverride(camera);
  if (ov) {
    // 컷신: 로비에서는 현관문 쪽을 비춤
    if (ov === 'lobby') { flash.position.set(30.6, 2.2, 3.2); flash.target.position.set(30, 0.95, 0.6); flash.intensity = 26; }
    else if (ov === 'jump') { camera.getWorldDirection(P.lookDir); flash.position.copy(camera.position).add(new THREE.Vector3(0, -0.3, 0)); flash.target.position.copy(camera.position).add(P.lookDir); flash.intensity = 30; }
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
  camera.rotation.z = P.run ? Math.sin(P.bob) * 0.012 : 0;
  camera.updateMatrixWorld();
  camera.getWorldDirection(P.lookDir);

  // 점프스케어
  if (G.state === 'dead') {
    G.deadT += dt;
    const g = M.g, f = P.lookDir.clone(); f.y = 0; f.normalize();
    const dd = Math.max(0.5, 1.1 - G.deadT * 3);
    g.visible = true;
    g.position.set(camera.position.x + f.x * dd, camera.position.y - 2.12 + Math.sin(t * 40) * 0.01, camera.position.z + f.z * dd);
    for (const st of M.strands) st.visible = false;
    g.rotation.y = Math.atan2(-f.x, -f.z);
    M.neck.rotation.set(-0.2, 0, Math.sin(t * 30) * 0.12); M.body.rotation.x = 0.1; M.armL.rotation.set(-0.55, 0, -0.35); M.armR.rotation.set(-0.55, 0, 0.35);
    camera.rotation.x += (Math.random() - 0.5) * 0.06; camera.rotation.y += (Math.random() - 0.5) * 0.06; camera.updateMatrixWorld();
    G.red = Math.min(1, G.deadT * 1.2) * 0.7;
    if (G.deadT > 1.5) { G.black = Math.min(1, (G.deadT - 1.5) * 2); if (G.deadT > 1.9) $('dead').style.display = 'flex'; }
    flash.intensity = 30; flash.position.copy(camera.position); flash.target.position.copy(camera.position).add(P.lookDir);
    return;
  }
  G.red = Math.max(0, G.red - dt);

  // 손전등: 카메라 방향을 살짝 늦게 따라감
  flashDir.lerp(P.lookDir, Math.min(1, dt * 12)).normalize();
  const rt = new THREE.Vector3().crossVectors(P.lookDir, new THREE.Vector3(0, 1, 0)).normalize();
  flash.position.copy(camera.position).addScaledVector(rt, 0.18).add(new THREE.Vector3(0, -0.15, 0));
  flash.target.position.copy(flash.position).add(flashDir);
  let inten = 0;
  if (P.flash) {
    inten = P.battery < 20 ? 14 + P.battery * 0.9 : 32;
    if (P.battery < 15 && Math.random() < 0.08) inten *= 0.2;
    const md = monster.state === 'dormant' ? 99 : monster.dist(P.pos);
    if (md < 9 && Math.random() < (1 - md / 9) * 0.35) inten *= Math.random() * 0.4;
    if (G.flashFlicker > 0) { G.flashFlicker -= dt; if (Math.random() < 0.5) inten *= Math.random() * 0.3; }
  }
  flash.intensity = inten;
  nearGlow.intensity = P.flash ? inten * 0.02 : 0; nearGlow.position.copy(camera.position);
}

function updateEvents(dt) {
  G.black = Math.max(0, G.black - dt * 0.6 * (G.state === 'dead' ? 0 : 1));
  if (G.state === 'dead') G.black = Math.min(1, G.black + dt * 0);
  // 형광등 깜빡임
  for (const f of flick) {
    f.t -= dt;
    let on = f.t > 0 ? Math.random() < 0.4 : Math.random() > 0.02;
    if (Math.random() < 0.005) f.t = 0.3 + Math.random() * 0.5;
    if (!G.flags.awake && f.light.position.y < 3) on = on && false;
    f.light.intensity = on ? f.base : 0;
    f.mesh.material.color.setScalar(on ? 1 : 0.25);
  }
  if (G.state !== 'play') return;
  const px = P.pos.x, pz = P.pos.z, pf = floorOfY(P.pos.y + 0.2);
  // 복도 끝에 서 있는 형체 (예고)
  if (G.flags.tease === 0 && pf === 1 && pz > 10.4 && px > 20) {
    G.flags.tease = 1; G.teaseT = 0;
    M.g.visible = true; monster.pos.set(5.6, FH, 12.7); monster.yaw = Math.PI / 2; monster.animate(0.016, false);
  }
  if (G.flags.tease === 1) {
    G.teaseT += dt;
    const seen = P.lookingAt({ x: 5.6, y: FH + 1.7, z: 12.7 }, 0.2) && P.flash;
    if ((seen && G.teaseT > 0.6) || G.teaseT > 6) {
      G.flags.tease = 2; lightsFlicker(0.8); G.flashFlicker = 0.9;
      setTimeout(() => { if (monster.state === 'dormant') { M.g.visible = false; monster.pos.set(42, 0, 19); } }, 350);
      if (seen) { snd.jolt(0.8); }
    }
  }
  // 늦장 부리면 깨어남
  if (!G.flags.awake && G.playT > 170) awaken();
  // 교무실 앞 전화벨
  if (!G.flags.phone && G.flags.awake && pf === 0 && px > 12 && px < 26 && pz > 10.5) { G.flags.phone = true; snd.phone({ x: 18, y: 1, z: 5 }); noise({ x: 18, y: 0.5, z: 5 }, 14); }
  // 4층 시청각실 영사기가 혼자 켜짐 (④ 단서)
  if (!projector.on && pf === 3 && pz > 10.4) {
    projector.on = true; projector.mat.color.set(0xffffff); projector.light.intensity = 9; projector.note.active = true;
    snd.click(); setTimeout(() => snd.creak(projector.pos), 200); noise(projector.pos, 10);
    sub('어디선가 영사기 돌아가는 소리가 난다.', 3.5);
  }
  if (projector.on) projector.light.intensity = Math.random() < 0.06 ? 2 : 9;
  // 음악실 피아노
  if (!G.flags.piano && G.flags.awake && pf === 1 && px > 38 && pz > 10.5) {
    G.flags.piano = true;
    [0, 0.5, 1.0, 1.9, 2.3].forEach((d, i) => setTimeout(() => snd.piano({ x: 49.5, y: FH + 1, z: 2 }, [64, 63, 64, 59, 62][i], 0.5), d * 1000));
  }
  // 무작위 소음
  if (Math.random() < dt / 25 && G.flags.awake) {
    const r = Math.random(), p = { x: P.pos.x + (Math.random() - 0.5) * 16, y: P.pos.y + 1.5, z: P.pos.z + (Math.random() - 0.5) * 16 };
    if (r < 0.4) snd.creak(p); else if (r < 0.7) snd.knock(p, 2 + (Math.random() * 3 | 0)); else if (monster.dist(P.pos) > 15) { const b = P.lookDir; snd.whisper({ x: P.pos.x - b.x * 1.2, y: P.pos.y + 1.6, z: P.pos.z - b.z * 1.2 }); }
  }
}

/* ---------------- 루프 ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.state === 'title' && scene_) return titleTick(dt);
  if (G.state === 'title' || G.state === 'loading' || !monster) return;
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
  scares.render(renderer, scene, camera);
  if (pool) pool.update(camera, G.dt || .016);
  post.render(scene, camera);
}
requestAnimationFrame(frame);
init();

// 디버그 훅
window.__ns = {
  get shot() { return scene_; },
  title(n = 1, dt = .033) { for (let i = 0; i < n && scene_; i++) titleTick(dt); },
  G, P, snd, get monster() { return monster; }, renderer, scene, post, update: (dt) => update(dt), render: () => renderOnce(), code: () => code, inter, doors,
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); },
  tp(x, y, z, yaw) { P.pos.set(x, y, z); if (yaw !== undefined) P.yaw = yaw; },
  start() { snd.init(); $('title').style.display = 'none'; $('hud').style.display = 'block'; G.state = 'play'; },
  focusObj: () => (focus = findFocus()), awaken, keys, story, interact: () => { focus = findFocus(); interactPressed(); }, focus: () => (focus = findFocus()) && promptFor(focus),
};
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
