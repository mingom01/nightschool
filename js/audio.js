// WebAudio 절차적 사운드 (파일 없음)
// 세 장 공용: 깜놀(jolt)은 소리와 화면이 늘 한 쌍. 추격(alarm·북·hunt)과 섞이지 않게 쫓기는 중에는 내지 않음
export function pairScares(snd, G) { const hit = snd.jolt; snd.drums = true; snd.jolt = function (v = 1) { if (G.hunt > .5) return; if (this.ctx) hit.call(this, v); G.jolt = Math.min(1, Math.max(G.jolt, v)); G.shake = Math.max(G.shake, .25 * v); }; }
// 매 프레임: 깜놀은 금방 꺼지고, 추격 화면은 쫓기는 동안만
export function scareTick(G, dt, chase) { G.jolt = Math.max(0, G.jolt - dt / .7); G.hunt += ((chase ? 1 : 0) - G.hunt) * Math.min(1, dt * (chase ? 2.2 : 1)); }
export class Sound {
  constructor() { this.ctx = null; this.hb = 0; this.fear = 0; this.chase = 0; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -10; this.comp.ratio.value = 4;
    this.master = ctx.createGain(); this.master.gain.value = 0.9;
    this.master.connect(this.comp); this.comp.connect(ctx.destination);
    // 노이즈 버퍼
    const n = ctx.sampleRate * 2;
    this.white = ctx.createBuffer(1, n, ctx.sampleRate); const w = this.white.getChannelData(0);
    for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    this.brown = ctx.createBuffer(1, n, ctx.sampleRate); const b = this.brown.getChannelData(0);
    let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    this.shaper = ctx.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); } this.shaper.curve = curve;
    this.shaper.connect(this.master);
    this.ambience(); this.chaseBed();
  }
  get t() { return this.ctx.currentTime; }
  src(buf, loop = false) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = loop; return s; }
  gain(v, to) { const g = this.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  filt(type, f, q = 1, to) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; }
  pan(p) {
    const P = this.ctx.createPanner(); P.panningModel = 'HRTF'; P.distanceModel = 'inverse'; P.refDistance = 1.5; P.rolloffFactor = 1.3; P.maxDistance = 60;
    P.positionX.value = p.x; P.positionY.value = p.y; P.positionZ.value = p.z; P.connect(this.master); return P;
  }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  ambience() {
    const ctx = this.ctx;
    this.amb = this.gain(0.0, this.master);
    this.amb.gain.linearRampToValueAtTime(1, this.t + 3);
    // 낮은 드론
    for (const [f, v] of [[48, 0.05], [48.6, 0.05], [72.3, 0.02]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(this.gain(v, this.amb)); o.start(); }
    // 바람
    const wn = this.src(this.brown, true), lp = this.filt('lowpass', 380, 0.7), wg = this.gain(0.08, this.amb);
    wn.connect(lp); lp.connect(wg); wn.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = this.gain(0.06); lfo.connect(lg); lg.connect(wg.gain); lfo.start();
    // 형광등 윙 소리
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 120;
    this.humG = this.gain(0, this.master); const hl = this.filt('bandpass', 240, 3); hum.connect(hl); hl.connect(this.humG); hum.start();
  }
  chaseBed() {
    const ctx = this.ctx;
    this.chaseG = this.gain(0, this.master);
    const lp = this.filt('lowpass', 1100, 1, this.chaseG);
    const trem = this.gain(0.6, lp);
    for (const f of [110, 116.5, 164.8, 174.6, 233]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = Math.random() * 20 - 10; o.connect(this.gain(0.05, trem)); o.start(); }
    const l = ctx.createOscillator(); l.frequency.value = 7; const lg = this.gain(0.4); l.connect(lg); lg.connect(trem.gain); l.start();
    // 낮은 고동
    const sub = ctx.createOscillator(); sub.frequency.value = 36; sub.connect(this.gain(0.25, this.chaseG)); sub.start();
  }
  listener(p, fwd) {
    if (!this.ctx) return;
    const L = this.ctx.listener, t = this.t;
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(fwd.x, t, 0.02); L.forwardY.setTargetAtTime(fwd.y, t, 0.02); L.forwardZ.setTargetAtTime(fwd.z, t, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
  }
  update(dt, fear, chase, hum) {
    if (!this.ctx) return;
    this.chaseG.gain.setTargetAtTime(chase * 0.55, this.t, chase > 0.5 ? 0.15 : 1.2);
    this.humG.gain.setTargetAtTime(hum * 0.03, this.t, 0.03);
    // 추격 북 (2장): 둥둥 · 둥둥
    if (this.drums) { if (chase > .5) { this.dr = (this.dr ?? 1.6) - dt; if (this.dr <= 0) { this.dr = .72; this.drum(this.t, .75); this.drum(this.t + .19, .5); } } else this.dr = undefined; }
    // 심장 박동
    if (fear > 0.05 && !(this.drums && chase > .5)) {
      this.hb -= dt;
      if (this.hb <= 0) { const bpm = 70 + fear * 90; this.hb = 60 / bpm; this.heart(0.25 + fear * 0.6); }
    }
  }
  heart(v) {
    const t = this.t;
    for (const [dt, k] of [[0, 1], [0.16, 0.7]]) {
      const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(62, t + dt); o.frequency.exponentialRampToValueAtTime(34, t + dt + 0.15);
      const g = this.gain(0, this.master); o.connect(g); this.env(g, t + dt, 0.01, v * k, 0.18); o.start(t + dt); o.stop(t + dt + 0.3);
    }
  }
  step(v = 0.3, run = false) {
    const t = this.t, s = this.src(this.white), bp = this.filt('bandpass', run ? 1400 : 900 + Math.random() * 300, 1.2), g = this.gain(0, this.master);
    s.connect(bp); bp.connect(g); this.env(g, t, 0.005, v * 0.5, run ? 0.07 : 0.05); s.start(t, Math.random()); s.stop(t + 0.15);
    const o = this.ctx.createOscillator(); o.frequency.value = 90; const og = this.gain(0, this.master); o.connect(og); this.env(og, t, 0.005, v * 0.35, 0.06); o.start(t); o.stop(t + 0.1);
  }
  monsterStep(p, v = 1) {
    const t = this.t, P = this.pan(p);
    const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const og = this.gain(0, P); o.connect(og); this.env(og, t, 0.005, 0.9 * v, 0.2); o.start(t); o.stop(t + 0.3);
    // 질질 끄는 소리
    const s = this.src(this.brown), bp = this.filt('bandpass', 500, 0.8), g = this.gain(0, P);
    s.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.8 * v, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    s.start(t, Math.random()); s.stop(t + 0.5);
  }
  breath(p, v = 1) {
    const t = this.t, P = this.pan(p), s = this.src(this.white), bp = this.filt('bandpass', 700 + Math.random() * 300, 3), g = this.gain(0, P);
    s.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * v, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    s.start(t, Math.random()); s.stop(t + 1.4);
    // 목에서 나는 딸깍 소리
    if (Math.random() < 0.5) for (let k = 0; k < 6; k++) {
      const c = this.src(this.white), cg = this.gain(0, P), hp = this.filt('bandpass', 2500, 5); c.connect(hp); hp.connect(cg);
      const tt = t + 0.3 + k * 0.05 + Math.random() * 0.02; this.env(cg, tt, 0.002, 0.5 * v, 0.02); c.start(tt, Math.random()); c.stop(tt + 0.05);
    }
  }
  door(p, open = true) {
    const t = this.t, P = this.pan(p), s = this.src(this.white), bp = this.filt('bandpass', open ? 300 : 700, 2), g = this.gain(0, P);
    bp.frequency.setValueAtTime(open ? 300 : 800, t); bp.frequency.linearRampToValueAtTime(open ? 800 : 300, t + 0.45);
    s.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.setValueAtTime(0.5, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.start(t, Math.random()); s.stop(t + 0.6);
    // 끝에 쿵
    const o = this.ctx.createOscillator(); o.frequency.value = 110; const og = this.gain(0, P); o.connect(og); this.env(og, t + 0.45, 0.005, 0.6, 0.12); o.start(t + 0.45); o.stop(t + 0.7);
  }
  slam(p) {
    const t = this.t, P = this.pan(p), s = this.src(this.white), lp = this.filt('lowpass', 900, 1), g = this.gain(0, P);
    s.connect(lp); lp.connect(g); this.env(g, t, 0.003, 1.4, 0.35); s.start(t, Math.random()); s.stop(t + 0.5);
    const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.3); const og = this.gain(0, P); o.connect(og); this.env(og, t, 0.003, 1.2, 0.3); o.start(t); o.stop(t + 0.4);
  }
  rattle() {
    const t = this.t;
    for (let k = 0; k < 7; k++) {
      const s = this.src(this.white), bp = this.filt('bandpass', 1800 + Math.random() * 1500, 6), g = this.gain(0, this.master); s.connect(bp); bp.connect(g);
      const tt = t + k * 0.06 + Math.random() * 0.02; this.env(g, tt, 0.002, 0.5, 0.04); s.start(tt, Math.random()); s.stop(tt + 0.08);
    }
  }
  click() { const t = this.t, s = this.src(this.white), bp = this.filt('highpass', 3000, 1), g = this.gain(0, this.master); s.connect(bp); bp.connect(g); this.env(g, t, 0.001, 0.3, 0.02); s.start(t); s.stop(t + 0.05); }
  beep(f = 1200, d = 0.08, v = 0.12) { const t = this.t, o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = this.gain(0, this.master); o.connect(g); this.env(g, t, 0.003, v, d); o.start(t); o.stop(t + d + 0.05); }
  buzz() { const t = this.t, o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110; const g = this.gain(0, this.master); o.connect(g); g.gain.setValueAtTime(0.2, t); g.gain.setValueAtTime(0.2, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 0.55); o.start(t); o.stop(t + 0.6); }
  pickup() { this.beep(660, 0.06, 0.08); setTimeout(() => this.beep(990, 0.08, 0.08), 70); }
  paper() { const t = this.t, s = this.src(this.white), bp = this.filt('bandpass', 3000, 0.7), g = this.gain(0, this.master); s.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); s.start(t, Math.random()); s.stop(t + 0.35); }
  piano(p, midi, v = 0.5) {
    const t = this.t, P = this.pan(p), f = 440 * Math.pow(2, (midi - 69) / 12);
    for (const [h, a] of [[1, 1], [2, 0.4], [3, 0.2], [4.02, 0.1]]) {
      const o = this.ctx.createOscillator(); o.type = h === 1 ? 'triangle' : 'sine'; o.frequency.value = f * h; o.detune.value = Math.random() * 6;
      const g = this.gain(0, P); o.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5 / h + 0.5);
      o.start(t); o.stop(t + 3);
    }
  }
  // 깜놀: 짧고 마른 '탁' + 유리 긁는 소리 → 뚝 끊기고 1초쯤 주변이 조용해짐
  jolt(v = 1) {
    const t = this.t, k = Math.min(1.4, v), m = this.master;
    const s = this.src(this.white), bp = this.filt('bandpass', 1900, .6), sg = this.gain(0, m); s.connect(bp); bp.connect(sg); sg.gain.setValueAtTime(1.5 * k, t); sg.gain.exponentialRampToValueAtTime(.0001, t + .09); s.start(t); s.stop(t + .12);
    const o = this.ctx.createOscillator(), og = this.gain(0, m); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); og.gain.setValueAtTime(1.1 * k, t); og.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(og); o.start(t); o.stop(t + .32);
    const hg = this.gain(0, m), hp = this.filt('highpass', 1500, .7, hg);
    for (const f of [2093, 2217, 2349, 2960]) { const q = this.ctx.createOscillator(); q.type = 'triangle'; q.frequency.setValueAtTime(f * .82, t); q.frequency.exponentialRampToValueAtTime(f, t + .05); q.connect(hp); q.start(t); q.stop(t + .5); }
    hg.gain.setValueAtTime(.0001, t); hg.gain.exponentialRampToValueAtTime(.14 * k, t + .012); hg.gain.setValueAtTime(.14 * k, t + .2); hg.gain.exponentialRampToValueAtTime(.0001, t + .42);
    const a = this.amb.gain; a.cancelScheduledValues(t); a.setValueAtTime(a.value, t); a.linearRampToValueAtTime(.05, t + .05); a.setValueAtTime(.05, t + 1.1); a.linearRampToValueAtTime(1, t + 3);
  }
  // 들켰다: 낮게 차오르는 경적 + 빨라지는 북 세 번. 뒤로 추격 북소리가 이어짐
  alarm(v = 1) {
    const t = this.t, g = this.gain(0, this.master), lp = this.filt('lowpass', 160, 3, g);
    for (const f of [55, 58.3, 82.4, 110.8]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f, t + 1.2); o.connect(lp); o.start(t); o.stop(t + 2.4); }
    lp.frequency.exponentialRampToValueAtTime(1300, t + 1.25); lp.frequency.exponentialRampToValueAtTime(120, t + 2.3);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.34 * v, t + 1.1); g.gain.exponentialRampToValueAtTime(.0001, t + 2.35);
    for (const d of [0, .42, .74]) this.drum(t + d, 1.1 * v);
  }
  drum(t, v = 1) {
    const o = this.ctx.createOscillator(), g = this.gain(0, this.master); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(38, t + .14); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g); o.start(t); o.stop(t + .35);
    const s = this.src(this.brown), lp = this.filt('lowpass', 420, .7), q = this.gain(0, this.master); s.connect(lp); lp.connect(q); this.env(q, t, .004, .8 * v, .12); s.start(t); s.stop(t + .2);
  }
  sting(v = 1) {
    const t = this.t, g = this.gain(0, this.master);
    for (const f of [98, 103.8, 146.8, 207.6, 311, 330]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f * 0.97, t + 1.5); o.connect(g); o.start(t); o.stop(t + 2); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    const s = this.src(this.white), sg = this.gain(0, this.master), hp = this.filt('highpass', 2000); s.connect(hp); hp.connect(sg); this.env(sg, t, 0.005, 0.4 * v, 0.5); s.start(t); s.stop(t + 0.6);
  }
  scream() {
    const t = this.t, g = this.gain(0, this.shaper), lfo = this.ctx.createOscillator(); lfo.frequency.value = 23; const lg = this.gain(60); lfo.connect(lg); lfo.start(t); lfo.stop(t + 2);
    for (const f of [520, 610, 780, 1040]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.7, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 1.6);
      lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + 1.8);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    const s = this.src(this.white), sg = this.gain(0, this.master); s.connect(sg); this.env(sg, t, 0.005, 0.9, 1.2); s.start(t); s.stop(t + 1.4);
    const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(25, t + 1); const og = this.gain(0, this.master); o.connect(og); this.env(og, t, 0.005, 1.5, 1); o.start(t); o.stop(t + 1.2);
  }
  distantScream(p) {
    const t = this.t, P = this.pan(p), g = this.gain(0, P), lp = this.filt('lowpass', 1400, 1); lp.connect(g);
    for (const f of [700, 760, 930]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.15, t + 0.5); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 2.4); o.connect(lp); o.start(t); o.stop(t + 2.6); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
  }
  knock(p, n = 3) {
    for (let k = 0; k < n; k++) {
      const t = this.t + k * 0.28, P = this.pan(p), o = this.ctx.createOscillator(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(80, t + 0.06);
      const g = this.gain(0, P); o.connect(g); this.env(g, t, 0.002, 0.8, 0.1); o.start(t); o.stop(t + 0.15);
    }
  }
  whisper(p) {
    const t = this.t, P = this.pan(p);
    for (let k = 0; k < 8; k++) {
      const s = this.src(this.white), bp = this.filt('bandpass', 1200 + Math.random() * 2400, 8), g = this.gain(0, P); s.connect(bp); bp.connect(g);
      const tt = t + k * 0.13 + Math.random() * 0.05; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5, tt + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.16);
      s.start(tt, Math.random()); s.stop(tt + 0.2);
    }
  }
  creak(p) {
    const t = this.t, P = this.pan(p), o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(140 + Math.random() * 60, t + 0.8);
    const bp = this.filt('bandpass', 900, 8), g = this.gain(0, P); o.connect(bp); bp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.start(t); o.stop(t + 1);
  }
  phone(p) {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
      const t = this.t + r * 2 + k * 0.08, P = this.pan(p), o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = k % 2 ? 1200 : 1500;
      const g = this.gain(0, P); o.connect(g); g.gain.setValueAtTime(0.05, t); g.gain.setValueAtTime(0, t + 0.07); o.start(t); o.stop(t + 0.08);
    }
  }
  spray() {
    const t = this.t, s = this.src(this.white), hp = this.filt('highpass', 4000, 0.7), g = this.gain(0, this.master); s.connect(hp); hp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); s.start(t, Math.random()); s.stop(t + 0.2);
  }
  clunk() {
    const t = this.t, o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    const g = this.gain(0, this.master); o.connect(g); this.env(g, t, 0.002, 0.25, 0.1); o.start(t); o.stop(t + 0.15); this.click();
  }
  // 마이크 하울링: 점점 커지는 날카로운 소리
  howl(dur = 5) {
    const t = this.t, g = this.gain(0, this.shaper);
    for (const [f, d] of [[1180, 1.0], [1770, 0.6], [2360, 0.4]]) {
      const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f, t + dur);
      const og = this.gain(d * 0.1, g); o.connect(og); o.start(t); o.stop(t + dur + 0.3);
    }
    const l = this.ctx.createOscillator(); l.frequency.value = 9; const lg = this.gain(0.3); l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + dur); g.gain.setValueAtTime(0.0001, t + dur + 0.05);
  }
  chainSnap() {
    const t = this.t;
    for (let k = 0; k < 7; k++) {
      const tt = t + k * 0.05 + Math.random() * 0.03, o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 2200 + Math.random() * 2600;
      const g = this.gain(0, this.master); o.connect(g); this.env(g, tt, 0.001, 0.25, 0.5); o.start(tt); o.stop(tt + 0.6);
    }
    const s = this.src(this.white), bp = this.filt('bandpass', 3000, 1), g = this.gain(0, this.master); s.connect(bp); bp.connect(g); this.env(g, t, 0.001, 1.0, 0.25); s.start(t); s.stop(t + 0.4);
    for (let k = 0; k < 6; k++) { const tt = t + 0.5 + k * 0.13 + Math.random() * 0.1, o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1500 + Math.random() * 1500; const g2 = this.gain(0, this.master); o.connect(g2); this.env(g2, tt, 0.001, 0.15, 0.25); o.start(tt); o.stop(tt + 0.3); }
  }
  // 벽 너머나 낡은 테이프에서 들리는 말소리. 한글을 자모로 풀어 모음(공명)과 자음(잡음, 닫힘)을 따라간다.
  // dur: 길이, pitch: 1이 여자 목소리쯤, 0.6이 남자 어른, 2가 아이. text가 없으면 아무 말이나 중얼거린다
  voice(dur = 3, pitch = 1, vol = 0.3, grow = 1, text = '') {
    const t0 = this.t + .03, ctx = this.ctx, R = Math.random;
    const V = [[750, 1250], [500, 1850], [750, 1250, 290, 2200], [500, 1850, 290, 2200], [600, 950], [500, 1850], [600, 950, 290, 2200], [500, 1850, 290, 2200], [400, 750], [750, 1250, 330, 850], [500, 1850, 330, 850], [450, 1700, 330, 850], [400, 750, 290, 2200], [330, 850], [600, 950, 330, 850], [500, 1850, 330, 850], [290, 2200, 330, 850], [330, 850, 290, 2200], [380, 1350], [290, 2200, 380, 1350], [290, 2200]];
    if (!text) { const W = ['그러니까', '아니', '거기', '어제는', '몰랐어', '왜', '이제', '하지 마', '괜찮아', '나도', '아직', '여기']; while (text.length < dur * 5.2) text += W[R() * W.length | 0] + (R() < .3 ? ', ' : ' '); }
    // 1) 말의 시간표
    const S = []; let t = 0, first = true, wi = 0;
    for (const ch of text) {
      const c = ch.charCodeAt(0) - 0xac00;
      if (c >= 0 && c < 11172) { const jong = c % 28, d = .135 + (jong ? .035 : 0) + R() * .03; S.push({ t, d, cho: c / 588 | 0, v: V[(c % 588) / 28 | 0], jong, wi: wi++, first }); first = false; t += d; }
      else if (ch === ' ') { t += .035; wi = 0; } else if (/[.!?]/.test(ch)) { if (S.length) { S.at(-1).d += .09; S.at(-1).end = ch; } t += .42; wi = 0; first = true; } else if (ch === ',') { t += .24; wi = 0; }
    }
    if (!S.length) return 0; const len = S.at(-1).t + S.at(-1).d, k = Math.min(1.12, dur / len), total = len * k;
    // 2) 소리 길: 성대 → 공명 넷 → 스피커(좁은 대역)
    const fs = pitch > 1.6 ? 1.24 : pitch > .85 ? 1.12 : 1, f0 = 190 * pitch, n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 1 / Math.pow(i, 1.25);
    const out = this.gain(vol * 2, this.master), lp = this.filt('lowpass', 2700, .5, out), hp = this.filt('highpass', 230, .5, lp);
    out.gain.setValueAtTime(vol * 2, t0); out.gain.linearRampToValueAtTime(vol * 2 * Math.min(2, grow), t0 + total);
    const env = this.gain(0, hp), src = ctx.createOscillator(); src.setPeriodicWave(ctx.createPeriodicWave(re, im));
    const mix = this.gain(1), air = this.src(this.white, true); src.connect(mix); air.connect(this.gain(.035, mix));
    const F = [[5, 1.0], [8, .85], [12, .45], [13, .18]].map(([q, g]) => { const f = this.filt('bandpass', 500, q); mix.connect(f); f.connect(this.gain(g, env)); return f; }); F[2].frequency.value = 2600 * fs; F[3].frequency.value = 3500 * fs;
    const fr = this.gain(0, hp), fn = this.src(this.white, true), fb = this.filt('bandpass', 3200, .8, fr); fn.connect(fb);
    const E = env.gain, G = fr.gain, P = src.frequency; E.setValueAtTime(0, t0); G.setValueAtTime(0, t0); P.setValueAtTime(f0, t0);
    const fric = { 9: .22, 10: .28, 12: .16, 13: .18, 14: .24, 18: .12 }, stop = { 0: .1, 1: .12, 3: .1, 4: .12, 7: .08, 8: .1, 15: .16, 16: .18, 17: .16 }, nas = { 2: 1, 6: 1 };
    for (const s of S) {
      const a = t0 + s.t * k, d = s.d * k, c = s.cho, fa = fric[c], sa = stop[c], on = a + (fa ? .055 : sa ? .035 : nas[c] || c === 5 ? .04 : .008), amp = (.8 + R() * .3) * (1 - .22 * s.t / len);
      E.setTargetAtTime(fa || sa ? .02 : nas[c] ? .34 * amp : c === 5 ? .4 * amp : .6 * amp, a, .009);
      if (nas[c]) { F[0].frequency.setTargetAtTime(270 * fs, a, .008); }
      if (fa) { fb.frequency.setValueAtTime(c === 18 ? 1600 : c > 11 ? 2900 : 3800, a); G.setTargetAtTime(fa, a, .012); G.setTargetAtTime(0, a + .05, .014); } else if (sa) { fb.frequency.setValueAtTime(c < 2 || c === 15 ? 1700 : c === 7 || c === 8 || c === 17 ? 900 : 3000, a); G.setTargetAtTime(sa, a + .024, .003); G.setTargetAtTime(0, a + .034, .009); }
      const v = s.v; if (v[2]) { F[0].frequency.setTargetAtTime(v[2] * fs, on - .01, .01); F[1].frequency.setTargetAtTime(v[3] * fs, on - .01, .01); }
      F[0].frequency.setTargetAtTime(v[0] * fs, on + (v[2] ? .035 : 0), .018); F[1].frequency.setTargetAtTime(v[1] * fs, on + (v[2] ? .035 : 0), .022);
      E.setTargetAtTime(amp, on, .014);
      if (s.jong) { const z = [4, 16, 21].includes(s.jong) ? .32 : s.jong === 8 ? .45 : .04; E.setTargetAtTime(z * amp, a + d - .045, .014); if (z > .1) F[0].frequency.setTargetAtTime(300 * fs, a + d - .05, .015); } else E.setTargetAtTime(.55 * amp, a + d - .03, .02);
      if (s.end || !S[S.indexOf(s) + 1] || S[S.indexOf(s) + 1].t > s.t + s.d + .1) E.setTargetAtTime(0, a + d - .02, .035);
      // 억양: 마디 첫 음절은 낮고 둘째에서 올랐다가 내려온다. 문장 끝은 떨어지고 물음만 오른다
      const ph = [.95, 1.1, 1.05, 1, .97][Math.min(4, s.wi)] * (1.05 - .15 * s.t / len) * (.985 + R() * .03); P.setTargetAtTime(f0 * ph, a, .035); if (s.end) P.setTargetAtTime(f0 * (s.end === '?' ? 1.28 : .8), a + d * .3, .06);
    }
    // 3) 아주 작은 바탕 잡음
    const h = this.src(this.white, true), hb = this.filt('bandpass', 1500, .5), hg = this.gain(0, out); h.connect(hb); hb.connect(hg); hg.gain.setValueAtTime(0, t0); hg.gain.linearRampToValueAtTime(.006, t0 + .1); hg.gain.setValueAtTime(.006, t0 + total); hg.gain.linearRampToValueAtTime(0, t0 + total + .25);
    for (const q of [src, air, fn, h]) { q.start(t0); q.stop(t0 + total + .3); }
    return total;
  }
  chime(v = 0.5) {
    // 학교 종소리 (딩동댕동)
    [76, 72, 74, 67, 0, 67, 74, 76, 72].forEach((n, i) => n && setTimeout(() => {
      const t = this.t, f = 440 * Math.pow(2, (n - 69) / 12);
      for (const [h, a] of [[1, 1], [2.76, 0.4], [5.4, 0.2]]) { const o = this.ctx.createOscillator(); o.frequency.value = f * h; const g = this.gain(0, this.master); o.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.start(t); o.stop(t + 2.3); }
    }, i * 650));
  }
  thunder(delay = 1.2) {
    const t = this.t + delay, s = this.src(this.brown), lp = this.filt('lowpass', 260, 0.7), g = this.gain(0, this.master);
    s.connect(lp); lp.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.6, t + 0.08); g.gain.exponentialRampToValueAtTime(0.5, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
    s.start(t, Math.random()); s.stop(t + 4);
    const c = this.src(this.white), hp = this.filt('bandpass', 1800, 0.6), cg = this.gain(0, this.master); c.connect(hp); hp.connect(cg); this.env(cg, t, 0.003, 0.5, 0.25); c.start(t); c.stop(t + 0.4);
  }
  glass(p) {
    const t = this.t, P = this.pan(p);
    for (let k = 0; k < 12; k++) {
      const tt = t + Math.random() * 0.25, o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 2500 + Math.random() * 4500;
      const g = this.gain(0, P); o.connect(g); this.env(g, tt, 0.001, 0.3, 0.15 + Math.random() * 0.3); o.start(tt); o.stop(tt + 0.6);
    }
    const s = this.src(this.white), bp = this.filt('highpass', 3000), g = this.gain(0, P); s.connect(bp); bp.connect(g); this.env(g, t, 0.002, 1.0, 0.2); s.start(t); s.stop(t + 0.3);
  }
  thud(p, v = 0.8) {
    const t = this.t, P = this.pan(p), o = this.ctx.createOscillator(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    const g = this.gain(0, P); o.connect(g); this.env(g, t, 0.002, v, 0.18); o.start(t); o.stop(t + 0.25);
    const s = this.src(this.white), lp = this.filt('lowpass', 1200), sg = this.gain(0, P); s.connect(lp); lp.connect(sg); this.env(sg, t, 0.002, v * 0.4, 0.08); s.start(t, Math.random()); s.stop(t + 0.15);
  }
  flush(p) {
    const t = this.t, P = this.pan(p), s = this.src(this.white), bp = this.filt('bandpass', 500, 0.8), g = this.gain(0, P);
    bp.frequency.setValueAtTime(400, t); bp.frequency.linearRampToValueAtTime(1300, t + 1.2); bp.frequency.linearRampToValueAtTime(300, t + 3.2);
    s.connect(bp); bp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.3); g.gain.setValueAtTime(0.7, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    const l = this.ctx.createOscillator(); l.frequency.value = 6; const lg = this.gain(0.25); l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + 3.6);
    s.start(t, Math.random()); s.stop(t + 3.6);
  }
}
