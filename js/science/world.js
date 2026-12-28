// 2장 한별과학고: 실험동(지하·1·2층) + 학습동(1·2·3층·옥상 천문대) + 사이언스 카페(두 건물을 잇는 다리)
// 층 번호: 0 = 학습동 1층 / 실험동 지하, 1 = 학습동 2층 / 실험동 1층, 2 = 학습동 3층 / 실험동 2층, 3 = 옥상
// 좌표: x 동쪽, z 남쪽. 실험동이 북쪽(언덕 위), 학습동이 남쪽
import * as THREE from '../../lib/three.module.min.js';
import { write, chalkSeg } from './hand.js';
import { dressMats, DRESS } from './dress.js';
import { addRoom, addDoor, addStair as addStair0, solid as solid0, groundMods, stairs, addCollider, grid, rooms, doors, roomAt, noDraw, classCols, W, H, C, FH, NF, WALL, WIN, OPEN, AIR, FENCE, DOOR, STAIR, idx, Batch, buildShell, buildNav, inWin, pack } from '../level.js';
import { textTexture } from '../textures.js';
import { SCHOOL, LAB_Z, mx, mz } from './config.js';
import { decorMats, decorate, wcKey } from './decor.js';

export const inter = [];       // 상호작용 {kind, pos, f, label, data, active}
export const hides = [];
export const props = {};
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
let rnd = (() => { let s = 19910301; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

let B, S, M, TT;       // 배치, 씬, 재질, 텍스처
const roomList = [];   // [{r, kind, front, o}]

/* ---------- 방 / 문 도우미 ---------- */
// kind: 가구 배치 종류, front: 칠판이 있는 벽 (W/E/N/S)
// 배치 함수는 모두 배치도 좌표를 받아서 mx/mz 로 실제 좌표를 구함 (복도 넓히기, config.js)
function R(f, name, x0, z0, x1, z1, ft = 'x:floorVinyl', wt = 'wallSci', kind = null, front = 'W', o = {}) {
  const X1 = x1 === 38 && z0 < 43 && f > 0 ? mx(38.5) - 0.5 : mx(x1);          // 가운데 줄 서쪽 방들은 넓어진 만큼 채움
  const r = addRoom(f, name, mx(x0), mz(z0), X1, mz(z1), ft, wt);
  if (wt === 'wallBare') { r.ceilTex = 'ceilBare'; r.winTex = 'windowLow'; } if (wt === 'tileWall' && /화장실/.test(name)) r.winTex = 'windowHi';
  if (kind) roomList.push({ r, kind, front, o });
  return r;
}
const SILL = 0.98;     // 들어온 창문 창턱 높이
const REVIEW = true;   // 맵 확인 단계: 바깥문·엘리베이터 말고는 잠금 없음
function solid(f, x0, z0, x1, z1, v = WALL) { solid0(f, mx(x0), mz(z0), mx(x1), mz(z1), v); }
function addStair(xa0, xa1, xd0, xd1, xb0, xb1, zb, zl, zt, o) { addStair0(mx(xa0), mx(xa1), mx(xd0), mx(xd1), mx(xb0), mx(xb1), mz(zb), mz(zl), mz(zt), o); }
function D(f, ax0, az0, ax1, az1, name, room, o = {}) {
  // 폭 1m 문은 넓어지는 선에 걸려도 폭을 그대로
  const x0 = mx(ax0), z0 = mz(az0), x1 = ax1 - ax0 <= 1 ? x0 + ax1 - ax0 : mx(ax1), z1 = az1 - az0 <= 1 ? z0 + az1 - az0 : mz(az1);
  const lk = REVIEW && !/^(front|back|side|elev|cafe)$/.test(o.locked || '') ? null : (o.locked || null);
  const d = addDoor(f, x0, z0, x1, z1, { name, room, kind: o.kind || 'class', locked: lk });
  d.tex = o.tex || 'door'; d.noLintel = d.tex === 'paneDoor' || (/^(door|doorOffice)$/.test(d.tex) && Math.max(x1 - x0, z1 - z0) < 1.5) || (d.tex === 'cafeDoor' && d.x1 - d.x0 > 3);
  if (o.open) d.open = d.target = 1;
  return d;
}
const out = (r) => { r.outdoor = true; r.noPatrol = true; if (r.f === 3 || r.name === '영상강의실 옥상') r.fenceTex = 'rail'; return r; };

/* ======================================================= */
export function buildWorld(scene, T) {
  S = scene; TT = T; M = makeMats(T); B = new Batch();
  const mats = M;

  // 0) 기본값: 전부 허공. 학습동 복도 북쪽의 지하(언덕 속)는 흙(벽)
  for (let f = 0; f < NF; f++) grid[f].fill(AIR);
  solid0(0, 0, 0, W * C, mz(57.5), WALL);

  /* ---------- 실험동 1층 높이의 뒤뜰 (시작 지점) ---------- */
  out(R(1, '뒤뜰', 2, 1, 90, 37, 'grass', 'exterior'));
  solid(1, 1.5, 0.5, 90.5, 1, FENCE); solid(1, 1.5, 0.5, 2, 37.5, FENCE); solid(1, 90, 0.5, 90.5, 37.5, FENCE);
  solid(1, 1.5, 37, 13, 37.5, FENCE); solid(1, 67.5, 37, 90.5, 37.5, FENCE);

  /* ---------- 실험동 외곽 (1·2층) ---------- */
  for (const f of [1, 2]) {
    solid(f, 9.5, 7.5, 20.5, 19); solid(f, 13, 18.5, 17, 31.5);            // 서쪽 날개 + 날개 복도
    solid(f, 28.5, 7.5, 58, 21); solid(f, 30.5, 20.5, 51, 31.5);           // 가운데 (북쪽 특별실 줄 + 홀 + 화장실·계단 기둥)
    solid(f, 13, 31, 67.5, 43);                                              // 동서 복도 + 남쪽 방 줄
    solid(f, 60.5, 7.5, 71.5, 19); solid(f, 64, 18.5, 67.5, 31.5);          // 동쪽 날개 + 날개 복도
  }

  /* ---------- 실험동 1층 ---------- */
  const L1 = 1;
  const bio = R(L1, '생명과학실험실', 10, 8, 20, 18.5, 'x:floorVinyl', 'wallSci', 'lab', 'N', { type: 'bio' });
  const wc1 = R(L1, '실험동 1층 서쪽 복도', 13.5, 19, 16.5, 31.5, 'hall', 'wallSci', 'corr');
  D(L1, 14.5, 18.5, 15.5, 19, '생명과학실험실', bio);
  const gc = R(L1, '첨단공학실', 29, 8, 38, 17.5, 'concrete', 'wallSci', 'eng', 'W');
  const art = R(L1, '미술실', 38.5, 8, 43, 17.5, 'x:floorVinyl', 'wallSci', 'art', 'N');
  const data = R(L1, '수리데이터분석실', 43.5, 8, 48, 17.5, 'x:floorVinyl', 'wallSci', 'data', 'N');
  const debate = R(L1, '토론학습실', 48.5, 8, 57.5, 17.5, 'wood', 'wallSci', 'debate', 'E');
  props.debate = debate;
  R(L1, '실험동 1층 중앙 홀', 29, 18, 57.5, 20.5, 'hall', 'wallSci', 'hall');
  D(L1, 36.5, 17.5, 37.5, 18, '첨단공학실', gc); D(L1, 41.5, 17.5, 42.5, 18, '미술실', art, { open: true });
  D(L1, 46.5, 17.5, 47.5, 18, '수리데이터분석실', data); D(L1, 49, 17.5, 50, 18, '토론학습실', debate);
  // 들어온 창문 (토론학습실 북쪽 벽)
  const win = D(L1, 52, 7.5, 53.5, 8, '창문', debate, { kind: 'window', open: true });
  props.startWindow = win;
  // 가운데 기둥: 남자 화장실 | 복도 | 서고 · 딥러닝실 · 계단(지하~2층) | 복도 | 여자 화장실 (학습동과 반대)
  const mwc1 = R(L1, '남자 화장실', 31, 21, 36, 31, 'tile', 'tileWall', 'toilet', 'E');
  D(L1, 36, 28, 36.5, 29, '남자 화장실', mwc1, { tex: 'doorWc' });
  R(L1, '실험동 1층 중앙 홀', 36.5, 20.5, 38.5, 31.5, 'hall', 'wallSci');
  const stack = R(L1, '서고', 39, 21, 42.5, 24, 'wood', 'wallSci', 'stack', 'S');
  D(L1, 40, 20.5, 41, 21, '서고', stack, { tex: 'doorOffice' });
  const dl = R(L1, '딥러닝실', 39, 24.5, 42.5, 27, 'x:floorVinyl', 'wallSci', 'server', 'E');
  D(L1, 38.5, 25, 39, 26, '딥러닝실', dl, { tex: 'doorOffice' });
  R(L1, '실험동 1층 중앙 홀', 43, 20.5, 45.5, 31.5, 'hall', 'wallSci');
  const fwc1 = R(L1, '여자 화장실', 46, 21, 50.5, 31, 'tile', 'tileWall', 'toilet', 'W');
  D(L1, 45.5, 27, 46, 28, '여자 화장실', fwc1, { tex: 'doorWc' });
  // 동서 복도 + 남쪽 방 줄
  R(L1, '실험동 1층 복도', 13.5, 31.5, 67, 34.5, 'hall', 'wallSci', 'corr');
  const MIR = new Set(['전자현미경실', '화학과연구실', '영재교육원', '융합탐구실', '지학연구실', '표본실', '동물 사육실', '지하 전기실']);   // 좌우로 뒤집은 방 (문이 서쪽·동쪽에 섞이게)
  const south1 = [
    ['숙직실', 13.5, 17.5, 'duty', 'wood'], ['전자현미경실', 18, 21, 'em'], ['생명과학교과교실', 21.5, 29.5, 'class'], ['생명과학연구실', 30, 38, 'office'],
    ['화학교과교실', 43, 51.5, 'class'], ['화학과연구실', 52, 58.5, 'office'], ['상담실', 59, 62.5, 'counsel', 'wood'], ['영재교육원', 63, 67, 'gifted'],
  ];
  for (const [n, x0, x1, k, ft] of south1) {
    const r = R(L1, n, x0, 35, x1, 42.5, ft === 'wood' ? 'wood' : 'x:floorVinyl', 'wallSci', k, MIR.has(n) ? 'E~' : 'W', { subj: n.slice(0, 4) }), dx = MIR.has(n) ? x0 + 0.5 : x1 - 1.5;
    D(L1, dx, 34.5, dx + 1, 35, n, r, { tex: k === 'class' ? 'door' : 'doorOffice' });
    if (k === 'class') D(L1, x0 + 0.5, 34.5, x0 + 1.5, 35, n, r);
  }
  R(L1, '사이언스 카페', 38.5, 34.5, 42.5, 42.5, 'x:floorGranite', 'wallCafe', 'cafeIn').ceilTex = 'ceilCafe';
  // 동쪽 날개: 큰 화학실험실 + 안쪽 구석의 약품실
  const chem = R(L1, '화학실험실', 61, 8, 71, 18.5, 'x:floorVinyl', 'wallSci', 'lab', 'W', { type: 'chem', benches: [[3.3, 3.0], [3.3, 7.2], [5.8, 7.2], [8.3, 7.2]], side: 5.2, hood: [10.05, 9.3] });
  solid(L1, 67, 7.5, 71.5, 13);
  const chemIn = R(L1, '약품실', 67.5, 8, 71, 12.5, 'tile', 'wallSci', 'chemIn', 'S');
  D(L1, 67, 10, 67.5, 11, '약품실', chemIn, { tex: 'metalDoor', locked: 'reagent' });
  R(L1, '실험동 1층 동쪽 복도', 64.5, 19, 67, 31.5, 'hall', 'wallSci', 'corr');
  D(L1, 65, 18.5, 66, 19, '화학실험실', chem);

  /* ---------- 실험동 2층 ---------- */
  const L2 = 2;
  const phys = R(L2, '물리실험실', 10, 8, 20, 18.5, 'x:floorVinyl', 'wallSci', 'lab', 'N', { type: 'phys' });
  R(L2, '실험동 2층 서쪽 복도', 13.5, 19, 16.5, 31.5, 'hall', 'wallSci', 'corr');
  D(L2, 14.5, 18.5, 15.5, 19, '물리실험실', phys);
  const maker = R(L2, '창의공작실', 29, 8, 33.5, 17.5, 'concrete', 'wallSci', 'maker', 'N');
  const hist = R(L2, '역사마루', 34, 8, 38, 17.5, 'wood', 'wallSci', 'history', 'N');
  const eng = R(L2, '영어전용실', 38.5, 8, 48, 17.5, 'x:floorVinyl', 'wallSci', 'english', 'N');
  const fluid = R(L2, '유체지구과학실험실', 48.5, 8, 57.5, 17.5, 'x:floorVinyl', 'wallSci', 'fluid', 'E');
  R(L2, '실험동 2층 중앙 홀', 29, 18, 57.5, 20.5, 'hall', 'wallSci', 'hall');
  D(L2, 31, 17.5, 32, 18, '창의공작실', maker); D(L2, 35.5, 17.5, 36.5, 18, '역사마루', hist);
  D(L2, 44, 17.5, 45, 18, '영어전용실', eng); D(L2, 50, 17.5, 51, 18, '유체지구과학실험실', fluid);
  const mwc2 = R(L2, '남자 화장실', 31, 21, 36, 31, 'tile', 'tileWall', 'toilet', 'E');
  D(L2, 36, 26, 36.5, 27, '남자 화장실', mwc2, { tex: 'doorWc' });
  R(L2, '실험동 2층 중앙 홀', 36.5, 20.5, 38.5, 31.5, 'hall', 'wallSci');
  const grade = R(L2, '성적처리실', 39, 21, 42.5, 27, 'x:floorVinyl', 'wallSci', 'grade', 'S');
  D(L2, 40, 20.5, 41, 21, '성적처리실', grade, { tex: 'doorOffice', locked: 'grade', kind: 'keypad' });
  R(L2, '실험동 2층 중앙 홀', 43, 20.5, 45.5, 31.5, 'hall', 'wallSci');
  const fwc2 = R(L2, '여자 화장실', 46, 21, 50.5, 31, 'tile', 'tileWall', 'toilet', 'W');
  D(L2, 45.5, 27, 46, 28, '여자 화장실', fwc2, { tex: 'doorWc' });
  R(L2, '실험동 2층 복도', 13.5, 31.5, 67, 34.5, 'hall', 'wallSci', 'corr');
  const south2 = [
    ['물리연구실', 13.5, 18.5, 'office'], ['물리교과교실', 19, 29.5, 'class'], ['융합탐구실', 30, 38, 'meeting'],
    ['영어교과교실', 43, 51.5, 'class'], ['지학연구실', 52, 58.5, 'office'], ['지구과학교과교실', 59, 67, 'class'],
  ];
  for (const [n, x0, x1, k] of south2) {
    const r = R(L2, n, x0, 35, x1, 42.5, 'x:floorVinyl', 'wallSci', k, MIR.has(n) ? 'E~' : 'W', { subj: n.slice(0, 4) }), dx = MIR.has(n) ? x0 + 0.5 : x1 - 1.5;
    D(L2, dx, 34.5, dx + 1, 35, n, r, { tex: k === 'class' ? 'door' : 'doorOffice' });
    if (k === 'class') D(L2, x0 + 0.5, 34.5, x0 + 1.5, 35, n, r);
  }
  R(L2, '사이언스 카페 2층', 38.5, 34.5, 42.5, 42.5, 'x:floorGranite', 'wallCafe', 'cafeIn2').ceilTex = 'ceilCafe';
  const earth = R(L2, '지구과학실험실', 61, 8, 71, 18.5, 'x:floorVinyl', 'wallSci', 'lab', 'N', { type: 'earth' });
  R(L2, '실험동 2층 동쪽 복도', 64.5, 19, 67, 31.5, 'hall', 'wallSci', 'corr');
  D(L2, 65, 18.5, 66, 19, '지구과학실험실', earth);

  /* ---------- 사이언스 카페 다리 (1·2층) ---------- */
  for (const f of [1, 2]) {
    solid(f, 36.5, 42.5, 44.5, 50.5);
    R(f, f === 1 ? '사이언스 카페' : '사이언스 카페 2층', 37, 43, 44, 50, 'x:floorGranite', 'wallCafe', f === 1 ? 'bridge' : 'bridge2').ceilTex = 'ceilCafe';
    for (const z of [42.5, 50]) R(f, f === 1 ? '사이언스 카페' : '사이언스 카페 2층', 38.5, z, 42.5, z + 0.5, 'x:floorGranite', 'wallCafe');
    // 옆벽은 통유리 (직접 그림): 막히지만 보임
    for (const x of [36.5, 44]) {
      solid(f, x, 43, x + 0.5, 50, FENCE);
      for (let j = mz(43) / C; j < mz(50) / C; j++) noDraw[f][idx(mx(x) / C, j)] = 1;
    }
  }

  /* ---------- 학습동 (1~3층) ---------- */
  for (let f = 0; f < 3; f++) { solid(f, 16.5, 57, 80.5, 69.5); solid(f, 28.5, 50, 47.5, 57.5); }
  // 두 건물 사이 움푹한 중정 (학습동 1층 높이, 위로 다리가 지나감)
  const court = out(R(0, '중정', 17, 43, 80, 57, 'grass', 'exterior', 'court'));
  solid(0, 28.5, 50, 47.5, 57.5);
  for (let f = 0; f < 3; f++) {
    // 북쪽 덩어리: 화장실·EV | 가운데 계단 | (다리 통로 / 1층은 화장실) | 화장실
    const w = R(f, '여자 화장실', 29, 50.5, 33, 54.5, 'tile', 'tileWall', 'toiletS', 'S'); R(f, '여자 화장실', 29, 54.5, 30.5, 57, 'tile', 'tileWall');
    D(f, 29.5, 57, 30.5, 57.5, '여자 화장실', w, { tex: 'doorWc' });
    const ev = R(f, '엘리베이터', 31, 55, 33, 57, 'concrete', 'wallBare');
    D(f, 31.5, 57, 32.5, 57.5, '엘리베이터', ev, { kind: 'elevator', locked: 'elev', tex: 'metalDoor' });
    if (f === 0) { const w2 = R(0, '장애인 화장실', 38.5, 50.5, 42.5, 57, 'tile', 'tileWall', 'toiletS', 'S'); D(0, 39, 57, 40, 57.5, '장애인 화장실', w2, { tex: 'doorWc' }); }
    else R(f, f === 1 ? '사이언스 카페' : '사이언스 카페 2층', 38.5, 50, 42.5, 57.5, 'hall', 'wallSci');
    const w3 = R(f, '남자 화장실', 43, 50.5, 47, 57, 'tile', 'tileWall', 'toiletS', f ? 'W' : 'S');
    if (f === 0) D(f, 45.5, 57, 46.5, 57.5, '남자 화장실', w3, { tex: 'doorWc' });
    else D(f, 42.5, 55.5, 43, 56.5, '남자 화장실', w3, { tex: 'doorWc' });       // 다리 통로(계단 쪽)를 봄
  }
  makeHill(court);
  // 1층
  const H0 = 0;
  R(H0, '학습동 1층 복도', 17, 57.5, 80, 60.5, 'hall', 'wallSci', 'corrH');
  R(H0, '학습동 1층 복도', 17, 60.5, 19, 69, 'hall', 'wallSci', 'corrH');      // 서쪽 끝 꺾인 복도 (영상강의실 · 서쪽 출입문)
  D(H0, 17, 69, 19, 69.5, '서쪽 출입문', null, { kind: 'front', locked: 'side', tex: 'glassDoor' });
  solid(0, 5.5, 52.5, 17, 69.5);
  const lec = R(H0, '영상강의실', 6, 53, 16.5, 69, 'carpet', 'wallSci', 'lecture', 'W');
  D(H0, 16.5, 66.5, 17, 67.5, '영상강의실', lec);
  const study1 = [
    ['인성인권부실', 19.5, 23, 'office'], ['행정실', 23.5, 32.5, 'admin'], ['3-3', 42, 50, 'class'], ['3-2', 50.5, 57, 'class'], ['3-1', 57.5, 65, 'class'],
  ];
  for (const [n, x0, x1, k] of study1) {
    const cls = /^\d-\d$/.test(n);
    const r = R(H0, cls ? n + ' 교실' : n, x0, 61, x1, 69, 'x:floorVinyl', 'wallSci', k, 'W', cls ? { cls: n } : {});
    D(H0, x1 - 1.5, 60.5, x1 - 0.5, 61, n, r, { tex: k === 'class' ? 'door' : 'doorOffice' });
    if (k === 'class') D(H0, x0 + 0.5, 60.5, x0 + 1.5, 61, n, r);
  }
  const lobby = R(H0, '중앙현관', 33, 60.5, 41.5, 69, 'x:floorStone', 'wallSci', 'lobby', 'S');
  D(H0, 35, 69, 39.5, 69.5, '중앙현관', lobby, { kind: 'front', locked: 'front', tex: 'glassDoor' });
  // 동쪽 끝: 복도가 끝까지 이어지고, 두 방은 나란한 직사각형
  const ai = R(H0, 'AI융합교실', 70.5, 61, 74.5, 69, 'x:floorVinyl', 'wallSci', 'aiRoom', 'S');
  const comp = R(H0, '정보 컴퓨터실', 75, 61, 80, 69, 'x:floorVinyl', 'wallSci', 'computer', 'S');
  D(H0, 73, 60.5, 74, 61, 'AI융합교실', ai); D(H0, 75.5, 60.5, 76.5, 61, '정보 컴퓨터실', comp); D(H0, 78.5, 60.5, 79.5, 61, '정보 컴퓨터실', comp);
  D(H0, 21, 57, 22, 57.5, '중정 쪽 뒷문', court, { kind: 'back', locked: 'back', tex: 'glassDoor' });
  // 2층
  const H1 = 1;
  R(H1, '학습동 2층 복도', 20, 57.5, 80, 60.5, 'hall', 'wallSci', 'corrH');
  const rest = R(H1, '옥외휴게실', 17, 57.5, 19.5, 69, 'x:floorStone', 'wallSci', 'lounge');
  D(H1, 19.5, 58.5, 20, 59.5, '옥외휴게실', rest, { tex: 'glassDoor' });
  const terrace = out(R(H1, '영상강의실 옥상', 6, 53, 16.5, 69, 'x:floorRoof', 'exterior', 'terrace'));
  solid(H1, 5.5, 52.5, 6, 69.5, FENCE); solid(H1, 5.5, 52.5, 17, 53, FENCE); solid(H1, 5.5, 69, 17, 69.5, FENCE); solid(H1, 16.5, 52.5, 17, 57, FENCE);
  D(H1, 16.5, 62, 17, 63.5, '옥상 정원', terrace, { tex: 'glassDoor' });
  const tea = R(H1, '교무실', 20, 61, 33.5, 69, 'x:floorVinyl', 'wallSci', 'teachers', 'W', { bc: true });   // 방송 장비는 교무실 안
  const prin = R(H1, '교장실', 34, 61, 41.5, 69, 'carpet', 'wallSci', 'principal', 'E');
  D(H1, 31, 60.5, 32, 61, '교무실', tea, { tex: 'doorOffice' }); D(H1, 21, 60.5, 22, 61, '교무실', tea, { tex: 'doorOffice' });
  D(H1, 40, 60.5, 41, 61, '교장실', prin, { tex: 'doorOffice', locked: 'prin' });
  for (const [n, x0, x1] of [['1-1', 42, 50], ['1-2', 50.5, 58], ['1-3', 58.5, 65]]) {
    const r = R(H1, n + ' 교실', x0, 61, x1, 69, 'x:floorVinyl', 'wallSci', 'class', 'W', { cls: n });
    D(H1, x0 + 0.5, 60.5, x0 + 1.5, 61, n, r); D(H1, x1 - 1.5, 60.5, x1 - 0.5, 61, n, r);
  }
  const nurse = R(H1, '보건실', 70.5, 61, 74.5, 69, 'x:floorVinyl', 'wallSci', 'nurse', 'S');
  const staff = R(H1, '교직원 소통 협력실', 75, 61, 80, 69, 'x:floorVinyl', 'wallSci', 'staff', 'S');
  D(H1, 73, 60.5, 74, 61, '보건실', nurse, { tex: 'doorOffice' }); D(H1, 78.5, 60.5, 79.5, 61, '교직원 소통 협력실', staff, { tex: 'doorOffice' });
  // 3층
  const H2 = 2;
  R(H2, '학습동 3층 복도', 17, 57.5, 70, 60.5, 'hall', 'wallSci', 'corrH');
  for (const [n, x0, x1] of [['1-5', 17, 25], ['1-4', 25.5, 33], ['2-1', 33.5, 41.5], ['2-2', 42, 50], ['2-3', 50.5, 58], ['2-4', 58.5, 65]]) {
    const r = R(H2, n + ' 교실', x0, 61, x1, 69, 'x:floorVinyl', 'wallSci', 'class', 'W', { cls: n });
    D(H2, x0 + 0.5, 60.5, x0 + 1.5, 61, n, r); D(H2, x1 - 1.5, 60.5, x1 - 0.5, 61, n, r);
  }
  const lib = R(H2, '한결 책도랑', 70.5, 57.5, 80, 69, 'wood', 'wallSci', 'library', 'E');
  D(H2, 70, 58.5, 70.5, 59.5, '한결 책도랑', lib, { tex: 'glassDoor' });

  /* ---------- 옥상 + 천문대 ---------- */
  const roof = out(R(3, '옥상', 17, 57.5, 80, 69, 'x:floorRoof', 'exterior', 'roof')); out(R(3, '옥상', 29, 50.5, 47, 57.5, 'x:floorRoof', 'exterior'));
  solid(3, 16.5, 57, 29, 57.5, FENCE); solid(3, 47, 57, 80.5, 57.5, FENCE); solid(3, 16.5, 69, 80.5, 69.5, FENCE);
  solid(3, 16.5, 57, 17, 69.5, FENCE); solid(3, 80, 57, 80.5, 69.5, FENCE);
  solid(3, 28.5, 50, 29, 57.5, FENCE); solid(3, 47, 50, 47.5, 57.5, FENCE); solid(3, 28.5, 50, 47.5, 50.5, FENCE);
  solid(3, 33, 50, 38.5, 57.5);            // 계단실 (교무실 쪽 가운데 계단)
  const ox = mx(72);
  solid0(3, ox - 0.5, 60.5, ox + 7.5, 69);
  const obs = addRoom(3, '천문대', ox, 61, ox + 7, 68.5, 'x:floorRoof', 'wallObs'); obs.noCeil = true; roomList.push({ r: obs, kind: 'observatory', front: 'W', o: {} });
  // 원형 돔 옆 네모난 관측실: 지붕이 레일을 따라 밀려 열리고, 망원경 4대
  solid0(3, ox - 10, 60.5, ox, 69);
  const slideR = addRoom(3, '슬라이딩 돔 관측실', ox - 9.5, 61, ox - 0.5, 68.5, 'x:floorRoof', 'wallObs'); slideR.noCeil = true; roomList.push({ r: slideR, kind: 'slideObs', front: 'W', o: {} });
  D(3, 71.5, 61, 72, 62, '천문대', obs, { tex: 'metalDoor' });                 // 관측실 ↔ 원형 돔
  D(3, 75, 58.5, 76, 59, '천문대', obs, { tex: 'metalDoor' });                  // 원형 돔 바깥문 (북쪽: 계단에서 걸어오는 쪽)
  // 돔 북쪽 문 앞 관측 데크 (건물 밖으로 내민 자리)
  out(addRoom(3, '옥상', 76, 57, 83.5, 59.5, 'x:floorRoof', 'exterior')); solid0(3, 75.5, 56.5, 84, 57, FENCE); solid0(3, 75.5, 57, 76, 59.5, FENCE); solid0(3, 83.5, 57, 84, 59.5, FENCE);
  D(3, 62.5, 61, 63, 62, '슬라이딩 돔 관측실', slideR, { tex: 'metalDoor' });

  /* ---------- 실험동 지하 ---------- */
  const B0 = 0;
  R(B0, '실험동 지하 복도', 22, 31.5, 72, 34.5, 'x:floorConc', 'wallBare', 'corrB');
  const north0 = [['옛 과학동아리실', 22, 29.5, 'club'], ['기록 보관실', 30, 38.5, 'archive'], ['암실', 43, 49.5, 'dark'], ['표본실', 50, 57, 'specimen'], ['폐시약 보관실', 57.5, 64, 'waste'], ['보일러실', 64.5, 72, 'boiler']];
  for (const [n, x0, x1, k] of north0) { const r = R(B0, n, x0, 24.5, x1, 31, 'x:floorConc', 'wallBare', k, MIR.has(n) ? 'N~' : 'N'), dx = MIR.has(n) ? x1 - 2 : x0 + 1; D(B0, dx, 31, dx + 1, 31.5, n, r, { tex: 'metalDoor', locked: k === 'dark' ? 'dark' : null }); }
  const south0 = [['실험기자재 창고', 22, 33.5, 'storage'], ['동물 사육실', 34, 45.5, 'animal'], ['기계실', 46, 57.5, 'machine'], ['지하 전기실', 58, 72, 'electric']];
  for (const [n, x0, x1, k] of south0) { const r = R(B0, n, x0, 35, x1, 42.5, 'x:floorConc', 'wallBare', k, MIR.has(n) ? 'S~' : 'S'), dx = MIR.has(n) ? x1 - 2 : x0 + 1; D(B0, dx, 34.5, dx + 1, 35, n, r, { tex: 'metalDoor' }); }
  const tank = R(B0, '물탱크실', 14, 24.5, 21.5, 42.5, 'x:floorConc', 'wallBare', 'tank', 'W');
  D(B0, 21.5, 32.5, 22, 33.5, '물탱크실', tank, { tex: 'metalDoor' });

  /* ---------- 별관 (뒤뜰 동쪽): 1층 급식실 · 2층 강당 ---------- */
  for (const f of [1, 2]) solid(f, 74.5, 12.5, 89.5, 35.5);
  const meal = R(1, '급식실', 75, 13, 84, 35, 'x:floorStone', 'wallSci', 'cafeteria', 'E');
  const kit = R(1, '조리실', 84.5, 13, 89, 35, 'tile', 'tileWall', 'kitchen', 'W');
  D(1, 84, 27, 84.5, 28, '조리실', kit, { tex: 'metalDoor' });
  D(1, 74.5, 22, 75, 24, '급식실', meal, { tex: 'cafeDoor' }); D(1, 79, 35, 81, 35.5, '급식실', meal, { tex: 'cafeDoor' });
  const hallA = R(2, '강당', 75, 13, 89, 35, 'wood', 'wallSci', 'auditorium', 'S');
  for (const f of [1, 2]) solid(f, 74.5, 14.5, 79, 20);        // 별관 안 계단 칸막이
  props.annex = { meal, hallA };

  /* ---------- 계단 ---------- */
  // 학습동 가운데 계단 (1층 ~ 옥상, 교무실 쪽, 북쪽으로 뻗음)
  addStair(33.5, 35.5, 35.5, 36, 36, 38, 57, 53, 50.5, { f0: 0, f1: 3 });
  solid(3, 33.5, 57, 38.5, 57.5);
  D(3, 36.5, 57, 37.5, 57.5, '옥상 출입문', roof, { tex: 'metalDoor' });
  // 학습동 동쪽 계단 (1~3층, 한결 책도랑 쪽)
  addStair(65.5, 67.5, 67.5, 68, 68, 70, 61, 65, 69, { f0: 0, f1: 2 });
  // 실험동 가운데 계단 (지하 ~ 2층, 딥러닝실 남쪽)
  addStair(39, 40.5, 40.5, 41, 41, 42.5, 31, 28.5, 27.5, { f0: 0, f1: 2 });
  // 별관 계단 (급식실 ↔ 강당)
  addStair(75, 76.5, 76.5, 77, 77, 78.5, 15, 18, 19.5, { f0: 1, f1: 2 });

  D(1, 38.5, 42.5, 42.5, 43, '사이언스 카페', null, { tex: 'cafeDoor' }); D(1, 38.5, 50, 42.5, 50.5, '사이언스 카페', null, { tex: 'cafeDoor' });
  solid(1, 38.5, 52.5, 42.5, 53); D(1, 38.5, 52.5, 42.5, 53, '사이언스 카페', null, { tex: 'cafeDoor', open: true });      // 바깥쪽 유리문 (늘 열어 둠)

  /* ---------- 창문 (바깥쪽 벽에 자동으로) ---------- */
  autoWindows();
  props.startWindowCells = win;

  /* ---------- 가구 ---------- */
  Object.assign(M, decorMats()); const used = [], box0 = B.box.bind(B);
  B.box = (k, x, y, z, sx, sy, sz, rot = 0, ...e) => { const c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot)); used.push([x, z, (sx * c + sz * n) / 2, (sx * n + sz * c) / 2, y - sy / 2, y + sy / 2]); return box0(k, x, y, z, sx, sy, sz, rot, ...e); };
  for (const it of roomList) furnish(it);
  gardenProps(); courtProps(court); roofProps(); terraceProps(terrace);
  corridorProps(); stairSigns(); bridgeGlass(); groundCells(); floorEdges();
  decorate({ S, M, hide: cabinetHide, box: B.box, used, roomList, frame, plane, add, addMirror, signTex, props, mx, mz, gapX: [78, 80] });
  B.box = box0;

  {
    const w = win, x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, y = FH + (SILL - 0.04) / 2;
    B.quad('exterior', [w.x1, FH, w.z0], [w.x0, FH, w.z0], [w.x0, FH + SILL - 0.04, w.z0], [w.x1, FH + SILL - 0.04, w.z0], [0, 0, -1], [[w.x1, 0], [w.x0, 0], [w.x0, (SILL - 0.04) / FH], [w.x1, (SILL - 0.04) / FH]]);
    B.quad('wallSci', [w.x0, FH, w.z1], [w.x1, FH, w.z1], [w.x1, FH + SILL - 0.04, w.z1], [w.x0, FH + SILL - 0.04, w.z1], [0, 0, 1], [[w.x0, 0], [w.x1, 0], [w.x1, (SILL - 0.04) / FH], [w.x0, (SILL - 0.04) / FH]]);
  }
  doorFrames(); windowGeo();
  buildShell(B);
  roofTops();
  for (const m of B.build(mats, scene)) if (m.material === M.winGlass) { m.renderOrder = -40; m.castShadow = m.receiveShadow = false; }
  buildNav();
  terrain(); for (const k in woods) pack(woods[k]);
  doorMeshes();
  scene.userData.mats = mats;
  // 시작: 뒤뜰, 토론학습실 창문 앞
  start = { x: mx(52.75), y: FH, z: 4.2, yaw: Math.PI };
  return { mats };
}

/* ======================================================= */
function makeMats(T) {
  const L = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
  const col = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
  const moon = (map, k = 0.5) => L(map, { emissive: new THREE.Color(0.3, 0.34, 0.46).multiplyScalar(k), emissiveMap: map });
  const n = (g, w, h, c, a = 0.06) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 1 - a + Math.random() * a * 2; g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.fillRect(x, y, 1, 1); } };
  // 과학고 벽: 잔 얼룩무늬가 박힌 크림색 벽판. 1m 마다 이음매, 아래는 짙은 걸레받이 (64px = 1m)
  const wallDraw = (g) => {
    n(g, 64, 204, [204, 198, 180], .022); for (let i = 0; i < 620; i++) { const x = Math.random() * 64 | 0, y = Math.random() * 196 | 0; g.fillStyle = `rgba(${Math.random() < .6 ? '112,92,64' : '88,86,82'},${.22 + Math.random() * .4})`; g.fillRect(x, y, Math.random() < .12 ? 2 : 1, 1); }
    g.fillStyle = 'rgba(96,88,70,.5)'; g.fillRect(0, 0, 1, 204); g.fillStyle = 'rgba(255,250,236,.25)'; g.fillRect(1, 0, 1, 204);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(60,48,34,${Math.random() * .1})`; g.fillRect(Math.random() * 60 | 0, 90 + Math.random() * 90 | 0, 1 + Math.random() * 3 | 0, 3 + Math.random() * 14 | 0); }
    g.fillStyle = '#38302b'; g.fillRect(0, 197, 64, 7); g.fillStyle = '#544a42'; g.fillRect(0, 196, 64, 1);
  };
  // 알루미늄 창틀: 위에 낮은 칸, 아래에 두 짝
  const sash = (g, t, m, b) => { g.fillStyle = '#8b949b'; g.fillRect(0, t - 4, 64, 5); g.fillRect(0, b - 1, 64, 5); g.fillRect(0, m - 2, 64, 5); for (const x of [0, 30, 61]) g.fillRect(x, t, x === 30 ? 4 : 3, b - t); g.fillStyle = '#626b72'; g.fillRect(0, b + 4, 64, 1); g.fillRect(0, m + 3, 64, 1); g.fillStyle = '#b6bec4'; g.fillRect(0, t - 4, 64, 1); g.fillRect(0, b - 1, 64, 1); };
  const wallSci = textTexture(64, 204, null, (g) => wallDraw(g));
  const winSci = textTexture(64, 204, null, (g) => { wallDraw(g); g.clearRect(0, 28, 64, 104); });       // 유리 자리는 뚫려 있어 진짜 바깥이 보임
  const sashT = textTexture(64, 204, null, (g) => { g.clearRect(0, 0, 64, 204); sash(g, 32, 64, 127); });
  const dirtT = textTexture(128, 128, null, (g) => { n(g, 128, 128, [124, 104, 78], .07); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,56,40' : '168,148,116'},${.1 + Math.random() * .25})`; g.fillRect(Math.random() * 128 | 0, Math.random() * 128 | 0, 1 + Math.random() * 3 | 0, 1); } });
  const lockT = textTexture(32, 76, null, (g) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 76; y++) { const q = .92 + Math.random() * .1 + Math.sin(x * .9 + y * .05) * .03; g.fillStyle = `rgb(${158 * q | 0},${98 * q | 0},${50 * q | 0})`; g.fillRect(x, y, 1, 1); } for (const y of [0, 38]) { g.fillStyle = '#4a2c14'; g.fillRect(0, y, 32, 1); g.fillRect(0, y, 1, 38); g.fillStyle = 'rgba(255,220,170,.25)'; g.fillRect(1, y + 1, 30, 1); g.fillStyle = '#d8d4c8'; g.fillRect(5, y + 6, 11, 5); g.fillStyle = '#26282a'; g.beginPath(); g.arc(25, y + 20, 4, 0, 7); g.fill(); g.fillStyle = '#a8acae'; g.beginPath(); g.arc(25, y + 20, 2, 0, 7); g.fill(); g.fillStyle = '#e8e8e8'; g.fillRect(25, y + 16, 1, 2); } });
  const cafeW = textTexture(32, 102, null, (g) => { n(g, 32, 102, [150, 112, 76], 0.05); for (let x = 0; x < 32; x += 8) { g.fillStyle = 'rgba(40,24,10,0.35)'; g.fillRect(x, 0, 1, 102); } g.fillStyle = '#e8e2d0'; for (let y = 0; y < 34; y++) for (let x = 0; x < 32; x++) { const k = 0.95 + Math.random() * 0.08; g.fillStyle = `rgb(${226 * k | 0},${220 * k | 0},${204 * k | 0})`; g.fillRect(x, y, 1, 1); } });
  // 바깥벽: 연한 베이지 타일 + 층마다 줄
  const ext = textTexture(32, 102, null, (g) => { n(g, 32, 102, [178, 166, 140], 0.07); g.fillStyle = 'rgba(80,70,50,0.35)'; for (let y = 0; y < 102; y += 8) g.fillRect(0, y, 32, 1); for (let x = 0; x < 32; x += 16) g.fillRect(x, 0, 1, 102); g.fillStyle = '#8a7e66'; g.fillRect(0, 0, 32, 4); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(30,30,20,${Math.random() * 0.15})`; g.fillRect(Math.random() * 32 | 0, Math.random() * 100 | 0, 1, 4 + Math.random() * 10 | 0); } });
  // 바깥에서 본 창문: 외벽 타일 + 알루미늄 창 (높이는 안쪽 창과 같음)
  const winExt = textTexture(32, 102, null, (g) => {
    g.drawImage(ext.image, 0, 0); const top = 102 - 88, bot = 102 - 36;
    for (let y = top; y < bot; y++) for (let x = 1; x < 31; x++) { const t = (y - top) / (bot - top), k = 0.85 + Math.random() * 0.3; g.fillStyle = `rgb(${(14 + t * 8) * k | 0},${(20 + t * 12) * k | 0},${(40 + t * 18) * k | 0})`; g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#a8aaa8'; g.fillRect(0, top - 2, 32, 3); g.fillRect(0, bot, 32, 2); g.fillRect(0, top, 2, bot - top); g.fillRect(30, top, 2, bot - top); g.fillRect(15, top, 2, bot - top);
    g.fillStyle = '#8a8272'; g.fillRect(0, bot + 2, 32, 2);
    g.fillStyle = 'rgba(160,180,220,0.18)'; for (let i = 0; i < 5; i++) g.fillRect(5 + i, top + 8 + i * 2, 1, 5);
  });
  // 메쉬 울타리: 가는 세로살 + 가로대 세 줄 + 1m 마다 기둥 (아래 1.5m 만, 위는 투명)
  const fence = textTexture(64, 204, null, (g) => { g.clearRect(0, 0, 64, 204); const top = 204 - 96; g.fillStyle = '#2c5038'; for (let x = 6; x < 64; x += 8) g.fillRect(x, top + 3, 1, 88); for (const y of [top + 4, top + 46, top + 88]) g.fillRect(0, y, 64, 2); g.fillStyle = '#34603f'; g.fillRect(0, top, 3, 96); });
  // 옥상 난간: 낮은 콘크리트 턱 + 스테인리스 살 (그 사이로 멀리까지 보임)
  const rail = textTexture(64, 204, null, (g) => { g.clearRect(0, 0, 64, 204); const top = 204 - 80; for (let y = 204 - 24; y < 204; y++) for (let x = 0; x < 64; x++) { const k = .94 + Math.random() * .1; g.fillStyle = `rgb(${142 * k | 0},${140 * k | 0},${132 * k | 0})`; g.fillRect(x, y, 1, 1); } g.fillStyle = '#b4b2a8'; g.fillRect(0, 204 - 25, 64, 2); g.fillStyle = '#8f9598'; g.fillRect(0, top, 64, 4); g.fillRect(0, top + 28, 64, 2); for (let x = 7; x < 64; x += 16) g.fillRect(x, top, 1, 56); g.fillStyle = '#a2a8aa'; g.fillRect(0, top, 3, 58); });
  // 교실 바닥: 50cm 데코타일. 장마다 밝기가 조금씩 다르고 줄눈은 얇다 (4장 = 텍스처 한 장 = 2m)
  const vinyl = textTexture(128, 128, null, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = .95 + Math.random() * .09, w = Math.random() * 6; for (let v = 0; v < 32; v++) for (let u = 0; u < 32; u++) { const q = k * (.965 + Math.random() * .06); g.fillStyle = `rgb(${(158 + w) * q | 0},${152 * q | 0},${(137 - w) * q | 0})`; g.fillRect(x * 32 + u, y * 32 + v, 1, 1); } g.fillStyle = 'rgba(70,62,50,.28)'; g.fillRect(x * 32, y * 32, 32, 1); g.fillRect(x * 32, y * 32, 1, 32); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,62,50,${.05 + Math.random() * .12})`; g.fillRect(Math.random() * 124 | 0, Math.random() * 124 | 0, 2 + Math.random() * 9 | 0, 1); }
  });
  // 천장: 지렁이 무늬 석고 텍스 (30 x 60cm)
  const ceilT = textTexture(256, 256, null, (g) => {
    n(g, 256, 256, [172, 170, 162], .02); const R = Math.random;
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(66,62,56,${.35 + R() * .4})`; g.fillRect(R() * 256 | 0, R() * 256 | 0, 1, 1); }
    for (let i = 0; i < 620; i++) { let x = R() * 256, y = R() * 256, a = R() * 6.28; const c = R() < .5 ? '92,74,56' : '60,58,54', L = 2 + R() * 5 | 0; g.fillStyle = `rgba(${c},${.5 + R() * .35})`; for (let k = 0; k < L; k++) { g.fillRect(x | 0, y | 0, 1, 1); a += (R() - .5) * 2; x += Math.cos(a); y += Math.sin(a); } }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(20,18,12,${R() * .05})`; g.fillRect(x * 32, y * 64, 32, 64); g.fillStyle = 'rgba(70,68,62,.6)'; g.fillRect(x * 32, y * 64, 32, 1); g.fillRect(x * 32, y * 64, 1, 64); }
    for (let i = 0; i < 300; i++) { const a = R() * 7, q = Math.sqrt(R()) * 20; g.fillStyle = 'rgba(92,66,30,.10)'; g.fillRect(168 + Math.cos(a) * q | 0, 84 + Math.sin(a) * q * .8 | 0, 3, 2); }
  });
  // 카페 천장: 둥근 무늬가 눌린 흰 판
  const ceilC = textTexture(128, 128, null, (g) => { n(g, 128, 128, [178, 174, 164], .02); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { for (let q = -28; q <= 28; q++) for (let p = -28; p <= 28; p++) { const d = Math.hypot(p, q); if (d < 27) { const k = d > 22 ? (q - p) / 50 : (p - q) / 190; g.fillStyle = k > 0 ? `rgba(255,250,238,${Math.min(.35, k * .5)})` : `rgba(50,44,34,${Math.min(.4, -k * .55)})`; g.fillRect(x * 64 + 32 + p, y * 64 + 32 + q, 1, 1); } } g.fillStyle = 'rgba(70,66,58,.55)'; g.fillRect(x * 64, y * 64, 64, 1); g.fillRect(x * 64, y * 64, 1, 64); } });
  // 복도 바닥: 광이 나는 미색 타일 / 카페 바닥: 물갈기한 짙은 화강석
  const hallT = textTexture(128, 128, null, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const k = .97 + Math.random() * .05; for (let v = 0; v < 32; v++) for (let u = 0; u < 32; u++) { const q = k * (.985 + Math.random() * .03); g.fillStyle = `rgb(${190 * q | 0},${184 * q | 0},${168 * q | 0})`; g.fillRect(x * 32 + u, y * 32 + v, 1, 1); } g.fillStyle = 'rgba(96,90,78,.55)'; g.fillRect(x * 32, y * 32, 32, 1); g.fillRect(x * 32, y * 32, 1, 32); } for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(70,60,46,${.04 + Math.random() * .08})`; g.fillRect(Math.random() * 120 | 0, Math.random() * 124 | 0, 2 + Math.random() * 10 | 0, 1); } });
  const granT = textTexture(128, 128, null, (g) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const r = Math.random(), c = r < .16 ? 118 : r < .3 ? 46 : 78 + Math.random() * 14; g.fillStyle = `rgb(${c | 0},${c + 2 | 0},${c + 5 | 0})`; g.fillRect(x, y, 1, 1); } g.fillStyle = 'rgba(20,20,24,.6)'; for (const q of [0, 64]) { g.fillRect(0, q, 128, 1); g.fillRect(q, 0, 1, 128); } });
  // 나무 문: 결이 있는 참나무색 판에 위아래 스테인리스 판
  const woodT = (c, steel) => textTexture(64, 136, null, (g) => { for (let x = 0; x < 64; x++) { const k = .94 + Math.random() * .1; for (let y = 0; y < 136; y++) { const q = k * (.97 + Math.random() * .06 + Math.sin(y * .045 + x * .9) * .02); g.fillStyle = `rgb(${c[0] * q | 0},${c[1] * q | 0},${c[2] * q | 0})`; g.fillRect(x, y, 1, 1); } } g.fillStyle = 'rgba(40,26,14,.5)'; g.fillRect(8, 0, 1, 136); if (steel) for (const [y, h] of [[0, 15], [120, 16]]) for (let v = 0; v < h; v++) { const q = 150 + Math.random() * 14 + (v === 0 || v === h - 1 ? -50 : 0); g.fillStyle = `rgb(${q | 0},${q + 2 | 0},${q + 3 | 0})`; g.fillRect(0, y + v, 64, 1); } g.fillStyle = '#4a4c4e'; g.fillRect(53, 66, 7, 15); g.fillStyle = '#b8bcbe'; g.fillRect(48, 70, 10, 3); g.fillRect(55, 77, 3, 3); });
  // 카페 유리문: 거의 투명한 유리에 줄무늬 띠 (문짝 = 초록, 옆 붙박이 = 파랑)
  const stripe = (c) => textTexture(64, 128, null, (g) => { g.clearRect(0, 0, 64, 128); g.fillStyle = 'rgba(150,178,182,.13)'; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(220,236,240,.07)'; for (let i = 0; i < 9; i++) g.fillRect(8 + i * 2, 12 + i * 5, 5, 5); g.fillStyle = c; for (const y of [60, 66, 72]) g.fillRect(0, y, 64, 3); });
  const tact = textTexture(48, 16, null, (g) => { n(g, 48, 16, [206, 158, 26], .05); for (let y = 2; y < 16; y += 4) for (let x = 2; x < 48; x += 4) { g.fillStyle = '#e8c044'; g.fillRect(x, y, 2, 2); g.fillStyle = '#8a6810'; g.fillRect(x, y + 2, 2, 1); } g.fillStyle = '#6a5010'; g.fillRect(15, 0, 1, 16); g.fillRect(31, 0, 1, 16); });
  const blindT = textTexture(16, 64, null, (g) => { g.clearRect(0, 0, 16, 64); for (let y = 0; y < 64; y += 8) for (let v = 0; v < 5; v++) for (let x = 0; x < 16; x++) { const q = 168 + Math.random() * 12 - v * 3; g.fillStyle = `rgb(${q | 0},${q - 6 | 0},${q - 18 | 0})`; g.fillRect(x, y + v, 1, 1); } g.fillStyle = '#d0ccc0'; g.fillRect(0, 62, 16, 2); });
  const pineT = textTexture(64, 64, null, (g) => { for (let y = 0; y < 64; y++) { const k = .93 + Math.random() * .1; for (let x = 0; x < 64; x++) { const q = k * (.97 + Math.random() * .05); g.fillStyle = `rgb(${172 * q | 0},${134 * q | 0},${88 * q | 0})`; g.fillRect(x, y, 1, 1); } } g.fillStyle = 'rgba(70,44,20,.55)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 1); for (const [x, y] of [[12, 6], [44, 26], [22, 41], [54, 55]]) { g.fillStyle = 'rgba(86,50,22,.8)'; g.fillRect(x, y, 3, 2); } });
  const transT = textTexture(64, 48, null, (g) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) { const q = .85 + Math.random() * .25; g.fillStyle = `rgb(${30 * q | 0},${34 * q | 0},${38 * q | 0})`; g.fillRect(x, y, 1, 1); } g.fillStyle = 'rgba(170,186,200,.14)'; for (let i = 0; i < 12; i++) g.fillRect(12 + i * 2, 6 + i * 3, 7, 3); });
  // 지하 천장: 거푸집 자국이 남은 콘크리트
  const ceilB = textTexture(96, 96, null, (g) => { n(g, 96, 96, [88, 86, 80], .1); g.fillStyle = 'rgba(20,18,16,.4)'; for (let y = 0; y < 96; y += 24) g.fillRect(0, y, 96, 1); g.fillRect(0, 0, 1, 96); g.fillRect(48, 24, 1, 24); g.fillRect(48, 72, 1, 24); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(16,14,12,${Math.random() * .25})`; g.fillRect(Math.random() * 96 | 0, Math.random() * 96 | 0, 1 + Math.random() * 12 | 0, 1 + Math.random() * 3 | 0); } });
  ceilT.repeat.set(.5, .5); ceilB.repeat.set(.5, .5);
  // 책상 상판: 밝은 메이플 무늬목 (가는 결만)
  const lamin = textTexture(64, 64, null, (g) => { for (let y = 0; y < 64; y++) { const k = .94 + Math.random() * .1; for (let x = 0; x < 64; x++) { const q = k * (.98 + Math.random() * .04); g.fillStyle = `rgb(${150 * q | 0},${118 * q | 0},${82 * q | 0})`; g.fillRect(x, y, 1, 1); } } });
  // 교실과 복도 사이 창: 맨 위 낮은 칸, 가운데는 어두운 건너편, 아래는 불투명 유리
  const winIn = textTexture(64, 204, null, (g) => {
    wallDraw(g); const t = 26, m = 62, h = 100, b = 130; for (let y = t; y < b; y++) for (let x = 0; x < 64; x++) { const k = .9 + Math.random() * .2, c = y < h ? [26, 30, 34] : [118, 130, 132]; g.fillStyle = `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`; g.fillRect(x, y, 1, 1); }
    g.fillStyle = 'rgba(170,186,200,.13)'; for (let i = 0; i < 9; i++) { g.fillRect(8 + i, 68 + i * 3, 3, 3); g.fillRect(40 + i, 66 + i * 3, 2, 3); } sash(g, t, m, b);
  });
  // 화장실 창: 높이 달린 낮은 창
  const hiWin = (base, k = base.image.width / 32) => textTexture(32 * k, 102 * k, null, (g) => { g.drawImage(base.image, 0, 0); g.scale(k, k); const top = 102 - 84, bot = 102 - 60; for (let y = top; y < bot; y++) for (let x = 0; x < 32; x++) { const k = .85 + Math.random() * .3; g.fillStyle = `rgb(${58 * k | 0},${68 * k | 0},${80 * k | 0})`; g.fillRect(x, y, 1, 1); } g.fillStyle = '#b4b4ae'; g.fillRect(0, top - 2, 32, 2); g.fillRect(0, bot, 32, 2); g.fillRect(0, top, 1, bot - top); g.fillRect(31, top, 1, bot - top); });
  // 지하 바닥: 에폭시를 얇게 바른 콘크리트. 2m 줄눈, 옅은 얼룩, 실금
  const conc = textTexture(128, 128, null, (g) => {
    const q = Array.from({ length: 26 }, () => [Math.random() * 128, Math.random() * 128, 8 + Math.random() * 26, (Math.random() - .55) * 11]);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { let v = 0; for (const [a, b, r, k] of q) { let dx = Math.abs(x - a), dy = Math.abs(y - b); dx = Math.min(dx, 128 - dx); dy = Math.min(dy, 128 - dy); const d = Math.hypot(dx, dy) / r; if (d < 1) v += k * (1 - d * d); } v += (Math.random() - .5) * 6; g.fillStyle = `rgb(${106 + v | 0},${107 + v | 0},${103 + v | 0})`; g.fillRect(x, y, 1, 1); }
    g.fillStyle = 'rgba(40,40,38,.5)'; g.fillRect(0, 0, 128, 1); g.fillRect(0, 0, 1, 128); let cx = 20, cy = 34; g.fillStyle = 'rgba(48,48,46,.55)'; for (let i = 0; i < 74; i++) { cx += .7 + Math.random() * .6; cy += (Math.random() - .42) * 1.7; g.fillRect(cx | 0, cy | 0, 1, 1); }
  });
  const stone = textTexture(128, 128, null, (g) => {   // 50cm 석재 타일, 줄눈 1.5cm
    const R = Math.random; for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) { const t = .95 + R() * .09; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const p = R(), k = x && y ? t * (.98 + R() * .04) * (p < .02 ? .82 : p > .98 ? 1.1 : 1) : .74; g.fillStyle = `rgb(${130 * k | 0},${127 * k | 0},${120 * k | 0})`; g.fillRect(tx * 32 + x, ty * 32 + y, 1, 1); } }
    for (let i = 0; i < 30; i++) { const x = R() * 128, y = R() * 128; for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(40,36,28,.07)'; g.fillRect((x + (R() + R() - 1) * 9) | 0, (y + (R() + R() - 1) * 9) | 0, 2, 2); } }
  });
  const roofT = textTexture(32, 32, null, (g) => { n(g, 32, 32, [62, 100, 74], 0.1); g.fillStyle = 'rgba(20,30,20,0.3)'; for (let i = 0; i < 10; i++) g.fillRect(Math.random() * 32 | 0, Math.random() * 32 | 0, 3, 1); });
  const board = textTexture(128, 48, null, (g) => { g.fillStyle = '#e8ece8'; g.fillRect(0, 0, 128, 48); g.fillStyle = 'rgba(60,70,90,0.12)'; for (let i = 0; i < 20; i++) g.fillRect(Math.random() * 120, Math.random() * 44, 10 + Math.random() * 30, 1); g.fillStyle = '#7a7e80'; g.fillRect(0, 0, 128, 2); g.fillRect(0, 46, 128, 2); g.fillRect(0, 0, 2, 48); g.fillRect(126, 0, 2, 48); });
  const labTop = textTexture(16, 16, null, (g) => n(g, 16, 16, [34, 36, 38], 0.15));
  const shelfJar = textTexture(32, 64, null, (g) => {
    n(g, 32, 64, [90, 80, 64], 0.08); for (let y = 2; y < 64; y += 16) { g.fillStyle = '#3a3226'; g.fillRect(0, y + 13, 32, 2); for (let x = 1; x < 30; x += 7) { const c = [[170, 160, 90], [140, 150, 110], [160, 120, 100], [120, 130, 140]][Math.random() * 4 | 0]; g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.85)`; g.fillRect(x, y + 4, 5, 9); g.fillStyle = '#444'; g.fillRect(x, y + 3, 5, 1); if (Math.random() < 0.5) { g.fillStyle = 'rgba(60,40,30,0.8)'; g.fillRect(x + 1, y + 7, 3, 3); } } }
  });
  const rack = textTexture(32, 64, null, (g) => { n(g, 32, 64, [26, 28, 32], 0.1); for (let y = 2; y < 62; y += 4) { g.fillStyle = '#3a3e44'; g.fillRect(2, y, 28, 3); g.fillStyle = Math.random() < 0.5 ? '#3aff6a' : '#ffb03a'; if (Math.random() < 0.6) g.fillRect(25, y + 1, 1, 1); } });
  const fileT = textTexture(32, 64, null, (g) => { n(g, 32, 64, [120, 124, 120], 0.06); for (let y = 0; y < 64; y += 16) { g.fillStyle = '#4a4e4a'; g.fillRect(0, y, 32, 1); g.fillStyle = '#2a2a2a'; g.fillRect(13, y + 6, 6, 2); g.fillStyle = '#d8d4c0'; g.fillRect(12, y + 3, 8, 2); } });
  const panelT = textTexture(32, 48, null, (g) => { n(g, 32, 48, [150, 152, 146], 0.06); g.fillStyle = '#2a2a2a'; for (let y = 6; y < 44; y += 6) for (let x = 4; x < 28; x += 5) g.fillRect(x, y, 3, 4); g.fillStyle = '#c8a020'; g.fillRect(4, 1, 24, 3); });
  const trophyT = textTexture(32, 64, null, (g) => { n(g, 32, 64, [70, 52, 34], 0.06); g.fillStyle = 'rgba(150,180,200,0.25)'; g.fillRect(2, 2, 28, 60); for (let y = 6; y < 60; y += 15) { g.fillStyle = '#5a4430'; g.fillRect(2, y + 11, 28, 2); for (let x = 4; x < 28; x += 8) { g.fillStyle = Math.random() < 0.5 ? '#c8a040' : '#b8b8b0'; g.fillRect(x, y + 2, 4, 6); g.fillRect(x + 1, y + 8, 2, 3); } } });
  const doorWc = textTexture(32, 68, null, (g) => { n(g, 32, 68, [120, 140, 150], 0.05); g.fillStyle = '#5a6a72'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 66, 32, 2); g.fillRect(0, 0, 2, 68); g.fillRect(30, 0, 2, 68); g.fillStyle = '#e8e8e8'; g.fillRect(12, 14, 8, 8); g.fillStyle = '#3a3a3a'; g.fillRect(26, 34, 2, 6); });
  const starT = textTexture(64, 64, null, (g) => { g.fillStyle = '#03050c'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(220,226,255,${0.3 + Math.random() * 0.7})`; g.fillRect(Math.random() * 64 | 0, Math.random() * 64 | 0, 1, 1); } });
  for (const t of [vinyl, conc, stone, roofT, ceilT, ceilB, lamin, ceilC, hallT, granT, dirtT]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return {
    default: col(0x888888),
    wall: L(wallSci), wallSci: L(wallSci), wallCafe: L(cafeW), wallBare: L(T.wallBare), tileWall: L(T.tileWall), wallObs: L(textTexture(32, 102, null, (g) => n(g, 32, 102, [190, 192, 196], 0.05))),
    window: L(winSci, { alphaTest: .5 }), winGlass: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }), winSill: col(0x8b8f90), winSash: L(sashT, { alphaTest: .5 }), floorDirt: moon(dirtT, .5), lockW: L(lockT),
    ceilCafe: L(ceilC), floorGranite: new THREE.MeshPhongMaterial({ map: granT, specular: 0x5a5e66, shininess: 70 }), floorEdge: col(0x3e3531), transom: L(transT), cafeGlass: new THREE.MeshLambertMaterial({ map: stripe('rgba(24,122,66,.85)'), transparent: true, depthWrite: false, side: THREE.DoubleSide }), cafeGlassB: new THREE.MeshLambertMaterial({ map: stripe('rgba(32,84,190,.85)'), transparent: true, depthWrite: false, side: THREE.DoubleSide }), sus: col(0x9aa0a2), tactile: L(tact), blind: L(blindT, { alphaTest: .5, side: THREE.DoubleSide }), pine: L(pineT), chairG: col(0x93a83a), stoolW: col(0x9a5e2c),
    windowExt: moon(winExt, 0.55), exterior: moon(ext, 0.55), fence: new THREE.MeshLambertMaterial({ map: fence, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, emissive: new THREE.Color(0.12, 0.16, 0.18), emissiveMap: fence }),
    rail: new THREE.MeshLambertMaterial({ map: rail, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, emissive: new THREE.Color(0.10, 0.12, 0.16), emissiveMap: rail }),
    floorHall: new THREE.MeshPhongMaterial({ map: hallT, specular: 0x4a4840, shininess: 60 }), floorWood: L(T.floorWood), floorTile: L(T.floorTile), floorCarpet: L(T.carpet), floorConcrete: L(conc), floorConc: L(conc), floorGrass: moon(T.grass, 0.6),
    floorVinyl: L(vinyl), floorStone: L(stone), floorRoof: moon(roofT, 0.5),
    ceiling: L(ceilT), ceilBare: L(ceilB), windowIn: L(winIn), windowHi: L(hiWin(T.tileWall)), windowHiExt: moon(hiWin(ext), 0.55), windowLow: L(hiWin(T.wallBare)), windowLowExt: moon(hiWin(ext), 0.55), step: L(T.step), concrete: L(T.concrete), metal: L(T.metal), cabinet: L(T.cabinet), deskTop: L(lamin), laminD: L(lamin, { color: 0xb09880 }),
    board: L(board), labTop: L(labTop), jars: L(shelfJar), rack: L(rack, { emissive: 0x111111, emissiveMap: rack }), files: L(fileT), panel: L(panelT), trophy: L(trophyT),
    books: L(T.books), monitor: L(T.monitor), piano: L(T.piano), keys: L(T.keys), bed: L(T.bed), curtain: L(T.curtain, { side: THREE.DoubleSide }), stall: L(T.stall), mirror: L(T.mirror),
    poster: L(T.poster), clock: L(T.clock), door: L(woodT([142, 108, 72], 1)), doorOffice: L(woodT([118, 92, 66], 0)), doorWc: L(doorWc), glassDoor: L(T.glassDoor, { emissive: 0x0a1020, emissiveMap: T.glassDoor, emissiveIntensity: 0.4 }), metalDoor: L(T.metalDoor),
    doorEdge: col(0x3a3a3a), frame: col(0x6e5f54), legs: col(0x4a4c4e), chair: col(0x3a5a7a), chairWood: col(0x6a4a2c), dark: col(0x161618), white: col(0xa8a69e), deskWhite: col(0xaeaca2), gray: col(0x8a8c8e),
    box: col(0x7a5e3c), paper: col(0xb8b4a4), red: col(0x6a1414), blue: col(0x2a3a6a), green: col(0x2e5a3a), yellow: col(0xb89a30), sofa: col(0x3a2a24), porcelain: col(0xb8bcbc), sink: col(0x9ca2a4),
    paneGlass: new THREE.MeshLambertMaterial({ color: 0x55697a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, emissive: 0x0a1420 }),
    glass: new THREE.MeshLambertMaterial({ color: 0x8aa0b0, transparent: true, opacity: 0.35, depthWrite: false }), water: new THREE.MeshLambertMaterial({ color: 0x1a3040, transparent: true, opacity: 0.8 }),
    leaf: moon(textTexture(16, 16, null, (g) => n(g, 16, 16, [40, 70, 44], 0.25)), 0.5), bark: col(0x3a2c20), bone: col(0xcfc8b0), cage: col(0x6a6c6e), wood: col(0x7a5a3a), redLight: new THREE.MeshBasicMaterial({ color: 0x701010 }),
    stars: new THREE.MeshBasicMaterial({ map: starT, side: THREE.BackSide }), dome: new THREE.MeshLambertMaterial({ color: 0xc8cacc, side: THREE.DoubleSide }),
    ...dressMats(L), exit: new THREE.MeshBasicMaterial({ map: T.exitSign }), sheet: L(T.sheet),
    smartScreen: L(textTexture(64, 38, '#08090c', (g) => { g.fillStyle = 'rgba(120,140,170,0.10)'; for (let i = 0; i < 6; i++) g.fillRect(6 + i * 3, 4 + i * 4, 18, 2); g.fillStyle = '#1a1c22'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 37, 64, 1); g.fillStyle = '#3a8a3a'; g.fillRect(60, 34, 2, 1); })), fluorOff: col(0x8a8a8a), tv: col(0x18181a),
  };
}

/* ---------- 중정 언덕: 다리(실험동 1층 높이) 양옆에서 중정 바닥까지 내려가는 풀밭 비탈 ---------- */
let hillY = () => 0;
function makeHill(court) {
  const wx = mx(36.5), ex = mx(44.5), z0 = mz(43), z1 = mz(50), D0 = 8.5;
  solid(0, 36.5, 43, 44.5, 50);                                  // 다리 밑은 흙으로 채움
  hillY = (x, z) => {
    const dx = x <= (wx + ex) / 2 ? Math.max(0, wx - 1.5 - x) : Math.max(0, x - ex - 1.5), dz = Math.max(0, z0 - z, z - z1);
    const t = Math.max(0, 1 - Math.hypot(dx, dz) / D0); return FH * t * t * (3 - 2 * t);
  };
  const isCourt = (i, j) => i >= 0 && j >= 0 && i < W && j < H && roomAt[0][idx(i, j)] === court.id && grid[0][idx(i, j)] === OPEN;
  const top = { id: rooms.length, f: 1, name: '중정 언덕', x0: wx - 7, z0, x1: ex + 7, z1: mz(57), floorTex: 'grass', wallTex: 'exterior', outdoor: true, noPatrol: true };
  rooms.push(top);
  const pos = [], uv = [], ix = [], vid = new Map();
  const v = (i, j) => { const k = j * 1000 + i; if (!vid.has(k)) { vid.set(k, pos.length / 3); const x = i * C, z = j * C; pos.push(x, hillY(x, z), z); uv.push(x * 0.5, z * 0.5); } return vid.get(k); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!isCourt(i, j)) continue;
    const hs = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => hillY((i + a) * C, (j + b) * C)), mxh = Math.max(...hs);
    if (mxh <= 0) continue;
    noDraw[0][idx(i, j)] = 1;                                      // 평평한 바닥 대신 비탈을 그림
    const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1); ix.push(a, d, c, a, c, b);
    if (mxh > 0.8 && grid[1][idx(i, j)] === AIR) { grid[1][idx(i, j)] = OPEN; roomAt[1][idx(i, j)] = top.id; noDraw[1][idx(i, j)] = 1; }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.floorGrass); m.receiveShadow = true; m.userData.floor = 99; S.add(m);
  groundMods.push((x, z, y) => {
    if (y > FH + 1.2) return null;
    const i = Math.floor(x / C), j = Math.floor(z / C); return isCourt(i, j) ? hillY(x, z) : null;
  });
}

/* ---------- 바깥 벽에 창문 ---------- */
function autoWindows() {
  const indoor = (f, i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return null; const t = grid[f][idx(i, j)]; if (t !== OPEN) return null; const r = roomAt[f][idx(i, j)]; return r >= 0 && !rooms[r].outdoor ? rooms[r] : null; };
  const outside = (f, i, j) => { if (i < 0 || j < 0 || i >= W || j >= H) return true; const t = grid[f][idx(i, j)]; if (t === AIR) return true; if (t !== OPEN) return false; const r = roomAt[f][idx(i, j)]; return r >= 0 && rooms[r].outdoor; };
  const set = [];
  for (let f = 0; f < NF; f++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (grid[f][idx(i, j)] !== WALL) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = indoor(f, i + di, j + dj);
      if (!r || !outside(f, i - di, j - dj) || (f === 0 && hillY((i - di + 0.5) * C, (j - dj + 0.5) * C) > 0.8) || /엘리베이터|암실|천문대|관측실|물탱크/.test(r.name)) continue;
      const along = di ? j : i;
      // 모서리와 3칸마다 기둥은 벽으로
      const e1 = di ? [i, j - 1] : [i - 1, j], e2 = di ? [i, j + 1] : [i + 1, j];
      if (along % 6 === 0 || !indoor(f, e1[0] + di, e1[1] + dj) || !indoor(f, e2[0] + di, e2[1] + dj)) continue;
      if (grid[f][idx(...e1)] === DOOR || grid[f][idx(...e2)] === DOOR) continue;     // 문·출입 창문 바로 옆은 벽
      set.push([f, i, j]);
    }
  }
  for (const [f, i, j] of set) grid[f][idx(i, j)] = WIN;
  // 교실 복도 쪽 벽: 앞문과 뒷문 사이 창 (가운데 기둥 하나)
  for (const { r, kind } of roomList) {
    if (kind !== 'class') continue; const f = r.f, z = doors.find(d => d.room === r)?.z0; if (z === undefined) continue;
    const j = Math.floor(z / C + .01), ds = doors.filter(d => d.room === r).sort((a, b) => a.x0 - b.x0), a = Math.round(ds[0].x1 / C) + 1, b = Math.round(ds.at(-1).x0 / C) - 1, m = (a + b) >> 1;
    for (let i = a; i < b; i++) { if (i === m || grid[f][idx(i, j)] !== WALL) continue; grid[f][idx(i, j)] = WIN; inWin.add(f + ',' + i + ',' + j); }
  }
}

/* ---------- 지붕 윗면 (위층이 허공인 칸) ---------- */
function roofTops() {
  for (let f = 0; f < NF; f++) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const t = grid[f][idx(i, j)];
    if (t === AIR || t === FENCE) continue;
    const r = roomAt[f][idx(i, j)];
    if (t === OPEN && r >= 0 && rooms[r].outdoor) continue;
    if (f < NF - 1 && grid[f + 1][idx(i, j)] !== AIR && grid[f + 1][idx(i, j)] !== FENCE) continue;
    if (f < NF - 1 && noDraw[f + 1][idx(i, j)]) continue;                       // 유리 다리 (직접 그림)
    if (t === OPEN && r >= 0 && rooms[r].noCeil) continue;
    const y = (f + 1) * FH, x0 = i * C, z0 = j * C, x1 = x0 + C, z1 = z0 + C;
    const earth = f === 0 && t === WALL && r < 0 && z0 < mz(57.5) && !(x0 >= 5.5 && x0 < mx(17) && z0 >= mz(52.5));
    B.quad(earth ? 'floorGrass' : 'concrete', [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

/* ---------- 바깥 지형 (언덕 위 뒤뜰 높이 / 학습동 앞 낮은 땅) ---------- */
function terrain() {
  const mk = (mat, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.floor = 99; S.add(m); return m; };
  const g2 = M.floorGrass.clone(); g2.map = M.floorGrass.map.clone(); g2.map.repeat.set(80, 40); g2.map.needsUpdate = true; g2.emissiveMap = g2.map;
  const ZB = mz(57.5), MX = W * C, MZ = H * C;                  // 맵 크기 (92 x 72): 지형은 맵 바깥에만
  mk(g2, MX + 120, 60, MX / 2, FH, -30);                       // 북쪽 언덕
  mk(g2, 60, ZB, -30, FH, ZB / 2); mk(g2, 60, ZB, MX + 30, FH, ZB / 2);   // 언덕 양옆
  const g3 = g2.clone(); g3.map = g2.map.clone(); g3.map.repeat.set(80, 40); g3.map.needsUpdate = true; g3.emissiveMap = g3.map;
  mk(g3, MX + 120, 80, MX / 2, 0, MZ + 40);
  // 운동장: 흙바닥, 흰 줄, 축구 골대, 조회대
  { const yd = new THREE.Group(); yd.userData.floor = 99; S.add(yd); const dm = M.floorDirt.clone(); dm.map = M.floorDirt.map.clone(); dm.map.repeat.set(28, 15); dm.map.needsUpdate = true; dm.emissiveMap = dm.map; const x0 = 14, x1 = 82, z0 = MZ + 8, z1 = MZ + 46, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; mk(dm, x1 - x0 + 10, z1 - z0 + 8, xm, .02, zm);
    const lm = new THREE.MeshLambertMaterial({ color: 0xb8b4a8, emissive: 0x34363c }), ln = (w, h, x, z) => yd.add(mk(lm, w, h, x, .035, z));
    for (const z of [z0, z1]) ln(x1 - x0, .28, xm, z); for (const x of [x0, x1, xm]) ln(.28, z1 - z0, x, zm); for (const [x, s] of [[x0, 1], [x1, -1]]) { ln(.28, 18, x + s * 9, zm); for (const q of [-9, 9]) ln(9, .28, x + s * 4.5, zm + q); }
    { const c = new THREE.Mesh(new THREE.RingGeometry(5, 5.28, 40), lm); c.rotation.x = -Math.PI / 2; c.position.set(xm, .035, zm); yd.add(c); }
    const bar = (sx, sy, sz, x, y, z, m = lm) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); yd.add(q); };
    for (const [x, s] of [[x0, -1], [x1, 1]]) { for (const q of [-3, 3]) { bar(.12, 2.4, .12, x, 1.2, zm + q); bar(.06, .06, 1.5, x + s * .8, .04, zm + q); bar(.05, 2.6, .05, x + s * 1.5, 1.3, zm + q); } bar(.12, .12, 6.1, x, 2.4, zm); }
    bar(7, 1, 3, xm, .5, MZ + 4.6, M.concrete); for (const q of [-3.2, 3.2]) bar(.1, 2.6, .1, xm + q, 2.3, MZ + 3.6, M.gray); bar(7.4, .1, 3.4, xm, 3.6, MZ + 4.4, M.gray); pack(yd); }                    // 남쪽 운동장 쪽
  mk(g3, 60, MZ - ZB, -30, 0, (ZB + MZ) / 2); mk(g3, 60, MZ - ZB, MX + 30, 0, (ZB + MZ) / 2);
  // 언덕이 끝나는 옹벽 (맵 바깥 부분)
  const wallM = M.exterior; for (const [x, w] of [[-30, 60], [MX + 30, 60]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, FH), wallM); m.position.set(x, FH / 2, ZB); m.userData.floor = 99; S.add(m); }
  // 먼 나무들 (언덕)
  const tree = (x, y, z, s = 1) => plantTree(x, y, z, s * 1.15, 99);
  for (let k = 0; k < 26; k++) tree(-4 + k * 4 + rnd() * 2, FH, -4 - rnd() * 6, 0.9 + rnd() * 0.6);
  for (let k = 0; k < 10; k++) tree(-6 - rnd() * 4, FH, 2 + k * 3.5, 0.8 + rnd() * 0.5);
  for (let k = 0; k < 10; k++) tree(MX + 2 + rnd() * 4, FH, 2 + k * 3.5, 0.8 + rnd() * 0.5);
}

/* ---------- 문 메시: 미닫이 (가로/세로 벽 둘 다) ---------- */
function doorMeshes() {
  for (const d of doors) {
    const vert = (d.z1 - d.z0) > (d.x1 - d.x0) + 0.01, w = vert ? d.z1 - d.z0 : d.x1 - d.x0, base = d.f * FH;
    const cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const g = new THREE.Group(); g.position.set(cx, base, cz); if (vert) g.rotation.y = Math.PI / 2; S.add(g);
    if (d.kind === 'window') {
      // 진짜 창문: 창턱 아래는 벽, 알루미늄 창틀, 두 짝 미닫이 (한 짝이 열려 있어서 그 틈으로 넘어감)
      const bx = (m, sx, sy, sz, x, y, z, p = g) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
      const lo = SILL, hi = 2.15, mh = (lo + hi) / 2, T = 0.05;
      bx(M.white, w, 0.04, 0.56, 0, lo - 0.02, 0);                                              // 창턱 (안팎으로 살짝 나옴)
      for (const x of [-w / 2 + T / 2, w / 2 - T / 2]) bx(M.gray, T, hi - lo, 0.14, x, mh, 0);
      bx(M.gray, w - 2 * T, T, 0.14, 0, hi - T / 2, 0); bx(M.gray, w - 2 * T, 0.03, 0.14, 0, lo + 0.015, 0);
      const sash = (z) => {
        const q = new THREE.Group(), sw = w / 2 - T + 0.03, h0 = lo + 0.03, h1 = hi - T, hh = h1 - h0; q.position.z = z; g.add(q);
        for (const x of [-sw / 2 + 0.02, sw / 2 - 0.02]) bx(M.gray, 0.04, hh, 0.03, x, (h0 + h1) / 2, 0, q);
        for (const y of [h0 + 0.02, h1 - 0.02]) bx(M.gray, sw - 0.08, 0.04, 0.03, 0, y, 0, q);
        const gl = bx(M.glass, sw - 0.08, hh - 0.08, 0.008, 0, (h0 + h1) / 2, 0, q); gl.castShadow = false; return q;
      };
      const fixed = sash(0.035), slide = sash(-0.035), sx = w / 4 - T / 2;
      fixed.position.x = sx; slide.position.x = -sx;
      d.mesh = g; d.slideParts = [slide]; d.slideW = 2 * sx / 0.95; d.slideBase = -sx;
      d.climb = { x: cx - sx, z: cz, sill: lo };
      addCollider(d.f, d.x0, d.z0, d.x1, d.z1);                                                   // 걸어서는 못 지나감 (넘어가야 함)
      add('door', cx - sx * 0.6, base + 1.3, cz, d.name, { door: d });
      continue;
    }
    const mat = M[d.tex] || M.door, double = d.kind === 'front' || d.kind === 'elevator' || w > 1.4, J = 0.05, iw = w - 2 * J;   // J: 문틀 두께
    if (d.tex === 'cafeDoor') { cafeDoor(d, g, w, vert, cx, cz); for (const [p] of d.hinges) pack(p); d.mesh = g; add('door', cx, base + 1.2, cz, d.name, { door: d }); continue; }
    const mk = (pw) => { const bg = new THREE.BoxGeometry(pw, 2.08, 0.05); bg.clearGroups(); bg.addGroup(0, 24, 0); bg.addGroup(24, 12, 1); const m = new THREE.Mesh(bg, [M.doorEdge, mat]); m.position.y = 1.05; m.castShadow = m.receiveShadow = true; return m; };
    if (d.tex === 'paneDoor') {
      // 유리 다리 옆문: 검은 틀 + 유리, 바깥(언덕) 쪽으로 열림
      const pv = new THREE.Group(), lw = w - 0.12; pv.position.x = -lw / 2; g.add(pv);
      const bx = (m, sx, sy, sz, x, y, z = 0, p = pv) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); p.add(q); return q; };
      for (const x of [0.035, lw - 0.035]) bx(M.dark, 0.07, 2.08, 0.05, x, 1.07);
      for (const [y, h] of [[0.12, 0.18], [2.07, 0.08]]) bx(M.dark, lw - 0.14, h, 0.05, lw / 2, y);
      { const q = new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.14, 1.82), M.paneGlass); q.position.set(lw / 2, 1.12, 0); q.renderOrder = 2; pv.add(q); }
      for (const z of [-0.05, 0.05]) bx(M.gray, 0.03, 0.4, 0.03, lw - 0.1, 1.05, z);              // 손잡이
      bx(M.metal, 0.09, 0.12, 0.09, lw - 0.05, 0.8);                                                  // 자물쇠
      bx(M.dark, w, 0.03, 0.5, 0, 0.012, 0, g);                                                       // 문턱
      d.hinge = pv; d.hingeDir = d.outX > 0 ? -1 : 1;
    } else if (double) {
      // 넓은 문은 양옆이 붙박이 유리, 가운데 두 짝만 열림
      const mid = w >= 3 ? w / 2 : iw, pw = mid / 2;
      const a = mk(pw), b = mk(pw); a.position.x = -pw / 2; b.position.x = pw / 2; g.add(a, b);
      d.slideParts = [a, b]; d.slideW = pw; d.split = true;
      if (w >= 3) {
        const sw = (iw - mid) / 2; a.position.z = b.position.z = 0.04;
        for (const q of [-1, 1]) {
          const s0 = mk(sw + 0.04); s0.position.x = q * (mid / 2 + sw / 2 - 0.02); s0.position.z = -0.04; g.add(s0);
          const c0 = q * mid / 2, c1 = q * w / 2, lo = Math.min(c0, c1), hi = Math.max(c0, c1);
          if (vert) addCollider(d.f, d.x0, cz + lo, d.x1, cz + hi); else addCollider(d.f, cx + lo, d.z0, cx + hi, d.z1);
        }
      }
    } else if (/^(door|metalDoor|doorOffice|doorWc)$/.test(d.tex)) {
      // 경첩 문: 방 구석에 가까운 쪽이 경첩, 방 안쪽을 향해 열려 벽에 붙음
      const r = d.room, s = !r || (vert ? r.z1 - d.z1 <= d.z0 - r.z0 : d.x0 - r.x0 <= r.x1 - d.x1) ? 1 : -1, lz = r ? (vert ? (r.x0 + r.x1) / 2 - cx : (r.z0 + r.z1) / 2 - cz) : 1;
      const pv = new THREE.Group(), a = mk(iw - 0.01); a.position.x = s * iw / 2; pv.position.x = -s * iw / 2; pv.add(a); g.add(pv);
      { const uv = a.geometry.attributes.uv; for (let i = s > 0 ? 20 : 16; i < (s > 0 ? 24 : 20); i++) uv.setX(i, 1 - uv.getX(i)); }       // 손잡이는 앞뒤 모두 경첩 반대쪽
      if (/^(door|doorOffice)$/.test(d.tex)) { const q = lz > 0 ? -1 : 1; for (const [m, sx, sy, sz, x, y, z] of [[M.white, .26, .07, .06, .24, 2.0, .055], [M.gray, .22, .02, .03, .42, 2.05, .07], [M.gray, .1, .025, .05, .86, 1.02, .05]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); e.position.set(s * x, y, q * z); pv.add(e); } }   // 도어클로저, 손잡이
      if (d.tex === 'doorWc') for (const q of [-1, 1]) plane(a, M[wcKey(d.name)], 0.5, 0.62, 0, 0.42, q * 0.028, q < 0 ? Math.PI : 0);
      d.hinge = pv; d.hingeDir = (lz > 0 ? -1 : 1) * s; pack(pv);
    } else {
      // 미닫이: 벽 가운데 홈으로 들어감 (다 열려도 손잡이 쪽이 조금 보임)
      const a = mk(iw); g.add(a); d.slideParts = [a]; d.slideW = iw; d.slideBase = 0;
    }
    if (d.kind === 'front') {
      // 쇠사슬 감긴 현관
      const ch = new THREE.MeshLambertMaterial({ color: 0x7a7c80 });
      for (let k = 0; k < 14; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 4, 6), ch); l.position.set(-0.6 + k * 0.09, 1.1 - Math.sin(k / 13 * Math.PI) * 0.12, -0.08); l.rotation.y = k % 2 ? Math.PI / 2 : 0; g.add(l); }
    }
    d.mesh = g;
    add('door', cx, base + 1.2, cz, d.name, { door: d });
  }
}
// 문틀 (벽 양쪽으로 살짝 나온 테두리). buildShell 과 같이 배치
function windowGeo() {
  const Y0 = 76 / 204 * FH, Y1 = 176 / 204 * FH, isW = (f, i, j) => grid[f][idx(i, j)] === WIN && !inWin.has(f + ',' + i + ',' + j);
  const rm = (f, i, j) => i >= 0 && j >= 0 && i < W && j < H && grid[f][idx(i, j)] === OPEN && roomAt[f][idx(i, j)] >= 0 ? rooms[roomAt[f][idx(i, j)]] : null;
  for (let f = 0; f < NF; f++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (!isW(f, i, j)) continue; const b = f * FH;
    for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const r = rm(f, i + di, j + dj); if (!r || r.outdoor || r.winTex) continue;
      const cx = (i + .5) * C, cz = (j + .5) * C, h = C / 2, tx = dj, tz = -di;       // 방을 보는 쪽 = (di,dj), 오른쪽 = (tx,tz)
      const P = (u, d, y) => [cx + tx * u + di * d, b + y, cz + tz * u + dj * d], un = [di, 0, dj];
      const along = (u) => di ? (cz + tz * u) * (di > 0 ? -1 : 1) : (cx + tx * u) * (dj > 0 ? 1 : -1), uv = [[along(-h), 0], [along(h), 0], [along(h), 1], [along(-h), 1]];
      B.quad('winSash', P(-h, -.1, 0), P(h, -.1, 0), P(h, -.1, FH), P(-h, -.1, FH), un, uv);
      B.quad('winGlass', P(-h, -.12, Y0), P(h, -.12, Y0), P(h, -.12, Y1), P(-h, -.12, Y1), un, uv);
      B.quad('winSill', P(-h, h + .05, Y0), P(h, h + .05, Y0), P(h, -h, Y0), P(-h, -h, Y0), [0, 1, 0], uv); B.quad('winSill', P(-h, h + .05, Y0 - .04), P(h, h + .05, Y0 - .04), P(h, h + .05, Y0), P(-h, h + .05, Y0), un, uv);
      B.quad('winSill', P(-h, -h, Y1), P(h, -h, Y1), P(h, h, Y1), P(-h, h, Y1), [0, -1, 0], uv);
      for (const s of [-1, 1]) { if (isW(f, i + tx * s, j + tz * s)) continue; const a = P(s * h, h, Y0), c = P(s * h, -h, Y0), e = P(s * h, -h, Y1), g = P(s * h, h, Y1), nn = [-tx * s, 0, -tz * s]; if (s < 0) B.quad('winSill', a, c, e, g, nn, uv); else B.quad('winSill', c, a, g, e, nn, uv); }
    }
  }
}
// 복도 가장자리: 벽을 따라 도는 짙은 띠
function floorEdges() {
  const hall = (f, i, j) => grid[f][idx(i, j)] === OPEN && roomAt[f][idx(i, j)] >= 0 && rooms[roomAt[f][idx(i, j)]].floorTex === 'hall', w = .15;
  for (let f = 0; f < NF; f++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (!hall(f, i, j)) continue; const x0 = i * C, z0 = j * C, x1 = x0 + C, z1 = z0 + C, y = f * FH + .006;
    for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const t = grid[f][idx(i + di, j + dj)]; if (t !== WALL && t !== WIN) continue;
      const a = di > 0 ? x1 - w : x0, c = di < 0 ? x0 + w : x1, p = dj > 0 ? z1 - w : z0, q = dj < 0 ? z0 + w : z1;
      B.quad('floorEdge', [a, y, q], [c, y, q], [c, y, p], [a, y, p], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
}
// 카페 유리문: 스테인리스 틀, 가운데 두 짝만 바깥으로 열리고 양옆은 붙박이
function cafeDoor(d, g, w, vert, cx, cz) {
  const mid = w >= 3 ? 2 : w - .1, lw = mid / 2 - .01, r = d.room, lz = r ? (vert ? (r.x0 + r.x1) / 2 - cx : (r.z0 + r.z1) / 2 - cz) : 48.5 - cz, dir = lz > 0 ? 1 : -1;
  const bx = (p, m, sx, sy, sz, x, y, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  const gl = (p, m, sx, sy, x, y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), m); q.position.set(x, y, 0); q.renderOrder = 2; p.add(q); };
  d.hinges = [];
  for (const s of [1, -1]) {
    const pv = new THREE.Group(); pv.position.x = -s * mid / 2; g.add(pv);
    for (const x of [.025, lw - .025]) bx(pv, M.sus, .05, 2.06, .045, s * x, 1.05);
    bx(pv, M.sus, lw - .1, .07, .045, s * lw / 2, 2.045); bx(pv, M.sus, lw - .1, .12, .045, s * lw / 2, .08);
    gl(pv, M.cafeGlass, lw - .1, 1.88, s * lw / 2, 1.07);
    for (const z of [-.07, .07]) { bx(pv, M.dark, .035, .7, .035, s * (lw - .11), 1.1, z); for (const y of [.8, 1.4]) bx(pv, M.sus, .03, .03, .07, s * (lw - .11), y, z / 2); }
    d.hinges.push([pv, dir * s]);
  }
  if (w >= 3) for (const q of [-1, 1]) {
    const sw = (w - mid) / 2, x = q * (mid / 2 + sw / 2); gl(g, M.cafeGlassB, sw - .06, 1.94, x, 1.11);
    const c0 = q * mid / 2, c1 = q * w / 2, lo = Math.min(c0, c1), hi = Math.max(c0, c1);
    if (vert) addCollider(d.f, d.x0, cz + lo, d.x1, cz + hi); else addCollider(d.f, cx + lo, d.z0, cx + hi, d.z1);
  }
}
function doorFrames() {
  for (const d of doors) {
    if (d.kind === 'window' || d.tex === 'paneDoor') continue;
    const vert = (d.z1 - d.z0) > (d.x1 - d.x0) + 0.01, w = vert ? d.z1 - d.z0 : d.x1 - d.x0, b = d.f * FH, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2;
    const key = d.tex === 'cafeDoor' ? 'sus' : /glass|metal/i.test(d.tex) ? 'legs' : 'frame', put = (u, y, su, sy) => vert ? B.box(key, cx, b + y, cz + u, 0.55, sy, su, 0, 'fit', 63 - 32) : B.box(key, cx + u, b + y, cz, su, sy, 0.55, 0, 'fit', 63 - 32);
    const thin = (k, u, y, su, sy, t, fc = 63) => vert ? B.box(k, cx, b + y, cz + u, t, sy, su, 0, 'fit', fc) : B.box(k, cx + u, b + y, cz, su, sy, t, 0, 'fit', fc);
    if (d.tex === 'cafeDoor') {
      const mid = w >= 3 ? 2 : w - .1, top = d.noLintel ? CEILY : 2.15; for (const q of [-1, 1]) { thin('sus', q * (w / 2 - .02), top / 2, .06, top, .14); if (w >= 3) thin('sus', q * (mid / 2 + .02), top / 2, .06, top, .14); }
      thin('sus', 0, 2.13, w, .08, .12); if (w >= 3) for (const q of [-1, 1]) thin('sus', q * (mid / 2 + (w - mid) / 4), .07, (w - mid) / 2, .14, .1);
      if (d.noLintel) { thin('sus', 0, CEILY - .04, w, .08, .12); thin('paneGlass', 0, (2.17 + CEILY - .08) / 2, w - .08, CEILY - .08 - 2.17, .01, vert ? 4 : 1); }
      continue;
    }
    if (d.noLintel) {          // 바닥에서 천장까지 오는 나무 틀 + 문 위 유리
      for (const q of [-1, 1]) put(q * (w / 2), CEILY / 2, .12, CEILY); for (const [y, h] of [[2.145, .11], [CEILY - .06, .12]]) vert ? B.box(key, cx, b + y, cz, .55, h, w + .1) : B.box(key, cx, b + y, cz, w + .1, h, .55);
      thin('paneGlass', 0, (2.2 + CEILY - .12) / 2, w - .12, CEILY - .12 - 2.2, .01, vert ? 4 : 1); continue;
    }
    for (const q of [-1, 1]) put(q * (w / 2), 1.045, 0.1, 2.09);
    B.box(key, cx, b + 2.14, cz, vert ? 0.55 : w + 0.1, 0.1, vert ? w + 0.1 : 0.55);
  }
}
export function doorAnim(d) {
  if (d.hinges) { for (const [p, k] of d.hinges) p.rotation.y = k * d.open * 1.5; return; }
  if (d.hinge) { d.hinge.rotation.y = d.hingeDir * d.open * 1.5; return; }
  if (!d.slideParts) return;
  if (d.split) { d.slideParts[0].position.x = -d.slideW / 2 - d.open * d.slideW * 0.92; d.slideParts[1].position.x = d.slideW / 2 + d.open * d.slideW * 0.92; }
  else d.slideParts[0].position.x = (d.slideBase || 0) + d.open * d.slideW * (d.kind === 'window' ? 0.95 : 0.9);
}

/* ======================================================= */
/* 방 좌표계: a = 칠판 벽에서 떨어진 거리, s = 칠판 벽을 따라간 거리 */
function frame(r, front0) {
  const mir = front0.endsWith('~'), front = front0[0];                  // '~' = 좌우를 뒤집은 방
  const f = r.f, b = f * FH, ew = front === 'W' || front === 'E';
  const A = ew ? r.x1 - r.x0 : r.z1 - r.z0, Sw = ew ? r.z1 - r.z0 : r.x1 - r.x0;
  const th = { W: 0, E: Math.PI, N: -Math.PI / 2, S: Math.PI / 2 }[front];
  const P = (a, s0, s = mir ? Sw - s0 : s0) => front === 'W' ? [r.x0 + a, r.z0 + s] : front === 'E' ? [r.x1 - a, r.z1 - s] : front === 'N' ? [r.x1 - s, r.z0 + a] : [r.x0 + s, r.z1 - a];
  const F = {
    r, f, b, A, S: Sw, th, P,
    raw(key, a, s, y, da, h, ds, rot = 0) { const [x, z] = P(a, s); B.box(key, x, b + y, z, da, h, ds, mir ? th - rot : th + rot); },
    box(key, a, s, y, da, h, ds, rot = 0) { if (!rot && /^(deskTop|deskWhite|wood)$/.test(key) && Math.abs(y - h / 2) < .03 && h > .3 && h < .95 && Math.max(da, ds) > .85) return this.table(key, a, s, da, h, ds); this.raw(key, a, s, y, da, h, ds, rot); },
    // 상판 + 앞가림판 + 다리(긴 탁자는 가운데에도). 사무용 책상은 한쪽에 서랍
    table(key, a, s, da, h, ds) {
      const low = h < .6, T = low ? .04 : .035, top = key === 'wood' ? 'wood' : key, L = low ? .05 : .04, ix = da / 2 - .06, iz = ds / 2 - .06, long = Math.max(da, ds), ld = da >= ds, nl = Math.max(2, Math.round(long / 1.9) + 1);
      this.raw(top, a, s, h - T / 2, da, T, ds); this.raw('legs', a, s, h - T - .02, da - .08, .035, ds - .08);
      for (let k = 0; k < nl; k++) for (const q of [-1, 1]) { const u = -1 + 2 * k / (nl - 1); this.raw(low ? top : 'legs', a + (ld ? u : q) * ix, s + (ld ? q : u) * iz, (h - T) / 2, L, h - T, L); }
      if (key === 'deskTop' && !low && Math.min(da, ds) < .95 && long < 1.7) { const e = long / 2 - .25; this.raw('gray', a + (ld ? e : 0), s + (ld ? 0 : e), .36, ld ? .4 : da - .1, .6, ld ? ds - .1 : .4); for (const y of [.2, .4, .58]) { this.raw('dark', a + (ld ? e : 0), s + (ld ? 0 : e), y, ld ? .41 : da - .09, .012, ld ? ds - .09 : .41); } this.raw('gray', a + (ld ? -.1 : 0), s + (ld ? 0 : -.1), .5, ld ? long - .55 : .02, .36, ld ? .02 : long - .55); }
      if (key === 'wood' && h > .8) { this.raw('wood', a, s, .22, da - .16, .03, ds - .16); }
    },
    // 교탁: 앞판·옆판에 비스듬한 상판, 뒤는 비어 있음
    lectern(a, s) {
      const w = 1.0, d = .5; this.raw('laminD', a + d / 2 - .02, s, .54, .035, 1.02, w); for (const q of [-1, 1]) this.raw('laminD', a, s + q * (w / 2 - .02), .52, d, 1.0, .035);
      this.raw('laminD', a, s, .62, d - .06, .03, w - .08); this.raw('laminD', a, s, .04, d, .05, w); this.raw('deskTop', a, s, 1.055, d + .1, .035, w + .08); this.raw('legs', a - d / 2 - .03, s, 1.085, .02, .03, w); this.raw('dark', a + .02, s + .28, 1.09, .2, .03, .28); this.col(a - .3, s - .52, a + .3, s + .52);
    },
    col(a0, s0, a1, s1) { const p = P(a0, s0), q = P(a1, s1); addCollider(f, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])); },
    solid(key, a, s, y, da, h, ds) { this.box(key, a, s, y, da, h, ds); this.col(a - da / 2, s - ds / 2, a + da / 2, s + ds / 2); },
    // 벽에 붙는 판: which = front(칠판벽) / back / left(s=0) / right(s=S)
    plane(mat, w, h, a, s, y, which = 'front') {
      const rot = { front: th + Math.PI / 2, back: th - Math.PI / 2, left: mir ? th + Math.PI : th, right: mir ? th : th + Math.PI }[which];
      const [x, z] = P(a, s); return plane(S, mat, w, h, x, b + y, z, rot);
    },
    chair(a, s, rot = 0, fallen = false) { const [x, z] = P(a, s); chair(f, x, z, mir ? th - rot : th + rot, fallen); },
    desk(a, s, rot = 0) { const [x, z] = P(a, s); desk(f, x, z, mir ? th - rot : th + rot); },
    hide(a, s, which, label) {
      // which: 앞면이 향하는 쪽 (front = 칠판 쪽을 봄)
      const face = { front: th - Math.PI / 2, back: th + Math.PI / 2, left: mir ? th : th + Math.PI, right: mir ? th + Math.PI : th }[which];
      const [x, z] = P(a, s); cabinetHide(f, x, z, face, r, label);
    },
    pt(a, s, y) { const [x, z] = P(a, s); return new THREE.Vector3(x, b + y, z); },
  };
  return F;
}

function desk(f, x, z, rot = 0) {
  const b = f * FH, c = Math.cos(rot), s = Math.sin(rot);
  B.box('deskWhite', x, b + 0.72, z, 0.5, 0.03, 0.65, rot);
  B.box('gray', x, b + 0.62, z, 0.44, 0.14, 0.58, rot, 'fit', 1 + 2 + 4 + 8 + 32);
  for (const [dx, dz] of [[-0.21, -0.29], [0.21, -0.29], [-0.21, 0.29], [0.21, 0.29]]) B.box('legs', x + dx * c + dz * s, b + 0.35, z - dx * s + dz * c, 0.03, 0.7, 0.03, rot);
  addCollider(f, x - 0.27, z - 0.33, x + 0.27, z + 0.33);
}
function chair(f, x, z, rot = 0, fallen = false, K = 'chair') {
  const b = f * FH;
  if (fallen) { B.box('chair', x, b + 0.2, z, 0.4, 0.03, 0.4, rot + 0.3); B.box('chair', x + 0.2, b + 0.1, z, 0.03, 0.2, 0.38, rot); B.box('legs', x - 0.1, b + 0.05, z, 0.4, 0.03, 0.03, rot); return; }
  B.box(K, x, b + 0.44, z, 0.38, 0.03, 0.38, rot);
  const c = Math.cos(rot), s = Math.sin(rot);
  B.box(K, x + 0.18 * c, b + 0.72, z - 0.18 * s, 0.03, 0.4, 0.36, rot);
  for (const [dx, dz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) B.box('legs', x + dx * c + dz * s, b + 0.22, z - dx * s + dz * c, 0.025, 0.44, 0.025, rot);
}
function addMirror(m, f) { m.userData.floor = f; (props.mirrors || (props.mirrors = [])).push(m); return m; }
function stool(f, x, z) { const b = f * FH; for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) if (grid[f][idx(Math.floor((x + dx) / C), Math.floor((z + dz) / C))] !== OPEN) return; B.box('dark', x, b + 0.62, z, 0.32, 0.04, 0.32); B.box('legs', x, b + 0.3, z, 0.05, 0.6, 0.05); B.box('legs', x, b + 0.02, z, 0.3, 0.03, 0.3); }
function cabinetHide(f, x, z, face, room, label = '캐비닛') {
  const b = f * FH, w = 0.9, d = 0.55, h = 1.95;
  B.box('metal', x, b + h / 2, z, w, h, d, face, 'fit', 2 + 4 + 8 + 16);
  const fx = x + Math.sin(face) * (d / 2 + 0.005), fz = z + Math.cos(face) * (d / 2 + 0.005);
  B.box('cabinet', fx, b + h / 2, fz, w, h, 0.01, face, 'fit', 1);
  const hw = Math.abs(Math.cos(face)) > 0.5 ? [w / 2, d / 2] : [d / 2, w / 2];
  addCollider(f, x - hw[0], z - hw[1], x + hw[0], z + hw[1]);
  const o = add('hide', fx, b + 1.2, fz, label, { x, z, face, f, room, out: { x: x + Math.sin(face) * 0.85, z: z + Math.cos(face) * 0.85 } });
  hides.push(o);
}
function battery(f, x, y, z) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), new THREE.MeshLambertMaterial({ color: 0x2a6a2a, emissive: 0x0c2a0c })); m.rotation.z = Math.PI / 2; g.add(m);
  const m2 = m.clone(); m2.position.z = 0.07; g.add(m2);
  g.position.set(x, f * FH + y, z); S.add(g);
  add('battery', x, f * FH + y, z, '건전지', { mesh: g });
}
const boardCache = {}, RN = Math.random;
// 흰 칠판(보드마카 손글씨). print: 인쇄해서 붙인 안내판
function boardTex(lines, w = 200, h = 72, print = false) {
  const k = lines.join('|') + print; if (boardCache[k]) return boardCache[k];
  const t = textTexture(w, h, print ? '#cfd2cc' : '#d3d8d5', (g) => {
    if (!print) { g.fillStyle = 'rgba(40,60,110,0.05)'; for (let i = 0; i < 26; i++) g.fillRect(RN() * w, RN() * h, 14 + RN() * 60, 2 + RN() * 3); }
    g.fillStyle = '#7a7e80'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
    let y = 6; lines.forEach((l, i) => { const red = l.startsWith('!'), q = l.replace(/^!/, ''); if (print) { g.font = '11px Galmuri11, monospace'; g.fillStyle = red ? '#8e2420' : '#22262c'; g.fillText(q, 9, 17 + i * 15); return; } const sz = i ? 13 : 16; write(g, q, 9 + (i % 2) * 3, y, sz, { pen: 1, w: i ? 1.15 : 1.5, color: red ? '150,34,30' : i % 2 ? '30,44,96' : '26,26,30', seed: 3 + i * 7 + q.length }); y += sz + 6; });
  });
  return (boardCache[k] = new THREE.MeshLambertMaterial({ map: t }));
}
// 초록 칠판. items: [글, x, y, 크기, 색(w 흰 / y 노랑 / r 빨강 / b 파랑)]  없으면 지운 자국만
const chalkCache = {}, CHK = { w: '226,230,218', y: '222,206,112', r: '214,120,108', b: '132,172,206' };
function chalkTex(items, draw, w = 200, h = 120) {
  const k = JSON.stringify(items) + (draw || ''); if (chalkCache[k]) return chalkCache[k];
  const t = textTexture(w, h, '#1f3a2a', (g) => {
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${RN() < 0.5 ? '200,220,200' : '6,16,10'},${RN() * 0.07})`; g.fillRect(RN() * w | 0, RN() * h | 0, 2 + RN() * 9 | 0, 1); }
    for (let i = 0; i < 7; i++) { const x = RN() * w * .8, y = 8 + RN() * (h - 30), L = 30 + RN() * 60, a = (RN() - .5) * .5; for (let q = 0; q < L; q += 2) { g.fillStyle = `rgba(214,226,214,${.03 + RN() * .05})`; g.fillRect(x + q, y + q * a, 3, 11); } }      // 지우개 자국
    for (const [q, x, y, z, c = 'w'] of items) write(g, q, x, y, z, { color: CHK[c], seed: x + y * 3 + z, w: Math.max(1.3, z * .1) });
    draw && DOODLE[draw](g, w, h);
    g.fillStyle = '#5c4028'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
  });
  return (chalkCache[k] = new THREE.MeshLambertMaterial({ map: t }));
}
const ln = (g, p, c = 'w', w = 1.5) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); chalkSeg(g, p, 0, L, w, CHK[c], RN); }, cir = (x, y, r, a = 0, b = 6.4) => Array.from({ length: 20 }, (_, i) => [x + Math.cos(a + (b - a) * i / 19) * r, y + Math.sin(a + (b - a) * i / 19) * r]);
const DOODLE = {
  cat(g) { ln(g, cir(158, 82, 16)); ln(g, [[146, 72], [146, 58], [156, 67]]); ln(g, [[162, 67], [171, 58], [171, 73]]); ln(g, [[152, 80], [153, 83]]); ln(g, [[164, 80], [165, 83]]); ln(g, [[153, 90], [158, 87], [163, 90]]); ln(g, [[136, 84], [147, 86]]); ln(g, [[170, 86], [181, 84]]); },
  graph(g) { ln(g, [[104, 22], [104, 104], [188, 104]]); ln(g, [[108, 98], [126, 92], [142, 78], [156, 54], [168, 34], [184, 28]], 'y'); ln(g, [[156, 54], [156, 104]], 'r'); ln(g, [[168, 34], [168, 104]], 'r'); },
  orbit(g) { ln(g, Array.from({ length: 30 }, (_, i) => [140 + Math.cos(i * .22) * 46, 66 + Math.sin(i * .22) * 26])); ln(g, cir(118, 66, 5), 'y'); ln(g, [[118, 66], [172, 46], [180, 78], [118, 66]], 'b'); },
  coil(g) { for (let i = 0; i < 6; i++) ln(g, cir(116 + i * 11, 70, 13, -2, 2.2)); ln(g, [[104, 100], [104, 84]]); ln(g, [[174, 84], [174, 100], [104, 100]]); ln(g, [[182, 70], [194, 70]], 'r', 3); },
  tic(g) { for (const x of [150, 164]) ln(g, [[x, 60], [x, 102]]); for (const y of [74, 88]) ln(g, [[136, y], [178, y]]); ln(g, cir(143, 67, 5)); ln(g, cir(157, 81, 5)); ln(g, [[166, 62], [176, 72]]); ln(g, [[176, 62], [166, 72]]); ln(g, [[138, 92], [147, 100]]); ln(g, [[147, 92], [138, 100]]); },
};
// 교실마다 다른 칠판: [왼쪽, 오른쪽]
const CLASS_CHK = {
  '1-1': [[['물리 보고서 월요일 1교시', 12, 12, 14], ['안 내면 0점!!', 26, 34, 18, 'y'], ['2번 7번 19번 아직 안 냄', 12, 64, 12]], [['주번 이도윤 정하은', 12, 12, 13], ['떠든 사람', 12, 34, 13, 'r'], ['도현 도현 도현', 30, 52, 13], ['재혁', 30, 70, 13]], 'tic'],
  '1-2': [[['수학 84쪽~87쪽', 12, 14, 16], ['월요일 검사함', 12, 38, 14]], [['주번 오세훈 문지아', 12, 12, 13], ['우리반 이어달리기 2등', 12, 36, 14, 'y']], 'cat'],
  '1-3': [[], [['주번 최서아 한지후', 12, 12, 13], ['창문 잠그고 가기', 12, 36, 14, 'y'], ['지각 벌금 월요일까지', 12, 62, 12]]],
  '1-4': [[['생명 시험범위', 12, 12, 15], ['52쪽~97쪽 + 프린트', 16, 34, 13], ['막전위 그래프 꼭 봐', 16, 56, 13, 'y']], [['주번 강이준 배수민', 12, 12, 13], ['에어컨 끄기', 12, 38, 14, 'r']]],
  '1-5': [[['영어 단어 시험 40~42', 12, 14, 14], ['재시 점심시간 교무실', 12, 38, 13]], [['주번 윤채원 남기훈', 12, 12, 13]], 'cat'],
  '2-1': [[['탐구 발표 순서', 12, 12, 15], ['1 신유나', 20, 34, 13], ['2 서윤재', 20, 52, 13], ['3 조민규', 20, 70, 13]], [['주번 신유나 조민규', 12, 12, 13], ['진로 상담 신청서', 12, 38, 13, 'y']]],
  '2-2': [[['화학 적정 계산', 12, 12, 14], ['n = M x V', 22, 34, 16, 'y']], [['주번 홍다은 임재윤', 12, 12, 13], ['내일 체육복', 12, 38, 14]]],
  '2-3': [[['생일 축하해', 42, 24, 22, 'y'], ['2-3 일동', 118, 66, 13]], [['주번 권나연 유승우', 12, 12, 13], ['사물함 비우지 말 것', 12, 40, 13, 'r']]],
  '2-4': [[['적분 넓이', 12, 12, 14], ['S = F(b)-F(a)', 10, 34, 13]], [['주번 안예린 송지호', 12, 12, 13], ['쪽지시험 재시 6명', 12, 38, 13]], '', 'graph'],
  '3-1': [[['수능 끝났다', 22, 20, 26, 'y'], ['원서 상담 번호순', 24, 62, 13]], [['주번 없음', 12, 12, 13], ['책 버릴 사람 뒤에', 12, 36, 13]]],
  '3-2': [[['교과서 반납', 12, 14, 16], ['월요일까지 1층 창고', 12, 38, 13]], [['졸업앨범 확인', 12, 14, 14], ['틀린 이름 표시하기', 12, 36, 13, 'r']]],
  '3-3': [[['면접 연습 3시 상담실', 12, 14, 14], ['박 김 이 정', 22, 38, 14]], [['3년 동안 고마웠다', 14, 30, 17, 'y'], ['담임', 140, 62, 13]]],
};
// 뒤 게시판: 코르크판에 꽂힌 종이들
const corkCache = [];
function corkTex(n) {
  const k = n % 4; if (corkCache[k]) return corkCache[k]; const W2 = 200, H2 = 100;
  const t = textTexture(W2, H2, '#6e5236', (g) => {
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${RN() < .5 ? '40,26,14' : '150,116,78'},${RN() * .35})`; g.fillRect(RN() * W2 | 0, RN() * H2 | 0, 1, 1); }
    const pap = (x, y, w, h, c, fn) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((RN() - .5) * .09); g.translate(-w / 2, -h / 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(1, 2, w, h); g.fillStyle = c; g.fillRect(0, 0, w, h); fn(w, h); g.fillStyle = ['#8c2a24', '#2c4a7c', '#a88a2c'][RN() * 3 | 0]; g.fillRect(w / 2 - 1, 1, 3, 3); g.restore(); };
    pap(8, 8, 58, 74, '#c9c8bc', (w, h) => { g.fillStyle = '#3a4a66'; g.fillRect(3, 6, w - 6, 9); g.fillStyle = 'rgba(40,40,50,.5)'; for (let i = 0; i < 8; i++) g.fillRect(3, 18 + i * 7, w - 6, 1); for (let i = 0; i < 6; i++) g.fillRect(3 + i * 10.3, 16, 1, h - 22); g.fillStyle = 'rgba(30,30,40,.7)'; for (let i = 0; i < 35; i++) g.fillRect(5 + (i % 5) * 10.3, 21 + (i / 5 | 0) * 7, 4 + RN() * 4, 2); });
    if (k !== 1) pap(74, 10, 40, 52, '#bdb48e', (w) => { g.fillStyle = '#5a2a20'; g.fillRect(4, 7, w - 8, 5); g.fillStyle = 'rgba(30,30,30,.6)'; for (let i = 0; i < 9; i++) g.fillRect(4, 16 + i * 4, 14 + RN() * 17, 1); });
    if (k !== 2) pap(122, 12, 30, 36, '#a9bbc4', (w, h) => { g.fillStyle = '#31506a'; g.fillRect(3, 5, w - 6, h - 14); g.fillStyle = '#c9d2d2'; g.fillRect(9, 11, 5, 5); g.fillRect(17, 13, 5, 5); });
    pap(158, 14, 32, 44, '#cfcabc', (w) => write(g, ['알바 구함', '우산 주인', '스터디', '분실물'][k], 2, 9, 7, { pen: 1, w: .8, color: '30,30,36' }));
    if (k % 2) pap(84, 66, 70, 26, '#c8b0aa', () => write(g, ['', '체육대회 반티 투표', '', '축제 부스 모집'][k], 3, 8, 8, { pen: 1, w: .8, color: '90,24,24' }));
    g.fillStyle = '#3e2c1a'; g.fillRect(0, 0, W2, 3); g.fillRect(0, H2 - 3, W2, 3); g.fillRect(0, 0, 3, H2); g.fillRect(W2 - 3, 0, 3, H2);
  });
  return (corkCache[k] = new THREE.MeshLambertMaterial({ map: t }));
}
function signTex(text, bg = '#2a3a5a', fg = '#e8e8e0', w = 64) {
  const t = textTexture(w, 14, bg, (g) => { g.fillStyle = fg; g.font = '9px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText(text, w / 2, 10); });
  return new THREE.MeshLambertMaterial({ map: t, emissive: 0x101010, emissiveMap: t });
}

/* ---------- 가구 배치 ---------- */
function bust(x, y, z, th) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x85837c }), a = (geo, px, py, pz, sx = 1, sy = 1, sz = 1) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.scale.set(sx, sy, sz); q.castShadow = true; g.add(q); };
  a(new THREE.CylinderGeometry(.1, .13, .08, 10), 0, .04, 0); a(new THREE.SphereGeometry(.2, 10, 8), 0, .17, 0, 1.15, .75, .7); a(new THREE.CylinderGeometry(.055, .075, .16, 8), 0, .34, .01); a(new THREE.SphereGeometry(.12, 10, 9), 0, .5, .02, .88, 1.2, 1); a(new THREE.SphereGeometry(.13, 9, 7), 0, .55, -.02, .95, .95, .98); a(new THREE.BoxGeometry(.03, .07, .04), 0, .49, .14); a(new THREE.BoxGeometry(.13, .02, .04), 0, .54, .12);
  g.position.set(x, y, z); g.rotation.y = th + Math.PI / 2 + .5; S.add(g); return g;
}
function furnish({ r, kind, front, o }) {
  const F = frame(r, front), fn = FURN[kind];
  if (fn) fn(F, o, r); if (DRESS[kind]) DRESS[kind](F, { S, M, B, addCollider });
  // 문 위 방 이름 표찰 (복도 쪽)
}

const SUBJ_BOARD = {
  '생명과학': [[['유전자 발현 조절', 12, 12, 15], ['젖당 있을 때 / 없을 때', 14, 38, 13], ['억제 단백질이 떨어짐', 14, 58, 13, 'y']], [['초파리 배지 새로 만들기', 12, 14, 13], ['담당 3모둠', 12, 36, 13]]],
  '화학교과': [[['반응 속도', 12, 12, 16], ['v = k[A]²[B]', 14, 36, 15, 'y'], ['온도 10도에 2배', 14, 62, 13]], [['다음 주 적정 실험', 12, 14, 14], ['실험복 안 입으면 퇴실', 12, 38, 13, 'r']]],
  '물리교과': [[['전자기 유도', 12, 12, 16], ['자석이 멈추면 0', 12, 88, 12, 'y']], [['금요일 발표 순서', 12, 14, 14], ['4조부터 거꾸로', 16, 36, 13]], '', 'coil'],
  '영어교과': [[['Debate topic', 12, 12, 13], ['Should AI have rights?', 12, 36, 12, 'y'], ['For  /  Against', 12, 60, 13]], [['2분 넘으면 감점', 12, 16, 14, 'r']]],
  '지구과학': [[['케플러 2법칙', 12, 12, 15], ['같은 시간', 12, 92, 12, 'y'], ['같은 넓이', 74, 94, 12, 'y']], [['야간 관측 신청 마감', 12, 14, 13], ['날 흐리면 취소', 12, 36, 13]], '', 'orbit'],
  '수학': [[['정적분과 넓이', 12, 12, 13]], [['경시반 7교시', 12, 14, 15], ['3번 풀이 다시 해 오기', 12, 40, 13, 'y']], '', 'graph'],
};
const FURN = {
  class(F, o, r) {
    const subj = o.cls ? null : Object.keys(SUBJ_BOARD).find(k => (o.subj || '').startsWith(k.slice(0, 2)));
    const [cL, cR, dR, dL] = CLASS_CHK[o.cls] || SUBJ_BOARD[subj] || [[['보고서 양식 홈페이지에', 12, 14, 13]], []];
    // 앞벽: 가운데 스마트 칠판 + 양옆 초록 분필 칠판
    const sw = 2.0, cw = Math.min(2.0, (F.S - 1.2 - sw) / 2 - 0.1), off = sw / 2 + 0.1 + cw / 2;
    F.box('legs', 0.05, F.S / 2, 1.5, 0.08, 1.3, sw + 0.12);                                      // 스마트 칠판 테두리
    F.plane(M.smartScreen, sw, 1.18, 0.1, F.S / 2, 1.5);                                          // 꺼진 화면
    F.box('legs', 0.1, F.S / 2, 0.78, 0.14, 0.12, 0.5);                                           // 아래 스피커 바
    F.plane(chalkTex(cL, dL), cw, 1.2, 0.03, F.S / 2 - off, 1.5);
    F.plane(chalkTex(cR, dR), cw, 1.2, 0.03, F.S / 2 + off, 1.5);
    for (const d of [-off, off]) F.box('legs', 0.07, F.S / 2 + d, 0.86, 0.1, 0.03, cw);            // 분필 받침
    F.plane(M.clock, 0.38, 0.38, 0.03, F.S / 2, 2.6);
    F.lectern(1.3, F.S / 2);                                                  // 교탁
    F.solid('deskTop', 1.0, F.S - 1.0, 0.38, 0.8, 0.76, 1.4);                 // 교사 책상
    let k = 0;
    for (let a = 2.6; a < F.A - 1.5; a += 1.35) for (const s of classCols(F.S)) {
      F.desk(a, s); const fallen = rnd() < 0.05; F.chair(a + 0.48, s, 0, fallen);
      if (rnd() < 0.3) F.box(rnd() < 0.5 ? 'paper' : 'books', a, s + (rnd() - 0.5) * 0.2, 0.76, 0.22, 0.04, 0.3, rnd());
      k++;
    }
    // 뒤쪽 사물함 줄 + 게시판
    const n = Math.floor((F.S - 1.6) / 0.5);
    const nl = Math.floor((F.S - 2.6) / 0.5);
    for (let i = 0; i < nl; i++) F.box('lockW', F.A - 0.25, 1.45 + i * 0.5, 0.6, 0.5, 1.2, 0.48);
    F.col(F.A - 0.5, 1.2, F.A, 1.2 + nl * 0.5);
    F.plane(M.poster, 0.7, 0.9, F.A - 0.02, F.S - 0.6, 1.9, 'back');
    F.plane(corkTex((r?.x0 * 7 | 0) + F.f), 1.8, 0.9, F.A - 0.02, F.S / 2 + 0.4, 1.95, 'back');
    F.hide(F.A - 0.35, F.S - 0.55, 'front', '청소함');
    if (rnd() < 0.45) { const [x, z] = F.P(1.0, F.S - 1.0); battery(F.f, x, 0.8, z); }
  },
  lab(F, o) {
    const T = { bio: ['생명과학 실험', '!광학현미경: 저배율부터', '양파 표피세포 관찰'], chem: ['화학 실험', '!흄후드 가동 확인', '산-염기 적정 / 페놀프탈레인'], phys: ['물리 실험', '!레이저 직접 보지 말 것', '단진자 주기 측정'], earth: ['지구과학 실험', '광물 판별 - 조흔색, 경도', '!지진계 기록 확인'] }[o.type];
    F.plane(boardTex(T), Math.min(F.S - 2, 4.6), 1.3, 0.03, F.S / 2, 1.5);
    F.plane(M.clock, 0.38, 0.38, 0.03, F.S - 1, 2.6);
    F.solid('labTop', 1.2, F.S / 2, 0.45, 0.8, 0.9, 2.2);   // 교사용 실험대
    const benches = o.benches || [3.0, 5.3, 7.6].filter(a => a < F.A - 1.4).flatMap(a => [[a, F.S * 0.28], [a, F.S * 0.72]]);
    for (const [a, s] of benches) {
      F.box('cabinet', a, s, 0.42, 1.2, 0.84, 2.4); F.box('labTop', a, s, 0.88, 1.3, 0.05, 2.5); F.col(a - 0.65, s - 1.25, a + 0.65, s + 1.25);
      F.box('sink', a, s, 0.92, 0.35, 0.04, 0.4); F.box('legs', a, s + 0.15, 1.05, 0.03, 0.3, 0.03);
      for (const [da, ds] of [[-0.95, -0.7], [-0.95, 0.7], [0.95, -0.7], [0.95, 0.7]]) { const [x, z] = F.P(a + da, s + ds); stool(F.f, x, z); }
      // 실험 기구
      for (let k = 0; k < 3; k++) {
        const ds = -0.9 + k * 0.9, da = (rnd() - 0.5) * 0.5;
        if (o.type === 'bio') { F.box('dark', a + da, s + ds, 0.98, 0.18, 0.16, 0.22); F.box('dark', a + da, s + ds, 1.15, 0.05, 0.22, 0.05); }
        else if (o.type === 'chem') { F.box('glass', a + da, s + ds, 1.0, 0.1, 0.2, 0.1); F.box('glass', a + da + 0.15, s + ds, 0.96, 0.07, 0.12, 0.07); }
        else if (o.type === 'phys') { F.box('legs', a + da, s + ds, 1.1, 0.03, 0.4, 0.03); F.box('legs', a + da, s + ds + 0.15, 1.3, 0.03, 0.03, 0.35); F.box('metal', a + da, s + ds + 0.3, 1.0, 0.05, 0.05, 0.05); }
        else { F.box('gray', a + da, s + ds, 0.94, 0.25, 0.06, 0.18); F.box('bone', a + da + 0.05, s + ds, 0.99, 0.06, 0.05, 0.06); }
      }
    }
    // 옆벽: 유리 시약장 / 기구장
    const sideEnd = o.side || F.A - 1;
    for (let a = 2; a < sideEnd; a += 1.25) { F.box('cabinet', a, 0.3, 1.0, 1.15, 2.0, 0.55); F.box('glass', a, 0.585, 1.4, 1.1, 1.1, 0.02); }
    F.col(1.4, 0, Math.min(sideEnd, F.A - 1) + 0.6, 0.6);
    // 흄후드 (뒤 구석)
    { const [ha, hs] = o.hood || [F.A - 0.45, F.S - 1.1];
      F.box('white', ha, hs, 1.1, 0.85, 2.2, 1.7); F.box('glass', ha - 0.44, hs, 1.35, 0.02, 0.8, 1.5); F.col(ha - 0.45, hs - 0.85, ha + 0.45, hs + 0.85); }
    if (o.type === 'bio') {
      // 인체 골격 모형 + 표본 선반
      const [x, z] = F.P(F.A - 0.6, 0.9); skeleton(F.f, x, z);
      F.box('jars', F.A - 0.3, 2.6, 1.0, 0.45, 2.0, 2.2); F.col(F.A - 0.55, 1.5, F.A, 3.7);
    }
    if (o.type === 'chem') { F.box('red', 1.0, F.S - 0.35, 0.9, 0.5, 1.8, 0.5); F.box('yellow', 1.0, F.S - 0.35, 1.9, 0.3, 0.2, 0.3); F.col(0.75, F.S - 0.6, 1.25, F.S); }   // 비상 샤워기
    if (o.type === 'phys') { F.box('metal', F.A - 0.4, 2.5, 0.5, 0.7, 1.0, 2.4); F.box('dark', F.A - 0.4, 1.9, 1.2, 0.4, 0.35, 0.5); F.box('dark', F.A - 0.4, 3.0, 1.2, 0.4, 0.35, 0.5); F.col(F.A - 0.75, 1.3, F.A, 3.7); }
    if (o.type === 'earth') {
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0x3a6a8a })); g.position.copy(F.pt(F.A - 0.6, 2.6, 1.25)); S.add(g);
      F.solid('wood', F.A - 0.6, 2.6, 0.45, 0.6, 0.9, 0.6);
      F.box('panel', F.A - 0.3, 1.2, 1.1, 0.45, 1.1, 1.2);
    }
    F.hide(1.0, 0.33, 'right', '실험복 장');
    { const [x, z] = F.P(1.2, F.S / 2 + 0.6); battery(F.f, x, 0.95, z); }
  },
  corr() { }, corrH() { }, corrB() { }, hall() { },
  office(F, o) {
    for (let a = 1.6; a < F.A - 1.2; a += 2.6) for (const s of [1.6, F.S - 1.6]) {
      if (s < 0 || F.S < 4.5 && s > 2) continue;
      F.box('deskTop', a, s, 0.38, 1.3, 0.76, 0.7); F.col(a - 0.65, s - 0.35, a + 0.65, s + 0.35);
      F.box('monitor', a, s + (s < F.S / 2 ? -0.18 : 0.18), 1.0, 0.5, 0.35, 0.05);
      F.box('paper', a + 0.4, s, 0.8, 0.25, 0.08, 0.3, 0.2);
      F.chair(a, s + (s < F.S / 2 ? 0.6 : -0.6), s < F.S / 2 ? Math.PI / 2 : -Math.PI / 2);
    }
    F.solid('files', F.A - 0.3, F.S / 2, 1.0, 0.5, 2.0, Math.min(2.4, F.S - 1.5));
    F.box('books', 0.3, F.S / 2, 1.0, 0.5, 2.0, Math.min(2.0, F.S - 2.2)); F.col(0, F.S / 2 - 1, 0.55, F.S / 2 + 1);
    F.plane(M.poster, 0.6, 0.8, 0.02, 0.8, 1.8);
    F.hide(F.A - 0.35, F.S - 0.55, 'front', '캐비닛');
  },
  admin(F) { FURN.office(F, {}); F.solid('white', 1.0, F.S - 0.5, 0.55, 1.6, 1.1, 0.6); F.box('dark', 0.5, 1.0, 0.6, 0.5, 1.2, 0.5); },
  gifted(F) { FURN.office(F, {}); F.solid('trophy', 2.6, F.S - 0.3, 0.95, 1.6, 1.9, 0.45); },
  duty(F) {
    F.box('bed', 1.5, F.S / 2, 0.08, 2.0, 0.16, 1.6); F.box('white', 0.7, F.S / 2, 0.2, 0.35, 0.1, 0.8);
    F.box('tv', F.A - 0.3, F.S / 2, 0.85, 0.4, 0.45, 0.55); F.solid('deskTop', F.A - 0.3, F.S / 2, 0.3, 0.55, 0.6, 1.0);
    F.box('sheet', 2.2, F.S / 2 + 0.3, 0.2, 0.8, 0.06, 0.9, 0.4);
    note(...F.pt(1.0, 0.6, 0.5).toArray(), '숙직 일지', '<b>숙직 일지</b>\n\n22:00 실험동 순찰. 이상 없음.\n23:30 학습동 3층 불 꺼짐 확인.\n01:10 <b>천문대 쪽에서 쿵 소리.</b> 옥상 문 잠겨 있음.\n\n(그 뒤로 몇 장이 뜯겨 나갔다)');
    F.box('paper', 1.0, 0.6, 0.02, 0.3, 0.01, 0.22, 0.3);
    F.hide(F.A - 0.35, F.S - 0.55, 'front', '옷장');
  },
  em(F) {
    F.solid('gray', 1.6, F.S / 2, 0.45, 1.2, 0.9, 1.3); F.box('dark', 1.6, F.S / 2, 0.93, 1.24, 0.06, 1.34);
    F.solid('deskTop', F.A - 0.8, F.S / 2, 0.38, 0.7, 0.76, 1.6); F.box('monitor', F.A - 0.95, F.S / 2, 1.0, 0.05, 0.4, 0.6);
    F.chair(F.A - 1.5, F.S / 2, Math.PI);
    F.plane(signTex('SEM 사용 예약제', '#c8c8c0', '#2a2a2a'), 0.8, 0.18, F.A - 0.02, F.S / 2, 1.9, 'back');
  },
  counsel(F) {
    F.solid('sofa', 1.0, F.S / 2, 0.25, 0.8, 0.5, 2.0); F.box('sofa', 0.65, F.S / 2, 0.6, 0.2, 0.5, 2.0);
    F.solid('wood', 2.0, F.S / 2, 0.22, 0.6, 0.44, 1.0); F.box('glass', 2.0, F.S / 2, 0.45, 0.6, 0.02, 1.0);
    F.chair(2.9, F.S / 2 - 0.5, 0); F.chair(2.9, F.S / 2 + 0.5, 0);
    F.plane(M.poster, 0.6, 0.8, F.A - 0.02, F.S / 2, 1.8, 'back');
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 6), M.wood); g.position.copy(F.pt(F.A - 0.5, F.S - 0.5, 0.2)); S.add(g);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 5), M.leaf); pl.position.copy(F.pt(F.A - 0.5, F.S - 0.5, 0.75)); S.add(pl);
  },
  meeting(F) {
    F.solid('deskTop', F.A / 2, F.S / 2, 0.38, F.A - 3, 0.76, 1.6);
    for (let a = 2; a < F.A - 1.5; a += 0.9) { F.chair(a, F.S / 2 - 1.1, Math.PI / 2); F.chair(a, F.S / 2 + 1.1, -Math.PI / 2); }
    F.box('tv', 0.08, F.S / 2, 1.6, 0.1, 1.0, 1.7);
    F.plane(boardTex(['연구 계획 발표 7분 질문 3분', '3조 자료 아직 안 옴', '!별벗 보고서 어디 갔어?']), 3.2, 1.1, F.A - 0.02, F.S / 2, 1.55, 'back');
  },
  gcms(F) {
    // 앞쪽: 분석 장비(GC-MS/MS) 줄, 뒤쪽: 협의 테이블
    for (let s = 0.8; s < F.S - 0.6; s += 1.3) { F.solid('white', 0.5, s, 0.55, 0.8, 1.1, 1.1); F.box('dark', 0.92, s, 0.8, 0.02, 0.3, 0.6); }
    F.box('labTop', 0.5, F.S / 2, 1.12, 0.8, 0.04, F.S - 1);
    F.solid('deskTop', 4.8, F.S / 2, 0.38, 3.2, 0.76, 1.4);
    for (let a = 3.6; a < 6.4; a += 0.85) { F.chair(a, F.S / 2 - 1.0, Math.PI / 2); F.chair(a, F.S / 2 + 1.0, -Math.PI / 2); }
    F.solid('files', F.A - 0.3, F.S / 2, 1.0, 0.5, 2.0, 2.4);
    F.plane(signTex('GC-MS/MS 분석실', '#2a4a6a'), 1.2, 0.26, 0.03, F.S / 2, 2.4);
  },
  art(F) {
    F.plane(boardTex(['손 그리기', '자기 손 말고 짝 손 보고 그리기', '!붓 안 빤 사람 누구야']), Math.min(F.S - 1, 3.4), 1.2, 0.03, F.S / 2, 1.5);
    for (let a = 2.5; a < F.A - 1.5; a += 1.8) for (const s of [1.2, F.S - 1.2]) {
      const [x, z] = F.P(a, s);
      B.box('chairWood', x, F.b + 0.8, z, 0.05, 1.6, 0.05, F.th + 0.3); B.box('chairWood', x, F.b + 0.75, z, 0.04, 1.5, 0.04, F.th - 0.3);
      F.box('cv' + ((a * 10 + s | 0) % 4), a - 0.05, s, 1.2, 0.04, 0.7, 0.55, 0, 'fit'); addCollider(F.f, x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    }
    const [x, z] = F.P(F.A / 2, F.S / 2); B.box('chairWood', x, F.b + 0.5, z, 0.5, 1.0, 0.5); bust(x, F.b + 1.0, z, F.th); addCollider(F.f, x - 0.25, z - 0.25, x + 0.25, z + 0.25);
    F.box('sink', F.A - 0.3, F.S - 0.8, 0.85, 0.5, 0.1, 1.0); F.box('cabinet', F.A - 0.3, F.S - 0.8, 0.4, 0.5, 0.8, 1.0); F.col(F.A - 0.55, F.S - 1.3, F.A, F.S - 0.3);
    F.hide(0.75, 0.33, 'right', '재료장');
  },
  data(F) {
    // 수리데이터분석실: 화이트보드 두 면 + 노트북 테이블
    F.plane(boardTex(['튀는 값 지우지 말고', '왜 튀는지 적기', '!과제 금요일까지']), Math.min(F.S - 0.8, 3.6), 1.2, 0.03, F.S / 2, 1.5);
    F.plane(boardTex(['검사가 양성일 때', '진짜 병일 확률은?']), 3.0, 1.1, 3.5, 0.03, 1.5, 'left');
    for (let a = 2.2; a < F.A - 1; a += 2.2) {
      F.solid('deskWhite', a, F.S / 2, 0.38, 1.2, 0.76, 2.4);
      for (const s of [F.S / 2 - 0.65, F.S / 2 + 0.65]) { F.box('dark', a, s, 0.78, 0.35, 0.02, 0.25, 0.2); F.chair(a + 0.75, s, 0); F.chair(a - 0.75, s, Math.PI); }
    }
    F.box('tv', 0.08, 0.6, 2.2, 0.1, 0.7, 1.1);
  },
  debate(F) {
    // 토론학습실 (음악실 겸용): 업라이트 피아노, 원형으로 놓인 의자, 보면대
    F.plane(boardTex(['합창 연습 수요일 7교시', '2절 들어갈 때 숨 쉬지 말기', '!피아노에 음료수 금지']), 3.8, 1.2, 0.03, F.S / 2, 1.5);
    F.box('piano', 0.45, 1.4, 0.65, 0.6, 1.3, 1.5); F.box('keys', 0.82, 1.4, 0.78, 0.22, 0.04, 1.4, 0); F.col(0, 0.65, 0.8, 2.15);
    add('piano', ...F.pt(0.9, 1.4, 0.9).toArray(), '피아노', {});
    const cx = F.A / 2 + 0.4, cs = F.S / 2;
    for (let k = 0; k < 12; k++) {
      const t = k / 12 * Math.PI * 2, a = cx + Math.cos(t) * 2.4, s = cs + Math.sin(t) * 2.4;
      const [x, z] = F.P(a, s), [qx, qz] = F.P(cx, cs); chair(F.f, x, z, Math.atan2(qz - z, -(qx - x)), rnd() < 0.08);
    }
    for (const [a, s] of [[2.0, 3.6], [2.0, 5.6]]) { const [x, z] = F.P(a, s); B.box('legs', x, F.b + 0.55, z, 0.03, 1.1, 0.03); B.box('dark', x, F.b + 1.1, z, 0.04, 0.3, 0.45, F.th); }
    F.solid('dark', F.A - 0.35, F.S - 1.2, 0.5, 0.6, 1.0, 1.6);                 // 앰프 / 악기장
    F.box('red', F.A - 0.4, 1.2, 0.25, 0.6, 0.5, 0.35); F.box('white', F.A - 0.4, 1.2, 0.5, 0.62, 0.02, 0.37);
    F.hide(F.A - 0.35, 0.55 + 1.6, 'front', '악기장');
  },
  server(F) {
    for (let a = 0.5; a < F.A - 0.4; a += 0.75) F.box('rack', a, 0.35, 1.0, 0.7, 2.0, 0.6);
    F.col(0.15, 0, F.A - 0.3, 0.65);
    F.solid('deskWhite', F.A / 2 - 0.4, F.S - 0.45, 0.38, F.A - 2, 0.76, 0.8);
    for (const a of [F.A / 2 - 1.1, F.A / 2 + 0.3]) { F.box('monitor', a, F.S - 0.3, 1.0, 0.6, 0.4, 0.05); F.chair(a, F.S - 1.2, Math.PI / 2); }
    F.plane(signTex('GPU 서버 - 전원 끄지 마세요', '#6a1a1a'), 1.4, 0.22, F.A / 2, 0.66, 2.25, 'left');
  },
  stack(F) {
    for (let a = 0.6; a < F.A - 0.4; a += 1.1) { F.box('books', a, 0.3, 1.0, 0.9, 2.0, 0.5); F.box('books', a, F.S - 0.3, 1.0, 0.9, 2.0, 0.5); }
    F.col(0, 0, F.A, 0.55); F.col(0, F.S - 0.55, F.A, F.S);
    F.solid('deskTop', F.A / 2, F.S / 2, 0.38, 1.0, 0.76, 0.7);
  },
  toilet(F) {
    // 칸막이: 뒤벽 쪽으로 칸 줄, 앞쪽(문 쪽)에 세면대
    const n = Math.max(2, Math.floor((F.S - 0.4) / 1.3));
    for (let k = 0; k <= n; k++) { const s = 0.2 + k * (F.S - 0.4) / n; F.box('stall', F.A - 1.0, s, 1.0, 2.0, 1.9, 0.05); F.col(F.A - 2.0, s - 0.03, F.A, s + 0.03); }
    for (let k = 0; k < n; k++) {
      const s = 0.2 + (k + 0.5) * (F.S - 0.4) / n; F.box('porcelain', F.A - 0.35, s, 0.2, 0.5, 0.4, 0.4);
      const a = 0.4 + rnd() * 1.1, w = (F.S - 0.4) / n - 0.1;
      const [x, z] = F.P(F.A - 2.0 - Math.sin(a) * w / 2, s - w / 2 + Math.cos(a) * w / 2); B.box('stall', x, F.b + 1.0, z, 0.04, 1.8, w, F.th - a);
    }
    const ns = Math.max(1, Math.floor((F.A - 3.2) / 0.9));
    for (let k = 0; k < ns; k++) { const a = 0.8 + k * 0.9; F.box('sink', a, 0.3, 0.8, 0.5, 0.15, 0.45); }
    F.col(0.4, 0, 0.8 + ns * 0.9, 0.55);
    addMirror(F.plane(M.mirror, Math.max(0.9, ns * 0.9 - 0.1), 1.0, 0.35 + ns * 0.45, 0.03, 1.6, 'left'), F.f);
  },
  toiletS(F) { FURN.toilet(F); },
  duty2() { },
  reagent(F) {
    for (let a = 0.5; a < F.A - 0.3; a += 1.0) { F.box('jars', a, 0.3, 1.0, 0.9, 2.0, 0.5); F.box('jars', a, F.S - 0.3, 1.0, 0.9, 2.0, 0.5); }
    F.col(0, 0, F.A, 0.55); F.col(0, F.S - 0.55, F.A, F.S);
    F.plane(signTex('시약 반출 시 기록 필수', '#a02020'), 1.2, 0.22, 0.03, F.S / 2, 2.2);
  },
  prep(F) {
    F.solid('labTop', 1.2, F.S / 2, 0.45, 1.0, 0.9, 2.0);
    F.solid('cabinet', 1.8, F.S - 0.3, 1.0, 2.0, 2.0, 0.5);
    for (let k = 0; k < 5; k++) F.box('glass', 1.1 + (rnd() - 0.5) * 0.6, F.S / 2 + (rnd() - 0.5) * 1.4, 1.0, 0.1, 0.2, 0.1);
    F.hide(F.A - 0.4, 0.33, 'right', '실험복 장');
  },
  cafeIn(F, o, r) { cafeProps(r, true); },
  cafeIn2(F, o, r) { cafeProps(r, false); },
  bridge(F, o, r) { bridgeProps(r, true); },
  bridge2(F, o, r) { bridgeProps(r, false); },
  maker(F) {
    F.plane(boardTex(['출력 줄 서는 순서', '기어 두 개 / 폰 거치대 / 열쇠', '!톱밥 치우고 가라 제발']), 3.0, 1.1, 0.03, F.S / 2, 1.5);
    for (const a of [2.6, 5.4]) { F.solid('wood', a, F.S / 2, 0.45, 1.4, 0.9, 2.6); F.box('metal', a, F.S / 2 - 0.8, 1.0, 0.3, 0.2, 0.3); F.box('dark', a + 0.3, F.S / 2 + 0.6, 0.95, 0.4, 0.1, 0.2); }
    for (let a = 1.6; a < F.A - 1.4; a += 1.1) { F.box('white', a, F.S - 0.4, 0.45, 0.7, 0.9, 0.6); F.box('glass', a, F.S - 0.4, 1.15, 0.6, 0.5, 0.5); }
    F.col(1.2, F.S - 0.7, F.A - 1.4, F.S);
    F.box('panel', 2.6, 0.04, 1.6, 3.0, 1.0, 0.06);
  },
  history(F) {
    F.plane(boardTex(['해시계는 왜 반구 모양일까', '그림자 끝을 볼 것']), 2.6, 1.1, 0.03, F.S / 2, 1.5);
    for (let a = 2.2; a < F.A - 1; a += 2.2) { F.solid('wood', a, F.S / 2, 0.18, 1.0, 0.36, 2.2); for (const s of [F.S / 2 - 1.4, F.S / 2 + 1.4]) F.box('red', a, s, 0.05, 0.5, 0.1, 0.5); }
    const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 4, 16), M.yellow); g.add(ring); const r2 = ring.clone(); r2.rotation.y = Math.PI / 2; g.add(r2); const r3 = ring.clone(); r3.rotation.x = Math.PI / 2; g.add(r3);
    g.position.copy(F.pt(F.A - 0.7, 0.6, 1.3)); S.add(g); F.solid('wood', F.A - 0.7, 0.6, 0.45, 0.6, 0.9, 0.6);   // 혼천의 모형
  },
  english(F) {
    F.plane(boardTex(['English only!', '듣기 3번까지 하고 쉬기']), 3.6, 1.2, 0.03, F.S / 2, 1.5);
    for (const [a, s] of [[2.6, 2.0], [2.6, F.S - 2.0], [5.6, 2.0], [5.6, F.S - 2.0]]) {
      if (a > F.A - 1.2) continue; const [x, z] = F.P(a, s);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 12), M.deskWhite); t.position.set(x, F.b + 0.74, z); S.add(t); B.box('legs', x, F.b + 0.36, z, 0.06, 0.72, 0.06); addCollider(F.f, x - 0.55, z - 0.55, x + 0.55, z + 0.55);
      for (let k = 0; k < 4; k++) { const q = k / 4 * Math.PI * 2; chair(F.f, x + Math.cos(q) * 0.95, z + Math.sin(q) * 0.95, -q); }
    }
    for (const q of [-.6, .6]) F.solid('books', F.A - 0.3, F.S - 1.5 + q, 1.0, 0.5, 2.0, 1.2);
  },
  fluid(F) {
    F.plane(boardTex(['회전 수조', '가운데 얼음 / 바깥 따뜻한 물', '!물 갈기 당번 2모둠']), 3.6, 1.2, 0.03, F.S / 2, 1.5);
    F.solid('metal', 3.0, F.S / 2, 0.45, 1.2, 0.9, 3.6); F.box('water', 3.0, F.S / 2, 1.01, 1.1, 0.18, 3.5); F.box('glass', 3.0, F.S / 2, 1.05, 1.2, 0.3, 3.6);
    const [x, z] = F.P(6.0, F.S / 2); const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 14), M.glass); tank.position.set(x, F.b + 1.05, z); S.add(tank);
    B.box('metal', x, F.b + 0.45, z, 1.3, 0.9, 1.3); addCollider(F.f, x - 0.65, z - 0.65, x + 0.65, z + 0.65);
    for (let s = 0.7; s < F.S - 0.5; s += 1.4) { F.box('white', F.A - 0.45, s, 0.8, 0.7, 1.6, 1.0); F.box('dark', F.A - 0.81, s, 1.2, 0.02, 0.4, 0.6); }
    F.col(F.A - 0.8, 0.2, F.A, F.S - 0.2);
  },
  grade(F) {
    F.raw('wood', 3.5, F.S - .16, 1.5, 2.6, .04, .28); F.raw('wood', 3.5, F.S - .16, 1.95, 2.6, .04, .28); for (let i = 0; i < 21; i++) for (const y of [1.5, 1.95]) if ((i * 7 + (y > 1.6 ? 3 : 0)) % 9 > 1) F.raw(['navy', 'gray', 'red', 'cream', 'green'][(i / 4 + (y > 1.6 ? 2 : 0) | 0) % 5], 2.32 + i * .118, F.S - .17, y + .17, .09, .29, .22);   // 연도별 성적철
    F.raw('dark', .35, .5, .3, .38, .6, .42); F.raw('paper', .35, .5, .615, .26, .02, .3); F.raw('paper', 4.2, .35, .09, .3, .18, .42); F.raw('paper', 4.55, .35, .05, .3, .1, .42, .2);   // 문서 세단기, 버릴 답안지
    F.solid('deskTop', 1.3, F.S / 2, 0.38, 0.8, 0.76, 1.8); F.box('monitor', 1.1, F.S / 2, 1.0, 0.05, 0.4, 0.55); F.chair(2.0, F.S / 2, 0);
    F.solid('gray', 0.4, F.S - 0.45, 0.55, 0.6, 1.1, 0.7); F.box('dark', 0.71, F.S - 0.45, 0.8, 0.02, 0.2, 0.3);      // 금고
    F.solid('white', F.A - 0.4, 0.6, 0.5, 0.6, 1.0, 0.8); F.box('dark', F.A - .71, .6, .74, .03, .13, .62); F.box('gray', F.A - .71, .6, .3, .02, .22, .66); F.box('gray', F.A - .71, .6, .53, .02, .16, .66); F.box('dark', F.A - .62, .3, 1.03, .16, .06, .16);                                                             // 복합기
    F.solid('files', F.A - 0.3, F.S - 0.8, 1.0, 0.5, 2.0, 1.2);
  },
  lecture(F) {
    F.plane(new THREE.MeshLambertMaterial({ color: 0xdedcd4 }), Math.min(F.S - 3, 7), 3.0 * 0.62, 0.065, F.S / 2, 1.75);
    F.solid('wood', 1.6, F.S - 2.0, 0.55, 0.6, 1.1, 0.8);
    for (let a = 3.5; a < F.A - 0.8; a += 1.25) for (let s = 1.3; s < F.S - 1.0; s += 0.7) if (Math.abs(s - F.S / 2) > 0.6) { F.chair(a, s, 0, rnd() < 0.03); }
    for (let a = 3.0; a < F.A - 0.8; a += 1.25) for (const sc of [(F.S / 2 - 0.6 + 1.0) / 2, (F.S / 2 + 0.6 + F.S - 1.0) / 2]) F.box('deskWhite', a, sc, 0.72, 0.4, 0.04, F.S / 2 - 1.8);
    F.box('dark', F.A - 0.5, F.S / 2, 2.8, 0.4, 0.25, 0.4);
  },
  lobby(F) {
    F.box('trophy', 3.8, 0.3, 1.0, 2.4, 2.0, 0.45); F.col(2.6, 0, 5.0, 0.55);
    F.plane(signTex(SCHOOL, '#1a2a4a', '#e8e0c0', 128), 3.4, 0.5, 4.2, F.S - 0.02, 2.5, 'right');
    F.plane(boardTex(['교육 목표', '탐구 · 조화 · 성실'], 200, 72, true), 2.2, 1.0, 1.8, F.S - 0.02, 1.6, 'right');
    for (let a = 2.4; a < 6; a += 0.95) F.box('cabinet', a, F.S - 0.3, 0.9, 0.9, 1.8, 0.45);
    F.col(1.9, F.S - 0.55, 6.1, F.S);
  },
  computer(F) {
    for (let a = 1.6; a < F.A - 2.5; a += 2.0) for (const s of [1.4, F.S - 1.4]) {
      F.solid('deskWhite', a, s, 0.38, 0.8, 0.76, 2.0);
      for (const ds of [-0.5, 0.5]) { F.box('monitor', a - 0.15, s + ds, 1.0, 0.06, 0.4, 0.5); F.chair(a + 0.65, s + ds, 0); }
    }
    F.box('tv', 0.08, F.S / 2, 2.1, 0.13, 0.9, 1.6);
  },
  aiRoom(F) {
    F.plane(boardTex(['학습률 낮춰 보기', '로봇 2호 왼쪽 바퀴 이상함', '!대회 2주 남음']), 3.2, 1.1, 0.03, F.S / 2, 1.5);
    for (let a = 2; a < F.A - 1; a += 2.4) { F.solid('deskWhite', a, F.S / 2, 0.38, 1.2, 0.76, 2.4); F.box('dark', a, F.S / 2 - 0.5, 0.85, 0.3, 0.15, 0.3); F.box('yellow', a, F.S / 2 + 0.5, 0.84, 0.25, 0.12, 0.35); }
  },
  teachers(F, o) {
    for (let a = 1.8; a < F.A - 1.2; a += 2.8) for (const s of [2.6, F.S / 2 + 1.8]) {
      for (const da of [-0.65, 0.65]) for (const ds of [-0.38, 0.38]) {
        F.box('deskTop', a + da, s + ds, 0.38, 1.25, 0.76, 0.72); F.box('monitor', a + da, s + ds * 0.4, 1.0, 0.45, 0.35, 0.05);
        F.box('paper', a + da + 0.3, s + ds, 0.8, 0.25, 0.08, 0.3, 0.2); F.chair(a + da, s + ds * 2.4, ds > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      F.col(a - 1.3, s - 0.76, a + 1.3, s + 0.76);
    }
    F.box('gray', 0.08, F.S - 1.3, 1.45, 0.16, 0.74, 1.0);   // 열쇠함: 유리문 안에 이름표 달린 열쇠들, 오른쪽에 번호 자물쇠
    F.plane(new THREE.MeshLambertMaterial({ map: textTexture(100, 74, null, (g) => {
      g.fillStyle = '#6d7276'; g.fillRect(0, 0, 100, 74); g.fillStyle = '#23282b'; g.fillRect(5, 12, 74, 57); g.fillStyle = '#d8d4c4'; g.fillRect(26, 2, 32, 8); write(g, '열쇠함', 29, 3, 6, { pen: 1, w: .9, color: '40,38,34' });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const x = 9 + i * 9, y = 16 + r * 18; g.fillStyle = '#8a8d90'; g.fillRect(x + 1, y, 2, 2); if ((i * 5 + r * 3) % 7 === 2) continue; g.fillStyle = ['#b03a34', '#c9a23a', '#3f6aa0', '#4c8a55'][(i + r) % 4]; g.fillRect(x, y + 2, 4, 5); g.fillStyle = '#b9b6a8'; g.fillRect(x + 1, y + 7, 2, 6); g.fillRect(x + 3, y + 10, 1, 2); }
      g.fillStyle = 'rgba(190,210,215,.13)'; g.beginPath(); g.moveTo(20, 12); g.lineTo(38, 12); g.lineTo(16, 69); g.lineTo(5, 69); g.lineTo(5, 50); g.fill();
      g.fillStyle = '#1c1e20'; g.fillRect(83, 26, 13, 27); g.fillStyle = '#6fae7a'; g.fillRect(85, 28, 9, 4); g.fillStyle = '#c8c8c0'; for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) g.fillRect(85 + i * 3, 35 + r * 4, 2, 2); }) }), 1.0, 0.74, 0.165, F.S - 1.3, 1.45, 'front');
    props.keyBox = F.pt(0.2, F.S - 1.3, 1.4);
    F.plane(boardTex(['12/19 성적 마감', '19일 회의 2층으로 바뀜', '!천문대 당분간 출입 금지']), 2.6, 1.0, 0.03, 2.2, 1.6);
    if (o.bc) {
      // 방송 장비 코너 (교무실 안쪽): 조정 콘솔 + 앰프 랙 + 마이크
      F.solid('dark', F.A - 0.45, F.S - 2.06, 0.45, 0.8, 0.9, 2.5);
      for (let s = F.S - 3.1; s < F.S - 0.8; s += 0.65) F.box('panel', F.A - 0.55, s, 0.98, 0.55, 0.12, 0.55);
      F.solid('rack', F.A - 0.35, F.S - 0.45, 0.9, 0.6, 1.8, 0.6);
      F.box('legs', F.A - 0.75, F.S - 2.0, 1.12, 0.02, 0.36, 0.02); F.box('dark', F.A - 0.75, F.S - 2.0, 1.32, 0.06, 0.1, 0.06);
      F.chair(F.A - 1.3, F.S - 2.0, Math.PI);
      F.plane(signTex('방송 중 출입 주의', '#6a1414'), 1.0, 0.22, F.A - 0.02, F.S - 2.0, 2.3, 'back');
      props.bcDesk = F.pt(F.A - 0.6, F.S - 2.0, 1.0);
      F.hide(F.A - 0.35, 0.55, 'front', '캐비닛');
    } else F.hide(F.A - 0.35, F.S - 0.55, 'front', '캐비닛');
  },
  broadcast(F) {
    F.solid('dark', 0.6, F.S / 2, 0.45, 0.9, 0.9, F.S - 1);
    for (let s = 0.8; s < F.S - 0.5; s += 0.7) F.box('panel', 0.45, s, 1.0, 0.5, 0.15, 0.6);
    F.box('legs', 1.2, F.S / 2, 1.1, 0.02, 0.5, 0.02); F.box('dark', 1.2, F.S / 2, 1.38, 0.06, 0.1, 0.06); F.chair(1.8, F.S / 2, 0);
  },
  principal(F) {
    F.solid('wood', 1.4, F.S / 2, 0.4, 0.9, 0.8, 2.0); F.chair(0.7, F.S / 2, Math.PI);
    F.box('red', 0.3, F.S / 2 - 1.5, 1.1, 0.05, 2.2, 0.05); F.box('white', 0.3, F.S / 2 - 1.2, 1.9, 0.02, 0.6, 0.6);
    F.solid('sofa', 4.4, 0.6, 0.25, 2.0, 0.5, 0.8); F.solid('sofa', 4.4, F.S - 0.6, 0.25, 2.0, 0.5, 0.8);
    F.solid('wood', 4.4, F.S / 2, 0.22, 1.4, 0.44, 0.8);
    F.solid('trophy', F.A - 0.3, F.S / 2, 1.0, 0.45, 2.0, 2.4);
    F.plane(M.poster, 0.9, 0.7, 0.02, F.S / 2, 2.1);
  },
  staff(F) {
    F.solid('deskTop', F.A / 2, F.S / 2, 0.38, F.A - 3, 0.76, 1.6);
    for (let a = 2; a < F.A - 1.5; a += 0.9) { F.chair(a, F.S / 2 - 1.1, Math.PI / 2); F.chair(a, F.S / 2 + 1.1, -Math.PI / 2); }
    F.solid('white', F.A - 0.35, 0.6, 0.6, 0.5, 1.2, 0.6); F.box('gray', F.A - 0.35, 1.4, 0.5, 0.5, 1.0, 0.6);   // 정수기 / 커피머신
  },
  nurse(F) {
    for (let k = 0; k < 2; k++) {
      const a = 2.2 + k * 2.4;
      if (a > F.A - 1) break;
      F.box('legs', a, F.S - 1.2, 0.29, 0.93, 0.58, 1.88); F.box('bed', a, F.S - 1.2, 0.62, 0.95, 0.06, 1.9); F.box('white', a, F.S - 0.5, 0.7, 0.6, 0.1, 0.3);
      F.col(a - 0.5, F.S - 2.15, a + 0.5, F.S - 0.25);
      const [x, z] = F.P(a + 1.2, F.S - 1.2); const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), M.curtain); cur.position.set(x, F.b + 1.05, z); cur.rotation.y = F.th + Math.PI / 2; S.add(cur);
    }
    F.solid('deskTop', 1.0, 1.0, 0.38, 1.0, 0.76, 1.4); F.chair(1.0, 1.9, -Math.PI / 2);
    F.solid('white', F.A - 0.3, 0.6, 1.0, 0.5, 2.0, 1.0); F.plane(new THREE.MeshLambertMaterial({ map: textTexture(90, 100, null, (g) => {   // 약장 유리문 안: 칸마다 약병과 상자
      g.fillStyle = '#c9ccc8'; g.fillRect(0, 0, 90, 100); g.fillStyle = '#3c4446'; g.fillRect(4, 4, 82, 92); const c = ['#8a4a2a', '#d8d4c8', '#6a8a9a', '#b8a060', '#7a3030', '#dfe4e2', '#4a6a50'];
      for (let r = 0; r < 4; r++) { const y = 24 + r * 23; let x = 6; while (x < 78) { const w = 4 + Math.random() * 7 | 0, h = 8 + Math.random() * 9 | 0; if (Math.random() < .8) { g.fillStyle = c[Math.random() * 7 | 0]; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(240,240,232,.8)'; g.fillRect(x + 1, y - h * .6 | 0, w - 2, 3); } x += w + 1; } g.fillStyle = '#9aa09e'; g.fillRect(4, y, 82, 2); }
      g.fillStyle = 'rgba(200,220,225,.16)'; g.beginPath(); g.moveTo(26, 4); g.lineTo(44, 4); g.lineTo(18, 96); g.lineTo(4, 96); g.lineTo(4, 78); g.fill(); g.fillStyle = '#c9ccc8'; g.fillRect(43, 4, 4, 92); g.fillStyle = '#50585a'; g.fillRect(41, 46, 2, 9); g.fillRect(47, 46, 2, 9); }) }), 0.94, 1.0, F.A - 0.556, 0.6, 1.47, 'back');
    F.box('white', F.A - 0.67, 0.6, 0.955, 0.24, 0.03, 0.94); for (const [s, c, h] of [[.22, 'red', .1], [.36, 'cream', .14], [.98, 'green', .09]]) F.box(c, F.A - 0.64, s, 0.97 + h / 2, 0.08, h, 0.08);   // 약장 앞 받침 선반
  },
  library(F) {
    for (let a = 1.4; a < F.A - 3; a += 1.6) { for (const q of [-1.2, 0, 1.2]) F.box('books', a, F.S - 2.2 + q, 1.0, 0.5, 2.0, 1.2); F.col(a - 0.25, F.S - 4.0, a + 0.25, F.S - 0.4); }
    for (let s = 0.6; s < F.S - 4.5; s += 1.1) F.box('books', F.A - 0.3, s, 1.0, 0.5, 2.0, 1.0);
    F.col(F.A - 0.55, 0.1, F.A, F.S - 4.5);
    for (const a of [2.4, 5.4]) { F.solid('wood', a, 2.2, 0.38, 2.2, 0.76, 1.2); for (const da of [-0.6, 0.6]) { F.chair(a + da, 1.3, -Math.PI / 2); F.chair(a + da, 3.1, Math.PI / 2); } }
    F.solid('wood', 0.8, 0.8, 0.5, 1.2, 1.0, 0.6);   // 대출 데스크
    F.plane(signTex('한결 책도랑', '#3a5a3a'), 1.6, 0.36, 0.03, 0.9, 2.4);
  },
  lounge(F) {
    for (const s of [4, 7.5, 10]) { const [x, z] = F.P(1.2, s); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 10), M.deskWhite); t.position.set(x, F.b + 0.72, z); S.add(t); B.box('legs', x, F.b + 0.36, z, 0.05, 0.72, 0.05); }
  },
  observatory(F, o, r) { observatoryProps(r); },
  slideObs(F, o, r) { slideObsProps(r); },
  eng(F) {
    // 첨단공학실: 로봇팔 작업대, CNC, 제어반, 3D 프린터
    F.plane(boardTex(['로봇팔 전원 먼저 끄기', '!혼자 돌리지 말 것']), 3.4, 1.2, 0.03, F.S / 2, 1.5);
    for (const [a, s] of [[2.6, 2.2], [2.6, F.S - 2.2]]) {
      F.solid('metal', a, s, 0.45, 1.4, 0.9, 2.0);
      const [x, z] = F.P(a, s); B.box('yellow', x, F.b + 1.0, z, 0.25, 0.2, 0.25); B.box('yellow', x, F.b + 1.3, z, 0.12, 0.5, 0.12, F.th + 0.5);
      const [x2, z2] = F.P(a + 0.25, s - 0.15); B.box('yellow', x2, F.b + 1.55, z2, 0.5, 0.1, 0.1, F.th + 0.5); B.box('dark', x2, F.b + 1.45, z2, 0.08, 0.15, 0.08);
    }
    for (const s of [1.4, F.S - 1.4]) { F.solid('white', 5.6, s, 0.8, 1.3, 1.6, 1.4); F.box('glass', 4.94, s, 1.0, 0.02, 0.7, 1.0); F.box('dark', 4.94, s + 0.5, 1.4, 0.032, 0.25, 0.25); }
    F.solid('panel', F.A - 0.35, F.S / 2, 1.0, 0.6, 2.0, 2.4);
    for (let k = 0; k < 4; k++) F.box('monitor', F.A - 0.7, F.S / 2 - 0.9 + k * 0.6, 1.4, 0.04, 0.35, 0.5);
    F.solid('deskWhite', 6.4, F.S / 2, 0.38, 0.8, 0.76, 2.0); F.chair(7.1, F.S / 2 - 0.5, 0); F.chair(7.1, F.S / 2 + 0.5, 0);
    F.hide(F.A - 0.35, 0.55, 'front', '공구장');
  },
  chemIn(F) {
    // 약품실 (3.5 x 4.5): 문은 s=0 쪽 벽. 북·동 벽에 약품장, 문 쪽은 비움
    F.box('jars', 2.45, F.S - 0.25, 1.0, 3.0, 2.0, 0.45); F.col(0.95, F.S - 0.5, 3.95, F.S);
    F.box('jars', F.A - 0.25, 1.5, 1.0, 0.45, 2.0, 2.4); F.col(F.A - 0.5, 0.3, F.A, 2.7);
    F.box('white', 0.45, F.S - 0.45, 1.0, 0.8, 2.0, 0.85); F.col(0.05, F.S - 0.9, 0.86, F.S);              // 시약 냉장고
    F.solid('metal', 0.4, 0.8, 0.4, 0.5, 0.8, 0.8); for (let k = 0; k < 3; k++) F.box('glass', 0.4, 0.55 + k * 0.24, 0.9, 0.1, 0.2, 0.1);   // 시약 카트
    F.plane(boardTex(['!관계자 외 출입 금지', '반출 시 기록 필수'], 160, 72, true), 1.3, 0.6, 0.03, 0.95, 1.7);
  },
  boiler(F) {
    for (const s of [F.S / 2 - 1.55, F.S / 2 + 1.55]) {
      const a = 2.7, L = 2.6, cy = (m, r1, r2, h, da, ds, y, ax) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 14), m); const p = F.pt(a + da, s + ds, y); t.position.copy(p); if (ax) { t.rotation.set(0, 0, Math.PI / 2, 'YXZ'); t.rotation.y = F.th; } t.castShadow = t.receiveShadow = true; t.userData.floor = F.f; S.add(t); return t; };
      cy(M.steel, .82, .82, L, 0, 0, 1.12, 1); for (const q of [-1, 0, 1]) cy(M.gray, .845, .845, .05, q * (L / 2 - .06), 0, 1.12, 1); cy(M.dark, .8, .8, .02, L / 2 + .012, 0, 1.12, 1);
      F.raw('gray', a - .8, s, .16, .18, .32, 1.3); F.raw('gray', a + .8, s, .16, .18, .32, 1.3);
      F.raw('red', a + L / 2 + .28, s, .82, .5, .42, .46); cy(M.dark, .16, .16, .16, L / 2 + .1, 0, .82, 1); F.raw('dark', a + L / 2 + .05, s, 1.5, .06, .26, .5); F.raw('ledG', a + L / 2 + .085, s - .12, 1.52, .01, .04, .04); F.raw('led', a + L / 2 + .085, s + .1, 1.52, .01, .04, .04);
      cy(M.steel, .17, .17, 1.2, -.75, 0, 2.4); F.raw('rust', a + .3, s, 2.25, .09, .75, .09); F.raw('rust', a + .3, s, 2.62, .09, .09, 3.0); F.col(a - L / 2 - .05, s - .85, a + L / 2 + .55, s + .85);
    }
    F.box('metal', F.A / 2, 0.3, 2.7, F.A - 0.4, 0.2, 0.2); F.box('metal', F.A / 2, F.S - 0.3, 2.6, F.A - 0.4, 0.15, 0.15);
    F.box('panel', F.A - 0.3, 1.0, 1.2, 0.45, 1.2, 0.8);
  },
  cafeteria(F, o, r) {
    // 급식실: 긴 식탁 줄 + 배식대(조리실 벽 쪽). 계단 칸막이(북서쪽) 피함
    for (let a = 2.2; a < F.A - 1.5; a += 2.2) for (const [s0, s1] of (a > 4.2 ? [[1.0, 9.0], [10.5, 14.2]] : [[1.0, 9.0], [11.5, 20.5]])) {   // a>4.2 쪽 북쪽 끝은 계단 칸막이
      const len = s1 - s0, sc = (s0 + s1) / 2;
      F.solid('deskWhite', a, sc, 0.38, 0.8, 0.76, len);
      for (const q of [-.65, .65]) { F.raw('chair', a + q, sc, .44, .3, .035, len); for (let u = s0 + .4; u <= s1 - .3; u += (len - .8) / Math.round((len - .8) / 1.8)) { F.raw('legs', a + q, u, .21, .24, .42, .035); } } F.col(a - .82, s0, a + .82, s1);
      for (let k = 0; k < 4; k++) if (rnd() < 0.5) F.box('metal', a + (k % 2 ? 0.18 : -0.18), s0 + 0.6 + k * (len - 1.2) / 4, 0.78, 0.35, 0.02, 0.28);
    }
    // 배식대 (조리실 벽 = a=0)
    F.solid('metal', 0.55, F.S / 2 + 3, 0.5, 0.9, 1.0, 10); F.box('glass', 0.55, F.S / 2 + 3, 1.25, 0.8, 0.5, 9.8);
    for (let k = 0; k < 6; k++) F.box('dark', 0.55, F.S / 2 - 1.2 + k * 1.6, 1.02, 0.6, 0.06, 0.6);
    F.box('metal', 0.5, 2.0, 0.6, 0.7, 1.2, 1.8); F.col(0.15, 1.1, 0.85, 2.9);        // 식판 카트
    F.plane(boardTex(['주간 식단표', '토 · 일  급식 없음', '월  제육볶음 콩나물국'], 160, 88, true), 1.8, 1.0, F.A - 0.02, 10, 1.7, 'back');
    F.plane(M.clock, 0.4, 0.4, F.A - 0.02, 7, 2.6, 'back');
  },
  kitchen(F) {
    for (let s = 1.5; s < F.S - 1; s += 3) { if (Math.abs(s - 15.5) < 1.7) continue; /* 급식실 쪽 문 앞 */ F.solid('metal', 0.6, s, 0.45, 1.0, 0.9, 2.2); const [x, z] = F.P(0.6, s); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.5, 10), M.metal); pot.position.set(x, F.b + 1.15, z); S.add(pot); }
    F.solid('metal', F.A - 0.4, F.S / 2, 0.45, 0.7, 0.9, F.S - 4);
    F.solid('white', F.A - 0.45, 1.0, 1.0, 0.8, 2.0, 1.4); F.solid('white', F.A - 0.45, F.S - 1.0, 1.0, 0.8, 2.0, 1.4);   // 냉장고
    F.hide(F.A - 0.4, 2.4, 'front', '식자재 창고장');
  },
  auditorium(F, o, r) {
    // 강당: 남쪽 무대, 의자 줄은 무대를 봄. 북서쪽 계단 칸막이 피함
    F.solid('wood', 2.0, F.S / 2, 0.4, 4.0, 0.8, F.S - 1.0);                 // 무대 (a 0~4)
    F.box('red', 0.3, F.S / 2, 1.89, 0.1, 2.18, F.S - 2);                       // 막
    F.plane(signTex('한별 과학 축전', '#1a2a4a', '#f0d8a0', 96), 3.0, 0.6, 0.45, F.S / 2, 2.6, 'front');
    F.box('wood', 3.0, F.S / 2 + 2.5, 1.35, 0.5, 1.1, 0.6);                    // 연단
    for (let a = 6; a < F.A - 1; a += 1.1) for (let s = 1.2; s < F.S - 1.0; s += 0.65) {
      if (Math.abs(s - F.S / 2) < 0.7) continue;
      if (a > F.A - 8.6 && s < 4.5) continue;                                    // 계단 칸막이 자리
      F.chair(a, s, 0, rnd() < 0.02);
    }
    for (const s of [1, F.S - 1]) F.box('dark', 4.5, s, 2.6, 0.5, 0.6, 0.4);  // 스피커
    F.hide(F.A - 0.35, F.S - 0.55, 'front', '체육 창고장');
  },
  court() { }, terrace() { }, roof() { },
  // ----- 지하 -----
  club(F) {
    F.solid('sofa', 0.6, F.S / 2, 0.25, 0.8, 0.5, 2.2); F.box('sofa', 0.25, F.S / 2, 0.6, 0.2, 0.5, 2.2);
    F.solid('wood', 1.8, F.S / 2, 0.3, 0.8, 0.6, 1.4);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.2, 8), M.white); tube.position.copy(F.pt(F.A - 1.0, 1.2, 1.2)); tube.rotation.set(0.9, F.th, 0, 'YXZ'); S.add(tube);
    for (const k of [-0.3, 0, 0.3]) F.box('legs', F.A - 1.0 + k, 1.2, 0.55, 0.03, 1.1, 0.03, k * 2);
    F.plane(signTex('천문동아리 별벗', '#1a1a3a', '#c8c8ff'), 1.6, 0.36, F.A - 0.02, F.S / 2, 2.3, 'back');
    F.plane(new THREE.MeshLambertMaterial({ map: M.stars.map }), 1.4, 1.0, F.A - 0.02, F.S / 2 - 1.6, 1.5, 'back');
    for (let k = 0; k < 6; k++) { const a = 1 + rnd() * (F.A - 2), s = 0.4 + rnd() * 1.5, z2 = 0.3 + rnd() * 0.3; F.solid('box', a, s, z2 / 2, z2, z2, z2); }
    F.box('paper', 1.8, F.S / 2 - 0.3, 0.62, 0.3, 0.01, 0.22, 0.4);
  },
  archive(F) { for (let a = 1.0; a < F.A - 0.6; a += 1.4) { F.box('files', a, F.S / 2, 1.1, 0.6, 2.2, F.S - 1.8); F.col(a - 0.3, 0.9, a + 0.3, F.S - 0.9); } },
  dark(F, o, r) {
    F.solid('labTop', F.A / 2, 0.45, 0.45, F.A - 2, 0.9, 0.8);
    for (let k = 0; k < 3; k++) F.box('dark', 1.6 + k * 1.4, 0.45, 0.92, 0.9, 0.05, 0.6);
    for (let k = 0; k < 5; k++) F.box('ph' + k % 4, 1.5 + k * 1.0, F.S / 2, 2.1, 0.3, 0.4, 0.01, 0, 'fit');
    F.box('legs', F.A / 2, F.S / 2, 2.35, F.A - 1.6, 0.01, 0.01);
    const L = new THREE.PointLight(0xff2020, 0.0, 6, 1.6); L.position.copy(F.pt(F.A / 2, F.S / 2, 2.6)); S.add(L); props.darkLight = L;
    F.box('redLight', 0.3, F.S / 2, 2.6, 0.1, 0.15, 0.25);
  },
  specimen(F) {
    for (let a = 1.0; a < F.A - 0.6; a += 1.6) { F.box('jars', a, (F.S - 1.6) / 2, 1.0, 0.6, 2.0, F.S - 2.8); F.col(a - 0.3, 0.6, a + 0.3, F.S - 2.2); }
    const [x, z] = F.P(F.A - 0.6, F.S - 0.6); skeleton(F.f, x, z);
  },
  waste(F) {
    for (let k = 0; k < 6; k++) { const a = 1 + (k % 3) * 1.4, s = k < 3 ? 0.8 : F.S - 0.8; const [x, z] = F.P(a, s); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), k % 3 ? M.blue : M.yellow); d.position.set(x, F.b + 0.45, z); S.add(d); addCollider(F.f, x - 0.3, z - 0.3, x + 0.3, z + 0.3); }
    F.plane(signTex('폐시약 · 출입 금지', '#a08010', '#1a1a1a'), 1.4, 0.3, 0.03, F.S / 2, 2.0);
  },
  storage(F) {
    for (let k = 0; k < 16; k++) { const a = 0.8 + rnd() * (F.A - 1.6), s = 3 + rnd() * (F.S - 3.6), z2 = 0.35 + rnd() * 0.45; F.solid('box', a, s, z2 / 2 + (k % 4 === 0 ? z2 : 0), z2, z2, z2); }
    F.solid('metal', F.A - 0.3, F.S / 2, 1.0, 0.5, 2.0, 3.0);
    F.hide(0.5, F.S - 0.55, 'right', '캐비닛');
  },
  animal(F) {
    for (let a = 1.0; a < F.A - 0.6; a += 1.2) for (const y of [0.5, 1.2]) { F.box('cageT', a, 0.4, y, 0.9, 0.6, 0.6); F.box('dark', a, 0.4, y - 0.27, 0.85, 0.02, 0.55); }
    F.col(0.5, 0, F.A - 0.5, 0.75);
    F.solid('labTop', F.A / 2, F.S - 1.2, 0.45, F.A - 3, 0.9, 0.8);
    F.plane(signTex('동물실험 윤리위원회 승인', '#3a3a3a'), 1.6, 0.26, F.A - 0.02, F.S / 2, 2.0, 'back');
  },
  machine(F) {
    for (const a of [2.5, 6]) { const [x, z] = F.P(a, F.S / 2); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.2, 12), M.metal); t.position.set(x, F.b + 1.1, z); t.rotation.x = 0; S.add(t); addCollider(F.f, x - 0.9, z - 0.9, x + 0.9, z + 0.9); }
    F.box('metal', F.A / 2, 0.2, 2.7, F.A - 0.4, 0.2, 0.2); F.box('metal', F.A / 2, 0.5, 2.5, F.A - 0.4, 0.15, 0.15);
  },
  electric(F) {
    for (let a = 1.0; a < F.A - 1; a += 1.0) { F.box('panel', a, 0.3, 1.1, 0.9, 2.2, 0.55); }
    F.col(0.5, 0, F.A - 0.6, 0.6);
    F.plane(signTex('고압 위험', '#c8a020', '#1a1a1a'), 1.0, 0.26, F.A / 2, 0.62, 2.4, 'left');
    add('breaker', ...F.pt(F.A / 2, 0.7, 1.2).toArray(), '배전반', {});
  },
  tank(F) {
    for (const a of [2.3, 5.5]) { F.solid('metal', a, F.S / 2 - 3, 1.2, 2.6, 2.4, 2.6); F.solid('metal', a, F.S / 2 + 3, 1.2, 2.6, 2.4, 2.6); }
    F.box('metal', 4, F.S / 2, 2.6, 0.2, 0.2, F.S - 2);
  },
  pe(F) { FURN.office(F, {}); for (let k = 0; k < 6; k++) { const [x, z] = F.P(F.A - 0.6 - (k % 3) * 0.35, F.S - 0.5 - (k / 3 | 0) * 0.35); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), k % 2 ? M.red : M.white); b.position.set(x, F.b + 0.12, z); S.add(b); } },
  council(F) {
    F.solid('deskTop', F.A / 2, F.S / 2, 0.38, F.A - 3, 0.76, 1.6);
    for (let a = 2; a < F.A - 1.5; a += 0.9) { F.chair(a, F.S / 2 - 1.1, Math.PI / 2); F.chair(a, F.S / 2 + 1.1, -Math.PI / 2); }
    F.plane(signTex('제33대 학생회', '#3a1a1a', '#f0d8a0', 96), 2.0, 0.4, 0.03, F.S / 2, 2.3);
    for (let k = 0; k < 6; k++) { const z2 = 0.3 + rnd() * 0.3; F.solid('box', F.A - 0.5 - rnd(), 0.5 + rnd() * 1.5, z2 / 2, z2, z2, z2); }
  },
};

function skeleton(f, x, z) {
  const b = f * FH, sk = (dx, y, dz, sx, sy, sz) => B.box('bone', x + dx, b + y, z + dz, sx, sy, sz);
  sk(0, 1.62, 0, 0.18, 0.22, 0.2); sk(0, 1.3, 0, 0.06, 0.35, 0.06); for (let k = 0; k < 5; k++) sk(0, 1.4 - k * 0.07, 0, 0.3 - k * 0.02, 0.025, 0.18);
  sk(0, 1.05, 0, 0.3, 0.1, 0.15); sk(-0.1, 0.55, 0, 0.05, 0.9, 0.05); sk(0.1, 0.55, 0, 0.05, 0.9, 0.05);
  sk(-0.2, 1.15, 0.05, 0.04, 0.55, 0.04); sk(0.2, 1.15, 0.05, 0.04, 0.55, 0.04); sk(0, 0.05, 0, 0.4, 0.1, 0.4);
  addCollider(f, x - 0.3, z - 0.3, x + 0.3, z + 0.3);
}

/* ---------- 사이언스 카페 ---------- */
function cafeProps(r, main) {
  const f = r.f, b = f * FH, cx = (r.x0 + r.x1) / 2;
  downlights(r, 2, 4);
  // 서쪽 벽: 나무 벤치와 낮은 탁자 / 동쪽 벽: 자판기(1층) · 책장(2층)
  for (const z of [mz(37.2), mz(39.6)]) { B.box('pine', r.x0 + .3, b + .2, z, .5, .4, 1.9); B.box('chairG', r.x0 + .3, b + .43, z, .5, .06, 1.86); addCollider(f, r.x0, z - .95, r.x0 + .56, z + .95); }
  if (main) {
    for (const z of [36.2, 37.2].map(mz)) { B.box('vend', r.x1 - .4, b + .95, z, .95, 1.9, .72, -Math.PI / 2); } addCollider(f, r.x1 - .78, mz(35.7), r.x1, mz(37.7));
    plane(S, signTex('SCIENCE CAFE', '#1c1c1e', '#e8e4d8', 96), 2.0, .3, cx, b + 2.72, r.z0 + .3, Math.PI);
    B.box('dark', cx, b + 2.72, r.z0 + .33, 2.06, .34, .05); for (const q of [-.9, .9]) B.box('legs', cx + q, b + 2.94, r.z0 + .33, .02, .12, .02);
  } else for (const z of [36.5, 39.5].map(mz)) { B.box('books', r.x1 - .25, b + .9, z, .45, 1.8, 1.8); addCollider(f, r.x1 - .5, z - .9, r.x1, z + .9); }
  tactile(f, cx, r.z1 - .55); if (main) exitOver(f, cx, r.z1 - .1, Math.PI);
}
// 천장에 박힌 둥근 등 (꺼져 있음)
function downlights(r, nx, nz) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = r.x0 + (r.x1 - r.x0) * (i + .5) / nx, z = r.z0 + (r.z1 - r.z0) * (j + .5) / nz, y = r.f * FH + CEILY - .012; for (const a of [0, Math.PI / 4]) { B.box('white', x, y, z, .2, .024, .2, a, 'fit', 47); B.box('dark', x, y - .014, z, .13, .006, .13, a, 'fit', 32); } } }
function tactile(f, cx, z) { for (const q of [-1, 0, 1]) B.box('tactile', cx + q * .9, f * FH + .008, z, .9, .008, .3, 0, 'fit', 16); }
function exitOver(f, x, z, rot) { const p = plane(S, M.exit, .42, .15, x, f * FH + 2.8, z, rot); p.userData.floor = f; }
function planter(f, x, z) {
  const b = f * FH; for (let k = 0; k < 3; k++) B.box('pine', x, b + .09 + k * .16, z, .5, .15, .5); B.box('dark', x, b + .47, z, .42, .02, .42);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, h = .5 + (k % 3) * .22; B.box('leaf', x + Math.cos(a) * .1, b + .48 + h / 2, z + Math.sin(a) * .1, .07, h, .02, a); B.box('leaf', x + Math.cos(a) * .22, b + .42 + h, z + Math.sin(a) * .22, .24, .02, .1, -a); }
  addCollider(f, x - .26, z - .26, x + .26, z + .26);
}
function bridgeProps(r, main) {
  const f = r.f, b = f * FH, cx = 43; downlights(r, 3, 3);
  // 서쪽: 흰 긴 탁자와 연두색 의자
  { const x = r.x0 + 1.35, z0 = r.z0 + .9, z1 = r.z1 - 1.5, zm = (z0 + z1) / 2, L = z1 - z0; B.box('deskWhite', x, b + .73, zm, .8, .04, L); for (const q of [z0 + .3, zm, z1 - .3]) { for (const s of [-.33, .33]) B.box('white', x + s, b + .355, q, .05, .71, .05); B.box('white', x, b + .69, q, .66, .04, .05); }
    addCollider(f, x - .4, z0, x + .4, z1); const n = 5; for (let k = 0; k < n; k++) { const z = z0 + L * (k + .5) / n; chair(f, x - .68 - (k % 3 === 1 ? .08 : 0), z, Math.PI, false, 'chairG'); if (!(main && k === 3)) chair(f, x + .7 + (k % 2) * .1, z, (k === 1 ? .35 : 0), false, 'chairG'); }
    B.box('paper', x + .1, b + .755, zm - .6, .21, .006, .3, .2); B.box('white', x - .15, b + .8, zm + .9, .08, .1, .08); B.box('books', x + .12, b + .78, z0 + .7, .2, .06, .26, .3); }
  // 동쪽: 창을 보고 앉는 나무 바 탁자와 높은 의자, 끝에는 흰 수납장
  { const x = r.x1 - .3, z0 = r.z0 + 1.1, z1 = r.z1 - 1.1, zm = (z0 + z1) / 2; B.box('pine', x, b + 1.03, zm, .5, .05, z1 - z0); B.box('white', x + .2, b + .5, zm, .04, 1, z1 - z0 - .1); for (const q of [z0 + .1, zm, z1 - .1]) B.box('white', x, b + .5, q, .42, 1, .05); addCollider(f, x - .25, z0, r.x1, z1);
    for (let k = 0; k < 5; k++) { const z = z0 + (z1 - z0) * (k + .5) / 5, sx = x - .52 - (k === 3 ? .15 : 0); B.box('stoolW', sx, b + .72, z, .34, .05, .34); B.box('stoolW', sx - .17, b + .92, z, .03, .22, .34); for (const [p, q] of [[-.14, -.14], [.14, -.14], [-.14, .14], [.14, .14]]) B.box('dark', sx + p, b + .35, z + q, .03, .7, .03); for (const q of [-.14, .14]) B.box('dark', sx, b + .28, z + q, .28, .025, .025); B.box('dark', sx - .17, b + .8, z, .02, .16, .28); }
    B.box('white', x, b + .55, r.z0 + .5, .55, 1.1, .8); B.box('dark', x - .278, b + .55, r.z0 + .5, .004, 1.04, .012); addCollider(f, x - .28, r.z0 + .1, r.x1, r.z0 + .9); }
  planter(f, r.x0 + .5, r.z1 - .5); planter(f, r.x0 + .5, r.z0 + .4); if (!main) planter(f, r.x1 - .5, r.z1 - .5);
  if (main) { for (const [z, a] of [[r.z0 + .1, 0], [r.z1 - .1, Math.PI]]) exitOver(f, cx, z, a); tactile(f, cx, mz(53) + .55); tactile(f, cx, mz(50.5) + .5); exitOver(f, cx, mz(53) + .1, 0); }
  // 검은 포스터 (북쪽 벽)
  { const p = plane(S, M.p_const, .84, .63, r.x0 + 1.4, b + 1.75, r.z0 + .03, 0); p.userData.floor = f; }
}

/* ---------- 바깥 ---------- */
// 늦가을 나무: 가지를 하나씩 뻗어 그린 판 세 장을 엇갈려 세움
let treeM = null, treeG = null;
const woods = {};           // 나무는 구역마다 한 덩어리로
function plantTree(x, y, z, s, floor) {
  if (!treeM) {
    treeM = [0, 1, 2].map(k => {
      const t = textTexture(150, 180, null, (g) => {
        g.clearRect(0, 0, 150, 180); const tips = [], seg = (x, y, a, len, wd, d) => {
          let px = x, py = y; const n = 5; for (let i = 1; i <= n; i++) { a += (RN() - .5) * .28; { const ex = (px - 75) / 60, ey = (py - 74) / 62, k = ex * ex + ey * ey; if (d > 1 && k > .8) { if (k > 1.02) { tips.push([px, py]); return; } const to = Math.atan2(74 - py, 75 - px); let q = to - a; while (q > Math.PI) q -= 6.2832; while (q < -Math.PI) q += 6.2832; a += q * .22; } } const qx = px + Math.cos(a) * len / n, qy = py + Math.sin(a) * len / n, ww = Math.max(1, wd * (1 - i / n * .35)); const L = Math.hypot(qx - px, qy - py); for (let q = 0; q <= L; q += .5) { const X = px + (qx - px) * q / L, Y = py + (qy - py) * q / L; g.fillStyle = RN() < .3 ? '#37302a' : RN() < .5 ? '#211c19' : '#2b2521'; g.fillRect(Math.round(X - ww / 2), Math.round(Y), Math.max(1, Math.round(ww)), 1); } px = qx; py = qy; if (d < 5 && i > 1 && RN() < .5) seg(px, py, a + (RN() < .5 ? -1 : 1) * (.5 + RN() * .5), len * (.45 + RN() * .25), ww * .5, d + 1.4); }
          if (d >= 5) { tips.push([px, py]); return; } for (const q of [-1, 1]) seg(px, py, a + q * (.22 + RN() * .4), len * (.6 + RN() * .22), wd * .62, d + 1);
        };
        seg(75, 180, -Math.PI / 2, 46, 9, 0); const leaf = [['#4a3a22', '#5a4426', '#3a3020'], ['#33402c', '#28341f', '#3e4a30'], []][k]; if (leaf.length) for (const [x, y] of tips) if (x > 12 && x < 138 && y > 9) for (let i = 0; i < (k ? 7 : 3); i++) { g.fillStyle = leaf[RN() * 3 | 0]; g.fillRect(x + (RN() - .5) * 12 | 0, y + (RN() - .5) * 10 | 0, 2, 2); }
      });
      return new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, emissive: new THREE.Color(.16, .18, .24), emissiveMap: t });
    });
    const p = [], u = [], n = []; for (let k = 0; k < 3; k++) { const c = Math.cos(k * Math.PI / 3) * 2.3, q = Math.sin(k * Math.PI / 3) * 2.3, v = [[-c, 0, -q, 0, 0], [c, 0, q, 1, 0], [c, 5.4, q, 1, 1], [-c, 5.4, -q, 0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(v[i][0], v[i][1], v[i][2]); u.push(v[i][3], v[i][4]); n.push(-q / 2.3, .3, c / 2.3); } }
    treeG = new THREE.BufferGeometry(); treeG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); treeG.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); treeG.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  }
  const m = new THREE.Mesh(treeG, treeM[RN() * 3 | 0]), gk = floor + '|' + (x / 32 | 0) + '|' + (z > 37), grp = woods[gk] ||= (() => { const q = new THREE.Group(); q.userData.floor = 99; S.add(q); return q; })(); m.position.set(x, y - .05, z); m.scale.set(s, s * (.9 + RN() * .25), s); m.rotation.y = RN() * 6; grp.add(m);
}
// 풀포기와 낙엽: 한 덩어리로 합쳐서 그림
function tufts(spots, floor) {
  const t = textTexture(48, 28, null, (g) => { g.clearRect(0, 0, 48, 28); for (let i = 0; i < 46; i++) { let x = 6 + RN() * 36, y = 28; const a = (x - 24) * .012 + (RN() - .5) * .5, h = 9 + RN() * 17; g.fillStyle = ['#2c3420', '#3c3d24', '#4a4329', '#23291a'][i % 4]; for (let q = 0; q < h; q++) { g.fillRect(x + a * q * q * .05 + a * q | 0, y - q | 0, 1, 1); } } });
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, emissive: new THREE.Color(.08, .1, .12), emissiveMap: t }), p = [], u = [], n = [];
  for (const [x, y, z, s] of spots) for (let k = 0; k < 2; k++) { const a = RN() * 1.5 + k * 1.57, c = Math.cos(a) * .42 * s, q = Math.sin(a) * .42 * s, h = .46 * s, v = [[x - c, y, z - q, 0, 0], [x + c, y, z + q, 1, 0], [x + c, y + h, z + q, 1, 1], [x - c, y + h, z - q, 0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(v[i][0], v[i][1], v[i][2]); u.push(v[i][3], v[i][4]); n.push(-q, .5, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const o = new THREE.Mesh(g, m); o.userData.floor = floor; S.add(o);
}
function tree(f, x, z, s = 1) {
  x = mx(x); z = mz(z); const b = f * FH + (f === 0 ? hillY(x, z) : 0);
  plantTree(x, b, z, s, f);
  addCollider(f, x - 0.25, z - 0.25, x + 0.25, z + 0.25);
}
function bench(f, x, z, rot = 0) {
  x = mx(x); z = mz(z);
  const b = f * FH, c = Math.cos(rot), s = Math.sin(rot);
  B.box('wood', x, b + 0.45, z, 1.6, 0.05, 0.45, rot); B.box('wood', x - 0.2 * s, b + 0.75, z - 0.2 * c, 1.6, 0.4, 0.05, rot);
  for (const d of [-0.7, 0.7]) B.box('dark', x + d * c, b + 0.22, z - d * s, 0.06, 0.45, 0.45, rot);
  addCollider(f, x - (Math.abs(c) * 0.8 + Math.abs(s) * 0.25), z - (Math.abs(s) * 0.8 + Math.abs(c) * 0.25), x + (Math.abs(c) * 0.8 + Math.abs(s) * 0.25), z + (Math.abs(s) * 0.8 + Math.abs(c) * 0.25));
}
function swingBench(f, x, z) {
  x = mx(x); z = mz(z);
  // 흔들 그네 의자: A자 틀 + 매달린 의자 (바람에 살짝 흔들림)
  const b = f * FH, g = new THREE.Group(); g.position.set(x, b, z); S.add(g);
  for (const dx of [-1.1, 1.1]) for (const dz of [-0.6, 0.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 0.08), M.dark); p.position.set(dx, 1.1, dz * 0.6); p.rotation.x = -dz * 0.45; g.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.08), M.dark); top.position.y = 2.2; g.add(top);
  const seat = new THREE.Group(); seat.position.y = 2.15; g.add(seat);
  for (const dx of [-0.75, 0.75]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.6, 0.02), M.legs); ch.position.set(dx, -0.8, 0); seat.add(ch); }
  const sb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.5), M.wood); sb.position.y = -1.6; seat.add(sb);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.05), M.wood); bk.position.set(0, -1.35, 0.25); bk.rotation.x = -0.15; seat.add(bk);
  (props.swings || (props.swings = [])).push({ seat, ph: rnd() * 6 });
  addCollider(f, x - 1.2, z - 0.5, x + 1.2, z + 0.5);
}
function gardenProps() {
  const f = 1;
  // 토론학습실 앞 쉼터: 흔들 그네 의자 두 개, 벤치, 나무
  swingBench(f, 47.5, 3.3); swingBench(f, 58, 3.3);
  bench(f, 52.75, 1.7, 0); bench(f, 36, 3.2, 0); bench(f, 25, 3.2, 0); bench(f, 66.5, 3.2, 0);
  for (const [x, z, s] of [[44, 2.2, 1.1], [61.5, 2.0, 1.2], [32, 2.4, 1], [22, 2.0, 1.15], [8, 3, 1.2], [5, 12, 1], [5, 24, 1.1], [77, 4, 1.2], [86, 7, 1], [72, 30, 0.9], [24.5, 13, 0.9], [24.5, 25.5, 1], [54.5, 26, 0.9], [59.5, 12.5, 0.8]]) tree(f, x, z, s);
  { const T = []; for (let i = 0; i < 230; i++) { const k = RN(); T.push(k < .45 ? [3 + RN() * 88, FH, 1.15 + RN() * RN() * 2.2, .7 + RN() * .8] : k < .7 ? [10 + RN() * 66, FH, 7.45 - RN() * .5, .5 + RN() * .6] : k < .85 ? [2.3 + RN() * 1.6, FH, 2 + RN() * 34, .7 + RN() * .8] : [6 + RN() * 70, FH, 2 + RN() * 5, .45 + RN() * .4]); } tufts(T, 1); }
  // 가로등: 동쪽 것 하나만 겨우 켜져 있다 (mood.js)
  props.lampX = mx(64); for (const x of [40, 64].map(mx)) { B.box('dark', x, FH + 1.6, 6.2, 0.1, 3.2, 0.1); B.box('white', x, FH + 3.2, 6.2, 0.35, 0.15, 0.35); addCollider(f, x - 0.08, 6.12, x + 0.08, 6.28); }
  // 화단 테두리
  for (const [x, z, w, d] of [[mx(49.75), 6.6, 3, 0.3], [mx(55.75), 6.6, 3, 0.3], [mx(24.5), 19, 5, 0.25]]) { B.box('concrete', x, FH + 0.12, z, w, 0.24, d); addCollider(f, x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
  // 실험동 안내판
  plane(S, signTex('실험동 · ' + SCHOOL, '#1a2a4a', '#e8e0c0', 128), 2.6, 0.4, mx(44), FH + 2.6, 7.47, Math.PI);
  note(mx(52.75), FH + 0.6, 1.7, '벤치 위 쪽지', '누가 두고 간 쪽지.\n\n"토론학습실 창문, 걸쇠 고장 나서 안 잠김.\n주말에 놓고 간 거 있으면 거기로 들어가ㅋㅋ\n별벗"');
  B.box('paper', mx(52.75) - 0.3, FH + 0.48, 1.7, 0.2, 0.01, 0.15, 0.3);
}
function courtProps(r) {
  for (const [x, z] of [[22, 46], [30, 47], [52, 46], [60, 48], [70, 46], [77, 52]]) tree(0, x, z, 0.9);
  for (const [x, z] of [[26, 52.5], [56, 52.5], [66, 52.5]]) bench(0, x, z, 0);
}
function terraceProps(r) {
  const f = 1;
  for (const [x, z] of [[9, 56], [13, 56], [9, 66], [13, 66]].map(([x, z]) => [x, mz(z)])) { B.box('wood', x, FH + 0.25, z, 1.8, 0.5, 1.8); B.box('leaf', x, FH + 0.6, z, 1.6, 0.3, 1.6); addCollider(f, x - 0.9, z - 0.9, x + 0.9, z + 0.9); }
  bench(f, 11, 61, Math.PI / 2);
  // 개교 기념식수: 둥근 흙자리와 나무, 앞에 표석(acts)
  { const F = frameOf('영상강의실 옥상', 1), p = F.pt(3.5, 5.2, 0); const q = new THREE.Mesh(new THREE.CylinderGeometry(.85, .92, .16, 14), M.gray); q.position.set(p.x, FH + .08, p.z); q.userData.floor = f; S.add(q); const e = new THREE.Mesh(new THREE.CylinderGeometry(.76, .76, .02, 14), M.chairWood || M.wood); e.position.set(p.x, FH + .165, p.z); e.userData.floor = f; S.add(e); plantTree(p.x, FH + .1, p.z, .72, f); addCollider(f, p.x - .8, p.z - .8, p.x + .8, p.z + .8); }
}
function roofProps() {
  const f = 3, b = f * FH;
  for (const [x, z] of [[24, 63.5], [31, 63.5], [41, 63.5], [48, 63.5]].map(([x, z]) => [mx(x), mz(z)])) { B.box('metal', x, b + 0.6, z, 2.0, 1.2, 1.2); addCollider(f, x - 1, z - 0.6, x + 1, z + 0.6); }   // 실외기
  { const x = mx(44), z = mz(53.5); B.box('white', x, b + 1.45, z, 2.5, 2.1, 2.5); for (const dx of [-1, 1]) for (const dz of [-1, 1]) B.box('dark', x + dx, b + 0.2, z + dz, 0.15, 0.4, 0.15); addCollider(f, x - 1.25, z - 1.25, x + 1.25, z + 1.25); }   // 물탱크 (받침 위)
  props.roofEdge = { x: mx(30), z: mz(69) };   // 떨어진 자리 (남쪽 난간)
}
function observatoryProps(r) {
  const f = r.f, b = f * FH, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  // 돔 (안팎 다 보이게)
  const gap = 0.42, dome = new THREE.Mesh(new THREE.SphereGeometry(4.0, 20, 10, Math.PI + gap / 2, Math.PI * 2 - gap, 0, Math.PI / 2), M.dome); dome.position.set(cx, b + 3.0, cz); S.add(dome);
  // 네모난 방과 둥근 돔 사이 모서리는 천장으로 막음
  for (let x = r.x0; x < r.x1 - 0.01; x += C) for (let z = r.z0; z < r.z1 - 0.01; z += C) {
    if (Math.hypot(x + C / 2 - cx, z + C / 2 - cz) < 3.6) continue;
    B.quad('white', [x, b + 2.98, z], [x + C, b + 2.98, z], [x + C, b + 2.98, z + C], [x, b + 2.98, z + C], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    B.quad('concrete', [x, b + FH, z + C], [x + C, b + FH, z + C], [x + C, b + FH, z], [x, b + FH, z], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // 망원경 (기둥 + 경통)
  B.box('gray', cx, b + 0.7, cz, 0.5, 1.4, 0.5); addCollider(f, cx - 0.3, cz - 0.3, cx + 0.3, cz + 0.3);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.2, 10), M.white); tube.position.set(cx, b + 1.9, cz); tube.rotation.set(0, 0, -0.9); S.add(tube);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.12, 10), M.dark); cap.position.set(cx + 0.95, b + 2.55, cz); cap.rotation.z = -0.9; S.add(cap);
  props.telescope = { x: cx, z: cz, f };
  add('telescope', cx - 0.4, b + 1.5, cz, '천체 망원경', {});
  B.box('deskTop', r.x0 + 0.6, b + 0.38, cz + 2.4, 1.0, 0.76, 1.6); addCollider(f, r.x0 + 0.1, cz + 1.6, r.x0 + 1.1, cz + 3.2);
  B.box('monitor', r.x0 + 0.5, b + 1.0, cz + 2.4, 0.05, 0.4, 0.55);
  B.box('paper', r.x0 + 0.7, b + 0.77, cz + 2.0, 0.22, 0.01, 0.3, 0.3);
}
// 네모난 관측실: 밀리는 지붕 + 망원경 4대 (2 x 2)
function slideObsProps(r) {
  const b = r.f * FH, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  // 지붕 (한 덩어리로 서쪽으로 밀림)
  const L = r.x1 - r.x0 + 0.4, WZ = r.z1 - r.z0 + 0.9, g = new THREE.Group(); g.position.set(cx + 0.05 - 0.15, b + FH, cz); g.userData.floor = 3; S.add(g);
  const bx = (m, sx, sy, sz, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); };
  bx(M.metal, L, 0.08, WZ, 0, 0.26, 0);
  for (const q of [-1, 1]) { bx(M.dark, L, 0.18, 0.08, 0, 0.13, q * (WZ / 2 - 0.05)); for (const x of [-L / 2 + 0.6, 0, L / 2 - 0.6]) bx(M.gray, 0.3, 0.12, 0.12, x, 0.1, q * (WZ / 2 - 0.17)); }
  for (let k = 0; k <= 6; k++) bx(M.legs, 0.07, 0.1, WZ - 0.3, -L / 2 + 0.1 + (L - 0.2) * k / 6, 0.17, 0);        // 아래 보
  props.slideRoof = { g, x0: g.position.x, dist: L - 0.9, open: 0, target: 0 };
  // 바깥 레일 + 기둥
  const rx1 = r.x0 - 0.5, rx0 = rx1 - L + 0.6;
  for (const z of [r.z0 - 0.25, r.z1 + 0.25]) {
    B.box('dark', (rx0 + rx1) / 2, b + FH - 0.06, z, rx1 - rx0, 0.12, 0.14);
    for (const x of [rx0 + 0.15, (rx0 + rx1) / 2]) { B.box('dark', x, b + (FH - 0.12) / 2, z, 0.14, FH - 0.12, 0.14); addCollider(3, x - 0.09, z - 0.09, x + 0.09, z + 0.09); }
  }
  // 망원경 4대: 굴절 2, 반사 1, 복합 1
  const scope = (x, z, rad, len, mat, az, tilt, label) => {
    B.box('gray', x, b + 0.04, z, 0.6, 0.08, 0.6);
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.15, 8), M.gray); pier.position.set(x, b + 0.62, z); S.add(pier);
    const m = new THREE.Group(); m.position.set(x, b + 1.3, z); m.rotation.set(0, az, 0); m.userData.floor = 3; S.add(m);
    const put = (geo, mt, px, py, pz, p) => { const q = new THREE.Mesh(geo, mt); q.position.set(px, py, pz); q.castShadow = true; p.add(q); return q; };
    put(new THREE.BoxGeometry(0.22, 0.24, 0.22), M.dark, 0, 0, 0, m);                                                  // 가대
    const bar = put(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), M.legs, -0.32, 0, 0, m); bar.rotation.z = Math.PI / 2;
    const cw = put(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), M.dark, -0.55, 0, 0, m); cw.rotation.z = Math.PI / 2;   // 균형추
    const t = new THREE.Group(); t.position.set(0.12 + rad, 0.12, 0); t.rotation.x = tilt; m.add(t);
    put(new THREE.CylinderGeometry(rad, rad, len, 12), mat, 0, 0.1, 0, t);
    put(new THREE.CylinderGeometry(rad * 1.12, rad * 1.12, 0.14, 12), M.dark, 0, 0.1 + len / 2, 0, t);                  // 앞 테두리
    put(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), M.dark, 0, 0.1 - len / 2 - 0.1, 0, t);                      // 접안부
    put(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), M.dark, rad + 0.05, 0.1 - len * 0.2, 0, t);                  // 파인더
    addCollider(3, x - 0.4, z - 0.4, x + 0.4, z + 0.4);
    add('telescope', x, b + 1.4, z, label, { slide: true });
  };
  const ax = r.x0 + 2.4, bx2 = r.x1 - 2.4, az = r.z0 + 1.7, bz = r.z1 - 1.7;
  scope(ax, az, 0.08, 1.5, M.white, 0.5, -0.7, '굴절 망원경 1호기'); scope(bx2, az, 0.08, 1.5, M.white, -0.4, -0.9, '굴절 망원경 2호기');
  scope(ax, bz, 0.17, 1.1, M.blue, 2.6, -0.6, '반사 망원경 3호기'); scope(bx2, bz, 0.15, 0.6, M.dark, 0.9, -0.8, '복합 망원경 4호기');
  // 지붕 개폐 스위치 (원형 돔 쪽 벽)
  const sx = r.x1 - 0.06, sz = r.z0 + 1.6;
  B.box('panel', sx, b + 1.35, sz, 0.12, 0.42, 0.32); B.box('red', sx - 0.07, b + 1.42, sz, 0.03, 0.07, 0.07); B.box('green', sx - 0.07, b + 1.3, sz, 0.03, 0.07, 0.07);
  add('roofSwitch', sx - 0.1, b + 1.35, sz, '지붕 개폐 스위치', {});
}
// 계단 앞 층 표시: 어느 줄이 올라가고 어느 줄이 내려가는지
function stairSigns() {
  const nm = (s, f) => s.f0 === 1 ? (f === 1 ? '1층 급식실' : '2층 강당') : s.zBot < LAB_Z ? (f === 0 ? '지하' : f + '층') : f === 3 ? '옥상' : (f + 1) + '층';
  for (const s of stairs) for (let f = s.f0; f <= s.f1; f++) {
    const z = s.zBot - s.sg * 0.56, put = (x0, x1, txt, bg) => { const p = plane(S, signTex(txt, bg, '#f0f0e8', 56), 1.0, 0.24, (x0 + x1) / 2, f * FH + 2.84, z, s.sg > 0 ? Math.PI : 0); p.userData.floor = f; };
    if (f < s.f1) put(s.xa0, s.xa1, '▲ ' + nm(s, f + 1), '#1a4a2a');
    if (f > s.f0) put(s.xb0, s.xb1, '▼ ' + nm(s, f - 1), '#1a2a4a');
  }
}
function corridorProps() {
  // 복도: 꺼진 형광등, 소화기, 비상구 표시등
  const lights = [];
  const corr = rooms.filter(r => /복도|중앙 홀/.test(r.name));
  for (const r of corr) {
    const b = r.f * FH, along = (r.x1 - r.x0) > (r.z1 - r.z0);
    if (along) for (let x = r.x0 + 2; x < r.x1 - 1; x += 6) B.box('fluorOff', x, b + 2.97, (r.z0 + r.z1) / 2, 1.2, 0.05, 0.15, 0, 'fit', 32);
    else for (let z = r.z0 + 2; z < r.z1 - 1; z += 6) B.box('fluorOff', (r.x0 + r.x1) / 2, b + 2.97, z, 0.15, 0.05, 1.2, 0, 'fit', 32);
  }
  // 비상구 등 (초록 불빛) — 계단 앞마다
  // [x, 층, 벽 z, 보는 쪽(+1 남 / -1 북), 불빛]
  const signs = [[35.75, 0, 57.5, 1, 1], [35.75, 1, 57.5, 1], [35.75, 2, 57.5, 1], [67.75, 0, 60.5, -1, 1], [67.75, 1, 60.5, -1], [67.75, 2, 60.5, -1], [40.75, 0, 31.5, 1, 1], [40.75, 1, 31.5, 1], [40.75, 2, 31.5, 1], [18, 0, 69, -1, 1]];
  for (const [ax, f, az, d, lit] of signs) {
    const x = mx(ax), z = mz(az) + d * 0.04, p = plane(S, M.exit, 0.5, 0.18, x, f * FH + 2.6, z, d > 0 ? 0 : Math.PI);
    p.userData.floor = f;
    if (lit) { const L = new THREE.PointLight(0x2aff66, 2.0, 6, 1.4); L.position.set(x, f * FH + 2.5, z + d * 0.3); S.add(L); }
  }
}

/* ---------- 사이언스 카페 다리: 통유리 옆벽 + 바닥/지붕 띠 ---------- */
function bridgeGlass() {
  // 양옆 벽: 아래는 나무 판, 위는 창 + 콤비 블라인드
  const glassM = M.paneGlass, z0 = mz(43), z1 = mz(50), len = z1 - z0, mid = (z0 + z1) / 2, lo = .82, hi = CEILY - .12;
  for (const f of [1, 2]) {
    const b = f * FH;
    for (const [x, inn] of [[mx(36.5) + 0.25, 1], [mx(44) + 0.25, -1]]) {
      if (f === 2) B.box('concrete', x, b - 0.1, mid, 0.5, 0.2, len, 0, 0.5, 4 + 8 + 16);
      const nP = Math.round(len / 1.75); for (let k = 0; k < nP; k++) B.box('pine', x + inn * .13, b + lo / 2, z0 + len * (k + .5) / nP, .24, lo, len / nP - .012, 0, 'fit', inn > 0 ? 4 : 8);
      B.box('dark', x + inn * .13, b + .05, mid, .25, .1, len, 0, 'fit', inn > 0 ? 4 : 8); B.box('exterior', x, b + lo / 2, mid, .48, lo, len, 0, .5, inn > 0 ? 8 : 4);
      B.box('white', x + inn * .06, b + lo + .015, mid, .44, .035, len);
      const n = 5; for (let k = 0; k <= n; k++) B.box('gray', x, b + (lo + hi) / 2, z0 + .04 + (len - .08) * k / n, .1, hi - lo, .06, 0, 'fit', 15);
      B.box('gray', x, b + 2.25, mid, .08, .05, len, 0, 'fit', 60); B.box('gray', x, b + lo + .06, mid, .1, .06, len, 0, 'fit', 60);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(len, hi - lo), glassM); g.position.set(x, b + (lo + hi) / 2, mid); g.rotation.y = Math.PI / 2; g.renderOrder = 2; S.add(g);
      for (let k = 0; k < n; k++) { const h = [.55, .8, .5, 1.25, .62][(k + f + (inn > 0 ? 0 : 2)) % 5], w = len / n - .1, zc = z0 + len * (k + .5) / n; B.box('blind', x + inn * .17, b + hi - h / 2, zc, .01, h, w, 0, 'fit', 4); B.box('white', x + inn * .17, b + hi - .03, zc, .08, .07, w + .02); }
      B.box('white', x, b + CEILY - .06, mid, .5, .12, len, 0, 'fit', 4 + 8 + 32);
      if (f === 2) B.box('concrete', x, b + (CEILY + FH) / 2, mid, 0.5, FH - CEILY, len, 0, 0.5, 4 + 8 + 16);
    }
  }
}
const CEILY = 3.0;
/* ---------- 학습동 앞 땅 (1층 높이의 허공 칸) ---------- */
function groundCells() {
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (grid[0][idx(i, j)] !== AIR) continue;
    const x0 = i * C, z0 = j * C, x1 = x0 + C, z1 = z0 + C;
    B.quad('floorGrass', [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [0, 1, 0], [[x0 * 0.5, z1 * 0.5], [x1 * 0.5, z1 * 0.5], [x1 * 0.5, z0 * 0.5], [x0 * 0.5, z0 * 0.5]]);
  }
}

/* ---------- 디버그: 방 목록 ---------- */
export function roomSummary() {
  const byF = {}; for (const r of rooms) if (!/복도|홀|화장실|엘리베이터/.test(r.name)) (byF[r.f] || (byF[r.f] = new Set())).add(r.name);
  return Object.fromEntries(Object.entries(byF).map(([f, s]) => [f, [...s]]));
}
// 스토리에서 방 좌표계를 다시 씀 (가구를 놓을 때와 같은 기준)
export function frameOf(name, f) { const it = roomList.find(q => q.r.name === name && q.r.f === f); return it ? frame(it.r, it.front) : null; }
