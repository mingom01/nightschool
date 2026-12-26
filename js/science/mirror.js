// 진짜로 비치는 거울: 내 모습 + 이면세계에서는 반 박자 늦는 나, 가끔 어깨 뒤의 하람
import * as THREE from '../../lib/three.module.min.js';
import { props } from './world.js';
import { lineOfSight } from '../level.js';
import { person, pose, st } from './fx.js';

const L_ME = 1, L_GHOST = 2;            // 거울 카메라만 보는 레이어
let C, rt, vcam, me, ghost, act = null, lookT = 0, ghostT = 0; const list = [], trail = [];
function layer(g, n, glow) { g.traverse(o => { o.layers.set(n); if (o.isMesh) o.material = [].concat(o.material).map(m => { const c = m.clone(); c.emissive = m.map ? new THREE.Color(glow, glow, glow) : m.color.clone().multiplyScalar(glow * 0.8); if (m.map) c.emissiveMap = m.map; return c; }); if (o.isMesh && o.material.length === 1) o.material = o.material[0]; }); g.visible = false; g.userData.dynamic = true; }
export function initMirrors(ctx) {
  C = ctx; rt = new THREE.WebGLRenderTarget(400, 240, { type: THREE.HalfFloatType, stencilBuffer: true }); vcam = new THREE.PerspectiveCamera(); vcam.layers.enable(L_ME); vcam.layers.enable(L_GHOST);
  for (const mesh of props.mirrors || []) {
    const w = mesh.geometry.parameters.width;
    const mat = mesh.material = new THREE.ShaderMaterial({
      uniforms: { tR: { value: rt.texture }, tB: { value: ctx.T.mirror }, tm: { value: new THREE.Matrix4() }, on: { value: 0 }, w: { value: w }, red: { value: 0 } },
      vertexShader: 'uniform mat4 tm; varying vec4 vR; varying vec2 vUv; void main(){ vUv = uv; vR = tm * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tR, tB; uniform float on, w, red; varying vec4 vR; varying vec2 vUv;
        void main(){ vec3 b = texture2D(tB, vUv * vec2(max(1.0, floor(w)), 1.0)).rgb; vec3 r = texture2DProj(tR, vR).rgb; vec3 c = mix(b * 0.18, r * 0.86 + b * 0.05, on);
          c = mix(c, c * vec3(1.0, 0.72, 0.7), red); float e = min(min(vUv.x * w, (1.0 - vUv.x) * w), min(vUv.y, 1.0 - vUv.y)); c *= smoothstep(0.0, 0.03, e) * 0.35 + 0.65; gl_FragColor = vec4(c, 1.0); }`,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    list.push({ mesh, mat, seen: 0 });
  }
  me = person('me'); ghost = person('haram'); layer(me.g, L_ME, 0.34); layer(ghost.g, L_GHOST, 0.2); pose(me, ''); pose(ghost, '');
}
const plane = new THREE.Plane(), n = new THREE.Vector3(), mp = new THREE.Vector3(), cp = new THREE.Vector3(), rm = new THREE.Matrix4(), look = new THREE.Vector3(), clip = new THREE.Vector4(), view = new THREE.Vector3(), tgt = new THREE.Vector3(), q = new THREE.Vector4();
const PLAY = ['play', 'note', 'keypad', 'puzzle'];
export function renderMirror(renderer, scene, camera) {
  if (!C) return; const { G, P } = C; let best = null, bd = 7.5;
  if (PLAY.includes(G.state)) {
    camera.updateMatrixWorld(); camera.getWorldPosition(cp);
    for (const m of list) {
      m.mesh.updateMatrixWorld(); mp.setFromMatrixPosition(m.mesh.matrixWorld); if (Math.abs(mp.y - cp.y) > 1.8) continue; const d = cp.distanceTo(mp); if (d > bd) continue;
      rm.extractRotation(m.mesh.matrixWorld); n.set(0, 0, 1).applyMatrix4(rm); look.subVectors(cp, mp); if (look.dot(n) < 0.08) continue; look.normalize(); if (d > 1.6 && look.dot(P.lookDir) > -0.15) continue;
      if (!lineOfSight({ x: cp.x, y: cp.y, z: cp.z }, { x: mp.x + n.x * 0.15, y: mp.y, z: mp.z + n.z * 0.15 })) continue; best = m; bd = d;
    }
  }
  for (const m of list) { m.mat.uniforms.on.value = m === best ? 1 : 0; m.mat.uniforms.red.value = st.other ? 1 : 0; }
  act = best; trail.push([P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch, P.eye]); if (trail.length > 14) trail.shift(); if (!best) return;
  const mesh = best.mesh, w = st.other ? trail[0] : trail[trail.length - 1];           // 이면세계의 나는 조금 늦게 움직인다
  me.g.visible = true; me.g.position.set(w[0], w[1] + w[5] - 1.6, w[2]); me.g.rotation.y = w[3] + Math.PI; me.head.rotation.x = Math.max(-0.6, Math.min(0.6, -w[4])); if (ghostT > 0) ghost.g.visible = true;
  mp.setFromMatrixPosition(mesh.matrixWorld); cp.setFromMatrixPosition(camera.matrixWorld); rm.extractRotation(mesh.matrixWorld); n.set(0, 0, 1).applyMatrix4(rm);
  view.subVectors(mp, cp); view.reflect(n).negate(); view.add(mp);
  rm.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rm).add(cp); tgt.subVectors(mp, look); tgt.reflect(n).negate(); tgt.add(mp);
  vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rm).reflect(n); vcam.lookAt(tgt); vcam.far = camera.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
  const tm = best.mat.uniforms.tm.value; tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); tm.multiply(vcam.projectionMatrix); tm.multiply(vcam.matrixWorldInverse); tm.multiply(mesh.matrixWorld);
  plane.setFromNormalAndCoplanarPoint(n, mp); plane.applyMatrix4(vcam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const pm = vcam.projectionMatrix.elements; q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14]; clip.multiplyScalar(2 / clip.dot(q)); pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
  const vis = list.map(m => m.mesh.visible); for (const m of list) m.mesh.visible = false;      // 같은 그림을 쓰는 다른 거울이 비치면 안 됨
  const au = renderer.shadowMap.autoUpdate, fd = scene.fog.density; renderer.shadowMap.autoUpdate = false; scene.fog.density = fd * 1.2;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null);
  scene.fog.density = fd; renderer.shadowMap.autoUpdate = au; list.forEach((m, i) => { m.mesh.visible = vis[i]; }); me.g.visible = ghost.g.visible = false;
}
// 오래 들여다보면 어깨 너머에 하람
export function updateMirrors(dt) {
  if (!C) return; const { G, P, snd } = C;
  if (ghostT > 0) { ghostT -= dt; if (ghostT <= 0 || !act) { ghostT = 0; C.lightsFlicker(0.8); snd.whisper({ x: P.pos.x, y: P.pos.y + 1.6, z: P.pos.z }); } return; }
  if (!act || !st.other || G.state !== 'play') { lookT = 0; return; }
  mp.setFromMatrixPosition(act.mesh.matrixWorld); look.set(mp.x - P.pos.x, 0, mp.z - P.pos.z); const d = look.length(); look.normalize(); const f = look.x * P.lookDir.x + look.z * P.lookDir.z;
  lookT = d < 4.5 && f > 0.85 ? lookT + dt : Math.max(0, lookT - dt * 2);
  if (lookT > 1.3 && G.time - act.seen > 90) {
    act.seen = G.time; lookT = 0; if (Math.random() > 0.7) return; ghostT = 2.0; const bx = P.lookDir.x, bz = P.lookDir.z, l = Math.hypot(bx, bz) || 1, s = Math.random() < 0.5 ? 1 : -1, x = bx / l, z = bz / l;
    ghost.g.position.set(P.pos.x - x * 0.7 - z * 0.45 * s, P.pos.y, P.pos.z - z * 0.7 + x * 0.45 * s); ghost.g.rotation.y = Math.atan2(x, z); snd.jolt(0.7); setTimeout(() => snd.heart && snd.heart(0.9), 350);
  }
}
export const mirrorState = () => ({ on: !!act, n: list.length, ghostT, give() { if (act) { act.seen = -999; lookT = 5; } } });
