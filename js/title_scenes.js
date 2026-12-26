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
