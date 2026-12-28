// 끊김 줄이기: (1) 점 조명 개수를 늘 같게 유지  (2) 로딩 화면에서 그림과 셰이더를 미리 올림
import * as THREE from '../lib/three.module.min.js';

// 장면에 놓인 점 조명은 '자리'로만 쓰고, 실제로는 가까운 몇 개만 이 조명들이 옮겨 가며 비춘다.
// (three.js 는 켜진 조명 수가 바뀔 때마다 모든 재질을 다시 컴파일한다)
export function lightPool(scene, keep = [], n = 4) {
  const src = [], v = new THREE.Vector3(), slots = [];
  const real = new Set(keep);
  for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 5, 1.5); l.userData.dynamic = true; l.userData.pool = true; scene.add(l); slots.push({ l, s: null, w: 0 }); real.add(l); }
  const collect = () => scene.traverse(o => { if (o.isPointLight && !real.has(o)) { real.add(o); o.visible = false; src.push({ o, d: 0, on: false }); } });
  const shown = (o) => { for (let p = o.parent; p && p !== scene; p = p.parent) if (!p.visible) return false; return true; };
  collect(); let t = 0;
  return {
    src, slots, collect,
    snap() { for (const q of slots) { q.s = null; q.w = 0; } this.hard = true; },      // 순간이동 뒤: 서서히 켜지지 않고 바로
    update(cam, dt) {
      if ((t += dt) > 2) { t = 0; if (scene.userData.newLights) { scene.userData.newLights = false; collect(); } }
      for (const s of src) { s.on = s.o.intensity > 0.001 && shown(s.o); if (!s.on) continue; s.o.getWorldPosition(v); s.x = v.x; s.y = v.y; s.z = v.z; s.d = Math.hypot(v.x - cam.position.x, (v.y - cam.position.y) * 2.5, v.z - cam.position.z) - s.o.distance; }
      const want = src.filter(s => s.on && s.d < 26).sort((a, b) => a.d - b.d).slice(0, n), k = Math.min(1, dt * 6);
      for (const q of slots) { if (q.s && (!want.includes(q.s))) { q.w -= k; if (q.w <= 0 || !q.s.on) { q.s = null; q.w = 0; } } else if (q.s) q.w = Math.min(1, q.w + k); }
      for (const s of want) if (!slots.some(q => q.s === s)) { const q = slots.find(q => !q.s); if (q) { q.s = s; q.w = this.hard ? 1 : s.d > 6 ? 0 : .5; } }
      this.hard = false;
      for (const q of slots) { const l = q.l; if (!q.s) { l.intensity = 0; continue; } const o = q.s.o; l.position.set(q.s.x, q.s.y, q.s.z); l.color.copy(o.color); l.distance = o.distance; l.decay = o.decay; l.intensity = o.intensity * q.w; }
    },
  };
}

// 로딩 중에 한 번: 모든 텍스처 업로드 + 모든 재질 컴파일. 몇 장씩 나눠서 화면이 멈추지 않게 함
export async function warmUp(renderer, scene, camera, target, onProgress) {
  if (!renderer.initTexture) return;
  const tex = new Set(), mat = new Set();
  scene.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) { if (mat.has(m)) continue; mat.add(m); for (const k in m) if (m[k] && m[k].isTexture) tex.add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const u = m.uniforms[k].value; if (u && u.isTexture) tex.add(u); } } });
  let i = 0, t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 40) { onProgress && onProgress(i / tex.size); await new Promise(r => setTimeout(r)); t0 = performance.now(); } };
  for (const t of tex) { i++; if (t.image && !t.isRenderTargetTexture) try { renderer.initTexture(t); } catch (e) { } await breathe(); }
  const old = renderer.getRenderTarget(); renderer.setRenderTarget(target);
  renderer.compile(scene, camera);
  // 버퍼도 올라가도록 컬링 없이 한 번 그림
  const hid = [], fc = []; scene.traverse(o => { if (o.isLight || o === scene) return; if (!o.visible) { hid.push(o); o.visible = true; } if (o.frustumCulled) { fc.push(o); o.frustumCulled = false; } });
  try { renderer.render(scene, camera); } finally { for (const o of hid) o.visible = false; for (const o of fc) o.frustumCulled = true; renderer.setRenderTarget(old); }
}
