// 2장 풍경 확인: import('/tests/view.js').then(m => m.view([[x,y바닥,z,yaw(도, 0=북),pitch(도)],...], 칸수, 너비))
import * as SB from './sandbox.js';
export async function boot() { await SB.ready(); const N = window.__ns; if (window.VB) return N; window.VB = 1; document.getElementById('bNew').click(); await new Promise(r => setTimeout(r, 700)); N.G.paused = true; for (let i = 0; i < 400 && N.G.state !== 'play'; i++) N.step(1, .05); return N; }
export async function view(list, cols = 3, w = 420, o = {}) {
  const N = await boot(), h = w * .72 | 0, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cols * w; cv.height = Math.ceil(list.length / cols) * h; document.getElementById('strip')?.remove(); cv.id = 'strip'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100%';
  document.getElementById('hud').style.visibility = 'hidden'; if (o.flash !== undefined) N.P.flash = o.flash; N.scene.traverse(q => { if (q.isAmbientLight) { q.userData.i0 ??= q.intensity; q.intensity = o.amb ?? q.userData.i0; } });
  list.forEach(([x, y, z, yaw, p = 0], i) => { N.G.state = 'play'; N.tp(x, y, z, yaw * Math.PI / 180); N.P.pitch = p * Math.PI / 180; N.step(6, .1); N.tp(x, y, z, yaw * Math.PI / 180); N.P.pitch = p * Math.PI / 180; N.G.black = 0; N.step(1, .01); g.drawImage(N.renderer.domElement, (i % cols) * w, (i / cols | 0) * h, w, h); });
  document.body.appendChild(cv); return list.length;
}
