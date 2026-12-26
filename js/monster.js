// 그것: 모델 + 인공지능 (순찰 / 소리 확인 / 추격 / 수색 / 청소함 확인)
import * as THREE from '../lib/three.module.min.js';
import { groundAt, findPath, randomNavPoint, rooms, lineOfSight, doors, doorAt, grid, idx, cellOf, floorOfY, DOOR, FH } from './level.js';

// 난이도 (타이틀에서 고름)
export const DIFF = { sight: 0.8, hear: 0.8, speed: 0.92, aware: 0.8, director: 1.4, giveup: 9 };
export const DIFF_PRESETS = {
  easy: { sight: 0.6, hear: 0.6, speed: 0.84, aware: 0.6, director: 2.0, giveup: 6 },
  normal: { sight: 0.8, hear: 0.8, speed: 0.92, aware: 0.8, director: 1.4, giveup: 9 },
  hard: { sight: 1, hear: 1, speed: 1, aware: 1, director: 1, giveup: 14 },
};

// variant: 'girl'(1장 교복) / 'mother'(흰 원피스) / 'man'(망치 든 사장) / 'child'(딸, 작음)
export function buildMonsterModel(T, variant = 'girl') {
  const L = (map, c) => new THREE.MeshLambertMaterial(map ? { map } : { color: c });
  const V = {
    girl: { body: T.uniform, skirt: T.skirt, skirtH: 0.42, longHair: true },
    mother: { body: T.dress || T.uniform, skirt: T.dress || T.skirt, skirtH: 0.8, longHair: true, scale: 1.04 },
    man: { body: T.overall || T.uniform, skirt: null, longHair: false, wide: 1.35, scale: 1.08 },
    student: { body: T.uniform, skirt: null, longHair: false, pants: 0x1a1e2c, scale: 1.0 },      // 2장: 교복 바지
    child: { body: T.childDress || T.uniform, skirt: T.childDress || T.skirt, skirtH: 0.5, longHair: true, scale: 0.58 },
  }[variant] || {};
  const skin = L(T.skin), uni = L(V.body), hair = L(T.hair), face = L(T.face);
  const g = new THREE.Group();
  const box = (mat, w, h, d, x, y, z, parent = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const piv = (x, y, z, parent = g) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const M = { g, faceMat: face, variant };
  const wd = V.wide || 1, legMat = variant === 'man' ? uni : V.pants ? L(null, V.pants) : skin;
  // 다리
  M.legL = piv(-0.08 * wd, 0.92, 0); box(legMat, 0.07 * wd, 0.92, 0.07 * wd, 0, -0.46, 0, M.legL); box(L(null, 0x1a1a1a), 0.08 * wd, 0.06, 0.14, 0, -0.9, 0.03, M.legL);
  M.legR = piv(0.08 * wd, 0.92, 0); box(legMat, 0.07 * wd, 0.92, 0.07 * wd, 0, -0.46, 0, M.legR); box(L(null, 0x1a1a1a), 0.08 * wd, 0.06, 0.14, 0, -0.9, 0.03, M.legR);
  // 치마 / 원피스 자락
  if (V.skirt) { const h = V.skirtH; const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27 + (h - 0.42) * 0.25, h, 7), L(V.skirt)); sk.position.y = 1.23 - h / 2; sk.castShadow = true; g.add(sk); }
  // 몸통
  M.body = piv(0, 1.2, 0);
  box(uni, 0.36 * wd, 0.62, 0.2 * wd, 0, 0.31, 0, M.body);
  // 팔 (길다)
  const armSkin = variant === 'man' ? uni : skin;
  M.armL = piv(-0.22 * wd, 0.58, 0, M.body); box(uni, 0.09 * wd, 0.3, 0.09 * wd, 0, -0.12, 0, M.armL); box(armSkin, 0.055 * wd, 0.85, 0.055 * wd, 0, -0.65, 0, M.armL);
  for (let k = 0; k < 3; k++) box(skin, 0.015, 0.12, 0.015, -0.02 + k * 0.02, -1.12, 0.01, M.armL);
  M.armR = piv(0.22 * wd, 0.58, 0, M.body); box(uni, 0.09 * wd, 0.3, 0.09 * wd, 0, -0.12, 0, M.armR); box(armSkin, 0.055 * wd, 0.85, 0.055 * wd, 0, -0.65, 0, M.armR);
  for (let k = 0; k < 3; k++) box(skin, 0.015, 0.12, 0.015, -0.02 + k * 0.02, -1.12, 0.01, M.armR);
  // 목 + 머리
  M.neck = piv(0, 0.62, 0.02, M.body); box(skin, 0.07 * wd, 0.2, 0.07 * wd, 0, 0.1, 0, M.neck);
  M.head = piv(0, 0.2, 0.02, M.neck);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.21 * wd, 0.26, 0.21), [hair, hair, hair, hair, face, hair]); hd.position.y = 0.13; M.head.add(hd);
  box(hair, 0.25 * wd, 0.08, 0.25, 0, 0.27, -0.01, M.head);
  M.strands = [];
  if (V.longHair) {
    box(hair, 0.26, 0.85, 0.07, 0, -0.2, -0.11, M.head);            // 등 뒤 머리카락
    box(hair, 0.05, 0.7, 0.2, -0.125, -0.12, 0, M.head); box(hair, 0.05, 0.7, 0.2, 0.125, -0.12, 0, M.head);
    for (const x of [-0.08, -0.035, 0.03, 0.075]) { const st = box(hair, 0.035, 0.55 + Math.random() * 0.2, 0.02, x, -0.02, 0.115, M.head); M.strands.push(st); }
  }
  if (variant === 'man') {
    // 오른손에 쇠망치
    const ham = piv(0, -1.15, 0.05, M.armR);
    box(L(null, 0x4a3420), 0.04, 0.5, 0.04, 0, -0.1, 0, ham); box(L(null, 0x3a3c40), 0.2, 0.08, 0.08, 0, -0.35, 0, ham);
  }
  if (variant === 'child') {
    // 왼팔에 안은 곰인형
    const bear = L(null, 0x7a5434);
    box(bear, 0.2, 0.24, 0.14, 0.05, -0.45, 0.12, M.armL); box(bear, 0.15, 0.14, 0.12, 0.05, -0.27, 0.12, M.armL);
  }
  if (V.scale) g.scale.setScalar(V.scale);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return M;
}

export class Monster {
  constructor(M, sound) {
    this.M = M; this.snd = sound;
    this.pos = new THREE.Vector3(42, 0, 19); this.yaw = 0;
    this.state = 'dormant'; this.t = 0; this.path = null; this.pi = 0; this.repath = 0;
    this.aware = 0; this.lastSeen = null; this.seenT = 99; this.stepT = 0; this.breathT = 2; this.walkPh = 0;
    this.wait = 0; this.speed = 0; this.targetHide = null; this.director = 30; this.twitch = 0; this.sawHide = null;
    M.g.visible = false;
  }
  wake(at) { this.director = 30 * DIFF.director; this.state = 'patrol'; this.pos.set(at.x, at.y, at.z); this.M.g.visible = true; this.path = null; this.wait = 0; }
  respawn(at) { this.pos.set(at.x, at.y, at.z); this.state = 'patrol'; this.path = null; this.aware = 0; this.targetHide = null; this.sawHide = null; this.wait = 3; }
  floor() { return floorOfY(this.pos.y + 0.2); }
  dist(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) + Math.abs(p.y - this.pos.y) * 2; }

  goTo(p, st, speed) {
    this.path = findPath(this.pos, p); this.pi = 1; this.state = st; this.speed = speed; this.dest = { x: p.x, y: p.y, z: p.z };
    if (!this.path) { this.path = null; }
  }
  hear(n) {
    if (this.state === 'dormant' || this.state === 'chase' || this.state === 'kill') return;
    if (this.floors && !this.floors.includes(floorOfY(n.y + 0.2))) return;   // 구역 밖 소리는 무시
    const d = this.dist(n);
    if (d < n.r * DIFF.hear) { this.aware = Math.min(0.9, this.aware + 0.3); this.goTo(n, 'investigate', n.r > 10 ? 2.6 : 2.0); this.wait = 0.4; this.snd.breath(this.headPos(), 1); }
  }
  headPos() { return { x: this.pos.x, y: this.pos.y + 1.9, z: this.pos.z }; }

  canUse(r) { return (!this.floors || this.floors.includes(r.f)) && (this.allowOutdoor || !r.outdoor); }
  inZone(P) { return !this.floors || this.floors.includes(floorOfY(P.pos.y + 0.2)); }
  // 청소함에 숨은 플레이어를 포기하고 먼 방으로 감
  leaveFar(P, game) {
    const pf = floorOfY(P.pos.y + 0.2);
    const far = rooms.filter(r => !r.name.includes('복도') && this.canUse(r))
      .map(r => ({ r, d: Math.hypot((r.x0 + r.x1) / 2 - P.pos.x, (r.z0 + r.z1) / 2 - P.pos.z) + Math.abs(r.f - pf) * 25 }))
      .sort((a, b) => b.d - a.d).slice(0, 6);
    const pick = far[Math.random() * far.length | 0];
    const p = pick && randomNavPoint(pick.r.f, pick.r);
    this.targetHide = null; this.lastSeen = null; this.aware = 0; this.seenT = 99; this.checked = false;
    if (p) this.goTo(p, 'patrol', 1.7); else { this.state = 'patrol'; this.path = null; }
    this.wait = 0; this.director = Math.max(this.director, 30 * DIFF.director);
    if (this.hunt) this.calmT = 20;          // 추격 모드면 20초 뒤에 다시 찾아옴
    game.onLeave && game.onLeave();
  }

  update(dt, P, game) {
    if (this.state === 'dormant') return;
    this.t += dt; this.seenT += dt;
    if (this.state === 'kill') { this.killT = (this.killT || 0) + dt; if (this.killT > 1.5) { this.state = 'search'; this.t = 0; this.killT = 0; this.path = null; } }
    else this.killT = 0;
    if (!P.hidden) this.leftFor = null;
    else if ((P.hiddenT || 0) >= 8 && this.leftFor !== P.hidden && this.state !== 'kill') {
      this.leftFor = P.hidden;
      // 쫓던 중이거나 가까이 있을 때만 (멀리서 순찰 중이면 그냥 둠)
      if (this.state !== 'patrol' || this.dist(P.pos) < 15) this.leaveFar(P, game);
    }
    const eye = this.headPos();
    const head = { x: P.pos.x, y: P.pos.y + P.eye, z: P.pos.z };
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dxy = Math.hypot(dx, dz), dy = Math.abs(P.pos.y - this.pos.y);

    /* ----- 감지 ----- */
    let see = false;
    if (!P.hidden && dy < 1.4 && this.state !== 'kill' && this.inZone(P)) {
      const ang = Math.abs(wrap(Math.atan2(dx, dz) - this.yaw));
      let range = 13 * DIFF.sight;
      if (P.flash) range += 9 * DIFF.sight;
      if (P.lit) range += 8 * DIFF.sight;            // 전기가 들어와 밝을 때
      if (P.crouch && !P.flash) range = 5;
      const cone = this.state === 'chase' ? Math.PI : dxy < 8 ? 1.45 : 1.15;
      // 손전등이 그것을 비추면 바로 눈치챔
      const lit = P.flash && P.lookingAt(eye, 0.28) && dxy < 20 * DIFF.sight;
      if ((dxy < range && ang < cone) || lit || dxy < 1.6) see = lineOfSight(eye, head);
    }
    if (see) {
      this.seenT = 0; this.lastSeen = { x: P.pos.x, y: P.pos.y, z: P.pos.z };
      const k = dxy < 5 ? 4.5 : dxy < 10 ? 2.4 : 1.3;
      this.aware = Math.min(1, this.aware + dt * k * DIFF.aware * (P.flash ? 1.3 : 1));
      if (this.aware >= 1 && this.state !== 'chase') { this.state = 'chase'; this.path = null; this.repath = 0; game.onSpotted(); }
      else if (this.state === 'patrol' && this.aware > 0.35) { this.goTo(this.lastSeen, 'investigate', 1.8); }
    } else this.aware = Math.max(0, this.aware - dt * (this.state === 'chase' ? 0.05 : 0.12));

    /* ----- 행동 ----- */
    if (this.calmT > 0) this.calmT -= dt;
    if (this.hunt && this.inZone(P) && !(this.calmT > 0) && !P.hidden && !['chase', 'kill', 'lurk'].includes(this.state)) {
      this.state = 'chase'; this.aware = 1; this.seenT = 5; this.repath = 0; this.targetHide = null;
    }
    this.repath -= dt;
    // 계단 위에서는 경로를 다시 짜지 않음 (층이 애매해서 엉뚱한 곳으로 튐)
    if (this.repath <= 0 && this.path && this.pi < this.path.length && inStair(this.pos.x, this.pos.z)) this.repath = 0.2;
    if (this.state === 'chase') {
      // 숨는 걸 봤다
      if (P.hidden && this.seenT < 0.8 && !this.targetHide) { this.targetHide = P.hidden; }
      if (this.targetHide) {
        if (this.repath <= 0) { const o = this.targetHide.data.out; this.path = findPath(this.pos, { x: o.x, y: this.targetHide.data.f * FH, z: o.z }); this.pi = 1; this.repath = 1; }
        this.speed = 3.2;
        const o = this.targetHide.data.out;
        if (Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 0.7) {
          if (P.hidden === this.targetHide) {
            // 숨으면 절대 안 잡힌다. 문 앞에 잠깐 서 있다가 간다
            this.state = 'lurk'; this.lurkT = 0; this.path = null; this.lurkCab = this.targetHide; this.targetHide = null;
          } else { this.targetHide = null; this.state = 'search'; this.t = 0; }
        }
      } else if (this.repath <= 0) {
        const tgt = (this.seenT < 0.6 || this.hunt) && this.inZone(P) ? P.pos : this.lastSeen;
        if (tgt) { this.path = findPath(this.pos, tgt); this.pi = 1; }
        this.repath = this.seenT < 0.6 ? 0.3 : this.hunt ? 0.5 : 1.0;
        this.speed = this.hunt ? (this.seenT < 3 ? 3.5 : 3.1) : this.seenT < 3 ? 3.65 : 2.8;
      }
      if (!this.hunt && this.seenT > 1.2 && !this.targetHide && this.lastSeen && Math.hypot(this.lastSeen.x - this.pos.x, this.lastSeen.z - this.pos.z) < 0.8) { this.state = 'search'; this.t = 0; this.path = null; }
      if (!this.hunt && this.seenT > DIFF.giveup) { this.state = 'search'; this.t = 0; }
      if (!P.hidden && !(P.grace > 0) && dxy < 0.85 && dy < 1) { this.state = 'kill'; game.caught(this, false); return; }
    } else if (this.state === 'lurk') {
      const c = this.lurkCab; if (c) this.yaw += wrap(Math.atan2(c.pos.x - this.pos.x, c.pos.z - this.pos.z) - this.yaw) * Math.min(1, dt * 4);
      this.lurkT += dt; if (P.hidden && this.lurkT > 3.5) { this.leftFor = P.hidden; this.leaveFar(P, game); }
      else if (!P.hidden) { this.state = 'chase'; this.aware = 1; this.seenT = 0; this.lastSeen = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; this.repath = 0; }
    } else if (this.state === 'search') {
      if (!this.path || this.pi >= this.path.length) {
        this.wait -= dt;
        if (this.wait <= 0) {
          this.checked = true;
          const c = this.lastSeen || this.pos;
          const p = randomNear(c, 6); if (p) { this.path = findPath(this.pos, p); this.pi = 1; }
          this.speed = 1.7; this.wait = 0.6 + Math.random() * 0.8;
        }
      }
      if (this.t > 16) { this.state = 'patrol'; this.path = null; this.checked = false; }
    } else if (this.state === 'investigate') {
      if (!this.path || this.pi >= this.path.length) {
        this.wait -= dt; if (this.wait <= -1.2) { this.state = 'search'; this.t = 6; this.lastSeen = this.dest; this.checked = true; }
      }
    } else if (this.state === 'patrol') {
      this.director -= dt;
      if (!this.path || this.pi >= this.path.length) {
        this.wait -= dt;
        if (this.wait <= 0) {
          let p;
          if (this.director <= 0 && this.inZone(P)) { p = randomNear(P.pos, 9); this.director = (25 + Math.random() * 20) * DIFF.director; }
          else {
            const pf = floorOfY(P.pos.y + 0.2), cand = rooms.filter(r => this.canUse(r) && Math.random() < ([0.8, 0.35, 0.12, 0.08][Math.abs(r.f - pf)] || 0.05));
            const r = cand[Math.random() * cand.length | 0] || rooms[0];
            p = randomNavPoint(r.f, r);
          }
          if (p) { this.path = findPath(this.pos, p); this.pi = 1; }
          this.speed = 1.35; this.wait = 0.6 + Math.random() * 1.0;
        }
      }
    }

    /* ----- 이동 ----- */
    let moving = false;
    if (this.path && this.pi < this.path.length && this.wait > -99) {
      if (this.doorPause > 0) this.doorPause -= dt;
      else {
        const tp = this.path[this.pi], vx = tp.x - this.pos.x, vz = tp.z - this.pos.z, d = Math.hypot(vx, vz);
        this.checkDoor(game);
        if (d < 0.15) this.pi++;
        else {
          const st = Math.min(d, this.speed * (this.mul || 1) * DIFF.speed * dt);
          this.pos.x += vx / d * st; this.pos.z += vz / d * st; moving = true;
          const want = Math.atan2(vx, vz); this.yaw += wrap(want - this.yaw) * Math.min(1, dt * (this.state === 'chase' ? 12 : 5));
        }
      }
    } else if (this.state === 'chase' && see && dy < 1.2 && dxy > 0.5) {
      const st = Math.min(dxy, this.speed * (this.mul || 1) * DIFF.speed * dt);
      this.pos.x += dx / dxy * st; this.pos.z += dz / dxy * st; moving = true;
      this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 12);
    } else if (see || (this.state === 'chase' && dxy < 3)) {
      this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 6);
    } else if (this.state !== 'chase') {
      // 두리번
      this.yaw += Math.sin(this.t * 0.9) * dt * 0.8;
    }
    this.pos.y = groundAt(this.pos.x, this.pos.z, this.pos.y + 0.2);

    /* ----- 소리 ----- */
    if (moving) {
      this.stepT -= dt * this.speed;
      if (this.stepT <= 0) { this.stepT = 0.85; if (dxy + dy * 3 < 40) { const sp = { x: this.pos.x, y: this.pos.y + 0.1, z: this.pos.z }, v = this.state === 'chase' ? 1.2 : 0.8; if (this.onStep) this.onStep(sp, v); else this.snd.monsterStep(sp, v); } }
    }
    this.breathT -= dt;
    if (this.breathT <= 0) { this.breathT = this.state === 'chase' ? 1.2 : 2.8 + Math.random() * 2; if (dxy < 18) this.snd.breath(eye, this.state === 'chase' ? 1.2 : 0.7); }

    this.animate(dt, moving);
  }
  checkDoor(game) {
    // 앞 1.2m 안에 닫힌 문이 있으면 연다
    const f = this.floor(), fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    for (let s = 0.3; s <= 1.2; s += 0.3) {
      const i = cellOf(this.pos.x + fx * s), j = cellOf(this.pos.z + fz * s);
      if (i < 0 || j < 0) continue;
      if (grid[f][idx(i, j)] !== DOOR) continue;
      const d = doors[doorAt[f][idx(i, j)]];
      if (d.target < 1 || d.open < 0.8) {
        if (d.locked) continue;
        if (d.target < 1) { d.target = 1; const p = { x: (d.x0 + d.x1) / 2, y: d.f * FH + 1, z: (d.z0 + d.z1) / 2 }; if (this.state === 'chase') this.snd.slam(p); else this.snd.door(p, true); game.noise && 0; }
        this.doorPause = this.state === 'chase' ? 0.2 : 0.3; return;
      }
    }
  }
  animate(dt, moving) {
    const M = this.M, g = M.g;
    g.position.copy(this.pos); g.rotation.y = this.yaw;
    const sp = moving ? this.speed : 0;
    this.walkPh += dt * (moving ? 2.2 + sp * 1.6 : 0);
    const a = moving ? Math.min(0.7, 0.25 + sp * 0.12) : 0;
    M.legL.rotation.x = Math.sin(this.walkPh) * a; M.legR.rotation.x = -Math.sin(this.walkPh) * a;
    // 팔은 늘어져서 흔들림
    M.armL.rotation.x = -Math.sin(this.walkPh - 0.6) * a * 0.5 + (this.state === 'chase' ? -0.5 : 0); M.armR.rotation.x = Math.sin(this.walkPh - 0.6) * a * 0.5 + (this.state === 'chase' ? -0.5 : 0);
    M.armL.rotation.z = -0.05; M.armR.rotation.z = 0.05;
    M.body.rotation.x = this.state === 'chase' ? 0.35 : 0.12; M.body.rotation.z = Math.sin(this.walkPh * 0.5) * 0.06;
    M.body.position.y = 1.2 + Math.abs(Math.sin(this.walkPh)) * 0.03;
    // 목 꺾임 + 경련
    this.twitch -= dt;
    if (this.twitch <= 0) { this.twitch = 0.2 + Math.random() * (this.state === 'chase' ? 0.5 : 2.5); this.tw = (Math.random() - 0.5) * 1.2; this.twx = Math.random() * 0.5; }
    M.neck.rotation.z += ((this.tw || 0) * 0.5 - M.neck.rotation.z) * Math.min(1, dt * 30);
    M.neck.rotation.x = 0.35 + (this.twx || 0);
    M.head.rotation.z = Math.sin(this.t * 13) * 0.03;
    for (const s of M.strands) s.rotation.x = Math.sin(this.t * 2 + s.position.x * 30) * 0.1 - 0.1;
  }
}
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function randomNear(c, r) {
  for (let k = 0; k < 30; k++) {
    const x = c.x + (Math.random() - 0.5) * 2 * r, z = c.z + (Math.random() - 0.5) * 2 * r;
    const f = floorOfY(c.y + 0.2);
    const p = randomNavPointAt(f, x, z); if (p) return p;
  }
  return null;
}
import { navWalk, inStair } from './level.js';
function randomNavPointAt(f, x, z) { return navWalk(f, cellOf(x), cellOf(z)) && !inStair(x, z) ? { x, z, y: f * FH } : null; }
