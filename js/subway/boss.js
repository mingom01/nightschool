// 역장: 개표 가위를 들고 다닌다. 열차와 청소도구함은 열지 못한다. 불려 왔을 때만 돌아다닌다
import * as THREE from '../../lib/three.module.min.js';
import { Monster } from '../monster.js';
import { rooms, findPath, randomNavPoint, FH } from '../level.js';
import { person, pose, walk } from './people.js';
import { inside, tr } from './train.js';
import * as sfx from './sfx.js';
export function makeBoss(snd, C) {
  const Q = person({ skin: 0x9a948a, hair: 0x101012, top: 0x15171e, bottom: 0x101116, cap: 0x101218, face: 'none', coat: 1, scale: 1.14, front: (c) => { c.fillStyle = '#9a988e'; c.beginPath(); c.moveTo(13, 0); c.lineTo(23, 0); c.lineTo(18, 14); c.fill(); c.fillStyle = '#0a0a0c'; c.fillRect(17, 1, 3, 13); c.fillStyle = '#8a7030'; for (const y of [18, 26, 34, 42]) { c.fillRect(13, y, 2, 2); c.fillRect(22, y, 2, 2); } c.fillStyle = '#b8b4a4'; c.fillRect(24, 12, 8, 4); } });
  const steel = new THREE.MeshLambertMaterial({ color: 0x8a8e90 }), sc = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.022, .24, .03), steel); b.position.set(s * .018, -.42, .03); b.rotation.z = s * .1; sc.add(b); } Q.armR2.add(sc);
  const m = new Monster({ g: Q.g, strands: [], neck: Q.head, variant: 'boss' }, snd); m.name = '역장'; m.floors = [0, 1]; m.mul = .92; m.left = 0; m.sn = 1;
  m.canUse = (r) => r.st === C.G.st && !r.loop && !/입구|취급실/.test(r.name);
  m.onStep = (p, v) => snd.thud(p, .32 * v);
  m.animate = function (dt, mv) { Q.g.position.copy(this.pos); Q.g.rotation.y = this.yaw; pose(Q, 'stand'); if (mv) walk(Q, dt, this.speed); const ch = this.state === 'chase'; Q.armR.rotation.x = ch ? -1.3 : -.5; Q.armR2.rotation.x = ch ? -.2 : -1; Q.body.rotation.x = ch ? .22 : .03; Q.head.rotation.x = ch ? -.15 : .12; Q.head.rotation.z = Math.sin(this.t * 1.7) * .05; sc.rotation.x = this.sn < .12 ? .5 : 0; };
  m.grab = () => { Q.armL.rotation.set(-1.5, 0, .3); Q.armR.rotation.set(-1.7, 0, -.25); Q.body.rotation.x = .12; Q.head.rotation.set(-.1, 0, Math.sin(C.G.time * 30) * .08); };
  // dur 초 동안 그 역을 돌고 간다. from: 나타날 방 이름, hunt: 끝까지 쫓아옴
  m.visit = function (dur, from, hunt = false) {
    const cand = rooms.filter(r => r.st === C.G.st && !r.loop && (from ? r.name === from : /^(대합실|유실물센터|승무 구역 복도)$/.test(r.name))), P = C.P.pos; let best = null, bd = -1;
    for (let i = 0; i < 24; i++) { const r = cand[i % (cand.length || 1)]; if (!r) break; const p = randomNavPoint(r.f, r); if (!p) continue; const d = Math.hypot(p.x - P.x, p.z - P.z) + Math.abs(r.f * FH - P.y) * 4; if (d > bd && findPath(p, P)) { bd = d; best = p; } }
    if (!best || bd < 9) return false; this.wake(best); this.left = dur; this.over = 0; this.hunt = hunt; this.sn = .5; this.aware = 0; this.seenT = 99; this.lastSeen = null; this.targetHide = null; this.calmT = 0; return true;
  };
  m.sleep = function () { this.state = 'dormant'; this.M.g.visible = false; this.hunt = false; this.left = 0; };
  m.bowPose = () => { pose(Q, 'bow'); };
  const fake = { data: { out: { x: 0, z: 0 }, f: 0 } };
  m.tick = function (dt, P, game) {
    if (this.state === 'dormant') return;
    this.sn -= dt; if (this.sn <= 0) { this.sn = this.state === 'chase' ? .55 : 1.7 + Math.random() * 1.6; sfx.snip({ x: this.pos.x, y: this.pos.y + 1.2, z: this.pos.z }, this.state === 'chase' ? 1.2 : 1); }
    if (inside(P.pos)) {      // 열차 안에서는 못 본다
      if (this.state !== 'patrol') { this.state = 'patrol'; this.path = null; this.wait = 1.2; this.targetHide = null; } this.aware = 0; if (this.hunt) this.calmT = 1;
      const q = Object.create(P); q.hidden = fake; q.hiddenT = 0; this.update(dt, q, game);
    } else this.update(dt, P, game);
    if (this.left > 0 && this.state !== 'chase' && this.state !== 'lurk' && this.state !== 'kill') { this.left -= dt; if (this.left <= 0) { if (this.dist(P.pos) > 11 && !(P.lookingAt(this.headPos(), .8) && this.dist(P.pos) < 22)) { this.sleep(); C.bossGone && C.bossGone(); } else { this.left = .5; this.over += .5; if (this.over > 5 && this.state === 'patrol') { this.over = -4; let far = null, fd = 0; for (let i = 0; i < 14; i++) { const r = rooms.find(q => q.st === C.G.st && !q.loop && /^(대합실|유실물센터|승무 구역 복도)$/.test(q.name)), p = r && randomNavPoint(r.f, r); if (!p) break; const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d > fd) { fd = d; far = p; } } if (far) this.goTo(far, 'patrol', 1.7); } } } }
  };
  return m;
}
