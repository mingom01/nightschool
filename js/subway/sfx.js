// 4장 소리: 열차 달리는 소리, 제동, 문, 개표 가위, 빗물, 안내방송 차임
let S = null; const L = {};
export function initSfx(snd) { S = snd; }
const ok = () => S && S.ctx;
function loop(k, make) { if (!L[k]) { const g = S.gain(0, S.master); make(g); L[k] = g; } return L[k]; }
// 달리는 소리: v 0~1
let clT = 0;
export function run(v, dt) {
  if (!ok()) return; const g = loop('run', (g) => { const n = S.src(S.brown, true), lp = S.filt('lowpass', 210, .8, g); n.connect(lp); n.start(); const m = S.src(S.white, true), bp = S.filt('bandpass', 620, .5, S.gain(.05, g)); m.connect(bp); m.start(); for (const f of [46, 69.5]) { const o = S.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(S.gain(.1, g)); o.start(); } });
  g.gain.setTargetAtTime(v * .55, S.t, .25);
  if (v > .08) { clT -= dt * (.5 + v * 2.2); if (clT <= 0) { clT = 1; for (const d of [0, .11]) clack(S.t + d, .1 + v * .16); } }
}
function clack(t, v) { const s = S.src(S.white), bp = S.filt('bandpass', 260, 1.2), g = S.gain(0, S.master); s.connect(bp); bp.connect(g); S.env(g, t, .004, v * 2, .07); s.start(t, Math.random()); s.stop(t + .12); }
export function brake(d = 3.2) {
  if (!ok()) return; const t = S.t, g = S.gain(0, S.master);
  for (const [f, a] of [[1480, .05], [2210, .035], [2960, .018]]) { const o = S.ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * .72, t + d); const l = S.ctx.createOscillator(); l.frequency.value = 17; const lg = S.gain(22); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); o.connect(S.gain(a, g)); o.start(t); o.stop(t + d); }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1, t + .5); g.gain.setValueAtTime(1, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d);
}
export function doorSlide() { if (!ok()) return; const t = S.t, s = S.src(S.white), bp = S.filt('bandpass', 520, 1), g = S.gain(0, S.master); s.connect(bp); bp.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .1); g.gain.setValueAtTime(.2, t + .9); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1); s.start(t); s.stop(t + 1.2); clack(t + 1.02, .35); hiss(t, .12); }
function hiss(t, v) { const s = S.src(S.white), hp = S.filt('highpass', 3200, .7), g = S.gain(0, S.master); s.connect(hp); hp.connect(g); S.env(g, t, .01, v, .4); s.start(t); s.stop(t + .5); }
export function ding() { if (!ok()) return; [[784, 0], [988, .28], [1175, .56]].forEach(([f, d]) => { const t = S.t + d, o = S.ctx.createOscillator(), g = S.gain(0, S.master); o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .8); o.start(t); o.stop(t + .9); }); }
// 개표 가위: 찰칵 (역장이 가까이 있다는 소리)
export function snip(p, v = 1) { if (!ok()) return; const P = S.pan(p); for (const [d, f] of [[0, 3400], [.09, 2300]]) { const t = S.t + d, s = S.src(S.white), bp = S.filt('bandpass', f, 5), g = S.gain(0, P); s.connect(bp); bp.connect(g); S.env(g, t, .002, 1.5 * v, .035); s.start(t, Math.random()); s.stop(t + .08); const o = S.ctx.createOscillator(), h = S.gain(0, P); o.type = 'square'; o.frequency.value = f * .8; o.connect(h); S.env(h, t, .001, .12 * v, .03); o.start(t); o.stop(t + .06); } }
export function rain(v) { if (!ok()) return; const g = loop('rain', (g) => { const n = S.src(S.white, true), hp = S.filt('bandpass', 2600, .35, g); n.connect(hp); n.start(); const b = S.src(S.brown, true); b.connect(S.gain(.5, g)); b.start(); }); g.gain.setTargetAtTime(v * .1, S.t, .5); }
export function pump() { if (!ok()) return; const t = S.t, g = S.gain(0, S.master), o = S.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(28, t); o.frequency.linearRampToValueAtTime(58, t + 1.6); const lp = S.filt('lowpass', 320, 1, g); o.connect(lp); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .6); g.gain.setValueAtTime(.4, t + 4.5); g.gain.exponentialRampToValueAtTime(.0001, t + 6); o.start(t); o.stop(t + 6.1); }
// 안내방송: 차임 뒤에 조용한 목소리
export function announce(text, pitch = 1.05, vol = .17) { if (!ok()) return; ding(); setTimeout(() => S.voice(Math.max(2.5, text.length * .17), pitch, vol, 1, text), 1100); }
