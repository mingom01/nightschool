// 4장 놀람: 자리마다 한 번씩. 잡히는 일과는 상관없다
import * as THREE from '../../lib/three.module.min.js';
import { ST } from './config.js';
import { FH, doors, pack } from '../level.js';
import { props } from './world.js';
import { person, pose, LOOKS, SITY } from './people.js';
import * as train from './train.js';
import * as story from './story.js';
let C, L = [], ride = null; const M = {};
const fig = (k, o, po, dy = 0) => { const p = person(o); pose(p, po); pack(p.g); p.g.visible = false; C.scene.add(p.g); return M[k] = p.g; };
const put = (g, s, x, y, z, ry) => { g.position.set(ST[s].ox + x, y, ST[s].oz + z); g.rotation.y = ry; g.visible = true; };
export function initScares(ctx) {
  C = ctx; const { snd } = C; const W = (i) => ({ ...LOOKS[i % 8], skin: 0x8c867c, face: 'none' });
  M.line = Array.from({ length: 6 }, (_, i) => fig('l' + i, W(i), 'stand')); fig('sit', W(3), 'sit'); fig('one', W(5), 'stand'); fig('low', { ...W(1), hair: 0x0c0a0a }, 'stand'); fig('two', W(6), 'stand');
  const near = (s, f, x, z, r) => () => C.G.st === s && Math.abs(C.P.pos.y - f * FH) < 1.4 && Math.hypot(C.P.pos.x - ST[s].ox - x, C.P.pos.z - ST[s].oz - z) < r, F = () => C.G.flags;
  const look = (x, y, z, s, t = .5) => C.P.lookingAt({ x: ST[s].ox + x, y, z: ST[s].oz + z }, t), at = (s, x, y, z) => ({ x: ST[s].ox + x, y, z: ST[s].oz + z });
  const E = (id, when, go) => L.push({ id, when, go });
  // 없는역
  E('stall', () => near(0, 1, 14, 24.6, 2.2)() && F().memo1, () => { let n = 0; const k = () => { snd.knock(at(0, 12.5, FH + 1.2, 26.4), 2); if (++n < 3) setTimeout(k, 1500); else setTimeout(() => { snd.slam(at(0, 14, FH + 1, 26.2)); C.lightsFlicker(.8); }, 1200); }; k(); });
  E('store', near(0, 1, 9, 5, 4.5), () => { setTimeout(() => { snd.beep(1400, .08); C.sub('아무도 없는데 계산대에서 삑 소리가 났다.', 3); }, 2200); });
  E('row', () => F().ticket && !F().called && near(0, 0, 24, 17, 13)() && C.P.pos.y < .3, () => { M.line.forEach((g, i) => put(g, 0, 14 + i * 4.1, 0, 14.05, Math.PI)); C.watch = { t: 0, end: () => { snd.jolt(.6); C.lightsFlicker(1.2); M.line.forEach(g => g.visible = false); }, near: 3.4, max: 22, g: M.line }; C.sub('승강장에 사람들이 서 있다. 전부 선로만 보고 있다.', 3.5); });
  // 두고온역
  E('box', near(1, 1, 24.5, 12, 2.4), () => { snd.thud(at(1, 28, FH, 16), 1.2); snd.jolt(.45); C.sub('선반에서 상자가 떨어졌다.', 2.5); });
  E('peek', near(1, 1, 34.6, 17, 2.6), () => { put(M.one, 1, 29.7, FH, 12, Math.PI / 2); C.watch = { t: 0, near: 4.2, max: 7, g: [M.one], end: () => { snd.jolt(.7); C.lightsFlicker(.9); M.one.visible = false; } }; });
  E('umb', () => near(1, 1, 17, 24.6, 3)() && F().clerk, () => { const u = props.umb[7]; setTimeout(() => { u.g.scale.set(3.4, .5, 3.4); snd.paper(); snd.jolt(.5); setTimeout(() => u.g.scale.set(1, 1, 1), 1300); }, 5200); });
  E('staff', near(1, 1, 41, 4.6, 2.6), () => { setTimeout(() => { snd.whisper(at(1, 44, FH + .8, 3)); C.sub('이불 속에서 누가 중얼거렸다.', 3); }, 1800); });
  // 비오는역
  E('wet', near(2, 0, 20, 17.6, 3), () => { let i = 0; const k = () => { snd.step(.3); if (++i < 7) setTimeout(k, 420); }; k(); C.sub('뒤에서 젖은 발소리가 따라온다.', 3); });
  E('mirror', () => near(2, 1, 20.5, 23.6, 2.6)(), () => { put(M.low, 2, 18.4, FH, 27.2, 0); C.watch = { t: 0, near: 1.9, max: 6, g: [M.low], end: () => { snd.jolt(.75); C.lightsFlicker(1); M.low.visible = false; } }; });
  E('under', () => F().granny && near(2, 0, 15, 18, 5)(), () => { snd.whisper(at(2, 15, 1.4, 22)); C.lightsFlicker(1.4); });
  // 갈림역
  E('sig', near(3, 1, 20.5, 21, 2.4), () => { setTimeout(() => { snd.phone(at(3, 25.6, FH + 1, 19)); setTimeout(() => C.sub('전화가 한 번 울리고 끊겼다.', 2.6), 900); }, 3500); });
  // 종점
  E('wreck', () => F().tape, () => { setTimeout(() => { put(M.two, 4, 22.6, .5, 26.1, -Math.PI / 2); snd.knock(at(4, 20.6, 1.4, 25.9), 3); C.watch = { t: 0, near: 1.2, max: 5, g: [M.two], end: () => { snd.jolt(.55); M.two.visible = false; } }; }, 700); });
  E('dine', () => near(4, 1, 20, 8.4, 4)(), () => { put(M.sit, 4, 21.35, FH + SITY + .04, 11, -Math.PI / 2); C.watch = { t: 0, near: 2.1, max: 14, g: [M.sit], end: () => { snd.jolt(.6); C.lightsFlicker(1); M.sit.visible = false; } }; });
  E('letter', () => near(4, 1, 30, 25, 3)() && F().boss, () => { setTimeout(() => { snd.slam(at(4, 26.5, FH + 1, 20.2)); C.lightsFlicker(1); }, 1500); });
  // 달리는 동안: 불이 꺼졌다 켜지면 자리가 차 있다
  C.ride = (n, to) => { ride = { t: 0, n, k: 0 }; };
}
export function update(dt) {
  if (C.watch) { const w = C.watch; w.t += dt; const P = C.P.pos, d = Math.min(...w.g.map(g => Math.hypot(g.position.x - P.x, g.position.z - P.z))); if (d < w.near || w.t > w.max && !w.g.some(g => C.P.lookingAt({ x: g.position.x, y: g.position.y + 1.4, z: g.position.z }, .5))) { C.watch = null; if (d < w.near + 2) w.end(); else w.g.forEach(g => g.visible = false); } }
  if (ride) { const r = ride; r.t += dt; const ev = [[4.4, () => train.blink(.5)], [4.9, () => { story.showCrowd('blank', true); if (r.n > 1) C.snd.jolt(.35); }], [r.n === 1 ? 6.6 : 8.4, () => train.blink(.45)], [r.n === 1 ? 7 : 8.8, () => story.showCrowd('blank', false)]]; while (r.k < ev.length && r.t > ev[r.k][0]) ev[r.k++][1](); if (r.k >= ev.length) ride = null; return; }
  if (C.G.state !== 'play' || C.watch || C.G.flags.fin || C.G.flags.chase || train.tr.ride || C.boss.state !== 'dormant') return; const S = C.G.flags.sc ||= {};
  for (const e of L) if (!S[e.id] && e.when()) { S[e.id] = 1; e.go(); break; }
}
