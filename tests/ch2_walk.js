import { collide, groundAt, doors, floorOfY, roomOf } from '/js/level.js';
import * as pz from '/js/science/puzzles.js';
import * as acts from '/js/science/acts.js';
import * as codes from '/js/science/codes.js';
import * as fx from '/js/science/fx.js';
const N = window.__ns, { G, P, inter, story } = N, sleep = (t) => new Promise(r => setTimeout(r, t)), log = [];
const K = (c) => pz.key({ code: c, preventDefault() { }, repeat: false });
export function bfs(allUnlocked) {
  const sv = doors.map(d => d.open); for (const d of doors) d.open = d.locked || d.kind === 'window' ? (d.kind === 'window' ? 0 : d.open >= 0.8 && !d.locked ? 1 : 0) : 1;
  const s = 0.3, ox = P.pos.x, oz = P.pos.z, key = (x, y, z) => Math.round((x - ox) / s) + ',' + Math.round((z - oz) / s) + ',' + Math.round(y / 0.8), Q = [{ x: P.pos.x, y: P.pos.y, z: P.pos.z, k: 0, p: null }], seen = new Map([[key(P.pos.x, P.pos.y, P.pos.z), Q[0]]]);
  const push = (n, x, y, z, w = 0) => { const kk = key(x, y, z); if (seen.has(kk)) return; const q = { x, y, z, k: n.k + 1, p: n, w }; seen.set(kk, q); Q.push(q); };
  for (let i = 0; i < Q.length; i++) {
    const n = Q[i]; for (const [dx, dz] of [[s, 0], [-s, 0], [0, s], [0, -s]]) { const q = { x: n.x + dx, y: n.y, z: n.z + dz }; collide(q, 0.28, n.y + 0.2); if (Math.hypot(q.x - n.x - dx, q.z - n.z - dz) > 0.16) continue; const y = groundAt(q.x, q.z, n.y + 0.2); if (Math.abs(y - n.y) > 0.45) continue; push(n, q.x, y, q.z); }
    for (const d of doors) if (d.kind === 'window' && !d.locked && Math.abs(n.y - d.f * 3.2) < 0.3 && Math.hypot(n.x - d.climb.x, n.z - d.climb.z) < 1.1) { const dir = n.z < d.climb.z ? 1 : -1; push(n, d.climb.x, n.y, d.climb.z + dir * 0.75, 1); }
  }
  doors.forEach((d, i) => d.open = sv[i]); return [...seen.values()];
}
export function aim(o) { const e = 1.6, dx = o.pos.x - P.pos.x, dy = o.pos.y - (P.pos.y + e), dz = o.pos.z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.max(-1.3, Math.min(1.3, Math.atan2(dy, Math.hypot(dx, dz)))); P.eye = 1.6; P.crouch = false; N.camera.position.set(P.pos.x, P.pos.y + 1.6, P.pos.z); N.camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); N.camera.updateMatrixWorld(); N.camera.getWorldDirection(P.lookDir); }
let cache = null, cSig = '', cT = 0;
export function reach() { const sg = G.flags.act + '|' + acts.STEPS.filter(s => G.flags.done[s.id]).length + doors.map(d => (d.locked ? 'L' : '') + (d.open >= .8 ? 1 : 0)).join(); if (!cache || performance.now() - cT > 8000 || sg !== cSig || !cache.some(q => Math.abs(q.y - P.pos.y) < .5 && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < .6)) { cache = bfs(); cSig = sg; cT = performance.now(); } return cache; }
const st = (n = 1, dt = 0.001) => N.step(n, dt);
export function goto(o, cells) {
  const c = cells.filter(q => Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < 1.9 && Math.abs(q.y - Math.floor((o.pos.y + 0.05) / 3.2) * 3.2) < 0.5).sort((a, b) => Math.abs(Math.hypot(a.x - o.pos.x, a.z - o.pos.z) - 0.9) - Math.abs(Math.hypot(b.x - o.pos.x, b.z - o.pos.z) - 0.9));
  if (!c.length) return 'far'; const o0 = P.pos.clone(); let got = null;
  for (const q of c.slice(0, 40)) { P.pos.set(q.x, q.y, q.z); aim(o); const f = N.focusObj(); if (f === o) return q; got = f; }
  P.pos.copy(o0); st(); return 'focus:' + (got ? got.kind + '/' + (typeof got.label === 'function' ? '' : got.label) : 'none');
}
const S = {
  wheels(c) { c.p.wheels.forEach((w, i) => { let g = 0; while (w[c.st.v[i]] !== c.p.answer[i] && g++ < 40) K('ArrowDown'); K('ArrowRight'); }); K('Space'); },
  piano(c) { c.p.answer.forEach(n => K('Digit' + n)); },
  laser(c) { const ids = Object.keys(c.p.mirrors), n = ids.length, T = pz._types.laser; for (let m = 0; m < 1 << n; m++) { const t = {}; ids.forEach((id, i) => t[id] = (m >> i) & 1 ? (c.p.mirrors[id] === '/' ? '\\' : '/') : c.p.mirrors[id]); if (T.trace(t, c.p).ok) { for (let i = 0; i < n; i++) if ((m >> i) & 1 && c.st.m && !c.done) { const [x, y] = ids[i].split(',').map(Number); let g = 0; while (c.st.x !== x && g++ < 20) K(c.st.x < x ? 'ArrowRight' : 'ArrowLeft'); while (c.st.y !== y && g++ < 40) K(c.st.y < y ? 'ArrowDown' : 'ArrowUp'); K('Space'); } return; } } log.push('LASER UNSOLVED'); },
  quake(c) { let g = 0; while (c.st.x !== c.p.answer[0] && g++ < 12) K(c.st.x < c.p.answer[0] ? 'ArrowRight' : 'ArrowLeft'); while (c.st.y !== c.p.answer[1] && g++ < 24) K(c.st.y < c.p.answer[1] ? 'ArrowDown' : 'ArrowUp'); K('Space'); },
  wave(c) { c.p.answer.forEach((v, i) => { let g = 0; while (c.st.v[i] !== v && g++ < 12) K(c.st.v[i] < v ? 'ArrowUp' : 'ArrowDown'); K('ArrowRight'); }); K('Space'); },
  order(c) { const n = c.st.v.length; for (let i = 0; i < n; i++) { let j = c.st.v.indexOf(i), g = 0; while (c.st.i !== j && g++ < 9) K(c.st.i < j ? 'ArrowDown' : 'ArrowUp'); K('Space'); while (c.st.i !== i && g++ < 20) K('ArrowUp'); K('Space'); } K('KeyR'); },
  develop(c) { let g = 0; while (!c.done && pz._cur() === c && g++ < 6000) { const [a, b] = pz._types.develop.zone(c.st); if (c.st.x > a + 0.02 && c.st.x < b - 0.02) K('Space'); else pz._types.develop.tick(c.st, c.p, 0.01); } },
  sky(c) { const t = pz.SKY[c.p.target]; c.st.x = t.x + 20; c.st.y = t.y - 15; K('Space'); },
  choice(c) { let g = 0; const a = c.p.answer ?? (window.T_name ?? c.p.options.length - 1); while (c.st.i !== a && g++ < 9) K('ArrowDown'); K('Space'); },
  image() { K('Space'); },
  breakers(c) { const M = c.p.must; c.p.items.forEach(([n]) => { K(M.includes(n) ? 'ArrowRight' : 'ArrowLeft'); K('ArrowDown'); }); K('Space'); },
  eyetest(c) { let g = 0; while (!c.done && g++ < 30) { if (c.st.last) K('ArrowUp'); else K(['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'][c.st.rows[c.st.r][c.st.c]]); } },
  knock(c) { const tk = (n) => { for (let i = 0; i < n && !c.done; i++) pz.tick(.05); }; let g = 0; while (!c.done && g++ < 12) { let w = 0; while (c.st.ph === 0 && w++ < 600) tk(1); for (const n of c.p.seq[c.st.r]) { for (let i = 0; i < n; i++) { K('Space'); tk(6); } tk(16); } tk(20); } },
  cassette(c) { K('Space'); let g = 0; while (!c.done && g++ < 900) pz.tick(.05); },
  library(c) { for (const id in c.p.db) { K('Backspace'); K('Backspace'); [...id].forEach(d => K('Digit' + d)); K('Space'); } pz.closePuzzle(true); },
  shelf(c) { const t = codes.K.books[3][1], i = c.p.books.findIndex(b => b[1] === t); let g = 0; while (c.st.i < i && g++ < 60) K('ArrowRight'); K('Space'); },
  files(c) { for (const i of c.p.need) { let g = 0; while (c.st.i !== i && g++ < 40) K('ArrowDown'); K('Space'); K('Space'); } },
  fiber(c) { let g = 0; while (c.st.i !== c.p.answer && g++ < 20) K('ArrowRight'); K('Space'); },
  jigsaw(c) { const mv = (i) => { let g = 0; while (c.st.i % 3 !== i % 3 && g++ < 9) K(c.st.i % 3 < i % 3 ? 'ArrowRight' : 'ArrowLeft'); while (c.st.i !== i && g++ < 9) K(c.st.i < i ? 'ArrowDown' : 'ArrowUp'); }; for (let i = 0; i < 9 && !c.done; i++) { const j = c.st.v.indexOf(i); if (j === i) continue; mv(j); K('Space'); mv(i); K('Space'); } },
  tray(c) { c.p.dishes.forEach((d, i) => { if (d.bad) return; while (c.st.i % 2 !== i % 2) K(i % 2 ? 'ArrowRight' : 'ArrowLeft'); let g = 0; while (c.st.i !== i && g++ < 9) K(c.st.i < i ? 'ArrowDown' : 'ArrowUp'); K('Space'); }); K('KeyR'); },
  cues(c) { for (let q = c.st.q; q < c.p.cues.length && !c.done; q++) { c.p.ch.forEach(([n]) => { K(c.p.cues[q].includes(n) ? 'ArrowUp' : 'ArrowDown'); K('ArrowRight'); }); K('Space'); } },
  evidence(c) { let g = 0; while (!c.done && g++ < 400) { const t = c.p.st[c.st.q]; if (!t) { pz.tick(.05); continue; } if (c.p.ev[c.st.i][0] === t.a[0]) { K('Space'); for (let n = 0; n < 40 && !c.done; n++) pz.tick(.05); } else { const a = c.st.i; K('ArrowDown'); if (c.st.i === a) pz.tick(.05); } } },
  profile(c) { const w = c.p.who.find(x => x[0] === c.p.answer)[1]; w.forEach((v, i) => { let g = 0; while (c.st.v[i] !== v && g++ < 9) K('ArrowRight'); K('ArrowDown'); }); K('Space'); },
};
export async function settle() {      // 컷신·쪽지·퍼즐이 끝날 때까지
  for (let g = 0; g < 900; g++) {
    if (G.state === 'cut') { N.step(6, 0.08); await sleep(0); continue; } if (G.state === 'note') { document.getElementById('note').style.display = 'none'; G.state = 'play'; continue; }
    if (G.state === 'puzzle') { const c = pz._cur(); if (c && !c.done && !c.tried) { c.tried = 1; const t = c.p.type; S[t](c); if (!c.done && pz._cur() === c && t !== 'image' && t !== 'library') log.push(`!! puzzle ${t} "${c.p.title}" not solved`); } await sleep(60); N.step(1, 0.05); if (c && c.tried) { c.w = (c.w || 0) + 1; if (c.w > 60) { log.push('!! puzzle stuck ' + c.p.title); pz.closePuzzle(true); } } continue; }
    if (G.state === 'keypad') { await sleep(60); continue; } if (G.state === 'dead') { log.push('!! dead'); return; } break;
  }
}
export async function hide() {      // 암실에서 불 끄고 숨기
  log.push('hide'); acts.red.on = true; let g = 0; const sw = acts.spotList.find(s => s.id === 'redSw'); P.vel.set(0, 0, 0); if (window.T_caught) for (let i = 0; i < 160; i++) N.step(1, .1); sw.fn(); P.flash = false; while (fx.st.lockIn === 'dark' && g++ < 900) { N.step(1, .1); if (G.state === 'dead') return; } P.flash = true; log.push('hide done ' + g); await sleep(500);
}
const seenO = new Set(); let lastAct = -1;
const RUL = acts.RULES;
export async function explore(maxMs = 25000) {
  const t0 = performance.now(), F = G.flags; G.paused = true;
  while (performance.now() - t0 < maxMs) {
    await sleep(0);
    if (F.done['star' + F.act] && G.state !== 'cut') { await sleep(1650); }
    await settle(); G.black = 0; if (!F.chase) for (const m of N.monsters) m.state = 'dormant'; if (F.ended || G.state === 'end') return { end: F.ended, log: log.splice(0) };
    if (F.chase) return { chase: F.chase, log: log.splice(0) };
    if (F.act !== lastAct) { log.push(`== act ${F.act} @${P.pos.x.toFixed(1)},${P.pos.y.toFixed(1)},${P.pos.z.toFixed(1)}`); lastAct = F.act; seenO.clear(); }
    N.step(1, 0.01); { const ob = story.objective(); if (ob !== window.lastOb) { log.push("> " + ob); window.lastOb = ob; } } const cells = reach(); let did = 0;
    if (F.act === 5 && F.done.power && !F.done.hypo && !fx.st.lockIn) { const sp = (id) => acts.spotList.find(s => s.id === id).o, h = 'hy' + codes.K.hypA; for (const id of [h, 'burn0', h]) { const q = goto(sp(id), cells); if (typeof q === 'string') { log.push('!! ' + id + ' ' + q); break; } N.interact(); await settle(); await sleep(80); } log.push('hypo ' + !!F.done.hypo); await sleep(8500); if (!F.done.hypo) return { STUCK: 'hypo' }; continue; }
    const objs = inter.filter(o => o.active && !seenO.has(o) && !/이름표가 떨어진 병|버너/.test(o.label) && (o.kind === 'sp' || ['piano', 'breaker', 'telescope', 'roofSwitch'].includes(o.kind) && F.act >= 4)).concat(inter.filter(o => o.kind === 'door' && o.active && o.data.door.locked && RUL.some(r => r.id === o.data.door.locked && (r.code || F.items[r.item]))));
    for (const o of objs) {
      const id = o.kind === 'door' ? 'door:' + o.data.door.locked : acts.spotList.find(s => s.o === o)?.id || o.kind; const q = goto(o, cells); if (typeof q === 'string') { o._why = q; continue; }
      const n0 = Object.keys(F.done).length, i0 = Object.keys(F.items).length, d = o.kind === 'door' && RUL.find(r => r.id === o.data.door.locked);
      if (d && d.code) { story.keypadCode(d.id, d.code); await sleep(560); } else if (o.kind === 'roofSwitch') { if (N.props.slideRoof.target) continue; N.interact(); N.step(80, 0.1); } else { N.interact(); if (G.state === 'keypad') { document.getElementById('keypad').style.display = 'none'; G.state = 'play'; if (id === 'keybox') { story.keypadCode('keybox', codes.K.ext); await sleep(600); } } }
      N.step(2, .01); await settle(); N.step(2, .01); await settle(); if (fx.st.lockIn === 'dark') await hide(); if (id === 'photos') { await sleep(600); if (fx.st.lockIn === 'dark') await hide(); }
      const ch = Object.keys(F.done).length - n0 || Object.keys(F.items).length - i0; if (/^(clk|breaker|piano|telescope)/.test(id) && !ch) { o._m = (o._m || 0) + 1; if (o._m > 2 || !/piano|breaker|telescope/.test(id)) { seenO.add(o); o._m = 0; } } else if (/^(diary|eye|codonT|photos|graph)/.test(id) || acts.spotList.find(s => s.o === o)) { if (ch || !o._try) o._try = 1; if (!ch) { o._n = (o._n || 0) + 1; if (o._n > 1) seenO.add(o); } else if (/^(keyNote|gH|gY|rk|crit)/.test(id)) seenO.add(o); }
      if (ch) log.push(id); if (ch) { did = 1; if (fx.st.lockIn || /^(c13|seat|eye|quake|knockD|photos)/.test(id) || d || /star/.test(Object.keys(F.done).pop()) || F.act !== lastAct || F.chase) break; }
      if (performance.now() - t0 > maxMs) break;
    }
    if (!did && !objs.some(o => !seenO.has(o) && !o._why)) { const sig = F.act + JSON.stringify(Object.keys(F.done).length) + Object.keys(F.items).length; if (window.T_sig !== sig) { window.T_sig = sig; cache = null; seenO.clear(); await sleep(300); continue; } const s = acts.STEPS.find(s => s.act === F.act && !F.done[s.id] && !F.items[s.id]); return { STUCK: s && s.id, obj: s && s.obj, sp: objs.filter(o => o._why).map(o => (acts.spotList.find(s => s.o === o)?.id || o.kind) + ' ' + o._why), cells: cells.length, log: log.splice(0) }; }
  }
  return { act: F.act, log: log.splice(0) };
}
// 도망 가능한지: 실제 달리기 속도로 길을 따라가며 그림자와 같이 돌림
export async function run(ok, react = 0.8) {
  const c = bfs().filter(q => ok(q)).sort((a, b) => a.k - b.k)[0]; if (!c) return 'no path'; const path = []; for (let q = c; q; q = q.p) path.unshift(q); let i = 0, t = 0, stam = 6, min = 99; const m = N.monsters[0];
  while (i < path.length && t < 120) { if ((window.T_n = (window.T_n || 0) + 1) % 25 === 0) await sleep(0); const dt = 1 / 20; t += dt; if (t > react) { let v = stam > 0 ? 4.4 : 2.9; if (stam > 0) stam -= dt; let mv = v * dt * 0.93; while (mv > 0 && i < path.length) { const q = path[i]; if (q.w) { P.pos.set(q.x, q.y, q.z); i++; t += 1.5; continue; } const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d <= mv) { P.pos.set(q.x, q.y, q.z); mv -= d; i++; } else { P.pos.x += (q.x - P.pos.x) / d * mv; P.pos.z += (q.z - P.pos.z) / d * mv; P.pos.y = q.y; mv = 0; } } for (const d of doors) if (!d.locked && Math.hypot((d.x0 + d.x1) / 2 - P.pos.x, (d.z0 + d.z1) / 2 - P.pos.z) < 1.3 && d.kind !== 'window') { d.target = 1; } } N.step(1, dt); if (m.state !== 'dormant') min = Math.min(min, Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) + Math.abs(m.pos.y - P.pos.y)); if (G.state === 'dead') return { dead: t, at: [P.pos.x, P.pos.y, P.pos.z], len: path.length * 0.3 }; }
  N.step(3, 0.05); return { t, len: path.length * 0.3, min, chase: G.flags.chase };
}
export { log, N, P, G, doors, inter, acts, fx, pz, sleep, st };
export async function boot(sv) { localStorage.removeItem('nightschool_ch2'); N.snd.init(); try { (N.snd.master || {}).gain && (N.snd.master.gain.value = 0); } catch (e) { } document.getElementById('title').style.display = 'none'; document.getElementById('hud').style.display = 'block'; story.begin(sv || null); G.paused = true; G.black = 0; N.step(3); }
window.errs = window.errs || []; addEventListener('error', e => errs.push(e.message + ' ' + (e.error?.stack || '').split('\n')[1])); addEventListener('unhandledrejection', e => errs.push('R ' + e.reason));
export async function chaseTest(id, pos, ok, react) { G.state = 'play'; G.flags.chase = id; story.onRevive(); P.pos.set(...pos); await sleep(1000); P.pos.set(...pos); const r = await run(ok, react); const o = { id, react, r, after: G.flags.chase, st: G.state }; G.flags.chase = null; G.state = 'play'; N.monsters[0].state = 'dormant'; return o; }
export function look(x, y, z, tx, ty, tz) { P.pos.set(x, y, z); P.eye = 1.6; const dx = tx - x, dy = ty - y - 1.6, dz = tz - z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); G.black = 0; G.white = 0; N.step(2, 0.01); }
export function hold(t) { for (let i = 0; i < t * 10; i++) N.step(1, 0.1); G.black = Math.min(G.black, G.state === 'end' ? 1 : 0); }
export async function finale(name, loops) { const f = JSON.parse(localStorage.getItem('T_svF')); f.flags.cp = { x: 80.3, y: 9.6, z: 58.6, yaw: 0 }; f.flags.name = name; f.flags.loops = loops; await boot(f); P.pos.set(80.3, 9.6, 58.6); }
export function key(code, on) { dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); }
export function catchHand(miss) { let n = 0; const s = []; while (n++ < 900 && G.state === 'play') { const h = fx.ppl.haram.g; key('KeyE', !miss && h.visible && h.position.y < 9.55); N.step(1, 0.05); } key('KeyE', false); return [n, G.state, G.flags.ended, G.flags.loops]; }

export async function chaseNow(ok, react) { await settle(); await sleep(1500); await settle(); const m = N.monsters[0], a = m.state; const r = await run(ok, react); G.flags.chase && log.push("!! chase left"); return [a, r, G.state]; }
export function perf(name, n = 40) { const gl = N.renderer.getContext(), px = new Uint8Array(4), rd = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); N.step(3, 0.001); rd(); N.renderer.info.autoReset = false; N.renderer.info.reset(); let a = performance.now(); for (let i = 0; i < n; i++) N.step(1, 0.001); const cpu = (performance.now() - a) / n; rd(); const all = (performance.now() - a) / n, inf = N.renderer.info.render; const r = [name, 'cpu ' + cpu.toFixed(1), 'all ' + all.toFixed(1), 'calls ' + (inf.calls / n | 0), 'tri ' + (inf.triangles / n | 0)]; N.renderer.info.autoReset = true; return r.join(' '); }
export function cullDiff(n = 20, seed = 1, box) {
  const L = window.L, gl = N.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, A = new Uint8Array(w * h * 4), B = new Uint8Array(w * h * 4), out = []; let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; N.cullInfo.test = true;
  for (let k = 0; k < n;) { const f = R() * 4 | 0, i = R() * L.W | 0, j = R() * L.H | 0; if (L.grid[f][L.idx(i, j)] !== 1 && L.grid[f][L.idx(i, j)] !== 4) continue; k++; const x = (i + .5) * L.C, z = (j + .5) * L.C, yaw = R() * 6.28; P.pos.set(x, f * 3.2, z); P.yaw = yaw; P.pitch = 0; N.monsters[0].state = 'dormant'; N.step(2, 0.0001); const sh = (b) => { N.step(1, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); }; N.cullInfo.off = true; N.step(1, 0); sh(A); N.cullInfo.off = false; N.step(1, 0); sh(B); let d = 0; for (let q = 0; q < A.length; q += 16) if (Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) > 24) d++; const p = d / (A.length / 16) * 100; if (p > 0.4) { const r = L.roomOf(P.pos.x, P.pos.z, P.pos.y + .2); out.push([+p.toFixed(1), f, +P.pos.x.toFixed(1), +P.pos.z.toFixed(1), +yaw.toFixed(2), r && r.name]); } }
  N.cullInfo.test = false; return out;
}
