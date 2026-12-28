// 말풍선과 대화 순서, 장면 전환(cut)
import * as THREE from '../../lib/three.module.min.js';
let C = null, q = [], cur = null, el = null, V = new THREE.Vector3(); const heads = {};
export function initTalk(ctx) {
  C = ctx; const s = document.createElement('style'); s.textContent = `
  #bubble { position: fixed; transform: translate(-50%, -100%); max-width: 380px; background: #e8e2cc; color: #221a14; font: 14px/1.6 'Galmuri11', monospace; padding: 8px 13px; border: 2px solid #221a14; box-shadow: 3px 3px 0 #000; pointer-events: none; opacity: 0; z-index: 3; text-align: center; transition: opacity .2s; }
  #bubble[data-name]:not([data-name=""])::before { content: attr(data-name); display: block; font-size: 11px; color: #8a2222; }
  #bubble::after { content: ''; position: absolute; left: 50%; bottom: -13px; border: 6px solid transparent; border-top-color: #221a14; transform: translateX(-50%); }
  #bubble.sub { transform: translate(-50%, 0); background: rgba(10,8,6,.88); color: #e8e2cc; border-color: #5a4a3a; } #bubble.sub::after { display: none; } #bubble.sub::before { color: #d08a5a; }
  #inv { position: absolute; right: 18px; bottom: 18px; text-align: right; font-size: 12px; line-height: 1.9; color: #b8b09a; text-shadow: 2px 2px 0 #000; } #inv .h { color: #6a6454; font-size: 10px; }
  #hud.cine > *:not(#sub) { display: none !important; }
  #chap { position: fixed; left: 0; right: 0; top: 28%; text-align: center; pointer-events: none; opacity: 0; transition: opacity 1.2s; z-index: 4; font-family: 'Galmuri11', monospace; text-shadow: 3px 3px 0 #000; } #chap .n { font-size: 14px; color: #c0b48c; } #chap .t { font-size: 34px; letter-spacing: 6px; color: #d8d2bc; margin-top: 8px; }
  #skip { position: fixed; right: 20px; bottom: 18px; font: 12px 'Galmuri11', monospace; color: #8a8674; z-index: 6; display: none; }`;
  document.head.appendChild(s); document.body.insertAdjacentHTML('beforeend', '<div id="bubble"></div><div id="chap"><div class="n"></div><div class="t"></div></div><div id="skip">[Space] 건너뛰기</div>'); document.getElementById('hud').insertAdjacentHTML('beforeend', '<div id="inv"></div>'); el = document.getElementById('bubble');
}
export const setHead = (n, f) => { heads[n] = f; };
const PIT = { 할머니: 1.35, 기관사: .72, 역장: .5, 김도진: .85, 집주인: .66, 나: 1.12 };
// L: [[누가, 말, 초?], ...]. 끝나면 done
export function talk(L, done) { q.push(...L.map(a => ({ who: a[0], t: a[1], d: a[2] || Math.max(1.9, 1.1 + a[1].length * .095), fn: a[3] }))); if (done) q.push({ fn: done, d: 0 }); }
export const busy = () => !!cur || q.length > 0;
export function hush() { q = []; cur = null; el.style.opacity = 0; }
export function flush() { const l = q; q = []; cur = null; el.style.opacity = 0; for (const a of l) if (a.fn) a.fn(); }
export function update(dt) {
  if (cur) { cur.d -= dt; if (cur.d <= 0) { cur = null; } }
  while (!cur && q.length) { const a = q.shift(); if (a.fn) a.fn(); if (a.d > 0) { cur = a; el.textContent = a.t; el.dataset.name = a.who === '나' ? '' : a.who; if (a.who && a.who !== '나') C.snd.voice(Math.min(a.d - .3, a.t.length * .16), PIT[a.who] || 1, a.who === '역장' ? .1 : .075, 1, a.t); } }
  if (!cur) { el.style.opacity = 0; return; }
  let on = false; const h = heads[cur.who], p = h && h(); if (p) { V.copy(p).project(C.camera); if (V.z < 1 && Math.abs(V.x) < .8 && Math.abs(V.y) < .8 && C.camera.position.distanceTo(p) < 9) { el.style.left = (V.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - V.y) / 2 * innerHeight + 'px'; on = true; } }
  el.classList.toggle('sub', !on); if (!on) { el.style.left = '50%'; el.style.top = innerHeight - 180 + 'px'; } el.style.opacity = Math.min(1, cur.d * 3);
}
export function card(n, t) { const c = document.getElementById('chap'); c.querySelector('.n').textContent = n; c.querySelector('.t').textContent = t; c.style.opacity = 1; setTimeout(() => c.style.opacity = 0, 3400); }
