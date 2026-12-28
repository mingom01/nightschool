// 4장 막차: 메인 루프, 플레이어, 역장, HUD
import { ST, stOf, FLOOR_NAMES } from './config.js';           // 반드시 맨 먼저 (맵 크기 설정)
import * as THREE from '../../lib/three.module.min.js';
import { buildTextures } from '../textures.js';
import { buildWorld, inter, props } from './world.js';
import { collide, groundAt, lineOfSight, doors, roomOf, floorOfY, FH } from '../level.js';
import { Sound, pairScares, scareTick } from '../audio.js';
import { Post } from '../post.js';
import { MapView } from './map.js';
import * as story from './story.js';
import * as scares from './scares.js';
import * as train from './train.js';
import * as psd from './psd.js';
import * as sfx from './sfx.js';
import * as ui from './ui.js';
import * as lv from '../level.js';
import { loop as loopS } from './loop.js';
import { makeBoss } from './boss.js';
import { lightPool, warmUp } from '../warm.js';
import { addCull, cull, cullInfo } from '../science/cull.js';
import { showTitle } from '../title.js';
import { ledScene } from '../title_scenes.js';
const tr = train.tr, $ = (id) => document.getElementById(id), snd = new Sound();
let pool = null, mapView = null;

/* ---------------- 렌더러 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
$('view').appendChild(renderer.domElement);
const post = new Post(renderer), scene = new THREE.Scene();
scene.background = new THREE.Color(0x030303); scene.fog = new THREE.FogExp2(0x030303, .05);
const camera = new THREE.PerspectiveCamera(72, 16 / 9, .06, 220); scene.add(camera);
const ambient = new THREE.AmbientLight(0x9aa8b8, .3), hemi = new THREE.HemisphereLight(0xc8d0d8, 0x2a2620, .2); scene.add(ambient, hemi);
const flash = new THREE.SpotLight(0xfff0d0, 0, 24, .44, .55, 1.1);
flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.camera.near = .1; flash.shadow.camera.far = 24; flash.shadow.bias = -.0008; scene.add(flash, flash.target);
const nearGlow = new THREE.PointLight(0xffe8c0, 0, 2.2, 1.5); scene.add(nearGlow);
function resize() { const w = Math.max(320, innerWidth), h = Math.max(200, innerHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h, 300); }
addEventListener('resize', resize); resize();

/* ---------------- 상태 ---------------- */
const monsters = [], saved = story.loadSave(), ACTIVE = ['play', 'note', 'panel'], objs = [];
const G = { state: 'title', time: 0, playT: 0, paused: false, flags: { deaths: 0 }, fear: 0, jolt: 0, hunt: 0, red: 0, black: 1, white: 0, shake: 0, flashFlicker: 0, unlock: 0, lid: 0, dim: 0, st: 0 };
pairScares(snd, G);
const P = {
  pos: new THREE.Vector3(), yaw: 0, pitch: 0, eye: 1.6, crouch: false, run: false, flash: false, battery: 100, stamina: 1, hidden: null, bob: 0, stepD: 0, vel: new THREE.Vector3(), lookDir: new THREE.Vector3(0, 0, -1),
  lookingAt(p, tol) { const v = new THREE.Vector3(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z).normalize(); return v.dot(this.lookDir) > Math.cos(tol); },
};
async function init() {
  try { await document.fonts.load('11px Galmuri11'); await document.fonts.load('9px Galmuri11'); } catch (e) { }
  const T = buildTextures(), { mats } = buildWorld(scene, T); sfx.initSfx(snd);
  const C = { G, P, snd, scene, camera, T, mats, ambient, hemi, keys, sub, showNote, noise, monsters, lightsFlicker, respawnPlayer, warp, focus: () => focus, shift(d) { if (!C.keep) { P.pos.add(d); camera.position.add(d); pool && pool.snap(); } } };
  train.buildTrain(C);
  const boss = makeBoss(snd, C); scene.add(boss.M.g); monsters.push(boss); C.boss = boss;
  ui.initUi(C); mapView = new MapView($('mapCv')); story.initStory(C); scares.initScares(C);
  for (const o of scene.children) {
    if (o === camera || o.userData.dynamic || !(o.isMesh || o.isGroup)) continue;
    o.userData.floor ??= Math.min(1, Math.max(0, Math.floor((o.position.y + .05) / FH)));
    addCull(o); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); objs.push({ o, st: b.isEmpty() ? -1 : stOf(c.x, c.z) });
  }
  pool = lightPool(scene, [nearGlow], 5); C.pool = pool;
  await warmUp(renderer, scene, camera, post.rt);
  train.place(0); train.snapDoors(true); setStation(0);
  scene_ = ledScene({ scene, camera, flash, nearGlow, at: new THREE.Vector3(ST[0].ox + 24, 2.12, ST[0].oz + 15.3), eye: new THREE.Vector3(ST[0].ox + 29.5, 1.5, ST[0].oz + 18.6) });
  G.black = 1; showTitle(begin); titleTick(.016);
}
// 지금 있는 역에 맞춰 안개와 밝기를 바꾼다
const fogC = new THREE.Color();
export function setStation(s) { G.st = s; const q = ST[s]; ambient.color.set(q.amb[0]); G.amb = q.amb[1]; G.hemi = q.hemi; fogC.set(q.fog[0]); scene.fog.density = q.fog[1]; for (const l of props.lights) l.userData.here = l.userData.st === s; }
function warp(p, yaw) { P.pos.set(p.x, p.y, p.z); if (yaw !== undefined) P.yaw = yaw; P.vel.set(0, 0, 0); pool && pool.snap(); }
function respawnPlayer(at) { warp(at, at.yaw ?? 0); P.pitch = -.03; P.hidden = null; P.crouch = false; P.battery = Math.max(P.battery, 60); P.stamina = 1; $('slits').style.display = 'none'; }

/* ---------------- 입력 ---------------- */
const keys = {};
addEventListener('keydown', (e) => {
  if (e.code === 'Tab' || (G.state === 'panel' && /^(Arrow|Space|Backspace)/.test(e.code))) e.preventDefault();
  if (G.state === 'title') return;
  keys[e.code] = true;
  if (G.state === 'panel') return ui.panelKey(e);
  if (story.key(e)) return;
  if (G.state === 'note') { if (!e.repeat && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'KeyQ')) closeNote(); return; }
  if (G.state === 'dead') { if (G.deadT > 2.2 && (e.code === 'KeyE' || e.code === 'Space')) revive(); return; }
  if (G.state !== 'play' || e.repeat) return;
  if (e.code === 'KeyM' || e.code === 'Tab') mapView.view = null;
  if ((keys.KeyM || keys.Tab) && /^Digit[12]$/.test(e.code)) { mapView.view = +e.code.slice(5) - 1; return; }
  if (e.code === 'KeyF' && !P.hidden) { P.flash = !P.flash && P.battery > 0; snd.click(); }
  if (e.code === 'KeyE') interactPressed();
  if (e.code === 'KeyC' || e.code === 'ControlLeft') P.crouch = !P.crouch;
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('wheel', (e) => { if (G.state === 'play' && (keys.KeyM || keys.Tab)) mapView.scroll(e.deltaY > 0 ? -1 : 1); }, { passive: true });
let mSkip = 0, mAvg = 0;
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || !['play', 'note'].includes(G.state)) return;
  if (mSkip > 0) { mSkip--; return; }
  const mx = e.movementX || 0, my = e.movementY || 0, mag = Math.max(Math.abs(mx), Math.abs(my));
  if (mag > 400 || (mag > 70 && mag > mAvg * 7 + 45)) { mAvg += (mag - mAvg) * .15; return; }
  mAvg += (mag - mAvg) * .25; if (G.state !== 'play') return;
  const s = +($('sens').value || 1) * .0022; P.yaw -= mx * s; P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch - my * s));
  if (P.hidden) { const f = P.hidden.data.face; P.yaw = f + Math.max(-.7, Math.min(.7, wrap(P.yaw - f))); P.pitch = Math.max(-.4, Math.min(.3, P.pitch)); }
});
renderer.domElement.addEventListener('click', () => lock());
$('pause').addEventListener('click', () => lock());
$('dead').addEventListener('click', () => { if (G.deadT > 2.2) revive(); });
$('end').addEventListener('click', () => location.reload());
function lock() {
  const el = renderer.domElement, plain = () => { try { const q = el.requestPointerLock(); if (q && q.catch) q.catch(() => { }); } catch (e) { } };
  try { const p = el.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(plain); } catch (e) { plain(); }
}
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === renderer.domElement; if (on) { mSkip = 3; mAvg = 0; } G.paused = !on && ACTIVE.includes(G.state); $('pause').style.display = G.paused ? 'flex' : 'none'; });
let scene_ = null;
function titleTick(dt) { G.time += dt; G.dt = dt; G.black = Math.max(0, G.black - dt * .9); scene_.update(G.time, dt); train.update(dt); psd.update(0); light(); visible(0, dt, true); renderOnce(); }
function begin(cont) {
  snd.init(); lock(); if (scene_) { scene_.end(); scene_ = null; }
  $('title').style.display = 'none'; $('hud').style.display = 'block'; G.black = 1; G.jolt = 0;
  story.begin(cont && saved ? saved : null);
}

/* ---------------- 상호작용 ---------------- */
let focus = null;
function findFocus() {
  if (P.hidden) return P.hidden;
  let best = null, bs = 1e9; const cp = camera.position;
  for (const o of inter) {
    if (!o.active) continue; const d = cp.distanceTo(o.pos); if (d > (o.data.far || 2.2)) continue;
    const v = o.pos.clone().sub(cp).normalize(), dot = v.dot(P.lookDir); if (dot < Math.cos(o.kind === 'door' ? .55 : .8)) continue;
    const score = d * .5 + (1 - dot) * 10; if (score >= bs) continue;
    const a = o.pos.clone().lerp(cp, .35); if (!lineOfSight(cp, a)) continue;
    best = o; bs = score;
  }
  return best;
}
function promptFor(o) {
  const sp = story.prompt(o); if (sp !== undefined && sp !== null) return sp;
  switch (o.kind) {
    case 'door': { const d = o.data.door; return `[E] ${d.name} 문 ${d.target > .5 ? '닫기' : '열기'}`; }
    case 'hide': return P.hidden ? '[E] 나가기' : `[E] ${o.label}에 숨기`;
    case 'battery': return '[E] 건전지 줍기';
    case 'note': return `[E] ${o.label} 살펴보기`;
  }
  return `[E] ${o.label}`;
}
function interactPressed() {
  const o = focus; if (!o) return; if (story.interact(o)) return;
  switch (o.kind) {
    case 'door': { const d = o.data.door; if (d.locked) { snd.rattle(); sub(`${d.name}: 잠겨 있다.`, 2); return; } d.target = d.target > .5 ? 0 : 1; snd.door(o.pos, d.target > .5); noise(o.pos, 7); break; }
    case 'hide': P.hidden ? leaveHide() : enterHide(o); break;
    case 'battery': o.active = false; o.data.mesh.visible = false; o.data.mesh.userData.gone = true; P.battery = Math.min(100, P.battery + 55); snd.pickup(); sub('건전지를 주웠다.', 2.5); break;
    case 'note': snd.paper(); showNote(o.data.title || o.label, o.data.text); story.onNote(o); break;
  }
}
function enterHide(o) { P.hidden = o; P.hiddenT = 0; P.flash = false; snd.door(o.pos, false); P.yaw = o.data.face; P.pitch = 0; $('slits').style.display = 'block'; }
function leaveHide() { const o = P.hidden; P.hidden = null; snd.door(o.pos, true); P.pos.x = o.data.out.x; P.pos.z = o.data.out.z; P.grace = 2.5; $('slits').style.display = 'none'; }
function noise(p, r) { if (train.inside(p)) return; const n = { x: p.x, y: floorOfY(p.y - .8) * FH, z: p.z, r }; for (const m of monsters) m.hear(n); }
function lightsFlicker(d = 1.5) { G.dimT = d; G.flashFlicker = d; }

/* ---------------- 잡힘 / 다시 ---------------- */
G.onSpotted = () => { snd.alarm(1); G.fear = 1; };
function caught(m) {
  if (!ACTIVE.includes(G.state) || P.hidden || train.inside(P.pos)) { m.state = 'search'; m.t = 0; m.path = null; m.targetHide = null; return false; }
  $('note').style.display = 'none'; ui.closePanel(); $('map').style.display = 'none';
  G.state = 'dead'; G.deadT = 0; G.flags.deaths++; G.catcher = m; G.flashFlicker = 0; snd.scream(); G.shake = 1;
}
function revive() { G.state = 'play'; G.black = 1; $('dead').style.display = 'none'; P.hidden = null; $('slits').style.display = 'none'; story.onRevive(); }

/* ---------------- UI ---------------- */
let subT = 0;
function sub(t, d = 3) { $('sub').textContent = t; $('sub').style.opacity = 1; subT = d; }
function showNote(title, text) { G.state = 'note'; $('noteTitle').textContent = title; $('noteBody').innerHTML = text.replace(/\n/g, '<br>'); $('note').style.display = 'flex'; }
function closeNote() { G.state = 'play'; $('note').style.display = 'none'; story.onNoteClose(); }
let lastRoom = '', roomT = 0;
function hud(dt) {
  const showMap = G.state === 'play' && !G.flags.fin && (keys.KeyM || keys.Tab); $('map').style.display = showMap ? 'flex' : 'none'; if (showMap) mapView.draw(P, G, G.time); $('chap').style.visibility = showMap ? 'hidden' : '';
  $('obj').textContent = story.objective();
  $('bat').style.width = P.battery + '%'; $('bat').style.background = P.battery < 20 ? '#a33' : '#cfc9a8'; $('sta').style.width = P.stamina * 100 + '%'; $('staBox').style.opacity = P.stamina < .99 ? 1 : .25;
  $('prompt').textContent = focus && G.state === 'play' ? promptFor(focus) : ''; $('dot').style.opacity = focus ? 1 : .35; $('crouchI').style.display = P.crouch ? 'block' : 'none';
  if (subT > 0) { subT -= dt; if (subT <= 0) $('sub').style.opacity = 0; }
  const inT = train.inside(P.pos), r = roomOf(P.pos.x, P.pos.z, P.pos.y + .2), name = inT ? '막차' : r && r.name !== '계단' ? r.name : '';
  if (name && name !== lastRoom) { $('room').textContent = name; $('room').style.opacity = 1; roomT = 2; } lastRoom = name || lastRoom;
  if (roomT > 0) { roomT -= dt; if (roomT <= 0) $('room').style.opacity = 0; }
  $('floorI').textContent = G.flags.fin ? (tr.v > .05 ? '달리는 중' : inT ? '막차' : '달빛마을') : inT ? (tr.v > .05 ? '달리는 중' : ST[G.st].name) : `${ST[G.st].name}  ${FLOOR_NAMES[floorOfY(P.pos.y + .2)]}`;
  $('unlockBox').style.display = G.unlock > 0 ? 'block' : 'none'; $('unlock').style.width = Math.min(100, G.unlock / (G.unlockMax || 1.2) * 100) + '%';
  story.hud();
}

/* ---------------- 업데이트 ---------------- */
const fwd = new THREE.Vector3(), flashDir = new THREE.Vector3(0, 0, -1), V0 = new THREE.Vector3();
function light() {
  if (G.dimT > 0) G.dimT -= G.dt || .016; const k = (1 - G.dim) * (G.dimT > 0 ? (Math.random() < .5 ? .15 : .8) : 1);
  ambient.intensity = G.amb * (.25 + .75 * k); hemi.intensity = G.hemi * (.2 + .8 * k); scene.fog.color.copy(fogC).multiplyScalar(k); scene.background.copy(scene.fog.color);
  for (const l of props.lights) l.intensity = l.userData.here ? l.userData.base * k * (l.userData.k ?? 1) : 0;
}
// 지금 역, 지금 층 둘레만 그린다
function visible(cf, dt, still) { cull(camera, cf, false, scene.fog.density, dt, still); for (const e of objs) if (e.st >= 0 && e.st !== G.st) e.o.visible = false; else if (e.o.userData.gone) e.o.visible = false; }
let shownF = -1, shownS = -1;
function update(dt) {
  G.time += dt; if (G.state === 'play') G.playT += dt;
  if (ACTIVE.includes(G.state)) updatePlayer(dt);
  for (const d of doors) {
    if (d.open === d.target && d.set) continue; d.set = d.open === d.target;
    if (d.open !== d.target) d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * (d.kind === 'flood' ? .3 : 2.4));
    for (const [g, s] of d.leaf) if (d.kind === 'flood') g.position.y = -d.open * 2.2; else g.rotation.y = s * d.sw * d.open * 1.5;
  }
  train.update(dt); psd.update(G.st);
  if (ACTIVE.includes(G.state)) for (const m of monsters) m.tick(dt, P, { onSpotted: G.onSpotted, caught, onLeave: () => sub('가위 소리가 멀어진다.', 3) });
  story.update(dt); scares.update(dt); updateEvents(dt); updateCamera(dt); light();
  const cf = floorOfY(camera.position.y - 1.4), still = cf !== shownF || G.st !== shownS; shownF = cf; shownS = G.st; visible(cf, dt, still);
  let md = 99, chase = false; for (const m of monsters) if (m.state !== 'dormant') { md = Math.min(md, m.dist(P.pos)); if (m.state === 'chase') chase = true; }
  const tgt = chase ? 1 : md < 14 ? (1 - md / 14) * .8 : 0; G.fear += (tgt - G.fear) * Math.min(1, dt * (tgt > G.fear ? 3 : .4)); G.nearMonster = md;
  chase = chase && ACTIVE.includes(G.state); scareTick(G, dt, chase); snd.update(dt, G.fear, chase ? 1 : 0, 0);
  camera.getWorldDirection(fwd); snd.listener(camera.position, fwd);
  if (ACTIVE.includes(G.state) || G.state === 'cut') hud(dt);
  const lid = G.lid; $('lidT').style.height = $('lidB').style.height = lid * 56 + '%'; $('lidT').style.display = $('lidB').style.display = lid > .001 ? 'block' : 'none'; const bl = lid > .05 ? (lid * 7).toFixed(1) : 0; if (bl !== G.bl) { G.bl = bl; renderer.domElement.style.filter = bl ? `blur(${bl}px)` : ''; }
}
function updatePlayer(dt) {
  if (P.grace > 0) P.grace -= dt;
  if (P.hidden) { const o = P.hidden; P.pos.set(o.data.x, o.data.f * FH, o.data.z); P.eye = 1.55; P.hiddenT += dt; P.stamina = Math.min(1, P.stamina + dt * .3); P.moving = false; }
  else {
    const k = (c) => G.state === 'play' && keys[c], mx = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), mz = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), moving = P.moving = !!(mx || mz);
    P.run = k('ShiftLeft') && moving && mz >= 0 && P.stamina > .05 && !P.crouch; P.stamina = P.run ? Math.max(0, P.stamina - dt / 6) : Math.min(1, P.stamina + dt / (moving ? 9 : 5));
    if (P.stamina <= .05) P.tired = 1.5; if (P.tired > 0) { P.tired -= dt; P.run = false; }
    const sp = P.run ? 4.4 : P.crouch ? 1.3 : 2.3, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw); let vx = -sn * mz + cs * mx, vz = -cs * mz - sn * mx; const l = Math.hypot(vx, vz) || 1;
    P.vel.x += ((moving ? vx / l * sp : 0) - P.vel.x) * Math.min(1, dt * 10); P.vel.z += ((moving ? vz / l * sp : 0) - P.vel.z) * Math.min(1, dt * 10);
    const ox = P.pos.x, oz = P.pos.z; P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; collide(P.pos, .28, P.pos.y + .2); P.pos.y = groundAt(P.pos.x, P.pos.z, P.pos.y + .2);
    const moved = Math.min(1, Math.hypot(P.pos.x - ox, P.pos.z - oz)); P.eye += ((P.crouch ? 1 : 1.6) - P.eye) * Math.min(1, dt * 10); P.bob += moved * (P.run ? 2.2 : 2.6); P.stepD += moved;
    if (P.stepD > (P.run ? 1.35 : P.crouch ? .8 : 1)) { P.stepD = 0; if (P.crouch) snd.step(.08); else { snd.step(P.run ? .55 : .28, P.run); noise(P.pos, P.run ? 12 : 3.5); } }
  }
  if (P.flash) P.battery = Math.max(0, P.battery - dt * .4); if (P.battery <= 0 && P.flash) { P.flash = false; sub('배터리가 다 됐다.', 2.5); }
}
function aimFlash(I) { camera.getWorldDirection(fwd); flash.position.copy(camera.position); flash.target.position.copy(camera.position).add(fwd); flash.intensity = I; }
function updateCamera(dt) {
  const t = G.time, ov = story.cameraOverride(camera);
  if (ov) { aimFlash(ov.flash || 0); nearGlow.intensity = 0; camera.getWorldDirection(P.lookDir); camera.updateMatrixWorld(); return; }
  const inT = tr.v > .05 && train.inside(P.pos), rk = inT ? tr.v : 0; let by = rk * (Math.sin(t * 11) * .006 + Math.sin(t * 23.7) * .003), bx = 0;
  if (!P.hidden && G.state !== 'dead') { by += Math.sin(P.bob * 2) * .035 * (P.run ? 1.6 : 1); bx = Math.cos(P.bob) * .02; }
  camera.position.set(P.pos.x + Math.cos(P.yaw) * bx, P.pos.y + P.eye + by, P.pos.z - Math.sin(P.yaw) * bx); camera.rotation.order = 'YXZ'; camera.rotation.set(P.pitch, P.yaw, (P.run ? Math.sin(P.bob) * .012 : 0) + rk * Math.sin(t * 2.3) * .008);
  if (G.shake > 0) { G.shake -= dt; const s = G.shake * .05; camera.rotation.x += (Math.random() - .5) * s; camera.rotation.y += (Math.random() - .5) * s; }
  camera.updateMatrixWorld(); camera.getWorldDirection(P.lookDir);
  if (G.state === 'dead') {
    G.deadT += dt; const m = G.catcher, g = m.M.g, f = P.lookDir.clone(); f.y = 0; f.normalize(); const dd = Math.max(.52, 1.2 - G.deadT * 3); g.visible = true;
    g.position.set(camera.position.x + f.x * dd, camera.position.y - 1.72 * g.scale.y + Math.sin(t * 40) * .008, camera.position.z + f.z * dd); g.rotation.y = Math.atan2(-f.x, -f.z); m.grab();
    camera.rotation.x += (Math.random() - .5) * .05; camera.rotation.y += (Math.random() - .5) * .05; camera.updateMatrixWorld(); G.red = Math.min(1, G.deadT * 1.2) * .6;
    if (G.deadT > 1.5) { G.black = Math.min(1, (G.deadT - 1.5) * 2); if (G.deadT > 1.9) $('dead').style.display = 'flex'; } aimFlash(26); return;
  }
  G.red = Math.max(0, G.red - dt); flashDir.lerp(P.lookDir, Math.min(1, dt * 12)).normalize(); const rt = V0.crossVectors(P.lookDir, camera.up).normalize();
  flash.position.copy(camera.position).addScaledVector(rt, .18); flash.position.y -= .15; flash.target.position.copy(flash.position).add(flashDir);
  let I = 0; if (P.flash) { I = P.battery < 20 ? 14 + P.battery * .9 : 30; if (P.battery < 15 && Math.random() < .08) I *= .2; const md = G.nearMonster ?? 99; if (md < 9 && Math.random() < (1 - md / 9) * .35) I *= Math.random() * .4; if (G.flashFlicker > 0) { G.flashFlicker -= dt; if (Math.random() < .5) I *= Math.random() * .3; } }
  flash.intensity = I; nearGlow.intensity = I * .02; nearGlow.position.copy(camera.position);
}
function updateEvents(dt) {
  if (G.state !== 'dead' && !G.holdBlack) G.black = Math.max(0, G.black - dt * .6); G.white = Math.max(0, G.white - dt * .9);
  if (G.state !== 'play' || !story.creepy() || Math.random() > dt / 24) return;
  const r = Math.random(), p = { x: P.pos.x + (Math.random() - .5) * 16, y: P.pos.y + 1.5, z: P.pos.z + (Math.random() - .5) * 16 };
  if (r < .4) snd.creak(p); else if (r < .7) snd.knock(p, 2 + (Math.random() * 3 | 0)); else snd.whisper({ x: P.pos.x - P.lookDir.x * 1.2, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z * 1.2 });
}

/* ---------------- 루프 ---------------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.state === 'title') { if (scene_) titleTick(dt); return; }
  if (G.paused || G.state === 'end') return renderOnce(); step(dt);
}
function step(dt) { G.dt = dt; focus = ACTIVE.includes(G.state) ? findFocus() : null; update(dt); renderOnce(); }
function renderOnce() { for (const k of ['fear', 'jolt', 'hunt', 'red', 'black', 'white']) post.u[k].value = G[k]; post.u.time.value = G.time; if (pool) pool.update(camera, G.dt || .016); post.render(scene, camera); }
requestAnimationFrame(frame); init();
window.__ns = {
  get shot() { return scene_; }, title(n = 1, dt = .033) { for (let i = 0; i < n && scene_; i++) titleTick(dt); },
  G, P, snd, monsters, renderer, scene, camera, cullInfo, inter, doors, story, scares, keys, props, train, ui, lv, loop: loopS, setSt: setStation, get map() { return mapView; },
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); }, tp(x, y, z, yaw) { P.pos.set(x, y, z); if (yaw !== undefined) P.yaw = yaw; },
  focusObj: () => (focus = findFocus()), interact: () => { focus = findFocus(); interactPressed(); }, focus: () => (focus = findFocus()) && promptFor(focus),
};
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
