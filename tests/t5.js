// 5장 점검: import('/tests/t5.js')
import * as SB from './sandbox.js';
export let N; export const log = []; let last = '';
export async function boot() { await SB.ready(); N = window.__ns; if (!window.ERR) { window.ERR = []; addEventListener('error', e => ERR.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno)); addEventListener('unhandledrejection', e => ERR.push(String(e.reason && e.reason.stack || e.reason))); } document.getElementById('bNew').click(); N.G.paused = true; document.getElementById('pause').style.opacity = 0; return N; }
export const press = (c) => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
export function S(n = 1, dt = .05) { for (let i = 0; i < n; i++) { N.step(1, dt); const o = N.story.objective(); if (o !== last) { last = o; if (o) log.push(N.G.playT.toFixed(0) + ' ' + o); } } }
export function sec(t) { S(Math.ceil(t / .05)); }
export function until(f, max = 60) { let t = 0; while (!f() && t < max) { S(); t += .05; } if (!f()) throw new Error('시간 초과 ' + f + ' / ' + last); }
export const skip = () => { N.story.dbg.skip(); sec(1.5); N.story.getUp(); S(2); };
export function sheet(shots, cols = 3, w = 400) { const h = w * .66 | 0, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cols * w; cv.height = Math.ceil(shots.length / cols) * h; document.getElementById('strip')?.remove(); cv.id = 'strip'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100%;image-rendering:auto'; shots.forEach(([t, fn], i) => { fn(); g.drawImage(N.renderer.domElement, (i % cols) * w, (i / cols | 0) * h, w, h); g.fillStyle = '#000a'; g.fillRect((i % cols) * w, (i / cols | 0) * h, 130, 18); g.fillStyle = '#ff0'; g.font = '13px sans-serif'; g.fillText(t, (i % cols) * w + 4, (i / cols | 0) * h + 13); }); document.body.appendChild(cv); }
export function look(x, z, yaw, pitch = 0, flash = 0) { N.tp(x, z, yaw * Math.PI / 180, pitch); N.P.eye = 1.6; N.P.flash = !!flash; S(14); }
export const views = (L, c, w) => sheet(L.map(a => [a.join(' '), () => look(...a)]), c, w);
// 물건 앞에 서서 실제 눈길로 맞추고 E
export function reach(k) { const o = N.inter.find(q => q.kind === k); if (!o || !o.active) return false; const P = N.P; for (const r of [.9, .7, 1.1, 1.35, 1.6]) for (let a = 0; a < 24; a++) { const p = o.pos, x = p.x + Math.sin(a / 24 * 6.283) * r, z = p.z + Math.cos(a / 24 * 6.283) * r, q = { x, z }; N.lv.collide(q, .24, .2); if (Math.hypot(q.x - x, q.z - z) > .06 || N.lv.isBlocked(0, N.lv.cellOf(x), N.lv.cellOf(z))) continue; P.pos.set(x, 0, z); P.eye = 1.6; P.yaw = Math.atan2(-(p.x - x), -(p.z - z)); P.pitch = Math.atan2(p.y - 1.6, Math.hypot(p.x - x, p.z - z)); N.step(1, .001); const f = N.focus(); if (f && f[0] === k) return f[1]; } return false; }
export function use(k, hold = 0) { if (N.G.state === 'note') { press('KeyE'); S(2); } S(3); const r = reach(k); if (!r) throw new Error('못 닿음 ' + k + ' / ' + last); if (hold) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); sec(hold + .2); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })); } else press('KeyE'); S(3); return r; }
export const type = (s) => { for (const c of s) press('Digit' + c); };

// 저장된 것으로 이어하기: 단계별 저장을 모아 둔 뒤 새로 켜서 확인
export const saved = () => SB.mem.nightschool_ch5;
export async function cont() { await SB.ready(); N = window.__ns; window.ERR = []; addEventListener('error', e => ERR.push(e.message)); document.getElementById('bCont').click(); N.G.paused = true; const a = N.story.objective(); S(60); return [a, N.story.objective(), N.G.state, N.P.lie, N.story.dbg.V && N.story.dbg.V.ph, ERR]; }
/* 처음부터 끝까지 실제로 만져서 진행. opt.early: 번호를 알기 전에 열쇠부터 / opt.stop: 그 단계에서 멈춤 */
export function lieSafe() { if (!N.P.lie) use('bed'); until(() => N.story.dbg.V && N.story.dbg.V.ph === 'bed', 20); until(() => N.story.dbg.V.t > 5, 20); N.keys.Space = true; dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); }
export function run(opt = {}) {
  const f = N.G.flags, K = N.story.dbg.K; skip(); const at = (k) => opt.stop === k;
  use('front'); use('guide'); S(3); press('KeyE'); S(3); use('bill'); use('mat'); sec(1); if (N.G.state !== 'note') throw new Error('장판 쪽지'); use('vent', 2.6); sec(1); if (N.G.state !== 'note') throw new Error('환풍구 쪽지'); use('powder'); S(3);
  const powder = () => { use('front', 1.2); if (N.G.state !== 'panel') throw new Error('번호판'); }; if (at('pad')) return powder(); if (!opt.early) { powder(); type(K.code === '1234' ? '4321' : '1234'); type(K.code); }
  const enter = (ms) => new Promise(r => setTimeout(r, ms)); return (async () => {
    await enter(900); S(3); if (!opt.early) { if (!f.code) throw new Error('번호'); use('front'); } if (at('code')) return; use('closet'); sec(1); use('hanger'); if (at('hanger')) return; use('panel', 2.4); sec(1.6); if (at('back')) return;
    use('screens'); use('log'); use('contracts'); use('phone'); use('keys'); press('KeyE'); S(1); if (!f.key) { const i = K.no - 301; if (N.G.state !== 'panel') throw new Error('열쇠판'); for (let k = 0; k < i; k++) press('ArrowRight'); press('KeyE'); } S(2); if (!f.key) throw new Error('열쇠'); if (at('warn')) return;
    N.tp(5.6, 5.5, 0); use('closet'); if (f.lamp) use('switch'); sec(3); lieSafe(); if (at('bed')) return; until(() => !N.story.dbg.V || N.story.dbg.V.ph !== 'bed', 40); dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); sec(1); if (at('rush')) return;
    press('KeyE'); S(2); if (opt.early) powder(); else use('front'); type(K.code); await enter(900); S(2); use('front', 1.3); S(6); if (!N.story.dbg.out) throw new Error('문'); if (at('out')) return;
    N.P.pos.set(4.5, 0, 10.6); N.P.yaw = -Math.PI / 2; N.keys.KeyW = N.keys.ShiftLeft = true; until(() => N.G.state !== 'play', 12); N.keys.KeyW = N.keys.ShiftLeft = false; sec(4); return N.G.state;
  })();
}
