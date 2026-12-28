// 5장 싼 방: 메인 루프와 플레이어. 방 한 칸이라 지도, 배터리, 숨은 없다
import './config.js';                      // 반드시 맨 먼저 (맵 크기 설정)
import * as THREE from '../../lib/three.module.min.js';
import { buildTextures } from '../textures.js';
import { buildWorld, inter, props } from './world.js';
import * as lv from '../level.js';
import { collide, lineOfSight, doors } from '../level.js';
import { Sound, pairScares, scareTick } from '../audio.js';
import { Post } from '../post.js';
import * as story from './story.js';
import * as ui from '../subway/ui.js';
import { initView, renderViews } from './view.js';
import { lightPool, warmUp } from '../warm.js';
import { showTitle } from '../title.js';
import { flyerScene } from '../title_scenes.js';
const $ = (id) => document.getElementById(id), snd = new Sound();

/* ---------------- 렌더러 ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; $('view').appendChild(renderer.domElement);
const post = new Post(renderer), scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203); scene.fog = new THREE.FogExp2(0x020203, .03);
const camera = new THREE.PerspectiveCamera(72, 16 / 9, .05, 60); scene.add(camera);
const ambient = new THREE.AmbientLight(0x8c9cb8, .2), hemi = new THREE.HemisphereLight(0xc8d0d8, 0x2a2620, .1); scene.add(ambient, hemi);
const flash = new THREE.SpotLight(0xfff0d0, 0, 18, .46, .6, 1.1); flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.camera.near = .08; flash.shadow.camera.far = 18; flash.shadow.bias = -.0008; scene.add(flash, flash.target);
const nearGlow = new THREE.PointLight(0xffe8c0, 0, 2.2, 1.5); scene.add(nearGlow);
function resize() { const w = Math.max(320, innerWidth), h = Math.max(200, innerHeight); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h, 300); }
addEventListener('resize', resize); resize();

/* ---------------- 상태 ---------------- */
const saved = story.loadSave(), ACTIVE = ['play', 'note', 'panel'], keys = {}; let pool = null, scene_ = null, focus = null;
const G = { state: 'title', time: 0, playT: 0, paused: false, flags: { deaths: 0 }, fear: 0, jolt: 0, hunt: 0, red: 0, black: 1, white: 0, shake: 0, unlock: 0, lid: 0, dim: 0 };
pairScares(snd, G);
const P = { pos: new THREE.Vector3(4.6, 0, 4), yaw: 0, pitch: 0, eye: 1.6, crouch: false, run: false, flash: false, lie: false, bob: 0, stepD: 0, vel: new THREE.Vector3(), lookDir: new THREE.Vector3(0, 0, -1) };
async function init() {
  try { await document.fonts.load('11px Galmuri11'); await document.fonts.load('9px Galmuri11'); } catch (e) { }
  const T = buildTextures(), { mats } = buildWorld(scene, T), C = { G, P, snd, scene, camera, T, mats, ambient, hemi, keys, sub, showNote, flash, focus: () => focus, caught, snap: () => pool.snap() };
  ui.initUi(C); initView(C); story.initStory(C); pool = lightPool(scene, [nearGlow], 5); C.pool = pool;
  scene_ = flyerScene({ scene, camera, flash, nearGlow }); await warmUp(renderer, scene, camera, post.rt); G.black = 1; showTitle(begin); titleTick(.016);
}

/* ---------------- 입력 ---------------- */
addEventListener('keydown', (e) => {
  if (e.code === 'Tab' || (G.state === 'panel' || P.lie) && /^(Arrow|Space|Backspace)/.test(e.code)) e.preventDefault(); if (G.state === 'title') return; keys[e.code] = true;
  if (G.state === 'panel') return ui.panelKey(e); if (story.key(e)) return;
  if (G.state === 'note') { if (!e.repeat && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'KeyQ')) closeNote(); return; }
  if (G.state === 'dead') { if (G.deadT > 2.2 && (e.code === 'KeyE' || e.code === 'Space')) revive(); return; } if (G.state !== 'play' || e.repeat) return;
  if (e.code === 'KeyF' && !P.lie) { P.flash = !P.flash; snd.click(); } if (e.code === 'KeyE') interactPressed(); if (e.code === 'KeyC' || e.code === 'ControlLeft') P.crouch = !P.crouch;
});
addEventListener('keyup', (e) => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let mSkip = 0, mAvg = 0;
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement || !['play', 'note'].includes(G.state)) return; if (mSkip > 0) { mSkip--; return; }
  const mx = e.movementX || 0, my = e.movementY || 0, mag = Math.max(Math.abs(mx), Math.abs(my)); if (mag > 400 || (mag > 70 && mag > mAvg * 7 + 45)) { mAvg += (mag - mAvg) * .15; return; }
  mAvg += (mag - mAvg) * .25; if (G.state !== 'play') return; const s = +($('sens').value || 1) * .0022; if (P.lie) { P.lookX = clamp(P.lookX - mx * s * .6, -.75, .5); P.lookY = clamp(P.lookY - my * s * .6, -.3, .55); return; } P.yaw -= mx * s; P.pitch = clamp(P.pitch - my * s, -1.45, 1.35);
});
renderer.domElement.addEventListener('click', () => lock()); $('pause').addEventListener('click', () => lock()); $('dead').addEventListener('click', () => { if (G.deadT > 2.2) revive(); }); $('end').addEventListener('click', () => location.reload());
function lock() { const el = renderer.domElement, plain = () => { try { const q = el.requestPointerLock(); if (q && q.catch) q.catch(() => { }); } catch (e) { } }; try { const p = el.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(plain); } catch (e) { plain(); } }
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === renderer.domElement; if (on) { mSkip = 3; mAvg = 0; } G.paused = !on && ACTIVE.includes(G.state); $('pause').style.display = G.paused ? 'flex' : 'none'; });
function titleTick(dt) { G.time += dt; G.dt = dt; G.black = Math.max(0, G.black - dt * .9); scene_.update(G.time, dt); renderOnce(); }
function begin(cont) { snd.init(); lock(); if (scene_) { scene_.end(); scene_ = null; } $('title').style.display = 'none'; $('hud').style.display = 'block'; G.black = 1; G.jolt = 0; pool.snap(); story.begin(cont && saved ? saved : null); }

/* ---------------- 상호작용 ---------------- */
function findFocus() {
  if (P.lie || P.peek > 0) return null; let best = null, bs = 1e9; const cp = camera.position;
  for (const o of inter) {
    if (!o.active) continue; const d = cp.distanceTo(o.pos); if (d > (o.data.far || 2.1)) continue; const v = o.pos.clone().sub(cp).normalize(), dot = v.dot(P.lookDir); if (dot < .82) continue;
    const s = d * .35 + (1 - dot) * 10; if (s >= bs || !lineOfSight(cp, o.pos.clone().lerp(cp, .2))) continue; best = o; bs = s;
  } return best;
}
function interactPressed() { if (P.lie) return story.getUp(); if (focus) story.interact(focus); }

/* ---------------- 잡힘 / 다시 ---------------- */
function caught(title) { if (!ACTIVE.includes(G.state)) return; $('note').style.display = 'none'; ui.closePanel(); $('dead').querySelector('h2').textContent = title; if (P.lie) { P.lie = false; P.pos.set(4.35, 0, 3.75); P.yaw = -Math.PI / 2; P.pitch = 0; P.eye = 1.05; G.lid = 0; } G.state = 'dead'; G.deadT = 0; G.flags.deaths++; $('prompt').textContent = $('obj').textContent = ''; $('sub').style.opacity = 0; snd.scream(); G.shake = 1; }
function revive() { G.state = 'play'; G.black = 1; G.red = 0; $('dead').style.display = 'none'; story.onRevive(); }

/* ---------------- 화면 글자 ---------------- */
let subT = 0; function sub(t, d = 3) { $('sub').textContent = t; $('sub').style.opacity = 1; subT = d; }
function showNote(title, text) { G.state = 'note'; $('noteTitle').textContent = title; $('noteBody').innerHTML = text.replace(/\n/g, '<br>'); $('note').style.display = 'flex'; }
function closeNote() { G.state = 'play'; $('note').style.display = 'none'; story.onNoteClose(); }
function hud(dt) {
  $('obj').textContent = story.objective(); $('obj').style.display = story.objective() ? '' : 'none'; const pr = P.lie ? story.liePrompt() : focus && G.state === 'play' ? story.prompt(focus) : ''; if ($('prompt').textContent !== pr) $('prompt').textContent = pr; $('dot').style.opacity = P.lie ? 0 : focus ? 1 : .35; $('crouchI').style.display = P.crouch ? 'block' : 'none';
  if (subT > 0) { subT -= dt; if (subT <= 0) $('sub').style.opacity = 0; } $('unlockBox').style.display = G.unlock > 0 ? 'block' : 'none'; $('unlock').style.width = Math.min(100, G.unlock / (G.unlockMax || 1.2) * 100) + '%'; story.hud();
}

/* ---------------- 매 프레임 ---------------- */
const fwd = new THREE.Vector3(), flashDir = new THREE.Vector3(0, 0, -1), V0 = new THREE.Vector3(), V1 = new THREE.Vector3();
function update(dt) {
  G.time += dt; if (G.state === 'play') G.playT += dt; if (ACTIVE.includes(G.state)) updatePlayer(dt);
  for (const d of doors) { if (d.open !== d.target) d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * (d.sp || 2.4)); for (const [g, s] of d.leaf) g.rotation.y = s * d.open * 1.5; }
  { const c = props.closet; if (c.open !== c.target) c.open += Math.sign(c.target - c.open) * Math.min(Math.abs(c.target - c.open), dt * (c.sp || 2.2)); for (const [g, s] of c.leaf) g.rotation.y = -s * c.open * 1.62; }
  story.update(dt); G.white = Math.max(0, G.white - dt * .9); if (G.state !== 'dead' && !G.holdBlack) G.black = Math.max(0, G.black - dt * .7); updateCamera(dt); story.light(dt);
  scareTick(G, dt, story.chasing() && ACTIVE.includes(G.state)); const f = story.fear(); G.fear += (f - G.fear) * Math.min(1, dt * (f > G.fear ? 3 : .6)); snd.update(dt, G.fear, story.chasing() && G.state !== 'dead' ? 1 : 0, 0); camera.getWorldDirection(fwd); snd.listener(camera.position, fwd);
  if (ACTIVE.includes(G.state) || G.state === 'cut') hud(dt);
  const lid = G.lid; $('lidT').style.height = $('lidB').style.height = lid * 56 + '%'; $('lidT').style.display = $('lidB').style.display = lid > .001 ? 'block' : 'none'; const bl = lid > .05 && lid < .98 ? (lid * 6).toFixed(1) : 0; if (bl !== G.bl) { G.bl = bl; renderer.domElement.style.filter = bl ? `blur(${bl}px)` : ''; }
}
function updatePlayer(dt) {
  if (P.lie || P.peek > 0) { P.vel.set(0, 0, 0); return; }
  const k = (c) => G.state === 'play' && keys[c], mx = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), mz = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), moving = !!(mx || mz); P.run = k('ShiftLeft') && moving && mz >= 0 && !P.crouch;
  const sp = P.run ? (P.pos.z > 9.6 ? 4.3 : 3.5) : P.crouch ? 1.2 : 2.1, cs = Math.cos(P.yaw), sn = Math.sin(P.yaw); let vx = -sn * mz + cs * mx, vz = -cs * mz - sn * mx; const l = Math.hypot(vx, vz) || 1;
  P.vel.x += ((moving ? vx / l * sp : 0) - P.vel.x) * Math.min(1, dt * 10); P.vel.z += ((moving ? vz / l * sp : 0) - P.vel.z) * Math.min(1, dt * 10); const ox = P.pos.x, oz = P.pos.z; P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; collide(P.pos, .24, .2); P.pos.y = 0;
  const moved = Math.min(1, Math.hypot(P.pos.x - ox, P.pos.z - oz)); P.eye += ((P.crouch ? .95 : 1.6) - P.eye) * Math.min(1, dt * 8); P.bob += moved * (P.run ? 2.2 : 2.6); P.stepD += moved; if (P.stepD > (P.run ? 1.2 : .85)) { P.stepD = 0; snd.step(P.crouch ? .07 : P.run ? .4 : .2, P.run); }
}
function updateCamera(dt) {
  const t = G.time; camera.rotation.order = 'YXZ';
  if (P.lie) { const e = P.lieT = Math.min(1, (P.lieT || 0) + dt * 1.6), s = e * e * (3 - 2 * e); camera.position.set(P.from.x + (3.62 - P.from.x) * s, 1.6 + (.76 - 1.6) * s, P.from.z + (3.1 - P.from.z) * s); camera.rotation.set((P.lookY + .14) * s, P.fromYaw + (wrap(-Math.PI / 2 - .12 + P.lookX - P.fromYaw)) * s, .3 * s); camera.position.y += Math.sin(t * 1.5) * .004; }
  else { camera.position.set(P.pos.x + Math.cos(P.yaw) * Math.cos(P.bob) * .015, P.pos.y + P.eye + Math.sin(P.bob * 2) * .028, P.pos.z - Math.sin(P.yaw) * Math.cos(P.bob) * .015); camera.rotation.set(P.pitch, P.yaw, 0); }
  if (P.peek > 0) { P.peek -= dt; const e = Math.min(1, (4.2 - P.peek) * 2, P.peek * 2.5), s = e * e * (3 - 2 * e); camera.position.lerp(V1.set(7.98, 1.66, 8.25), s); const y = -Math.PI / 2 + Math.sin(t * .8) * .06; camera.rotation.set(P.pitch + (-.32 - P.pitch) * s, P.yaw + wrap(y - P.yaw) * s, 0); }
  if (G.shake > 0) { G.shake -= dt; const s = G.shake * .05; camera.rotation.x += (Math.random() - .5) * s; camera.rotation.y += (Math.random() - .5) * s; } camera.updateMatrixWorld(); camera.getWorldDirection(P.lookDir); G.red = Math.max(0, G.red - dt);
  if (G.state === 'dead') {
    G.deadT += dt; const m = story.man, g = m.g, f = P.lookDir.clone(); f.y = 0; f.normalize(); const dd = Math.max(.5, 1.1 - G.deadT * 3); g.visible = true; g.position.set(camera.position.x + f.x * dd, camera.position.y - 1.7 + Math.sin(t * 40) * .006, camera.position.z + f.z * dd); g.rotation.y = Math.atan2(-f.x, -f.z); story.grab();
    camera.rotation.x += (Math.random() - .5) * .04; camera.rotation.y += (Math.random() - .5) * .04; camera.updateMatrixWorld(); G.red = Math.min(1, G.deadT * 1.2) * .5; if (G.deadT > 1.5) { G.black = Math.min(1, (G.deadT - 1.5) * 2); if (G.deadT > 1.9) $('dead').style.display = 'flex'; } flash.position.copy(camera.position); flash.position.y -= .42; flash.target.position.copy(camera.position).addScaledVector(P.lookDir, .5); flash.target.position.y += .05; flash.intensity = 3.2; nearGlow.intensity = 0; return;
  }
  flashDir.lerp(P.lookDir, Math.min(1, dt * 12)).normalize(); const rt = V0.crossVectors(P.lookDir, camera.up).normalize(); flash.position.copy(camera.position).addScaledVector(rt, .16); flash.position.y -= .14; flash.target.position.copy(flash.position).add(flashDir); const I = P.flash && !P.lie ? 15 : 0; flash.intensity = I; nearGlow.intensity = I * .03; nearGlow.position.copy(camera.position);
}

/* ---------------- 루프 ---------------- */
let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (G.state === 'title') { if (scene_) titleTick(dt); return; } if (G.paused || G.state === 'end') return renderOnce(); step(dt); }
function step(dt) { G.dt = dt; focus = ACTIVE.includes(G.state) ? findFocus() : null; update(dt); renderViews(renderer, scene, camera, dt); renderOnce(); }
function renderOnce() { for (const k of ['fear', 'jolt', 'hunt', 'red', 'black', 'white']) post.u[k].value = G[k]; post.u.time.value = G.time; if (pool) pool.update(camera, G.dt || .016); post.render(scene, camera); }
requestAnimationFrame(frame); init();
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
window.__ns = {
  G, P, snd, renderer, scene, camera, inter, doors, story, keys, props, ui, lv, get shot() { return scene_; }, title(n = 1, dt = .033) { for (let i = 0; i < n && scene_; i++) titleTick(dt); }, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) step(dt); }, tp(x, z, yaw, pitch = 0) { P.lie = false; P.pos.set(x, 0, z); P.yaw = yaw; P.pitch = pitch; P.vel.set(0, 0, 0); },
  interact() { focus = findFocus(); interactPressed(); }, focus: () => (focus = findFocus()) && [focus.kind, story.prompt(focus)],
};
