// 갈림역 환승 통로: 통로 신호등. 파란불에는 걷고 빨간불에는 선다. 빨간불에 움직이면 처음 자리로 돌아간다
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { FH, collide, pack } from '../level.js';
import { ST } from './config.js';
import { boardTex, clockTex, txt } from './tex.js';
import { person, pose, walk, LOOKS } from './people.js';
const LINE = 31.6;
const S = { ph: 'r', t: 0, dur: 2.4, in: false, reds: 0, fails: 0, mv: 0, caught: 0, line: LINE }, o = { lamps: [], crowd: [] }; let C = null;
export const loop = S;
const lam = (t, x = {}) => new THREE.MeshLambertMaterial({ map: t, ...x });
// 사람들이 도는 길: 벽을 따라 한 바퀴
const PATH = [[31, 13.55], [10.6, 13.55], [10.6, 24.4], [12.4, 24.4], [12.4, 15.45], [31, 15.45]], SEG = PATH.map((p, i) => { const q = PATH[(i + 1) % PATH.length]; return { p, dx: q[0] - p[0], dz: q[1] - p[1], l: Math.hypot(q[0] - p[0], q[1] - p[1]) }; }), LEN = SEG.reduce((a, s) => a + s.l, 0);
const at = (d) => { d = ((d % LEN) + LEN) % LEN; for (const s of SEG) { if (d <= s.l) return { x: s.p[0] + s.dx * d / s.l, z: s.p[1] + s.dz * d / s.l, r: Math.atan2(s.dx, s.dz) }; d -= s.l; } return at(0); };
const LIT = { r: [0xff3020, 0x2a0806], y: [0xffc030, 0x2a2006], g: [0x40e078, 0x06240f] }, AIR = { r: [0xff6a54, 0xc8948a], y: [0xf2d488, 0xccc0a0], g: [0xc4f0cc, 0xb4c8b8], n: [0xf0eed8, 0xc4c2b4] };
export function buildLoop(K, mats) {      // world.js 의 stD 에서 부른다
  for (const x of [13.5, 18, 22.5, 27, 31]) K.tube(x, 14.5, 1, 'fluorL', 1); for (const z of [18, 22.5]) K.tube(11.5, z, 1, 'fluorL', 0); o.tube = mats.fluorL;
  o.lights = [K.light(16, 14.5, 1, 0xf0eed8, 8), K.light(26, 14.5, 1, 0xf0eed8, 8), K.light(11.5, 20.5, 1, 0xf0eed8, 8)];
  for (const [i, x] of [[0, 15.2], [1, 18], [3, 23.4], [4, 26.2]]) K.poster(i, x, 13.04, 1, 0); K.poster(2, 20.6, 15.96, 1, Math.PI);
  K.pl(lam(clockTex([3, 9]), { transparent: true, alphaTest: .5 }), .52, .52, 20.7, 2.35, 13.02, 1, 0);
  // 신호등: 통로 끝 벽, 가운데 천장, 모퉁이 돌아서 끝 벽
  const lamp = (x, y, z, ry, hang) => { const sx = Math.sin(ry), cz = Math.cos(ry), side = Math.abs(sx) > .5; K.box('dark', x, y, z, side ? .12 : .34, .9, side ? .34 : .12, 1); if (hang) K.box('steel', x, y + .45 + (3 - y - .45) / 2, z, .04, 3 - y - .45, .04, 1); const l = {}; ['r', 'y', 'g'].forEach((k, i) => { const m = new THREE.MeshBasicMaterial({ color: LIT[k][1] }); l[k] = m; const q = K.pl(m, 1, 1, x + sx * .068, y + .28 - i * .28, z + cz * .068, 1, ry); q.geometry = new THREE.CircleGeometry(.115, 12); }); o.lamps.push(l); };
  lamp(10.08, 2.4, 13.6, Math.PI / 2); lamp(21.7, 2.42, 14.5, Math.PI / 2, 1); lamp(11.5, 2.2, 24.92, Math.PI);
  // 안내판과 정지선
  const g3 = lam(textTexture(132, 88, '#d8d4c4', (g) => { txt(g, '통로 신호 안내', 66, 17, '#5a1c1c', 12, 'center'); g.fillStyle = '#5a1c1c'; g.fillRect(10, 23, 112, 1); [['#2e9a50', '파란불   걷기'], ['#c8961c', '노란불   멈출 준비'], ['#b82a1c', '빨간불   그대로 서기']].forEach(([c, t], i) => { g.fillStyle = c; g.fillRect(12, 31 + i * 18, 11, 11); txt(g, t, 31, 41 + i * 18, '#22201c', 11); }); }));
  for (const [x, z, w] of [[34.75, 13.5, 1.5], [32.2, 13, 1.35]]) { K.box('dark', x, 1.62, z + .015, w + .08, w * 2 / 3 + .08, .03, 1); K.pl(g3, w, w * 2 / 3, x, 1.62, z + .036, 1, 0); }
  K.pl(new THREE.MeshLambertMaterial({ color: 0xd8d4c8 }), .22, 2.96, LINE, .016, 14.5, 1, 0, -Math.PI / 2);
  for (let x = 12.3; x < 31.3; x += .4) K.box('tactile', x, .006, 14.5, .4, .012, .4, 1, 0, 'fit', 16); for (let z = 14.5; z < 20.7; z += .4) K.box('tactile', 11.9, .006, z, .4, .012, .4, 1, 0, 'fit', 16); K.box('tactile', 12.3, .006, 20.5, .4, .012, .4, 1, 0, 'fit', 16);
  K.pl(new THREE.MeshLambertMaterial({ map: boardTex('신호 취급실', '직원 외 출입 금지', '#6a5614'), emissive: 0x404040 }), 1.3, .27, 12.97, 2.42, 20.5, 1, -Math.PI / 2);
}
// 팔다리는 움직여야 하니까 마디마다 따로 묶어서 그리기 횟수를 줄인다
function slim(P) { for (const k of ['legL', 'legR', 'legL2', 'legR2', 'armL', 'armR', 'armL2', 'armR2', 'body']) { const g = new THREE.Group(), L = P[k].children.filter(c => c.isMesh); if (L.length < 2) continue; for (const m of L) g.add(m); pack(g); P[k].add(g); } pack(P.head); P.g.traverse(m => { m.castShadow = false; }); P.body.children.forEach(c => c.traverse(m => { if (m.isMesh && c.type === 'Group' && c.children.includes(m)) m.castShadow = true; })); return P; }
export function initLoop(ctx) {
  C = ctx; for (let i = 0; i < 10; i++) { const p = slim(person({ ...LOOKS[(i * 3 + 1) % 8], skin: 0x8c867c, face: 'none' })); pose(p, 'stand'); p.ph = i * 1.7; p.d = i * LEN / 10 + (i % 3) * .5; p.g.visible = false; C.scene.add(p.g); o.crowd.push(p); }
  place(0);
}
function place(dt) { for (const p of o.crowd) { const q = at(p.d); p.g.position.set(ST[3].ox + q.x, FH, ST[3].oz + q.z); if (!dt) p.g.rotation.y = q.r; else { const d = Math.atan2(Math.sin(q.r - p.g.rotation.y), Math.cos(q.r - p.g.rotation.y)); p.g.rotation.y += d * Math.min(1, dt * 7); } } }
function show(k) { if (o.now === k) return; o.now = k; for (const l of o.lamps) for (const c of ['r', 'y', 'g']) l[c].color.set(LIT[c][c === k || k === 'n' && c === 'g' ? 0 : 1]); for (const l of o.lights) l.color.set(AIR[k][0]); o.tube.color.set(k === 'n' ? 0xdfe6da : AIR[k][0]); }
const phase = (k) => { S.ph = k; S.t = 0; S.tick = 0; S.dur = k === 'g' ? 3.8 + Math.random() * 1.4 : k === 'y' ? (S.fails > 1 ? 1.8 : 1.35) : 2.3 + Math.random() * 1.1; if (k === 'r') { S.reds++; S.bait = S.reds > 2 && Math.random() < .65 ? .7 : 99; S.steps = 0; } show(k); };
export function reset() { Object.assign(S, { in: false, reds: 0, fails: 0, mv: 0, caught: 0 }); o.now = ''; phase('r'); show('n'); }
export function update(dt, done, onDone) {
  const { G, P, snd } = C, on = G.st === 3, x = P.pos.x - ST[3].ox, z = P.pos.z - ST[3].oz, up = P.pos.y > 1.6, inn = on && up && x > 9.8 && x < 33.1 && z > 12.9 && z < 25.1 && (z < 16.1 || x < 13.2);
  for (const p of o.crowd) p.g.visible = on && up && !done; if (!on) return; if (done) return show('n');
  if (inn !== S.in) { S.in = inn; if (inn) { phase('r'); S.dur = 2.6; if (!S.seen) { S.seen = true; C.sub('빨간불이다. 사람들이 걷다 만 자세로 서 있다.', 3.5); } } C.ambient.color.set(inn ? AIR[S.ph][1] : ST[3].amb[0]); } if (!inn || G.state !== 'play') return;
  C.ambient.color.set(AIR[S.ph][1]); S.t += dt; const zone = x < LINE - .1;
  if (S.caught > 0) {      // 들켰다: 전부 이쪽을 본다
    S.caught -= dt; P.vel.set(0, 0, 0); for (const p of o.crowd) { const a = Math.atan2(P.pos.x - p.g.position.x, P.pos.z - p.g.position.z), d = Math.atan2(Math.sin(a - p.g.rotation.y), Math.cos(a - p.g.rotation.y)); p.g.rotation.y += d * Math.min(1, dt * 14); }
    if (S.caught <= 0) { S.caught = 0; G.black = 1; C.warp({ x: ST[3].ox + 32.4, y: FH, z: ST[3].oz + 14.5 }, Math.PI / 2); phase('r'); S.dur = 2; place(0); C.sub(S.fails < 2 ? '처음 자리로 돌아왔다. 빨간불에는 한 발짝도 움직이면 안 된다.' : '또 처음 자리다. 노란불이 켜지면 바로 서자.', 3.5); } return;
  }
  // 신호
  if (S.t > S.dur) { phase(S.ph === 'g' ? 'y' : S.ph === 'y' ? 'r' : 'g'); if (S.ph === 'r') snd.clunk(); }
  S.tick -= dt; if (S.tick <= 0 && S.ph !== 'r') { S.tick = S.ph === 'g' ? .55 : .17; snd.beep(S.ph === 'g' ? 1180 : 860, .05, .035); }
  // 사람들: 파란불에만 걷는다. 앞이 막히면 선다
  if (S.ph !== 'r') { const sp = S.ph === 'g' ? 1.05 : .5; o.crowd.forEach((p, i) => { const q = at(p.d + .5), n = o.crowd[(i + 1) % o.crowd.length], gap = ((n.d - p.d) % LEN + LEN) % LEN; if (Math.hypot(q.x - x, q.z - z) < .75 || gap < .9) return; p.d += dt * sp; walk(p, dt, sp); }); place(dt); for (const p of o.crowd) p.head.rotation.y *= 1 - Math.min(1, dt * 4);
    for (const p of o.crowd) { const dx = P.pos.x - p.g.position.x, dz = P.pos.z - p.g.position.z, d = Math.hypot(dx, dz); if (d < .46 && d > .01) { P.pos.x += dx / d * (.46 - d); P.pos.z += dz / d * (.46 - d); collide(P.pos, .28, P.pos.y + .2); } } }
  else {
    // 가까운 사람 하나가 천천히 고개를 돌리고, 가끔 뒤에서 발소리가 난다. 그래도 서 있으면 된다
    if (S.reds > 1) { let b = null, bd = 5; for (const p of o.crowd) { const d = Math.hypot(P.pos.x - p.g.position.x, P.pos.z - p.g.position.z); if (d < bd) { bd = d; b = p; } } if (b) { const a = Math.atan2(P.pos.x - b.g.position.x, P.pos.z - b.g.position.z) - b.g.rotation.y, w = Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(a), Math.cos(a)))); b.head.rotation.y += (w - b.head.rotation.y) * Math.min(1, dt * 1.3); } }
    if (S.t > S.bait && S.steps < 4) { const k = 4 - S.steps++; S.bait += .38; snd.thud({ x: P.pos.x + Math.sin(P.yaw) * k * .8, y: P.pos.y + .1, z: P.pos.z + Math.cos(P.yaw) * k * .8 }, .3); }
    S.mv = zone && S.t > .5 && P.moving ? S.mv + dt : 0; if (S.mv > .14) { S.mv = 0; S.fails++; S.caught = 1.25; snd.jolt(.75); C.lightsFlicker(.5); C.sub('빨간불에 움직였다. 전부 나를 쳐다본다.', 2); return; }
  }
  if (x < 13.2 && z > 19.3) { snd.clunk(); C.lightsFlicker(1.1); C.ambient.color.set(ST[3].amb[0]); show('n'); C.sub('신호가 파란불로 멈췄다. 뒤를 보니 사람들이 없다.', 4); onDone(); }
}
