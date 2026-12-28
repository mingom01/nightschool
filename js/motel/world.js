// 3장 해오름 모텔: 지하 2층 ~ 5층 + 철조망 마당
import * as THREE from '../../lib/three.module.min.js';
import { addRoom, addDoor, addStair, opening, solid, addCollider, grid, rooms, doors, W, H, C, FH, NF, WALL, WIN, OPEN, AIR, FENCE, idx, Batch, buildShell, buildNav } from '../level.js';
import { textTexture } from '../textures.js';
import { GF } from './config.js';

export const inter = [];       // 상호작용 {kind, pos, f, label, data, active}
export const hides = [];
export const webs = [];        // 거미줄 {mesh, pos, f, door}
export const ratRuns = [];     // 쥐가 뛰는 길 {f, a, b}
export const props = {};       // 연출에 쓰는 물체들
export const holes = [];       // 철조망 개구멍 후보
export let start = null;

function add(kind, x, y, z, label, data = {}) {
  const o = { kind, pos: new THREE.Vector3(x, y, z), f: Math.floor((y + 0.05) / FH), label, data, active: true };
  inter.push(o); return o;
}
function plane(parent, mat, w, h, x, y, z, rotY = 0, rotX = 0) {
  if (!mat.polygonOffset) { mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = -6; }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(rotX, rotY, 0, 'YXZ'); m.receiveShadow = true; parent.add(m); return m;
}
const note = (x, y, z, title, text, extra = {}) => add('note', x, y, z, title, { title, text, ...extra });

let rnd = (() => { let s = 20091224; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* ======================================================= */
export function buildWorld(scene, T) {
  const mats = makeMats(T);
  const B = new Batch();
  const S = (y) => y;   // 가독성용

  /* ---------- 마당 (1층 높이, 하늘이 뚫림) ---------- */
  const yard = [
    addRoom(GF, '공터', 1.5, 1.5, 74.5, 11, 'grass', 'exterior'),
    addRoom(GF, '공터', 1.5, 35, 74.5, 44.5, 'grass', 'exterior'),
    addRoom(GF, '공터', 1.5, 11, 11, 35, 'grass', 'exterior'),
    addRoom(GF, '공터', 65, 11, 74.5, 35, 'grass', 'exterior'),
  ];
  for (const r of yard) { r.outdoor = true; r.noPatrol = true; }
  // 철조망 테두리
  solid(GF, 1, 1, 75, 1.5, FENCE); solid(GF, 1, 44.5, 75, 45, FENCE); solid(GF, 1, 1, 1.5, 45, FENCE); solid(GF, 74.5, 1, 75, 45, FENCE);
  // 정문 자리는 철망을 뚫고 철문(메시)만 남김: 허공 칸이라 막히지만 면은 안 그림
  solid(GF, 35, 1, 41, 1.5, AIR);

  /* ---------- 층별 복도 + 계단 ---------- */
  const corr = [];
  for (let f = 0; f < NF; f++) corr.push(addRoom(f, f < GF ? `지하 ${GF - f}층 복도` : `${f - GF + 1}층 복도`, 11.5, 22, 64.5, 25, f < GF ? 'concrete' : f === GF ? 'hall' : 'carpet', f < GF ? 'wallBare' : 'wallpaper'));
  addStair(11.5, 14.5, 14.5, 15, 15, 18, 25.5, 29.5, 33.5);
  addStair(61.5, 64.5, 61, 61.5, 58, 61, 25.5, 29.5, 33.5);
  // 1층에서 지하로 내려가는 계단 입구: 방화셔터 (관리인 열쇠로 엶)
  addDoor(GF, 15, 25, 18, 25.5, { kind: 'shutter', locked: 'shutter', name: '방화셔터' });
  addDoor(GF, 58, 25, 61, 25.5, { kind: 'shutter', locked: 'shutter', name: '방화셔터' });
  // 엘리베이터 (1~5층, 고장)
  for (let f = GF; f < NF; f++) { const r = addRoom(f, '엘리베이터', 18.5, 25.5, 21.5, 28, 'concrete', 'wallBare'); addDoor(f, 19, 25, 21, 25.5, { kind: 'elevator', locked: 'elev', name: '엘리베이터', room: r }); }

  /* ---------- 1층 ---------- */
  const lobby = addRoom(GF, '로비', 31, 11.5, 44, 21.5, 'hall', 'wallpaper');
  opening(GF, 31, 21.5, 44, 22);
  const front = addDoor(GF, 36, 11, 40, 11.5, { kind: 'front', name: '현관문', room: lobby });
  front.open = front.target = 1;
  const g1 = [];
  g1.push(guestRoom(B, scene, mats, T, GF, '101호', 11.5, 17.5, 'S'));
  g1.push(guestRoom(B, scene, mats, T, GF, '102호', 18, 24, 'S'));
  g1.push(guestRoom(B, scene, mats, T, GF, '103호', 24.5, 30.5, 'S', { tv: true }));
  const office = addRoom(GF, '관리실', 44.5, 11.5, 50.5, 21.5, 'wood', 'wallpaper');
  addDoor(GF, 45, 21.5, 46, 22, { name: '관리실', room: office });
  const boss = addRoom(GF, '사장실', 51, 11.5, 57.5, 21.5, 'wood', 'wallBare');
  addDoor(GF, 52, 21.5, 53, 22, { name: '사장실', room: boss, locked: 'keypad', kind: 'keypad' });
  g1.push(guestRoom(B, scene, mats, T, GF, '104호', 58, 64.5, 'S'));
  g1.push(guestRoom(B, scene, mats, T, GF, '105호', 22, 28, 'N'));
  g1.push(guestRoom(B, scene, mats, T, GF, '106호', 28.5, 34.5, 'N'));
  const kitchen = addRoom(GF, '식당', 35, 25.5, 45, 34.5, 'tile', 'wallBare');
  addDoor(GF, 36, 25, 37.5, 25.5, { name: '식당', room: kitchen, kind: 'jam' });
  const linen1 = addRoom(GF, '린넨실', 45.5, 25.5, 51, 34.5, 'concrete', 'wallBare');
  addDoor(GF, 46, 25, 47, 25.5, { name: '린넨실', room: linen1 });
  g1.push(guestRoom(B, scene, mats, T, GF, '107호', 51.5, 57.5, 'N'));

  /* ---------- 2~4층 객실 ---------- */
  for (let f = GF + 1; f <= GF + 3; f++) {
    const fl = f - GF + 1;
    for (let k = 0; k < 8; k++) {
      const raw = 11.5 + k * 6.625, x0 = snap(raw), name = `${fl}0${k + 1}호`;
      guestRoom(B, scene, mats, T, f, name, x0, snap(raw + 6.125), 'S', { tv: fl === 3 && k === 2, tub: (fl + k) % 3 === 0, homeless: fl === 3 && k === 5, graffiti: (fl * 7 + k) % 4 === 0, messy: (fl + k) % 2 === 0 });
    }
    for (let k = 0; k < 5; k++) {
      const raw = 22 + k * 7.1, x0 = snap(raw), num = 9 + k;
      if (k === 4 && (fl === 2 || fl === 4)) {   // 린넨실
        const r = addRoom(f, `${fl}층 린넨실`, x0, 25.5, snap(raw + 6.6), 34.5, 'concrete', 'wallBare');
        addDoor(f, x0 + 0.5, 25, x0 + 1.5, 25.5, { name: '린넨실', room: r });
        linenRoom(B, scene, mats, T, r, fl === 4);
        continue;
      }
      guestRoom(B, scene, mats, T, f, `${fl}${num < 10 ? '0' : ''}${num}호`, x0, snap(raw + 6.6), 'N', { tub: k === 1, graffiti: k === 3 && fl === 2, messy: k % 2 === 1 });
    }
  }

  /* ---------- 5층 ---------- */
  const f5 = GF + 4;
  for (const [n, x0, x1] of [['501호', 11.5, 24.5], ['502호', 25, 38], ['503호', 38.5, 51.5]]) guestRoom(B, scene, mats, T, f5, n, x0, x1, 'S', { suite: true, messy: true });
  const r504 = guestRoom(B, scene, mats, T, f5, '504호', 52, 64.5, 'S', { suite: true, locked: 'key504', the504: true });
  const linen5 = addRoom(f5, '5층 창고', 22, 25.5, 30, 34.5, 'concrete', 'wallBare'); addDoor(f5, 22.5, 25, 23.5, 25.5, { name: '창고', room: linen5 }); linenRoom(B, scene, mats, T, linen5, false);
  const lounge = addRoom(f5, '라운지', 30.5, 25.5, 45, 34.5, 'carpet', 'wallpaper'); addDoor(f5, 31, 25, 32.5, 25.5, { name: '라운지', room: lounge });
  const vip = addRoom(f5, 'VIP 대기실', 45.5, 25.5, 57.5, 34.5, 'carpet', 'wallpaper'); addDoor(f5, 46, 25, 47, 25.5, { name: 'VIP 대기실', room: vip, locked: 'vipkey', kind: 'vipkey' });

  /* ---------- 지하 1층 ---------- */
  const B1 = GF - 1;
  const mech = addRoom(B1, '기계실', 11.5, 11.5, 17.5, 21.5, 'concrete', 'wallBare'); addDoor(B1, 15, 21.5, 16, 22, { name: '기계실', room: mech });
  const park = addRoom(B1, '지하 주차장', 18, 11.5, 58, 21.5, 'concrete', 'wallBare'); opening(B1, 22, 21.5, 54, 22);
  const elec1 = addRoom(B1, '전기실', 58.5, 11.5, 64.5, 21.5, 'concrete', 'wallBare'); addDoor(B1, 59, 21.5, 60, 22, { name: '전기실', room: elec1 });
  const laundry = addRoom(B1, '세탁실', 22, 25.5, 34, 34.5, 'tile', 'wallBare'); addDoor(B1, 23, 25, 24, 25.5, { name: '세탁실', room: laundry });
  const store1 = addRoom(B1, '지하 창고', 34.5, 25.5, 46, 34.5, 'concrete', 'wallBare'); addDoor(B1, 35, 25, 36, 25.5, { name: '창고', room: store1 });
  const trash = addRoom(B1, '쓰레기장', 46.5, 25.5, 57.5, 34.5, 'concrete', 'wallBare'); addDoor(B1, 47, 25, 48, 25.5, { name: '쓰레기장', room: trash });

  /* ---------- 지하 2층 ---------- */
  const B2 = 0;
  const pipe = addRoom(B2, '배관실', 11.5, 11.5, 17.5, 21.5, 'concrete', 'wallBare'); addDoor(B2, 15, 21.5, 16, 22, { name: '배관실', room: pipe });
  const boiler = addRoom(B2, '보일러실', 18, 11.5, 40, 21.5, 'concrete', 'wallBare'); addDoor(B2, 19, 21.5, 20, 22, { name: '보일러실', room: boiler }); addDoor(B2, 38, 21.5, 39, 22, { name: '보일러실', room: boiler });
  const tank = addRoom(B2, '물탱크실', 40.5, 11.5, 58, 21.5, 'concrete', 'wallBare'); addDoor(B2, 41, 21.5, 42, 22, { name: '물탱크실', room: tank });
  const power = addRoom(B2, '전력실', 58.5, 11.5, 64.5, 21.5, 'concrete', 'wallBare'); addDoor(B2, 59, 21.5, 60, 22, { name: '전력실', room: power });
  const pump = addRoom(B2, '펌프실', 22, 25.5, 33.5, 34.5, 'concrete', 'wallBare'); addDoor(B2, 23, 25, 24, 25.5, { name: '펌프실', room: pump });
  const secret = addRoom(B2, '비밀방', 34, 25.5, 44, 34.5, 'concrete', 'wallBare'); addDoor(B2, 38.5, 25, 39.5, 25.5, { name: '비밀방', room: secret, locked: 'padlock', kind: 'padlock' });
  const sewage = addRoom(B2, '오수조', 44.5, 25.5, 57.5, 34.5, 'concrete', 'wallBare'); addDoor(B2, 45, 25, 46, 25.5, { name: '오수조', room: sewage });

  /* ---------- 위층 허공(마당 위) ---------- */
  for (let f = GF + 1; f < NF; f++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) * C, z = (j + 0.5) * C;
    if (x < 11 || x > 65 || z < 11 || z > 35) grid[f][idx(i, j)] = AIR;
  }
  // 1층 바깥(철조망 밖)도 허공으로 두면 벽면이 생기지 않음
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) * C, z = (j + 0.5) * C; if (x < 1 || x > 75 || z < 1 || z > 45) grid[GF][idx(i, j)] = AIR; }

  /* ---------- 소품 ---------- */
  lobbyProps(B, scene, mats, T, lobby);
  officeProps(B, scene, mats, T, office);
  bossProps(B, scene, mats, T, boss);
  kitchenProps(B, scene, mats, kitchen);
  basementProps(B, scene, mats, T, { mech, park, laundry, store1, trash, pipe, boiler, tank, secret, sewage, pump });
  loungeProps(B, scene, mats, T, lounge, vip);
  corridorProps(B, scene, mats, T);
  yardProps(B, scene, mats, T);
  storyProps(B, scene, mats, T);

  buildShell(B);
  B.build(mats, scene);
  buildNav();

  /* ---------- 문 메시 (객실 문은 경첩으로 열림) ---------- */
  for (const d of doors) {
    const w = d.x1 - d.x0, base = d.f * FH, zc = (d.z0 + d.z1) / 2;
    if (d.kind === 'shutter') {
      // 말려 올라가는 철제 셔터
      const g = new THREE.Group(); g.position.set(d.x0 + w / 2, base, zc); scene.add(g);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 2.6, 0.08), mats.shutter); m.position.y = 1.3; g.add(m);
      const box = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.3, 0.3), mats.metal); box.position.y = 2.75; g.add(box);
      d.mesh = g; d.roll = m;
      add('door', d.x0 + w / 2, base + 1.2, zc - 0.3, d.name, { door: d });
      continue;
    }
    const slide = d.kind === 'front' || d.kind === 'elevator';
    const tex = d.kind === 'front' ? mats.glassDoor : d.kind === 'elevator' ? mats.metalDoor : doorTex(T, d);
    const m = new THREE.Mesh(new THREE.BoxGeometry(slide ? w / 2 - 0.01 : w, 2.1, 0.06), [mats.doorEdge, mats.doorEdge, mats.doorEdge, mats.doorEdge, tex, tex]);
    m.castShadow = m.receiveShadow = true;
    if (slide) {
      // 양쪽으로 갈라지는 문
      const g = new THREE.Group(); g.position.set(d.x0 + w / 2, base + 1.05, zc); scene.add(g);
      const a = m, b = m.clone(); a.position.x = -w / 4; b.position.x = w / 4; g.add(a, b);
      d.mesh = g; d.slideParts = [a, b]; d.slideW = w / 2;
    } else {
      // 경첩: 문 왼쪽 끝을 축으로, 방 안쪽으로 열림
      const g = new THREE.Group(); g.position.set(d.x0, base + 1.05, zc); scene.add(g);
      m.position.x = w / 2; g.add(m); d.mesh = g;
      const roomSide = d.room ? Math.sign(((d.room.z0 + d.room.z1) / 2) - zc) || 1 : 1;
      d.swing = roomSide;   // 열린 각도 방향
    }
    add('door', d.x0 + w / 2, base + 1.2, zc, d.name, { door: d });
  }
  // 엘리베이터 안의 그것 (연출용)
  props.elevDoors = doors.filter(d => d.kind === 'elevator');
  props.frontDoor = front;
  scene.userData.mats = mats;
  return { mats };
}

/* ======================================================= */
function makeMats(T) {
  const L = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
  const col = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
  // 달빛에 비친 바깥 면 (건물 안을 비추지 않게 빛 대신 자체 발광으로)
  const moon = (map, k = 0.5) => L(map, { emissive: new THREE.Color(0.32, 0.36, 0.48).multiplyScalar(k), emissiveMap: map });
  const win = textTexture(32, 102, null, (g) => {
    for (let y = 0; y < 102; y++) for (let x = 0; x < 32; x++) { const k = 0.82 + Math.random() * 0.15; g.fillStyle = `rgb(${120 * k | 0},${114 * k | 0},${104 * k | 0})`; g.fillRect(x, y, 1, 1); }
    const top = 102 - 86, bot = 102 - 36;
    for (let y = top; y < bot; y++) for (let x = 2; x < 30; x++) { const k = 0.7 + Math.random() * 0.4; g.fillStyle = `rgb(${10 * k | 0},${14 * k | 0},${24 * k | 0})`; g.fillRect(x, y, 1, 1); }
    g.strokeStyle = 'rgba(170,180,200,0.35)'; g.beginPath(); g.moveTo(6, top + 4); g.lineTo(14, top + 18); g.lineTo(9, top + 30); g.moveTo(14, top + 18); g.lineTo(24, top + 12); g.stroke();
    g.fillStyle = '#4a4c4e'; g.fillRect(0, top - 2, 32, 3); g.fillRect(0, bot - 1, 32, 3); g.fillRect(0, top, 2, bot - top); g.fillRect(30, top, 2, bot - top); g.fillRect(15, top, 2, bot - top);
  });
  const grassT = T.grass.clone(); grassT.needsUpdate = true;
  const web = new THREE.MeshBasicMaterial({ map: T.web, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.42 });
  // 문틀에 걸린 거미줄: 찢어지고 처진 둥근 그물 + 문틀로 뻗은 줄
  const wd = textTexture(96, 144, null, (g) => {
    g.clearRect(0, 0, 96, 144); const cx = 44, cy = 58, R = 70, n = 11, ang = [], rn = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) ang.push((i + rn(-0.3, 0.3)) / n * Math.PI * 2);
    g.lineWidth = 1;
    for (const a of ang) { g.strokeStyle = 'rgba(225,225,220,0.75)'; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.5 + 5, cx + Math.cos(a) * R * rn(0.8, 1.4), cy + Math.sin(a) * R * rn(0.8, 1.4)); g.stroke(); }
    for (let r = 4; r < R; r += 3.5 + r * 0.06) for (let i = 0; i < n; i++) {
      if (Math.random() < (r > 40 ? 0.5 : 0.2)) continue;
      const a0 = ang[i], a1 = ang[(i + 1) % n] + (i === n - 1 ? Math.PI * 2 : 0), x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r, x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
      g.strokeStyle = `rgba(220,220,215,${rn(0.35, 0.65)})`; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (cx - (x0 + x1) / 2) * 0.15, (y0 + y1) / 2 + (cy - (y0 + y1) / 2) * 0.15 + 2, x1, y1); g.stroke();
    }
    for (let k = 0; k < 6; k++) { const x = rn(10, 86), y = rn(80, 120); g.strokeStyle = 'rgba(220,220,215,0.4)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rn(-6, 6), y + rn(10, 24)); g.stroke(); }
    g.fillStyle = 'rgba(30,26,22,0.9)'; g.fillRect(cx - 1, cy - 1, 3, 3); g.fillRect(cx - 2, cy + 2, 5, 4);   // 거미
  });
  const webDoorMat = new THREE.MeshBasicMaterial({ map: wd, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.55 });
  // 바깥에서 본 창문: 외벽에 뚫린 알루미늄 창. 층마다 위아래로 벽이 남는다
  const winX = textTexture(64, 204, null, (g) => {
    g.drawImage(T.exterior.image, 0, 0, 64, 204); const R = Math.random, top = 34, bot = 124;
    for (let y = top; y < bot; y++) for (let x = 0; x < 64; x++) { const k = .85 + R() * .3, t = (y - top) / 90; g.fillStyle = `rgb(${(16 + t * 9) * k | 0},${(21 + t * 11) * k | 0},${(36 + t * 13) * k | 0})`; g.fillRect(x, y, 1, 1); }
    g.fillStyle = 'rgba(120,112,94,.34)'; g.fillRect(3, top, 13, 90); g.fillStyle = 'rgba(80,74,62,.3)'; for (let x = 5; x < 16; x += 4) g.fillRect(x, top, 1, 90);   // 안쪽 커튼
    g.fillStyle = '#84867f'; g.fillRect(0, top - 4, 64, 4); g.fillRect(0, bot, 64, 4); g.fillRect(0, top, 3, 90); g.fillRect(61, top, 3, 90); g.fillRect(30, top, 4, 90);
    g.fillStyle = '#9b9484'; g.fillRect(0, bot + 4, 64, 5); g.fillStyle = 'rgba(20,18,14,.5)'; g.fillRect(0, bot + 9, 64, 2);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(38,30,20,${.14 + R() * .16})`; g.fillRect(R() * 63 | 0, bot + 10, 1, 14 + R() * 46); }   // 창틀 밑 빗물 자국
  });
  return {
    default: col(0x777777),
    wall: L(T.wallpaper), wallpaper: L(T.wallpaper), wallBare: L(T.wallBare), tileWall: L(T.tileWall),
    exterior: moon(T.exterior, 0.55), fence: new THREE.MeshLambertMaterial({ map: T.fence, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, emissive: new THREE.Color(0.2, 0.22, 0.3), emissiveMap: T.fence }),
    window: L(win, { emissive: 0x0a1020, emissiveMap: win, emissiveIntensity: 0.6 }),
    floorHall: L(T.floorHall), floorCarpet: L(T.carpet), floorTile: L(T.floorTile), floorConcrete: L(T.concrete), floorGrass: moon(T.grass, 0.6), floorWood: L(T.floorWood),
    ceiling: L(T.ceiling), step: L(T.step), concrete: L(T.concrete), metal: L(T.metal), cabinet: L(T.cabinet), deskTop: L(T.deskTop),
    legs: col(0x3a3c3e), chair: col(0x5a4030), dark: col(0x161618), white: col(0xb8b4aa), red: col(0x5a1414), box: col(0x6a5434), paper: col(0xcfc8b4),
    porcelain: col(0xa8acaa), sink: col(0x8c9294), books: L(T.books), sheet: L(T.sheet), rust: L(T.rust), green: col(0x1e2a1c),
    motelDoor: L(T.motelDoor), glassDoor: L(T.glassDoor, { emissive: 0x0a1020, emissiveMap: T.glassDoor, emissiveIntensity: 0.4 }), metalDoor: L(T.metalDoor), windowExt: moon(winX, 0.5),
    doorEdge: col(0x2a1c12), mirror: L(T.mirror), curtain: L(T.curtain, { side: THREE.DoubleSide }), tv: col(0x1a1a1c), tvStatic: new THREE.MeshBasicMaterial({ map: T.tvStatic }),
    poster: L(T.poster), clock: L(T.clock), key: col(0xc8a040, { emissive: 0x302008 }), battery: col(0x2a6a2a, { emissive: 0x0c2a0c }),
    blood: new THREE.MeshLambertMaterial({ color: 0x3a0606, transparent: true, opacity: 0.85, depthWrite: false }), web,
    webDoor: webDoorMat, sofa: col(0x5a2224), water: new THREE.MeshLambertMaterial({ color: 0x0a0806, emissive: 0x050302 }), car: col(0x3a4048), tire: col(0x141414),
    candle: new THREE.MeshBasicMaterial({ color: 0xffc070 }), yellow: col(0xb89a30), diaryPage: col(0xd8d0b8, { side: THREE.DoubleSide }),
    shutter: L(textTexture(32, 32, '#5a5c5e', (g) => { for (let y = 0; y < 32; y += 4) { g.fillStyle = '#3a3c3e'; g.fillRect(0, y, 32, 1); g.fillStyle = '#7a7c7e'; g.fillRect(0, y + 1, 32, 1); } g.fillStyle = 'rgba(120,60,20,0.5)'; for (let k = 0; k < 14; k++) g.fillRect(Math.random() * 32 | 0, Math.random() * 32 | 0, 2, 1); }), { color: 0x8a8680 }), neon: col(0x401010, { emissive: 0x000000 }),
  };
}
const doorTexCache = {};
function doorTex(T, d) {
  const m = d.name.match(/(\d{3})호/);
  if (!m) return doorTexCache.plain || (doorTexCache.plain = new THREE.MeshLambertMaterial({ map: T.motelDoor }));
  const tex = textTexture(32, 68, null, (g) => {
    g.drawImage(T.motelDoor.userData.canvas, 0, 0);
    g.fillStyle = '#b89a50'; g.fillRect(8, 12, 16, 7); g.fillStyle = '#2a1c10'; g.font = '7px monospace'; g.fillText(m[1], 9, 18);
  });
  return new THREE.MeshLambertMaterial({ map: tex });
}

/* ---------- 객실 ---------- */
const snap = (x) => Math.round(x / C) * C;      // 방 크기를 벽 칸에 맞춘다
function guestRoom(B, scene, mats, T, f, name, x0, x1, side, o = {}) {
  const b = f * FH;
  const zA = side === 'S' ? 11.5 : 25.5, zB = side === 'S' ? 21.5 : 34.5, d = zB - zA;
  const fz = (t) => side === 'S' ? zA + t : zB - t;      // 바깥벽에서 t 만큼
  const r = addRoom(f, name, x0, zA, x1, zB, 'carpet', 'wallpaper');
  // 욕실 (바깥벽 쪽 모서리)
  const bz0 = side === 'S' ? zA : zB - 3, bz1 = side === 'S' ? zA + 3 : zB, bx1 = x0 + 2.5;
  addRoom(f, name + ' 욕실', x0, bz0, bx1, bz1, 'tile', 'tileWall');
  solid(f, bx1, bz0, bx1 + 0.5, bz1);
  if (side === 'S') { solid(f, x0, bz1, bx1 + 0.5, bz1 + 0.5); opening(f, x0 + 0.6, bz1, x0 + 1.6, bz1 + 0.5); }
  else { solid(f, x0, bz0 - 0.5, bx1 + 0.5, bz0); opening(f, x0 + 0.6, bz0 - 0.5, x0 + 1.6, bz0); }
  // 창문
  const row = side === 'S' ? Math.round(11 / C) : Math.round(34.5 / C);
  if (f >= GF) for (let i = Math.round((bx1 + 0.5) / C); i < Math.round(x1 / C); i++) if (i % 4 !== 0) grid[f][idx(i, row)] = WIN;
  // 문 (복도 쪽, 욕실 반대 끝)
  const dz0 = side === 'S' ? 21.5 : 25;
  const door = addDoor(f, x1 - 1.6, dz0, x1 - 0.6, dz0 + 0.5, { name, room: r, locked: o.locked || null, kind: o.locked ? o.locked : 'room' });
  if (!o.locked && rnd() < 0.3) door.open = door.target = 1;
  r.door = door;

  // 침대 (더블): 머리판을 옆벽(x1)에 붙이고, 발끝은 방 가운데로
  const bw = o.suite ? 2.0 : 1.6, bl = 2.1, bt = o.suite ? 5.2 : 5.6, bz = fz(bt), bxc = x1 - 0.06 - bl / 2;
  B.box('chair', bxc, b + 0.22, bz, bl, 0.44, bw); B.box('sheet', bxc - 0.02, b + 0.475, bz, bl - 0.06, 0.07, bw - 0.05);
  for (const s2 of bw > 1.7 ? [-1, 1] : [-0.55, 0.55]) B.box('white', x1 - 0.38, b + 0.57, bz + s2 * bw * 0.25, 0.34, 0.1, bw * 0.42);   // 베개
  B.box('chair', x1 - 0.04, b + 0.75, bz, 0.08, 1.0, bw + 0.04);   // 머리판
  addCollider(f, bxc - bl / 2, bz - bw / 2, x1, bz + bw / 2);
  if (o.messy && rnd() < 0.6) B.box('sheet', x1 - 1.7, b + 0.045, fz(bt + bw / 2 + 0.9), 1.0, 0.07, 1.1, 0.4);
  // 협탁 + 스탠드 (머리맡, 창문 쪽)
  const nsx = x1 - 0.3, nsz = fz(bt - bw / 2 - 0.32);
  B.box('deskTop', nsx, b + 0.3, nsz, 0.45, 0.6, 0.45); B.box('dark', nsx, b + 0.62, nsz, 0.14, 0.04, 0.14); B.box('dark', nsx, b + 0.78, nsz, 0.04, 0.3, 0.04); B.box('paper', nsx, b + 0.98, nsz, 0.26, 0.16, 0.26);
  addCollider(f, nsx - 0.23, nsz - 0.23, x1, nsz + 0.23);
  // TV 장 + 브라운관 (맞은편 벽, 침대를 바라봄)
  const tvx = x0 + 0.35, tvz = bz;
  B.box('deskTop', tvx, b + 0.3, tvz, 0.6, 0.6, 1.2); B.box('tv', tvx, b + 0.85, tvz, 0.5, 0.5, 0.55);
  addCollider(f, x0, tvz - 0.6, x0 + 0.65, tvz + 0.6);
  if (o.tv) { const scr = plane(scene, mats.tvStatic, 0.42, 0.34, tvx + 0.26, b + 0.86, tvz, Math.PI / 2); scr.visible = false; scr.userData.gone = true; (props.tvs || (props.tvs = [])).push({ mesh: scr, f, x: tvx, z: tvz, room: r }); }
  // 옷장 (숨는 곳)
  cabinetHide(B, scene, mats, f, x0 + 0.3, fz(d - 2.0), Math.PI / 2, r);
  // 창가 탁자 + 의자
  const tx = Math.min(x1 - 1.4, bx1 + 1.4), tz = fz(1.15);
  B.box('deskTop', tx, b + 0.6, tz, 0.7, 0.04, 0.7); B.box('legs', tx, b + 0.3, tz, 0.05, 0.6, 0.05); B.box('legs', tx, b + 0.01, tz, 0.4, 0.02, 0.4);
  addCollider(f, tx - 0.35, tz - 0.35, tx + 0.35, tz + 0.35);
  if (rnd() < 0.55) chairAt(B, f, tx + 0.7, tz, side === 'S' ? 0 : Math.PI);
  else B.box('chair', tx + 0.8, b + 0.2, fz(1.9), 0.42, 0.4, 0.42, 0.5 + rnd());   // 쓰러진 의자
  const L = { bxc, bz, bw, nsx, nsz, tx, tz, tvx, tvz };
  // 욕실
  const bcx = x0 + 1.25;
  B.box('porcelain', x0 + 0.35, b + 0.2, fz(side === 'S' ? 2.3 : 2.3), 0.4, 0.4, 0.5);   // 변기
  B.box('sink', x0 + 2.1, b + 0.8, fz(2.4), 0.5, 0.12, 0.4);
  plane(scene, mats.mirror, 0.6, 0.7, x0 + 2.1, b + 1.6, fz(2.95), side === 'S' ? Math.PI : 0);
  if (o.tub) {
    B.box('porcelain', bcx, b + 0.28, fz(0.45), 2.3, 0.56, 0.8); B.box('dark', bcx, b + 0.5, fz(0.45), 2.1, 0.02, 0.6);
    addCollider(f, x0, Math.min(fz(0), fz(0.9)), x0 + 2.5, Math.max(fz(0), fz(0.9)));
    (props.tubs || (props.tubs = [])).push({ f, x: bcx, z: fz(0.45), room: r });
  }
  // 낙서 (흉가 체험 온 사람들)
  if (o.graffiti) {
    const lines = [['살려줘', '여기 있지 마'], ['다녀감 2023', '504호 가지마'], ['엄마 어디 있어?'], ['GET OUT', '사장 미친놈']][(f + Math.round(x0)) % 4];
    const tex = textTexture(84, 40, null, (g) => { g.fillStyle = 'rgba(150,20,20,0.85)'; g.font = 'bold 11px Galmuri11, monospace'; lines.forEach((l, i) => g.fillText(l, 2, 14 + i * 14)); });
    plane(scene, new THREE.MeshLambertMaterial({ map: tex, transparent: true }), 2.1, 1.0, x1 - 0.03, b + 1.7, fz(d - 3.5), -Math.PI / 2);
  }
  // 커튼, 쓰레기
  plane(scene, mats.curtain, 1.2, 1.6, (bx1 + x1) / 2 + 1, b + 1.9, fz(0.08), side === 'S' ? 0 : Math.PI);
  for (let k = 0; k < (o.messy ? 4 : 1); k++) B.box(rnd() < 0.5 ? 'paper' : 'box', x0 + 3 + rnd() * (x1 - x0 - 5.5), b + 0.035 + k * 0.006, fz(6.9 + rnd() * 1.6), 0.25 + rnd() * 0.3, 0.05, 0.2 + rnd() * 0.3, rnd() * 3);
  if (rnd() < 0.6) battery(scene, mats, f, nsx - 0.08, 0.66, nsz + 0.1, rnd() < 0.5);
  // 방 구석 거미줄
  web(scene, mats, f, x1 - 0.05, b + 2.95, fz(d - 0.05), side === 'S' ? -Math.PI * 0.75 : -Math.PI * 0.25, false);
  if (rnd() < 0.35) webDoor(scene, mats, f, x1 - 1.1, b + 1.1, side === 'S' ? 21.1 : 25.9);
  // 특별한 방
  if (o.homeless) homelessCamp(B, scene, mats, f, r, L, fz);
  if (o.the504) room504(B, scene, mats, T, f, r, fz, L);
  return r;
}
function cabinetHide(B, scene, mats, f, x, z, face, room) {
  const b = f * FH, w = 1.0, dpt = 0.6, h = 2.0;
  B.box('deskTop', x, b + h / 2, z, w, h, dpt, face, 'fit', 2 + 4 + 8 + 16);
  const fx = x + Math.sin(face) * (dpt / 2 + 0.005), fz = z + Math.cos(face) * (dpt / 2 + 0.005);
  B.box('motelDoor', fx, b + h / 2, fz, w, h, 0.01, face, 'fit', 1);
  const hw = Math.abs(Math.cos(face)) > 0.5 ? [w / 2, dpt / 2] : [dpt / 2, w / 2];
  addCollider(f, x - hw[0], z - hw[1], x + hw[0], z + hw[1]);
  const o = add('hide', fx, b + 1.2, fz, '옷장', { x, z, face, f, room, out: { x: x + Math.sin(face) * 0.9, z: z + Math.cos(face) * 0.9 } });
  hides.push(o);
}
function battery(scene, mats, f, x, y, z, big) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), mats.battery); m.rotation.z = Math.PI / 2; g.add(m);
  const m2 = m.clone(); m2.position.z = 0.07; g.add(m2);
  g.position.set(x, f * FH + y, z); scene.add(g);
  add('battery', x, f * FH + y, z, '건전지', { mesh: g });
}
function web(scene, mats, f, x, y, z, rotY, door) {
  const m = plane(scene, mats.web, 0.9, 0.9, x, y - 0.4, z, rotY);
  webs.push({ mesh: m, pos: m.position, f, door });
}
function webDoor(scene, mats, f, x, y, z) {
  // 문 안쪽을 가로지르는 거미줄 (지나가면 얼굴에 붙음)
  const m = plane(scene, mats.webDoor, 1.0, 1.5, x, y + 0.35, z, 0);
  webs.push({ mesh: m, pos: m.position, f, door: true });
}
function linenRoom(B, scene, mats, T, r, calendar) {
  const f = r.f, b = f * FH;
  for (let k = 0; k < 3; k++) { B.box('metal', r.x0 + 0.35, b + 1.0, r.z0 + 1.5 + k * 2.2, 0.6, 2.0, 1.8); addCollider(f, r.x0, r.z0 + 0.6 + k * 2.2, r.x0 + 0.7, r.z0 + 2.4 + k * 2.2); for (let s = 0; s < 4; s++) B.box('sheet', r.x0 + 0.35, b + 0.3 + s * 0.45, r.z0 + 1.5 + k * 2.2, 0.5, 0.15, 1.6); }
  B.box('box', r.x1 - 1, b + 0.3, r.z1 - 1.2, 0.8, 0.6, 0.8); addCollider(f, r.x1 - 1.4, r.z1 - 1.6, r.x1 - 0.6, r.z1 - 0.8);
  cabinetHide(B, scene, mats, f, r.x1 - 0.35, r.z0 + 2.5, -Math.PI / 2, r);
  battery(scene, mats, f, r.x1 - 1, 0.65, r.z1 - 1.2);
  if (calendar) {
    const tex = textTexture(48, 56, '#d8d0bc', (g) => {
      g.fillStyle = '#8a1a1a'; g.fillRect(0, 0, 48, 10); g.fillStyle = '#fff'; g.font = '8px monospace'; g.fillText('2009 12', 10, 8);
      g.fillStyle = '#333'; for (let d = 1; d <= 31; d++) { const c = (d + 1) % 7, rr = Math.floor((d + 1) / 7); g.fillText(String(d), 2 + c * 6.5, 18 + rr * 8); }
      g.strokeStyle = '#c01010'; g.beginPath(); g.arc(2 + (25 % 7) * 6.5 + 4, 18 + Math.floor(25 / 7) * 8 - 3, 5, 0, 7); g.stroke();
    });
    plane(scene, new THREE.MeshLambertMaterial({ map: tex }), 0.5, 0.6, r.x0 + 3, b + 1.6, r.z1 - 0.03, Math.PI);
    // 청소 이씨의 린넨 장부 (집게판째로 벽에 걸려 있음)
    const led = textTexture(56, 72, '#cdc6b0', (g) => { g.fillStyle = '#5a4128'; g.fillRect(0, 0, 56, 3); g.fillStyle = '#8b8f90'; g.fillRect(18, 0, 20, 6); g.fillStyle = '#3a342c'; g.font = '8px Galmuri11, monospace'; g.fillText('린넨 장부', 9, 17); g.fillStyle = 'rgba(40,36,30,.55)'; for (let k = 0; k < 6; k++) g.fillRect(5, 24 + k * 8, 46, 1); for (const x of [5, 17, 28, 39, 50]) g.fillRect(x, 24, 1, 41); g.fillStyle = '#2a3a6a'; for (let k = 0; k < 4; k++) for (const x of [21, 32, 43]) g.fillRect(x, 35 + k * 8, 3, 3); });
    plane(scene, new THREE.MeshLambertMaterial({ map: led }), 0.36, 0.46, r.x0 + 2.1, b + 1.5, r.z1 - 0.03, Math.PI);
    note(r.x0 + 2.1, b + 1.45, r.z1 - 0.25, '린넨 장부', '', { linen: true });
    note(r.x0 + 3, b + 1.5, r.z1 - 0.25, '달력', '2009년 12월 달력. 24일에 빨간 동그라미.\n\n<b>"하은이 생일 ♥"</b>\n\n그 옆에 청소 이씨 글씨:\n"사장님이 애 생일을 자꾸 물어본다. 언제 나가냐고도. 기분 나빠"', { calendar: true });
  }
}
function homelessCamp(B, scene, mats, f, r, L, fz) {
  const b = f * FH;
  // 바닥 침낭 + 박스 + 소주병 + 랜턴 (침대 대신 바닥에서 잠)
  B.box('green', r.x0 + 3.0, b + 0.08, fz(7.4), 0.8, 0.16, 1.9);
  B.box('box', r.x0 + 4.6, b + 0.2, fz(8.3), 0.6, 0.4, 0.5);
  for (let k = 0; k < 4; k++) B.box('green', r.x0 + 4.1 + k * 0.12, b + 0.12, fz(9.1), 0.06, 0.24, 0.06);
  const lantern = new THREE.PointLight(0xffa050, 1.6, 6, 1.5); lantern.position.set(r.x0 + 4.4, b + 0.35, fz(7.6)); scene.add(lantern);
  const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 6), mats.candle); lm.position.copy(lantern.position); scene.add(lm);
  B.box('metal', r.x0 + 3.9, b + 0.08, fz(8.6), 0.3, 0.16, 0.3); B.box('dark', r.x0 + 3.9, b + 0.22, fz(8.6), 0.22, 0.12, 0.22);
  B.box('paper', r.x0 + 4.6, b + 0.41, fz(8.3), 0.2, 0.02, 0.28);
  add('memo', r.x0 + 4.6, b + 0.5, fz(8.3), '낡은 수첩', {});
  props.homeless = { f, room: r, bed: { x: r.x0 + 3.0, z: fz(7.4) }, lantern, lanternMesh: lm, door: r.door };
}
function room504(B, scene, mats, T, f, r, fz, L) {
  const bxc = L.bxc;
  const b = f * FH;
  // 아이 침대 + 크레용 그림 + 엄마 메모
  B.box('red', r.x1 - 2.2, b + 0.2, fz(7.5), 1.0, 0.4, 1.7); B.box('sheet', r.x1 - 2.2, b + 0.43, fz(7.5), 0.95, 0.05, 1.65);
  addCollider(f, r.x1 - 2.7, Math.min(fz(6.65), fz(8.35)), r.x1 - 1.7, Math.max(fz(6.65), fz(8.35)));
  add('girlbed', r.x1 - 2.2, b + 0.6, fz(7.5), '아이 침대', {});
  const draw = textTexture(64, 48, '#e8e0cc', (g) => {
    g.fillStyle = '#d02020'; g.fillRect(8, 22, 10, 16); g.beginPath(); g.arc(13, 16, 5, 0, 7); g.fill();
    g.fillStyle = '#e0b020'; g.fillRect(28, 28, 7, 10); g.beginPath(); g.arc(31, 24, 4, 0, 7); g.fill();
    g.fillStyle = '#202020'; g.fillRect(46, 8, 12, 32); g.beginPath(); g.arc(52, 6, 6, 0, 7); g.fill();
    g.fillStyle = '#303030'; g.font = '7px monospace'; g.fillText('엄마 나 아저씨', 2, 46);
  });
  plane(scene, new THREE.MeshLambertMaterial({ map: draw }), 0.8, 0.6, r.x1 - 0.03, b + 1.4, fz(7.5), -Math.PI / 2);
  note(r.x1 - 0.25, b + 1.4, fz(7.5), '크레용 그림', '아이가 그린 그림. 빨간 옷의 엄마, 노란 옷의 여자아이.\n그리고 둘 뒤에 까맣게 칠한 키 큰 사람.\n\n삐뚤빼뚤한 글씨:\n<b>"엄마 나 아저씨 무서워"</b>');
  note(L.nsx, b + 0.75, L.nsz, '엄마의 메모', '<b>2009. 12. 23.</b>\n\n사장이 또 밤에 문을 두드렸다. 하은이 생일 선물을 사왔다며.\n왜 우리 방 열쇠를 사장이 갖고 있는 걸까.\n내일 하은이 생일 케이크만 먹고 여길 나가자.\n\n<b>제발 내일까지만.</b>');
  // 아이 침대 옆 작은 탁자 위의 케이크 (썩은)
  const cx = r.x1 - 3.5, cz = fz(7.5);
  B.box('deskTop', cx, b + 0.5, cz, 0.6, 0.04, 0.6); B.box('legs', cx, b + 0.25, cz, 0.05, 0.5, 0.05); addCollider(f, cx - 0.3, cz - 0.3, cx + 0.3, cz + 0.3);
  B.box('white', cx, b + 0.595, cz, 0.3, 0.15, 0.3);
  const cg = new THREE.Group(); cg.position.set(cx, b + 0.67, cz); scene.add(cg); cg.visible = false; cg.userData.gone = true;
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 4), mats.paper); c.position.set(Math.cos(a) * 0.1, 0.035, Math.sin(a) * 0.1); cg.add(c); const fl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.025, 0.012), mats.candle); fl.position.set(Math.cos(a) * 0.1, 0.085, Math.sin(a) * 0.1); cg.add(fl); }
  const cl = new THREE.PointLight(0xffa850, 0, 5, 1.6); cl.position.set(cx, b + 1.0, cz); scene.add(cl);
  props.cake = { group: cg, light: cl };
  add('cake', cx, b + 0.75, cz, '생일 케이크', {});
  // 연기감지기처럼 생긴 몰래카메라 (VIP 대기실과 연결)
  B.box('white', (r.x0 + r.x1) / 2, b + 2.97, fz(6), 0.2, 0.05, 0.2);
  props.spycam = { x: (r.x0 + r.x1) / 2, y: b + 2.9, z: fz(6) };
  const sc = add('spycam', (r.x0 + r.x1) / 2, b + 2.7, fz(6), '천장의 감지기', {}); sc.active = false;
  props.girlSpot = { f, x: r.x1 - 2.2, z: fz(7.5), keyAt: { x: r.x1 - 2.2, y: b + 0.55, z: fz(7.2) } };
}

/* ---------- 1층 ---------- */
function lobbyProps(B, scene, mats, T, r) {
  const b = GF * FH;
  // 프런트 카운터 (동쪽 벽 앞)
  B.box('deskTop', 42.8, b + 0.55, 16.5, 1.2, 1.1, 7); addCollider(GF, 42.2, 13, 43.4, 20);
  B.box('dark', 42.5, b + 1.13, 17.5, 0.2, 0.06, 0.2);                   // 벨
  B.box('red', 42.6, b + 1.16, 19, 0.25, 0.1, 0.18);                      // 전화기
  props.bell = { x: 42.5, y: b + 1.15, z: 17.5 }; props.phone = { x: 42.6, y: b + 1.2, z: 19 };
  add('phone', 42.4, b + 1.2, 19, '전화기', {}).active = false;
  // 열쇠 보관함 (카운터 뒤 벽)
  B.box('deskTop', 43.9, b + 1.6, 16.5, 0.15, 0.9, 1.6);
  const kb = textTexture(48, 28, '#3a2a1a', (g) => { g.fillStyle = '#c8a040'; for (let i = 0; i < 12; i++) { const x = 4 + (i % 6) * 7, y = 4 + Math.floor(i / 6) * 12; g.fillRect(x, y, 2, 2); if (i !== 11) g.fillRect(x, y + 2, 1, 5); } g.fillStyle = '#e8e0c8'; g.font = '5px monospace'; g.fillText('504', 39, 26); });
  plane(scene, new THREE.MeshLambertMaterial({ map: kb }), 1.5, 0.85, 43.79, b + 1.6, 16.5, -Math.PI / 2);
  add('keybox', 43.2, b + 1.5, 16.5, '열쇠 보관함', {});
  // 소파, 화분, 자판기
  for (const z of [14, 17]) { B.box('sofa', 32, b + 0.25, z, 0.8, 0.5, 2.0); B.box('sofa', 31.7, b + 0.6, z, 0.25, 0.6, 2.0); addCollider(GF, 31.5, z - 1, 32.4, z + 1); }
  B.box('dark', 35, b + 0.2, 15.5, 1.0, 0.4, 0.6);
  B.box('box', 33.2, b + 0.3, 20.6, 0.5, 0.6, 0.5); B.box('green', 33.2, b + 0.8, 20.6, 0.15, 0.5, 0.15);
  B.box('metal', 40.6, b + 0.95, 20.9, 1.0, 1.9, 0.7); addCollider(GF, 40.1, 20.5, 41.1, 21.3);
  const vm = plane(scene, new THREE.MeshBasicMaterial({ color: 0x223040 }), 0.8, 1.2, 40.6, b + 1.2, 20.53, Math.PI); props.vending = vm;
  note(34.6, b + 0.5, 15.5, '방명록', '<b>흉가 체험 방명록</b> (누군가 두고 간 노트)\n\n- 2019  대학 동기 넷 다녀감. 5층은 못 올라감\n- 2021  지하에서 망치 소리 들림 ㅈㄴ 리얼\n- 2023  들어올 땐 열려 있던 정문이 나갈 땐 잠겨 있음. 담은 철조망이라 못 넘는다. <b>HOLE</b> 철망 밑에 개구멍 있음. 거기로 나감\n- 2023  위에 분 감사합니다 덕분에 살았어요\n- 2024  다른 구멍들은 다 철사로 막혀 있음 속지 마셈');
  // 촛불 (먼저 온 사람들이 켜둔)
  for (const [x, z] of [[34.6, 15.2], [38, 20.5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 5), mats.candle); c.position.set(x, b + (z > 20 ? 0.06 : 0.46), z); scene.add(c); }
  const cl = new THREE.PointLight(0xff9a40, 1.2, 5, 1.6); cl.position.set(35, b + 0.8, 16); scene.add(cl); props.candleLight = cl;
  start = { x: 38, y: GF * FH, z: 6, yaw: Math.PI };
}
function officeProps(B, scene, mats, T, r) {
  const b = GF * FH;
  B.box('deskTop', 47.5, b + 0.38, 13.5, 2.4, 0.76, 1); addCollider(GF, 46.3, 13, 48.7, 14);
  for (let k = 0; k < 3; k++) { B.box('tv', 46.8 + k * 0.7, b + 1.0, 13.2, 0.5, 0.42, 0.4); }
  const st = plane(scene, mats.tvStatic, 0.42, 0.3, 46.8, b + 1.02, 13.42, 0); props.cctv = st;
  note(48, b + 0.8, 13.6, '투숙객 명부', '<b>해오름 모텔 투숙객 명부: 2009년</b>\n\n11/03  504호  윤미경 (+ 딸 1)  장기 투숙\n12/01  302호  김○○  1박\n12/23  504호 : 열쇠 사장님 보관 \n12/24  <b>(이후 기록 없음)</b>\n\n명부 마지막 장에 굵은 글씨: "영업 정지"');
  chairAt(B, GF, 47.5, 14.4);
  B.box('metal', 50.1, b + 1, 18, 0.6, 2, 2); addCollider(GF, 49.8, 17, 50.5, 19);
  battery(scene, mats, GF, 47, 0.82, 13.6);
}
function chairAt(B, f, x, z, rot = 0) {
  const b = f * FH, c = Math.cos(rot), s = Math.sin(rot), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  B.box('chair', x, b + 0.44, z, 0.42, 0.04, 0.42, rot); const [bx, bz] = P(0, 0.2); B.box('chair', bx, b + 0.7, bz, 0.42, 0.5, 0.04, rot);
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [lx, lz] = P(dx, dz); B.box('legs', lx, b + 0.22, lz, 0.03, 0.44, 0.03); }
}
function bossProps(B, scene, mats, T, r) {
  const b = GF * FH;
  // 키패드 + 쪽지 (복도 쪽)
  const kp = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({ map: T.keypad })); kp.position.set(53.4, b + 1.3, 22.02); kp.rotation.y = 0; scene.add(kp);
  plane(scene, new THREE.MeshLambertMaterial({ color: 0xd8c050, emissive: 0x201a00 }), 0.24, 0.3, 51.55, b + 1.45, 22.015, 0);
  note(51.55, b + 1.45, 22.2, '문에 붙은 쪽지', '식당 김씨, 청소 이씨 보시오.\n\n사장실 번호를 <b>문틀에 적지 말 것.</b>\n이번 주 번호는 두 사람한테 말로 전했음. 또 적혀 있으면 둘 다 그만두시오.\n\n- 사장');
  B.box('chair', 56.75, b + 0.25, 13.1, 1.4, 0.5, 2.0); B.box('sheet', 56.75, b + 0.53, 13.1, 1.35, 0.06, 1.95); B.box('chair', 56.75, b + 0.8, 12.05, 1.44, 1.0, 0.08); addCollider(GF, 56.05, 11.5, 57.5, 14.1);
  B.box('deskTop', 52.5, b + 0.38, 17, 1.6, 0.76, 0.8); addCollider(GF, 51.7, 16.6, 53.3, 17.4);
  chairAt(B, GF, 52.5, 17.9);
  // 벽 가득 붙은 아이 사진
  const ph = textTexture(96, 48, '#2a2420', (g) => { for (let i = 0; i < 18; i++) { const x = 4 + (i % 6) * 15, y = 3 + Math.floor(i / 6) * 15; g.fillStyle = '#c8c0b0'; g.fillRect(x, y, 12, 13); g.fillStyle = '#e0b020'; g.fillRect(x + 4, y + 7, 5, 5); g.fillStyle = '#d0b090'; g.beginPath(); g.arc(x + 6, y + 5, 2.5, 0, 7); g.fill(); if (i % 4 === 1) { g.strokeStyle = '#c01010'; g.beginPath(); g.arc(x + 6, y + 6, 6, 0, 7); g.stroke(); } } });
  plane(scene, new THREE.MeshLambertMaterial({ map: ph }), 3.0, 1.5, 51.03, b + 1.7, 15, Math.PI / 2);
  note(51.3, b + 1.6, 15, '벽의 사진들', '벽을 가득 메운 사진. 전부 같은 여자아이다.\n복도에서, 창문 너머로, 몰래 찍은 사진들.\n몇 장에는 빨간 동그라미가 쳐져 있다.');
  note(52.3, b + 0.82, 17, '사장의 일기', '<b>2009. 12. 24.</b>\n\n그 여자가 떠난다고 했다. 하은이를 데리고.\n안 된다. 그 애는 여기 있어야 한다.\n\n...\n\n<b>2009. 12. 25.</b>\n둘 다 지하에 데려다 놓았다. 이제 아무 데도 못 간다.\n504호는 그대로 둔다. 열쇠는 내가 가진다.\n망치 소리가 멈추지 않는다. 내 머릿속에서.\n\n<b>2010. 1. 8.</b>\n강 경위가 또 왔다. 504호 건은 "야반도주"로 끝냈단다. 봉투를 하나 더 줬다.\n504호 열쇠는 <b>VIP실 금고</b>에 넣고 번호를 바꿨다. <b>그 여자가 처음 온 날</b>로.\n명부를 펼칠 때마다 제일 먼저 눈에 들어오는 날이다.');
  const key = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 8), mats.key); key.add(ring);
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.01), mats.red); tag.position.set(0.07, -0.02, 0); key.add(tag);
  key.position.set(52.9, b + 0.78, 16.9); key.rotation.x = -Math.PI / 2; scene.add(key);
  add('vipkey', 52.9, b + 0.85, 16.9, 'VIP실 열쇠', { mesh: key });
}
function kitchenProps(B, scene, mats, r) {
  const b = GF * FH;
  for (const [x, z] of [[37.5, 28.5], [40.5, 28.5], [37.5, 31.5], [40.5, 31.5]]) { B.box('deskTop', x, b + 0.38, z, 1.2, 0.76, 1.2); addCollider(GF, x - 0.6, z - 0.6, x + 0.6, z + 0.6); }
  B.box('metal', 44.4, b + 0.45, 30, 1.0, 0.9, 8.5); addCollider(GF, 43.9, 25.8, 45, 34.3);
  B.box('white', 44.39, b + 1.0, 33.6, 1.04, 2.0, 1.0);
  B.box('dark', 35.6, b + 1.5, 34.4, 1.0, 0.6, 0.15);
  props.kitchen = r;
}
/* ---------- 지하 ---------- */
function basementProps(B, scene, mats, T, R) {
  // 주차장: 기둥 + 버려진 차
  const b1 = (GF - 1) * FH, b2 = 0;
  for (let x = 22; x < 56; x += 6) for (const z of [14, 19]) { B.box('concrete', x, b1 + 1.55, z, 0.6, 3.1, 0.6); addCollider(GF - 1, x - 0.3, z - 0.3, x + 0.3, z + 0.3); }
  for (const [x, z, a] of [[26, 16.5, 0.1], [44, 16.8, -0.15]]) {
    B.box('car', x, b1 + 0.55, z, 4.2, 0.7, 1.8, a); B.box('car', x - 0.2, b1 + 1.15, z, 2.2, 0.55, 1.6, a);
    for (const [dx, dz] of [[-1.4, -0.85], [1.4, -0.85], [-1.4, 0.85], [1.4, 0.85]]) B.box('tire', x + dx, b1 + 0.3, z + dz, 0.6, 0.6, 0.2, a);
    addCollider(GF - 1, x - 2.1, z - 1, x + 2.1, z + 1);
  }
  props.car = { x: 44, y: b1 + 0.8, z: 16.8 };
  ratRuns.push({ f: GF - 1, a: { x: 20, z: 21 }, b: { x: 34, z: 12 } }, { f: GF - 1, a: { x: 52, z: 12.5 }, b: { x: 40, z: 21 } });
  // 기계실: 볼트커터
  B.box('metal', 12.2, b1 + 0.45, 14, 1.2, 0.9, 2.5); addCollider(GF - 1, 11.5, 12.7, 12.9, 15.3);
  const bc = new THREE.Group(); const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.04), mats.red); h1.position.x = -0.2; bc.add(h1);
  const h2 = h1.clone(); h2.position.set(-0.2, 0, 0.08); bc.add(h2); const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.12), mats.metal); jaw.position.x = 0.18; bc.add(jaw);
  bc.position.set(12.3, b1 + 0.93, 14.2); bc.rotation.y = 0.5; scene.add(bc);
  add('boltcutter', 12.4, b1 + 1.0, 14.2, '볼트커터', { mesh: bc });
  cabinetHide(B, scene, mats, GF - 1, 17.1, 17, -Math.PI / 2, R.mech);
  // 세탁실: 세탁기 줄
  for (let x = 23.5; x < 33; x += 1.4) { B.box('white', x, b1 + 0.45, 33.9, 1.0, 0.9, 0.9); B.box('dark', x, b1 + 0.55, 33.44, 0.5, 0.5, 0.02); }
  addCollider(GF - 1, 22.8, 33.4, 33.4, 34.5);
  props.washer = { x: 27.7, y: b1 + 0.5, z: 33.6 };
  cabinetHide(B, scene, mats, GF - 1, 33.6, 27, -Math.PI / 2, R.laundry);
  // 창고, 쓰레기장
  for (let k = 0; k < 10; k++) { const x = 36 + rnd() * 7, z = 27 + rnd() * 6.5, s = 0.5 + rnd() * 0.5; B.box('box', x, b1 + s / 2, z, s, s, s, rnd()); addCollider(GF - 1, x - s / 2, z - s / 2, x + s / 2, z + s / 2); }
  for (let k = 0; k < 6; k++) { const x = 48 + rnd() * 8, z = 27 + rnd() * 6, s = 0.7 + rnd() * 0.4; B.box('green', x, b1 + s / 2, z, s, s, s * 0.8, rnd()); addCollider(GF - 1, x - s / 2, z - s / 2, x + s / 2, z + s / 2); }
  battery(scene, mats, GF - 1, 40, 0.06, 33);
  note(57.2, b1 + 1.4, 24.8, '벽의 낙서', '지하 복도 벽에 스프레이로:\n\n<b>"밑에 내려가지 마. 망치 든 사람 있음"</b>');
  // 지하 2층: 보일러, 물탱크, 비밀방
  for (const x of [22, 27, 32]) { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.6, 10), mats.rust); cyl.position.set(x, b2 + 1.3, 16.5); cyl.castShadow = cyl.receiveShadow = true; scene.add(cyl); addCollider(0, x - 1, 15.5, x + 1, 17.5); }
  for (let x = 19; x < 39; x += 0.8) B.box('rust', x, b2 + 2.7, 12.2, 0.8, 0.15, 0.15);
  for (const x of [44, 50, 55]) { B.box('rust', x, b2 + 1.4, 16.5, 3.5, 2.8, 4); addCollider(0, x - 1.75, 14.5, x + 1.75, 18.5); }
  ratRuns.push({ f: 0, a: { x: 13, z: 23.5 }, b: { x: 30, z: 23.5 } }, { f: 0, a: { x: 60, z: 24.5 }, b: { x: 46, z: 22.5 } });
  // 비밀방: 묶인 친구 의자, 곰인형, 벽의 망치 자국
  const sx = 39, sz = 31;
  chairAt(B, 0, sx, sz);
  for (let k = 0; k < 6; k++) B.box('rust', sx - 0.3 + k * 0.12, b2 + 0.35 + (k % 2) * 0.2, sz, 0.02, 0.4, 0.6);
  props.friendTied = { x: sx, y: b2, z: sz - 0.05 };
  B.box('deskTop', 42.8, b2 + 1.1, 33.9, 2, 0.06, 0.6);
  const bear = new THREE.Group(); const bm = new THREE.MeshLambertMaterial({ color: 0x7a5434 });
  const bb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.16), bm); bear.add(bb); const bh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.15, 0.14), bm); bh.position.y = 0.2; bear.add(bh);
  bear.position.set(42.5, b2 + 1.28, 33.8); scene.add(bear);
  add('bear', 42.5, b2 + 1.3, 33.6, '곰인형', { mesh: bear });
  const hm = textTexture(64, 64, null, (g) => { g.fillStyle = 'rgba(30,10,8,0.9)'; for (let i = 0; i < 26; i++) { const x = 8 + Math.random() * 48, y = 8 + Math.random() * 48; g.beginPath(); g.arc(x, y, 2 + Math.random() * 2, 0, 7); g.fill(); } g.fillStyle = 'rgba(90,0,0,0.7)'; g.font = 'bold 9px Galmuri11, monospace'; g.fillText('하은아', 14, 60); });
  plane(scene, new THREE.MeshLambertMaterial({ map: hm, transparent: true }), 2.2, 2.2, 34.03, b2 + 1.5, 30, Math.PI / 2);
  note(34.3, b2 + 1.4, 30, '벽', '시멘트 벽에 망치로 내리친 자국이 수십 개.\n그 사이로 새로 바른 듯한 시멘트 자국이 있다.\n\n벽 아래에 손톱으로 긁은 글씨:\n<b>"하은아 엄마 여기 있어"</b>');
  cabinetHide(B, scene, mats, 0, 33.1, 29, -Math.PI / 2, R.pump);
  cabinetHide(B, scene, mats, 0, 57.1, 19.5, -Math.PI / 2, R.tank);
  battery(scene, mats, 0, 16, 0.06, 14);
}
/* ---------- 5층 라운지 ---------- */
function loungeProps(B, scene, mats, T, r, vip) {
  const b = (GF + 4) * FH;
  for (const [x, z] of [[33, 28], [33, 32], [38, 32]]) { B.box('sofa', x, b + 0.25, z, 2.2, 0.5, 0.9); addCollider(GF + 4, x - 1.1, z - 0.45, x + 1.1, z + 0.45); }
  B.box('tv', 43.8, b + 0.9, 30, 0.8, 1.2, 1.2); addCollider(GF + 4, 43.3, 29.3, 44.6, 30.7);
  const ks = plane(scene, new THREE.MeshBasicMaterial({ color: 0x1830a0 }), 1.0, 0.7, 43.38, b + 1.05, 30, -Math.PI / 2); ks.visible = false; ks.userData.gone = true;
  props.karaoke = { mesh: ks, x: 43.4, y: b + 1, z: 30 };
  { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.09, 8), new THREE.MeshLambertMaterial({ color: 0xb4ac9a })); cup.position.set(43.6, b + 1.545, 29.65); scene.add(cup); const co = new THREE.Mesh(new THREE.CircleGeometry(0.034, 8), new THREE.MeshLambertMaterial({ color: 0x3a2416 })); co.rotation.x = -Math.PI / 2; co.position.set(43.6, b + 1.592, 29.65); scene.add(co); }
  cabinetHide(B, scene, mats, GF + 4, 56.9, 30, -Math.PI / 2, vip);
  battery(scene, mats, GF + 4, 50, 0.06, 28);
}
/* ---------- 복도 ---------- */
function corridorProps(B, scene, mats, T) {
  for (let f = 0; f < NF; f++) {
    const b = f * FH;
    // 천장 모서리 거미줄
    for (let x = 16; x < 62; x += 7.5) { web(scene, mats, f, x, b + 2.95, 22.05, Math.PI * 0.25 + (x % 2 ? 0 : 0.2), false); web(scene, mats, f, x + 3.5, b + 2.95, 24.95, -Math.PI * 0.75, false); }
    // 쓰레기, 부서진 의자, 룸서비스 카트
    for (let k = 0; k < 6; k++) { const x = 14 + rnd() * 48; B.box(rnd() < 0.5 ? 'paper' : 'box', x, b + 0.04 + k * 0.007, 22.5 + rnd() * 2, 0.3, 0.06, 0.3, rnd() * 3); }
    if (f >= GF + 1) { const cx = 20 + rnd() * 30; B.box('metal', cx, b + 0.45, 22.5, 1.0, 0.9, 0.6, 0.1); addCollider(f, cx - 0.5, 22.2, cx + 0.5, 22.8, false); }
    if (f >= GF) ratRuns.push({ f, a: { x: 14 + rnd() * 10, z: 22.3 }, b: { x: 50 + rnd() * 10, z: 24.7 } });
    // 떨어진 천장 등
    if (f >= GF) { const lx = 25 + rnd() * 25; B.box('dark', lx, b + 2.2, 23.5, 0.15, 0.04, 1.2, 0.6); }
  }
  // 1층 식당 앞 → 엘리베이터까지 끌린 핏자국
  const pts = [[36.7, 25.2], [34, 24.2], [28, 23.7], [23, 23.6], [20, 24.6]];
  props.dragMarks = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / 0.6);
    for (let i = 0; i < n; i++) { const t = i / n, m = plane(scene, mats.blood, 0.25 + rnd() * 0.2, 0.5, ax + (bx - ax) * t, GF * FH + 0.02 + (i % 3) * 0.002, az + (bz - az) * t, Math.atan2(bx - ax, bz - az), -Math.PI / 2); m.visible = false; m.userData.gone = true; props.dragMarks.push(m); }
  }
}
/* ---------- 마당 ---------- */
function yardProps(B, scene, mats, T) {
  const b = GF * FH;
  // 바깥 땅 (철조망 밖 길까지)
  const gt = T.grass.clone(); gt.repeat.set(30, 30); gt.needsUpdate = true;
  const out = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ map: gt, color: 0x8a8070, emissive: 0x141820, emissiveMap: gt }));
  out.rotation.x = -Math.PI / 2; out.position.set(38, b - 0.12, 23); scene.add(out);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 6), new THREE.MeshLambertMaterial({ color: 0x2a2a2c, emissive: 0x0a0a0e }));
  road.rotation.x = -Math.PI / 2; road.position.set(38, b - 0.06, -9); scene.add(road);
  // 정문 (철창 미닫이)
  const gate = new THREE.Group(); gate.position.set(38, b, 1.25); scene.add(gate);
  const gm = new THREE.MeshLambertMaterial({ map: T.fence, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, emissive: new THREE.Color(0.25, 0.27, 0.35), emissiveMap: T.fence });
  const pL = new THREE.Group(), pR = new THREE.Group(); pL.position.x = -3; pR.position.x = 3; gate.add(pL, pR);
  const panel = (p, dir) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.2), gm); m.position.set(dir * 1.5, 1.6, 0); p.add(m); const bar = new THREE.Mesh(new THREE.BoxGeometry(3, 0.08, 0.08), mats.rust); bar.position.set(dir * 1.5, 1.1, 0); p.add(bar); };
  panel(pL, 1); panel(pR, -1);
  props.gate = { group: gate, left: pL, right: pR };
  for (const x of [34.8, 41.2]) B.box('rust', x, b + 1.7, 1.25, 0.25, 3.4, 0.25);
  add('gate', 38, b + 1.2, 1.9, '정문', {});
  // 간판 기둥 + 네온 간판
  B.box('rust', 30, b + 4, -3, 0.25, 8, 0.25);
  const sign = textTexture(96, 32, '#1a0606', (g) => { g.fillStyle = '#e02020'; g.font = 'bold 15px Galmuri11, monospace'; g.fillText('해 름 모텔', 6, 22); g.fillStyle = 'rgba(120,20,20,0.5)'; g.fillText('  오', 6, 22); });
  const sm = new THREE.MeshBasicMaterial({ map: sign }); const sp = plane(scene, sm, 4, 1.3, 30, b + 8.5, -3.1, 0); props.neon = sm;
  const sp2 = plane(scene, sm, 4, 1.3, 30, b + 8.5, -2.9, Math.PI);
  // 건물 정면 간판
  const fsign = textTexture(128, 20, '#2a1a10', (g) => { g.fillStyle = '#c8a060'; g.font = 'bold 11px Galmuri11, monospace'; g.fillText('HAEOREUM MOTEL', 8, 14); });
  plane(scene, new THREE.MeshLambertMaterial({ map: fsign, emissive: 0x201810, emissiveMap: fsign }), 6, 1.2, 38, b + 3.6, 10.96, Math.PI);
  // 쓰레기통(숨는 곳), 드럼통, 타이어, 버려진 차
  for (const [x, z, face] of [[66.5, 20, Math.PI / 2], [8, 38, Math.PI / 2], [60, 41, Math.PI]]) yardHide(B, scene, mats, x, z, face);
  for (let k = 0; k < 14; k++) { const x = 3 + rnd() * 70, z = 3 + rnd() * 40; if (x > 10 && x < 66 && z > 10 && z < 36) continue; if (Math.abs(x - 38) < 4 && z < 12) continue; B.box(k % 2 ? 'rust' : 'tire', x, b + 0.45, z, 0.6, 0.9, 0.6, rnd()); addCollider(GF, x - 0.3, z - 0.3, x + 0.3, z + 0.3); }
  B.box('car', 20, b + 0.6, 6.5, 4.2, 0.8, 1.9, 0.3); B.box('car', 20, b + 1.25, 6.5, 2.2, 0.55, 1.7, 0.3); addCollider(GF, 17.9, 5.3, 22.1, 7.7);
  // 철조망 개구멍 후보 5곳 (진짜는 탈출 때 무작위)
  const hs = [[20, 44.7, Math.PI], [55, 44.7, Math.PI], [1.3, 30, Math.PI / 2], [74.7, 16, -Math.PI / 2], [10, 1.3, 0]];
  const holeTex = textTexture(32, 24, null, (g) => { g.fillStyle = 'rgba(0,0,0,0.92)'; g.beginPath(); g.ellipse(16, 16, 13, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#8a8e92'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(16 + Math.cos(i) * 12, 16 + Math.sin(i) * 8); g.lineTo(16 + Math.cos(i) * 16, 16 + Math.sin(i) * 11); g.stroke(); } });
  hs.forEach(([x, z, ry], i) => {
    const m = plane(scene, new THREE.MeshBasicMaterial({ map: holeTex, transparent: true }), 1.3, 0.9, x + Math.sin(ry) * 0.02, b + 0.42, z + Math.cos(ry) * 0.02, ry);
    const o = add('hole', x + Math.sin(ry) * 0.5, b + 0.5, z + Math.cos(ry) * 0.5, '철조망 구멍', { i, mesh: m }); o.active = false;
    holes.push(o);
  });
}
function yardHide(B, scene, mats, x, z, face) {
  const b = GF * FH;
  B.box('green', x, b + 0.7, z, 1.8, 1.4, 1.2, face);
  const fx = x + Math.sin(face) * 0.62, fz = z + Math.cos(face) * 0.62;
  addCollider(GF, x - 0.9, z - 0.9, x + 0.9, z + 0.9);
  const o = add('hide', fx, b + 1.0, fz, '쓰레기통', { x, z, face, f: GF, room: null, out: { x: x + Math.sin(face) * 1.4, z: z + Math.cos(face) * 1.4 } });
  hides.push(o);
}

/* ---------- 스토리 소품 (CCTV, 근무표, 도윤이 폰, 노래방, 캠코더, 생일초, 엄마의 일기) ---------- */
const DIARY = [
  ['2009. 11. 3.', '하은이랑 해오름 모텔 504호에 짐을 풀었다.\n그 사람한테서 도망쳐 나온 지 한 달.\n달방이라 싸고, 사장님도 친절하다.\n하은이가 창밖 네온사인이 예쁘대.\n\n여기서 겨울만 나자. 둘이서.'],
  ['2009. 11. 19.', '사장님이 하은이한테 자꾸 과자를 사 준다.\n고맙긴 한데... 하은이를 볼 때 눈빛이 이상하다.\n\n내가 예민한 거겠지.\n그 사람 때문에 모든 남자가 무서워진 거겠지.'],
  ['2009. 11. 30.', '302호 아주머니가 그랬다.\n사장님이 복도에서 하은이 사진을 찍고 있었다고.\n\n물어보니 웃으면서 "애가 예뻐서요" 라고 했다.\n그 웃음이 하루 종일 잊히지 않는다.'],
  ['2009. 12. 6.', '세탁실에서 하은이 노란 원피스가 없어졌다.\n바구니에 다른 건 다 있는데. 그 원피스만.\n\n하은이가 제일 좋아하는 옷인데.\n울다 지쳐 잠들었다.'],
  ['2009. 12. 14.', '사장이 504호 열쇠를 바꿔야 한다며 가져갔다.\n새 열쇠는 아직 안 줬다.\n\n파출소에 가서 다 말했다. 사진, 원피스, 열쇠.\n강 경위라는 사람이 웃었다. "사장님 좋은 분이에요. 오해예요."\n그날 밤 사장이 문 앞에서 말했다. "경찰서엔 왜 갔어요?"\n\n밤마다 문고리가 천천히 돌아가는 소리가 난다.\n의자로 문을 막고 잔다. 하은이는 곰돌이를 꼭 안고 잔다.'],
  ['2009. 12. 21.', '관리하는 박씨 아저씨가 계단에서 조용히 말했다.\n"애기 데리고 빨리 나가요. 사장님 저러는 거 처음 아니에요."\n\n24일. 하은이 생일 케이크만 먹고, 그날 밤에 나가자.\n초 일곱 개. 식당 아주머니가 챙겨 주신다고 했다.'],
  ['2009. 12. 24.', '하은이 생일. 케이크에 초를 꽂으려는데 문이 열렸다.\n\n(여기서부터 글씨가 크게 흔들린다)\n\n지하. 어둡다. 하은이가 안 보인다.\n하은아 엄마 여기 있어\n엄마가 꼭 찾아갈게\n엄마가'],
];
/* ---------- VIP 대기실: 504호를 훔쳐보던 방 ---------- */
export function cam504Canvas(girl) {
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#151815'; g.fillRect(0, 0, 160, 96);
  // 위에서 내려다본 504호: 큰 침대, 아이 침대, 케이크 탁자
  g.fillStyle = '#2c302c'; g.fillRect(0, 70, 160, 26);
  g.fillStyle = '#3a3e3a'; g.fillRect(100, 34, 56, 34); g.fillStyle = '#4a4e4a'; g.fillRect(102, 36, 52, 12);
  g.fillStyle = '#4a2a2a'; g.fillRect(60, 50, 26, 30); g.fillStyle = '#5a5e5a'; g.fillRect(62, 52, 22, 6);
  g.fillStyle = '#3a3a34'; g.fillRect(36, 60, 14, 12); g.fillStyle = '#8a8a80'; g.fillRect(40, 56, 6, 5);
  if (girl) { g.fillStyle = '#b8a040'; g.fillRect(70, 52, 7, 10); g.fillStyle = '#0a0a0a'; g.fillRect(70, 45, 7, 8); g.fillStyle = '#c8c0b0'; g.fillRect(72, 48, 3, 3); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(200,210,200,${Math.random() * 0.12})`; g.fillRect(Math.random() * 160 | 0, Math.random() * 96 | 0, 1, 1); }
  for (let y = 0; y < 96; y += 2) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, 160, 1); }
  g.fillStyle = '#e8e8d8'; g.font = '7px monospace'; g.fillText('504', 4, 9); g.fillText('2009-12-24 19:58', 4, 92); g.fillStyle = '#d02020'; g.fillText('● REC', 126, 9);
  return cv;
}
function vipProps(B, scene, mats, T) {
  const f = GF + 4, b = f * FH;
  // 소파 + 낮은 탁자 (양주병, 재떨이)
  B.box('sofa', 51, b + 0.25, 33.8, 3.0, 0.5, 0.9); B.box('sofa', 51, b + 0.65, 34.2, 3.0, 0.7, 0.2); addCollider(f, 49.5, 33.3, 52.5, 34.5);
  B.box('deskTop', 51, b + 0.2, 32.4, 1.6, 0.4, 0.8); addCollider(f, 50.2, 32, 51.8, 32.8);
  for (let k = 0; k < 3; k++) B.box(k === 1 ? 'dark' : 'green', 50.5 + k * 0.22, b + 0.55, 32.5, 0.08, 0.3, 0.08);
  B.box('metal', 51.5, b + 0.42, 32.3, 0.18, 0.04, 0.18);
  note(51.3, b + 0.6, 32.3, '접대 장부', '<b>VIP 접대: 2009~2010</b> (사장 글씨)\n\n09.10.02  구청 위생과 이 계장: 단속 무마 200\n09.12.15  <b>강 경위: 504호 여자 신고 건, 접수 안 함 300</b>\n09.12.22  강 경위: 504 열쇠 건 "부부 싸움"으로 100\n10.01.03  <b>강 경위: 504호 "야반도주"로 정리 500</b>\n10.01.07  강 경위: 또 왔음. 끝이 없다', { ledgerVip: true });
  // 서쪽 벽: 504호 모니터 세 대
  B.box('deskTop', 46.0, b + 0.45, 29.6, 0.9, 0.9, 2.6); addCollider(f, 45.5, 28.3, 46.5, 30.9);
  const tex = new THREE.CanvasTexture(cam504Canvas(false)); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const scrMat = new THREE.MeshBasicMaterial({ map: tex }), scr = [];
  for (const z of [28.75, 29.6, 30.45]) { B.box('tv', 46.0, b + 1.17, z, 0.55, 0.52, 0.6); const p = plane(scene, scrMat, 0.46, 0.36, 46.285, b + 1.18, z, Math.PI / 2); p.visible = false; p.userData.gone = true; scr.push(p); }
  const lab = textTexture(48, 12, '#1a1a1a', (g) => { g.fillStyle = '#c8c8b8'; g.font = '8px monospace'; g.fillText('CAM 504', 8, 9); });
  plane(scene, new THREE.MeshLambertMaterial({ map: lab }), 1.6, 0.3, 45.53, b + 1.75, 29.6, Math.PI / 2);
  props.vip = { screens: scr, tex, x: 46.3, z: 29.6, f };
  add('vipcrt', 46.5, b + 1.2, 29.6, '504호 모니터', {});
  // 북쪽 벽: 비디오테이프 선반
  B.box('deskTop', 48.2, b + 0.95, 34.2, 1.5, 1.9, 0.5); addCollider(f, 47.45, 33.9, 48.95, 34.5);
  const vt = textTexture(48, 60, '#2a2018', (g) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const x = 2 + i * 5, y = 3 + r * 15; if (r === 3 && i === 8) continue; g.fillStyle = '#111'; g.fillRect(x, y, 4, 12); g.fillStyle = '#d8d0b8'; g.fillRect(x, y + 3, 4, 5); } });
  plane(scene, new THREE.MeshLambertMaterial({ map: vt }), 1.4, 1.7, 48.2, b + 0.98, 33.94, Math.PI);
  note(48.2, b + 1.0, 33.6, '비디오테이프 선반', '검은 VHS 테이프가 빽빽하다. 라벨은 전부 같은 글씨.\n\n<b>"504 11/20"  "504 11/21"  "504 11/22"</b> ...\n하루도 빠짐없이. 12월 23일까지.\n\n맨 끝 한 칸만 비어 있다. 칸에 붙은 라벨:\n<b>"504 12/24"</b>');
  // 동쪽: 금고 (도어락)
  B.box('metal', 55.6, b + 0.45, 34.05, 0.8, 0.9, 0.7); addCollider(f, 55.2, 33.7, 56.0, 34.5);
  const kp = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), new THREE.MeshBasicMaterial({ map: T.keypad })); kp.position.set(55.6, b + 0.65, 33.69); kp.rotation.y = Math.PI; scene.add(kp);
  plane(scene, new THREE.MeshLambertMaterial({ color: 0xd8c050, emissive: 0x201a00 }), 0.12, 0.12, 55.35, b + 0.6, 33.69, Math.PI);
  add('safe', 55.6, b + 0.7, 33.5, '금고', {});
  // 담배 냄새의 정체: 꽁초 가득한 재떨이, 벽의 누런 얼룩
  plane(scene, new THREE.MeshLambertMaterial({ color: 0x5a4a20, transparent: true, opacity: 0.35 }), 3, 1.6, 51, b + 2.1, 34.47, Math.PI);
}
function storyProps(B, scene, mats, T) {
  const b1 = GF * FH;
  vipProps(B, scene, mats, T);
  // 지하 1층 창고: 사장의 상자 (노란 원피스, 12/24 테이프)
  const bB = (GF - 1) * FH;
  B.box('box', 45.0, bB + 0.27, 26.5, 0.8, 0.54, 0.6); B.box('yellow', 44.8, bB + 0.56, 26.4, 0.35, 0.04, 0.3, 0.3);
  B.box('dark', 45.2, bB + 0.57, 26.6, 0.19, 0.03, 0.1);
  addCollider(GF - 1, 44.6, 26.2, 45.4, 26.8);
  const lb = textTexture(32, 12, '#c8b890', (g) => { g.fillStyle = '#2a1a10'; g.font = 'bold 9px monospace'; g.fillText('504', 8, 10); });
  plane(scene, new THREE.MeshLambertMaterial({ map: lb }), 0.4, 0.15, 45.0, bB + 0.3, 26.19, Math.PI);
  add('bossbox', 45.0, bB + 0.6, 26.4, '"504" 상자', {});
  // 지하 2층 비밀방 앞: 사장이 목을 맨 자리
  const b0 = 0, rope = new THREE.Group();
  const rm = new THREE.MeshLambertMaterial({ color: 0x8a7a5a });
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 4), rm); line.position.y = 2.35; rope.add(line);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 4, 10), rm); loop.position.y = 1.62; rope.add(loop);
  rope.position.set(41.3, b0, 23.9); scene.add(rope); props.noose = rope;
  B.box('chair', 41.5, b0 + 0.2, 23.4, 0.45, 0.42, 0.45, 1.2);
  B.box('paper', 41.0, b0 + 0.03, 24.3, 0.22, 0.02, 0.3, 0.4);
  note(41.0, b0 + 0.3, 24.3, '구겨진 종이', '<b>2010. 1. 9.</b> (사장 글씨)\n\n밤마다 그 여자가 내 방문을 두드린다.\n벽 속에서 망치 소리가 난다. 내가 친 소리가, 나한테.\n\n강 경위는 걱정 말라고 했다. 아무도 안 찾을 거라고.\n그런데 그 애가 웃는다. 계속 웃는다.\n\n하은아. 아저씨는 그냥 네가 <b>여기 있었으면</b> 했어.\n\n(뒤는 검게 번져 읽을 수 없다)', { noose: true });
  // 4층 린넨실: 신문 기사
  const r4 = { x0: snap(22 + 4 * 7.1), z1: 34.5 }, b4 = (GF + 3) * FH;
  const np = textTexture(40, 52, '#cfc6aa', (g) => { g.fillStyle = '#2a2a2a'; g.fillRect(3, 3, 34, 5); for (let y = 12; y < 50; y += 3) g.fillRect(3, y, y % 9 ? 34 : 20, 1); g.fillStyle = '#5a5a5a'; g.fillRect(24, 14, 13, 12); });
  plane(scene, new THREE.MeshLambertMaterial({ map: np }), 0.4, 0.52, r4.x0 + 4.1, b4 + 1.55, r4.z1 - 0.03, Math.PI);
  note(r4.x0 + 4.1, b4 + 1.5, r4.z1 - 0.25, '신문 기사', '<b>○○일보 2010년 1월 12일: 사회면 귀퉁이</b>\n\n<b>폐업 모텔 사장, 숨진 채 발견</b>\n9일 ○○시 해오름 모텔 지하에서 사장 최모(52) 씨가 숨진 채 발견됐다.\n경찰은 사업 실패를 비관한 것으로 보고 있다.\n\n한편 이 모텔에 장기 투숙하던 윤모(31) 씨 모녀는\n지난달 말부터 연락이 끊겼으나, 경찰은 <b>"숙박비를 내지 않고\n떠난 것으로 보인다"</b>며 수사하지 않기로 했다.\n\n담당: ○○경찰서 강○○ 경위\n\n(기사 옆 여백에 볼펜으로) <b>거짓말이다. 나는 들었다.</b>  - 박종수', { news: true });
  // 관리실 CCTV
  add('cctv', 46.7, b1 + 1.0, 13.7, 'CCTV 모니터', {});
  // 관리실 벽 근무표
  plane(scene, mats.paper, 0.5, 0.65, 44.53, b1 + 1.5, 15.5, Math.PI / 2);
  note(44.8, b1 + 1.5, 15.5, '직원 근무표', '<b>해오름 모텔 직원 근무표: 2009년 12월</b>\n\n프런트 · 객실 관리 : 사장 (직접)\n청소 : 이○○ (주간만)\n식당 : 김○○ (조식)\n시설 관리 : <b>박종수</b>\n  └ 보일러, <b>지하 방화셔터 열쇠</b> 관리\n  └ <b>306호</b>에서 숙식\n\n(빨간 볼펜) 박 기사 12/25 이후 무단 결근', { roster: true });
  // 2층 복도: 도윤이 휴대폰 (바닥, 화면이 켜져 있음)
  const b2 = (GF + 1) * FH, ph = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.16), mats.tv); ph.add(pb);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.13), new THREE.MeshBasicMaterial({ color: 0x6a8ac0 })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.01; ph.add(scr);
  ph.position.set(41.5, b2 + 0.01, 23.9); ph.rotation.y = 0.6; scene.add(ph);
  props.dphone = { x: 41.5, y: b2 + 0.2, z: 23.9, screen: scr };
  add('dphone', 41.5, b2 + 0.15, 23.9, '휴대폰', { mesh: ph });
  // 5층 라운지 노래방 기계
  add('karaoke', 43.2, (GF + 4) * FH + 1.0, 30, '노래방 기계', {}).active = false;
  // 지하 1층 주차장: 도윤이 캠코더 (끌려간 자리)
  const bB1 = (GF - 1) * FH, cc = new THREE.Group();
  const cb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.18), mats.tv); cc.add(cb);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2020 })); led.position.set(0.03, 0.05, 0.08); cc.add(led);
  cc.position.set(23.5, bB1 + 0.05, 20.6); cc.rotation.y = 1.1; scene.add(cc);
  add('camcorder', 23.5, bB1 + 0.2, 20.6, '캠코더', { mesh: cc });
  for (let k = 0; k < 6; k++) plane(scene, mats.blood, 0.22, 0.5, 21 + k * 0.5, bB1 + 0.02 + (k % 3) * 0.002, 21.4 - k * 0.15, 1.3, -Math.PI / 2);
  // 1층 식당: 생일초 상자 (조리대 위)
  const bx = new THREE.Group(); const bm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.1), mats.red); bx.add(bm);
  bx.position.set(44.2, b1 + 0.93, 28); scene.add(bx);
  add('candles', 44.2, b1 + 1.0, 28, '생일초 상자', { mesh: bx });
  B.box('paper', 44.2, b1 + 0.91, 31, 0.2, 0.01, 0.26); B.box('paper', 44.2, b1 + 0.91, 29.5, 0.22, 0.01, 0.28, 0.2);
  note(44.2, b1 + 0.95, 29.5, '이씨가 남긴 쪽지', '김씨 언니,\n\n사장실 번호 또 바뀌었어요. 청소하러 들어가야 되는데 문에 적어 두면 사장님이 난리라\n<b>4층 린넨실 장부, 수건 칸</b>에 몰래 적어 뒀어요.\n<b>2층부터 5층까지</b> 수건 장수를 그대로 누르면 돼요.\n\n이번 주 수건은 안 셌어요. 진짜 장수 아니니까 세탁소에 넘기지 마시고!\n\n- 청소 이씨', { kmemo: true });
  note(44.2, b1 + 0.95, 31, '식당 메모', '냉장고에 붙은 메모.\n\n<b>12/24 504호 하은이 생일 ♥</b>\n케이크는 엄마가 사 온다고 함. 초 7개는 내가 챙겨 주기!\n아침에 그 집 애기가 밥 두 그릇 먹음. 이쁨\n\n- 식당 김씨');
  // 엄마의 일기 7장 (흩어진 페이지)
  const spots = [
    [GF, 16.1, 19.4],            // 101호
    [GF + 1, 54, 31],             // 2층 린넨실
    [GF + 2, 22.6, 19.4],         // 302호
    [GF - 1, 28, 29.5],           // 지하 1층 세탁실
    [GF + 3, 55.8, 19.4],         // 407호
    [GF + 4, 50, 31],             // 5층 VIP 대기실
    [0, 27, 30],                  // 지하 2층 펌프실
  ];
  spots.forEach(([f, x, z], i) => {
    const m = plane(scene, mats.diaryPage, 0.22, 0.3, x, f * FH + 0.022, z, i * 0.7, -Math.PI / 2);
    add('note', x, f * FH + 0.25, z, '찢어진 일기장 (' + (i + 1) + '/7)', { title: '윤미경의 일기: ' + DIARY[i][0], text: '<b>' + DIARY[i][0] + '</b>\n\n' + DIARY[i][1], diary: i, mesh: m });
  });
}
