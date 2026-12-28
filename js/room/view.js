// 욕실 거울과 벽 뒤 모니터. 둘 다 진짜로 이 방을 다시 그려서 보여 준다
import * as THREE from '../../lib/three.module.min.js';
import { props } from './world.js';
import { lineOfSight } from '../level.js';
import { person, pose } from '../subway/people.js';
const ME = 1; let C, me, vcam, rt, mir, cams = [], tick = 0, turn = 0;
export function initView(ctx) {
  C = ctx; me = person({ top: 0x5c6470, bottom: 0x33363e, style: 'short', hair: 0x17120f }); pose(me, 'stand'); me.g.traverse(o => { o.layers.set(ME); if (o.isMesh) { const f = (m) => { m = m.clone(); m.emissive = m.map ? new THREE.Color(.12, .12, .12) : m.color.clone().multiplyScalar(.12); if (m.map) m.emissiveMap = m.map; return m; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); } }); me.g.visible = false; ctx.scene.add(me.g);
  vcam = new THREE.PerspectiveCamera(); vcam.layers.enable(ME); rt = new THREE.WebGLRenderTarget(320, 400, { type: THREE.HalfFloatType });
  mir = new THREE.ShaderMaterial({
    uniforms: { tR: { value: rt.texture }, tm: { value: new THREE.Matrix4() }, on: { value: 0 } }, vertexShader: 'uniform mat4 tm; varying vec4 vR; varying vec2 vUv; void main(){ vUv = uv; vR = tm * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tR; uniform float on; varying vec4 vR; varying vec2 vUv; void main(){ vec3 c = mix(vec3(.02,.024,.026), texture2DProj(tR, vR).rgb * .86 + .002, on); vec2 e = min(vUv, 1. - vUv); c *= .7 + .3 * smoothstep(0., .04, min(e.x, e.y)); gl_FragColor = vec4(c, 1.); }', polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6,
  }); props.mirror.material = mir;
  // 모니터 두 대: 왼쪽은 내 방 천장, 오른쪽은 복도
  for (const [i, [p, a, fov]] of [[[3.12, 2.88, 6.9], [5.7, .2, 4.0], 88], [[1.3, 2.75, 10.3], [9, .3, 11.3], 62]].entries()) {
    const cam = new THREE.PerspectiveCamera(fov, 4 / 3, .05, 40); cam.layers.enable(ME); cam.position.set(...p); cam.lookAt(...a); cam.updateMatrixWorld(); const t = new THREE.WebGLRenderTarget(160, 120, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: t.texture }, time: { value: 0 }, on: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; uniform float time, on; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); } void main(){ vec3 c = texture2D(t, v).rgb; float l = dot(c, vec3(.3,.55,.15)); l = pow(l * 7., .7) * .42; l += (h(floor(v * vec2(160.,120.)) + floor(time * 12.)) - .5) * .06; l *= .82 + .18 * step(.5, fract(v.y * 60.)); l *= 1. - .25 * smoothstep(.0, .06, abs(fract(v.y + time * .11) - .5) < .03 ? .05 : .0); gl_FragColor = vec4(vec3(.62,.86,1.) * max(l, .012) * on, 1.); }' });
    props.screens[i].material = mat; cams.push({ cam, t, mat });
  }
}
// 화면 밖에서 다시 그리는 동안만 내 모습을 켠다
function shoot(renderer, scene, cam, target, k) {
  const { P, G } = C, w = P.lie; me.g.visible = true; me.g.position.set(w ? 3.55 : P.pos.x, w ? .45 : 0, w ? 3.0 : P.pos.z); me.g.rotation.set(w ? -Math.PI / 2 : 0, w ? 0 : P.yaw + Math.PI, 0); if (w) me.g.position.z = 4.4; me.head.rotation.x = w ? 0 : Math.max(-.6, Math.min(.6, -P.pitch));
  const au = renderer.shadowMap.autoUpdate, a = C.ambient.intensity; renderer.shadowMap.autoUpdate = false; if (k) C.ambient.intensity = Math.max(a, .5); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = au; C.ambient.intensity = a; me.g.visible = false;
}
const n = new THREE.Vector3(), mp = new THREE.Vector3(), cp = new THREE.Vector3(), rm = new THREE.Matrix4(), look = new THREE.Vector3(), view = new THREE.Vector3(), tgt = new THREE.Vector3(), pl = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
export function renderViews(renderer, scene, camera, dt) {
  if (!C || C.G.state === 'title') return; const m = props.mirror; camera.updateMatrixWorld(); cp.setFromMatrixPosition(camera.matrixWorld); mp.setFromMatrixPosition(m.matrixWorld);
  // 거울
  const see = cp.distanceTo(mp) < 4 && mp.z - cp.z > .1 && !C.P.lie && lineOfSight(cp, { x: mp.x, y: mp.y, z: mp.z - .15 }); mir.uniforms.on.value = see ? 1 : 0;
  if (see) {
    rm.extractRotation(m.matrixWorld); n.set(0, 0, 1).applyMatrix4(rm); view.subVectors(mp, cp).reflect(n).negate().add(mp); rm.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rm).add(cp); tgt.subVectors(mp, look).reflect(n).negate().add(mp);
    vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rm).reflect(n); vcam.lookAt(tgt); vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix); const tm = mir.uniforms.tm.value; tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); tm.multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse).multiply(m.matrixWorld);
    pl.setFromNormalAndCoplanarPoint(n, mp).applyMatrix4(vcam.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vcam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    m.visible = false; shoot(renderer, scene, vcam, rt, 0); m.visible = true;
  }
  // 모니터: 보일 때만, 한 번에 한 대씩 천천히
  for (const c of cams) c.mat.uniforms.time.value = C.G.time; tick -= dt; const near = cp.x > 7.6 && cp.z < 9.6 || C.G.flags.vent && cp.x > 5.4 && cp.z > 7.4 && cp.z < 9.6; if (!near || tick > 0) return; tick = .09; turn = 1 - turn; const c = cams[turn]; for (const s of props.screens) s.visible = false; shoot(renderer, scene, c.cam, c.t, 1); for (const s of props.screens) s.visible = true;
}
