// 기이한 현상: 진짜로 비치는 거울(내 모습 + 가끔 내 뒤의 그것), 컴퓨터실 모니터, 번개, 떨어지는 물건, 저절로 닫히는 문, 화장실 물 내림
import * as THREE from '../lib/three.module.min.js';
import { mirrors } from './world.js';
import { doors, roomOf, floorOfY, FH, rooms } from './level.js';

let C;
const L_AVATAR = 1, L_GHOST = 2;          // 거울 카메라만 보는 레이어
const PLAY = ['play', 'note', 'keypad', 'piano', 'drawers', 'breaker', 'mic'];

/* ======================= 초기화 ======================= */
let rt, vcam, avatar, ghostMirror, ghostWin, blank, phone;
const monitors = [], falling = [];
export function initScares(ctx) {
  C = ctx;
  const { scene, T, M } = ctx;
  rt = new THREE.WebGLRenderTarget(320, 200, { type: THREE.HalfFloatType });
  vcam = new THREE.PerspectiveCamera(); vcam.layers.enable(L_AVATAR); vcam.layers.enable(L_GHOST);
  blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  for (const m of mirrors) {
    m.mat = new THREE.ShaderMaterial({
      uniforms: { tReflect: { value: rt.texture }, tBase: { value: T.mirror }, tText: { value: m.text || blank }, textureMatrix: { value: new THREE.Matrix4() }, uOn: { value: 0 } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vR; varying vec2 vUv;
        void main(){ vUv = uv; vR = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D tReflect, tBase, tText; uniform float uOn; varying vec4 vR; varying vec2 vUv;
        void main(){
          vec3 base = texture2D(tBase, vUv * vec2(3.0, 1.0)).rgb;
          vec3 refl = texture2DProj(tReflect, vR).rgb;
          vec3 col = mix(base * 0.18, refl * 0.82 + base * 0.06, uOn);
          vec4 tx = texture2D(tText, vUv); col = mix(col, tx.rgb, tx.a);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    m.mesh.material = m.mat;
  }
  avatar = buildAvatar(); scene.add(avatar);
  // 거울 속에만 보이는 그것 / 번개 칠 때 창밖에 서 있는 그것
  ghostMirror = M.g.clone(true); ghostMirror.traverse(o => { o.layers.set(L_GHOST); if (o.isMesh) o.material = [].concat(o.material).map(m => { const c = m.clone(); c.emissive = new THREE.Color(0.3, 0.3, 0.32); if (c.map) c.emissiveMap = c.map; return c; }); if (o.isMesh && o.material.length === 1) o.material = o.material[0]; }); ghostMirror.visible = false; scene.add(ghostMirror);
  // 번개 때 창문 유리에 비치는 검은 실루엣
  const sc = document.createElement('canvas'); sc.width = 32; sc.height = 64; const sx = sc.getContext('2d');
  sx.fillStyle = '#000'; sx.beginPath(); sx.ellipse(16, 14, 6, 7, 0, 0, 7); sx.fill();
  sx.fillRect(9, 12, 14, 26); sx.fillRect(7, 26, 18, 38); sx.fillRect(4, 30, 4, 30); sx.fillRect(24, 30, 4, 30);
  const stex = new THREE.CanvasTexture(sc); stex.magFilter = THREE.NearestFilter;
  ghostWin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.6), new THREE.MeshBasicMaterial({ map: stex, color: 0x000000, transparent: true, alphaTest: 0.5, fog: false }));
  ghostWin.visible = false; scene.add(ghostWin);
  buildMonitors(scene);
  buildFalling(scene, ctx.mats);
}

function buildAvatar() {
  const g = new THREE.Group(), L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
  c.fillStyle = '#d9b89a'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#1a1412'; c.fillRect(0, 0, 16, 4); c.fillRect(0, 4, 2, 3); c.fillRect(14, 4, 2, 3);
  c.fillStyle = '#2a2020'; c.fillRect(3, 6, 3, 1); c.fillRect(10, 6, 3, 1);
  c.fillStyle = '#101010'; c.fillRect(4, 8, 2, 2); c.fillRect(10, 8, 2, 2);
  c.fillStyle = '#9a6a5a'; c.fillRect(6, 12, 4, 1);
  const face = new THREE.CanvasTexture(cv); face.magFilter = THREE.NearestFilter; face.colorSpace = THREE.SRGBColorSpace;
  const skin = L(0xd9b89a), hair = L(0x1a1412), navy = L(0x22263a), shirt = L(0xd8d8d0), grey = L(0x3a3a40);
  const box = (m, w, h, d, x, y, z, p = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); p.add(b); return b; };
  box(grey, 0.14, 0.85, 0.14, -0.1, 0.43, 0); box(grey, 0.14, 0.85, 0.14, 0.1, 0.43, 0);
  box(navy, 0.4, 0.6, 0.22, 0, 1.15, 0); box(shirt, 0.12, 0.2, 0.01, 0, 1.33, -0.115);
  box(L(0x7a1a1a), 0.04, 0.16, 0.012, 0, 1.3, -0.12);
  box(navy, 0.1, 0.55, 0.1, -0.25, 1.15, 0); // 왼팔
  const arm = new THREE.Group(); arm.position.set(0.25, 1.4, 0); g.add(arm);
  box(navy, 0.1, 0.5, 0.1, 0, -0.22, 0, arm); arm.rotation.x = -1.15;   // 오른팔: 휴대폰 든 손
  phone = box(L(0x111114), 0.07, 0.13, 0.015, 0, -0.5, -0.03, arm);
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); g.add(head); g.userData.head = head;
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.22), [skin, skin, hair, skin, hair, new THREE.MeshLambertMaterial({ map: face })]);
  hd.position.y = 0.08; head.add(hd);
  g.traverse(o => { o.layers.set(L_AVATAR); if (o.isMesh) for (const m of [].concat(o.material)) { m.emissive = m.color ? m.color.clone().multiplyScalar(0.35) : new THREE.Color(0x333333); if (m.map) { m.emissiveMap = m.map; m.emissive.setScalar(0.45); } } });
  return g;
}

function buildMonitors(scene) {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 24; const c = cv.getContext('2d');
  c.fillStyle = '#1a3a8a'; c.fillRect(0, 0, 32, 24); c.fillStyle = '#e8eef8'; c.font = '7px Galmuri11, monospace';
  c.fillText('나 여기', 3, 10); c.fillText('있어', 3, 19); c.fillStyle = 'rgba(255,255,255,0.15)'; for (let y = 0; y < 24; y += 2) c.fillRect(0, y, 32, 1);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const b = 3 * FH;
  for (let cx = 4; cx < 16; cx += 2.6) for (const cz of [2.5, 5.2, 7.9]) for (const dx of [-0.55, 0.55]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), mat); m.position.set(cx + dx, b + 1.02, cz + 0.103); m.rotation.y = Math.PI; m.visible = false; scene.add(m); monitors.push(m);
  }
  monitors.sort(() => Math.random() - 0.5);
}

function buildFalling(scene, mats) {
  // 과학실 약품장 위 병 / 도서실 책장 위 책
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 6), new THREE.MeshLambertMaterial({ color: 0xc8d8d0, transparent: true, opacity: 0.8 }));
  bottle.position.set(60.2, 2.11, 6.1); scene.add(bottle);
  falling.push({ id: 'sci', mesh: bottle, v: new THREE.Vector3(-1.5, 0.6, -0.2), floor: 0, glass: true });
  const b = FH;
  for (let k = 0; k < 3; k++) {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.05), mats.books); bk.position.set(40.6 + k * 0.5, b + 2.15, 16.2); bk.rotation.y = 0.2 * k; scene.add(bk);
    falling.push({ id: 'lib', mesh: bk, v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.4, -1.1 - Math.random() * 0.6), floor: b, delay: k * 0.35 });
  }
}

/* ======================= 거울 렌더 ======================= */
const plane = new THREE.Plane(), normal = new THREE.Vector3(), mpos = new THREE.Vector3(), cpos = new THREE.Vector3(), rotM = new THREE.Matrix4(),
  look = new THREE.Vector3(), clip = new THREE.Vector4(), view = new THREE.Vector3(), target = new THREE.Vector3(), q = new THREE.Vector4();
let activeMirror = null, lookT = 0, ghostT = 0;
export function render(renderer, scene, camera) {
  if (!C) return;
  const { G, P } = C;
  let best = null, bd = 7;
  if (PLAY.includes(G.state) && !P.hidden) {
    camera.getWorldPosition(cpos);
    for (const m of mirrors) {
      m.mesh.getWorldPosition(mpos);
      if (Math.abs(mpos.y - cpos.y) > 1.6 || cpos.z < mpos.z + 0.1) continue;
      const d = cpos.distanceTo(mpos); if (d > bd) continue;
      look.subVectors(mpos, cpos).normalize(); if (look.dot(P.lookDir) < 0.05) continue;
      best = m; bd = d;
    }
  }
  for (const m of mirrors) m.mat.uniforms.uOn.value = m === best ? 1 : 0;
  activeMirror = best;
  if (!best) return;
  const mesh = best.mesh;
  // 거울 속 나
  avatar.visible = true;
  avatar.position.set(P.pos.x, P.pos.y + (P.eye - 1.6), P.pos.z); avatar.rotation.y = P.yaw;
  avatar.userData.head.rotation.x = Math.max(-0.6, Math.min(0.6, P.pitch));
  phone.material.emissive && phone.material.emissive.set(P.flash ? 0xffffff : 0x000000);
  // Reflector 와 같은 방식: 거울 반대편 가상 카메라 + 비스듬한 근평면
  mpos.setFromMatrixPosition(mesh.matrixWorld); cpos.setFromMatrixPosition(camera.matrixWorld);
  rotM.extractRotation(mesh.matrixWorld); normal.set(0, 0, 1).applyMatrix4(rotM);
  view.subVectors(mpos, cpos); view.reflect(normal).negate(); view.add(mpos);
  rotM.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rotM).add(cpos);
  target.subVectors(mpos, look); target.reflect(normal).negate(); target.add(mpos);
  vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rotM).reflect(normal); vcam.lookAt(target);
  vcam.far = camera.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
  const tm = best.mat.uniforms.textureMatrix.value;
  tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  tm.multiply(vcam.projectionMatrix); tm.multiply(vcam.matrixWorldInverse); tm.multiply(mesh.matrixWorld);
  plane.setFromNormalAndCoplanarPoint(normal, mpos); plane.applyMatrix4(vcam.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const pm = vcam.projectionMatrix.elements;
  q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
  clip.multiplyScalar(2 / clip.dot(q));
  pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
  mesh.visible = false;
  const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  const prevFog = scene.fog.density; scene.fog.density = prevFog * 1.4;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null);
  scene.fog.density = prevFog; renderer.shadowMap.autoUpdate = auto;
  mesh.visible = true; avatar.visible = false;
}

/* ======================= 매 프레임 ======================= */
const once = {};
let slamT = 55, boltT = 75, pcT = -1, wcT = -1, winT = 0;
export function update(dt) {
  if (!C) return;
  const { G, P, snd, sub } = C, f = G.flags, awake = f.awake && !f.roof;
  const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2), rn = r ? r.name : '';

  // --- 거울 속 내 뒤에 서 있는 그것 ---
  if (activeMirror && awake && !activeMirror.ghosted) {
    const mp = activeMirror.mesh.position, dir = new THREE.Vector3(mp.x - P.pos.x, 0, mp.z - P.pos.z), d = dir.length(); dir.normalize();
    const facing = dir.dot(new THREE.Vector3(P.lookDir.x, 0, P.lookDir.z).normalize());
    if (d < 4.5 && facing > 0.9) lookT += dt; else lookT = Math.max(0, lookT - dt * 2);
    if (lookT > 1.2) {
      activeMirror.ghosted = true;
      if (Math.random() < 0.6) {
        ghostT = 1.8;
        const back = new THREE.Vector3(P.lookDir.x, 0, P.lookDir.z).normalize();
        const side = Math.random() < 0.5 ? 1 : -1;   // 어깨 너머로 얼굴이 보이게 옆으로
        ghostMirror.position.set(P.pos.x - back.x * 0.75 + back.z * 0.42 * side, P.pos.y, P.pos.z - back.z * 0.75 - back.x * 0.42 * side);
        ghostMirror.rotation.y = Math.atan2(back.x, back.z); ghostMirror.visible = true;
        setTimeout(() => snd.heart(0.9), 300); setTimeout(() => snd.heart(0.9), 700);
      }
    }
  }
  if (ghostT > 0) {
    ghostT -= dt;
    const away = !activeMirror;
    if (ghostT <= 0 || away) {
      ghostT = 0; ghostMirror.visible = false;
      C.lightsFlicker(0.8); snd.whisper({ x: P.pos.x, y: P.pos.y + 1.6, z: P.pos.z });
      if (away) sub('뒤에는 아무도 없다.', 2.5); else { snd.jolt(0.7); sub('방금, 거울 속 내 뒤에...', 2.5); }
    }
  }
  if (!PLAY.includes(G.state)) return;

  // --- 컴퓨터실: 모니터가 하나씩 켜짐 ---
  if (rn === '컴퓨터실' && awake && !once.pc) { once.pc = 1; pcT = 0; }
  if (pcT >= 0) {
    const prev = pcT; pcT += dt;
    monitors.forEach((m, i) => { const t = 0.4 + i * 0.09; if (prev < t && pcT >= t) { m.visible = true; if (i % 3 === 0) snd.beep(900 + i * 13, 0.04, 0.05); } });
    if (prev < 0.5 && pcT >= 0.5) setTimeout(() => sub('모니터가... 저절로 하나씩 켜진다.', 3), 300);
    if (prev < 6 && pcT >= 6) { monitors.forEach(m => m.visible = false); snd.click(); snd.whisper({ x: 9, y: 3 * FH + 1.2, z: 5 }); pcT = -1; }
  }

  // --- 과학실·도서실: 물건이 떨어짐 ---
  if (rn === '과학실' && awake && !once.sci) { once.sci = 1; for (const o of falling) if (o.id === 'sci') o.go = 0.6; }
  if (rn === '도서실' && awake && !once.lib) { once.lib = 1; for (const o of falling) if (o.id === 'lib') o.go = 0.8 + (o.delay || 0); }
  for (const o of falling) {
    if (o.go === undefined || o.done) continue;
    if (o.go > 0) { o.go -= dt; continue; }
    o.v.y -= 9.8 * dt; o.mesh.position.addScaledVector(o.v, dt); o.mesh.rotation.x += dt * 6; o.mesh.rotation.z += dt * 4;
    if (o.mesh.position.y <= o.floor + 0.05) {
      o.mesh.position.y = o.floor + 0.05; o.done = true;
      if (o.glass) { snd.glass(o.mesh.position); o.mesh.scale.set(1.4, 0.15, 1.4); sub('쨍그랑! 약품장 위에서 병이 떨어졌다.', 2.5); }
      else snd.thud(o.mesh.position, 0.7);
      C.noise(o.mesh.position, 9);
    }
  }

  // --- 화장실: 아무도 없는 칸에서 물 내려가는 소리 ---
  if (rn.includes('화장실') && awake && !once.wc) { once.wc = 1; wcT = 1.6; once.wcRoom = r; }
  if (wcT > 0) { wcT -= dt; if (wcT <= 0) { const rr = once.wcRoom; snd.flush({ x: rr.x0 + 4.4, y: rr.f * FH + 0.5, z: 20.8 }); setTimeout(() => snd.creak({ x: rr.x0 + 4.4, y: rr.f * FH + 1, z: 19 }), 2600); } }

  if (!awake) return;
  // --- 보이지 않는 곳의 문이 쾅 닫힘 ---
  slamT -= dt;
  if (slamT <= 0) {
    slamT = 45 + Math.random() * 45;
    const pf = floorOfY(P.pos.y + 0.2);
    const cand = doors.filter(d => d.f === pf && !d.locked && d.open > 0.9).map(d => ({ d, c: new THREE.Vector3((d.x0 + d.x1) / 2, d.f * FH + 1.2, (d.z0 + d.z1) / 2) }))
      .filter(o => { const dist = o.c.distanceTo(P.pos); return dist > 5 && dist < 15 && !P.lookingAt(o.c, 0.7); });
    const pick = cand[Math.random() * cand.length | 0];
    if (pick) { pick.d.target = 0; snd.slam(pick.c); C.G.shake = 0.15; }
  }
  // --- 번개 (가끔 창밖에 그것이 서 있음) ---
  boltT -= dt;
  if (boltT <= 0) {
    boltT = 55 + Math.random() * 60;
    // 창문이 번쩍
    const wm = C.mats.window, e0 = wm.emissive.clone(), i0 = wm.emissiveIntensity;
    const flashOn = (k) => { wm.emissive.setRGB(0.75, 0.82, 1); wm.emissiveIntensity = k; };
    const flashOff = () => { wm.emissive.copy(e0); wm.emissiveIntensity = i0; };
    flashOn(2.2); G.white = 0.12;
    setTimeout(flashOff, 90); setTimeout(() => flashOn(1.6), 200); setTimeout(() => { flashOff(); ghostWin.visible = false; }, 330);
    snd.thunder(1.1 + Math.random());
    const inSouth = r && r.z1 <= 10.01 && r.f === floorOfY(P.pos.y + 0.2);
    if (inSouth && P.lookDir.z < -0.55 && Math.random() < 0.55) {
      const k = (P.pos.z - 0.5) / -P.lookDir.z, x = P.pos.x + P.lookDir.x * k;
      ghostWin.position.set(Math.max(r.x0 + 0.6, Math.min(r.x1 - 0.6, x)), r.f * FH + 1.95, 0.505); ghostWin.rotation.y = 0; ghostWin.visible = true; winT = 0.33;
    }
  }
  if (winT > 0) { winT -= dt; if (winT <= 0) { ghostWin.visible = false; setTimeout(() => C.sub('창밖에 누가 서 있었다.', 2.5), 400); } }
}

// 테스트용
export const dbg = { bolt() { boltT = 0; }, slam() { slamT = 0; }, get ghostWin() { return ghostWin; } };
