// 학교 배치: 방/문/계단/가구/상호작용 물체/조명
import * as THREE from '../lib/three.module.min.js';
import { addRoom, addDoor, addStair, opening, addCollider, grid, rooms, doors, W, H, C, FH, NF, WALL, WIN, OPEN, idx, Batch, buildShell, buildNav } from './level.js';
import { boardWithText, textTexture } from './textures.js';
import { dressSchool } from './dress1.js';
import { write } from './science/hand.js';

export const inter = [];      // 상호작용: {kind, pos:Vector3, f, label, data}
export const hides = [];      // 숨는 곳
export const flick = [];      // 깜빡이는 형광등 {light, mesh, base}
export let start = null;
export const projector = {};   // 4층 강당 영사기 (이벤트로 켜짐)
export const chainParts = [];  // 현관 쇠사슬 조각 (방송 때 끊어짐)
export const blood = [];       // 루미놀로 드러나는 핏자국 {mesh, pos, shown}
export const frags = [];       // 기억 조각 (방송 뒤에 나타남)
export const roof = {};        // 옥상 (진엔딩)
export const lockerSpot = {};  // 3-3 13번 사물함
export const frontDoors = [];  // 현관 유리문 (일반 엔딩 때 열림)
export const outside = {};     // 학교 밖 (일반 엔딩)
export const mirrors = [];     // 화장실 거울 (scares.js 에서 실제로 비치게 만듦)

const S = { f: 0 };
function add(kind, x, y, z, label, data = {}) {
  const o = { kind, pos: new THREE.Vector3(x, y, z), f: Math.floor((y + 0.05) / FH), label, data, active: true };
  inter.push(o); return o;
}

// 비밀번호가 적힌 곳 넷: 새로 시작할 때 다시 그린다
const paints = [];
export function setCode(code) { for (const q of paints) { const v = String(code[q.i]); if (q.map) { const t = q.draw(v), im = q.map.image; im.getContext('2d').clearRect(0, 0, im.width, im.height); im.getContext('2d').drawImage(t.image, 0, 0); q.map.needsUpdate = true; } if (q.note) q.note.data.text = q.text(v); } }
export function buildWorld(scene, T, code) {
  const mats = makeMats(T);
  const B = new Batch();

  /* ---------- 방 배치 ---------- */
  for (let f = 0; f < NF; f++) addRoom(f, `${f + 1}층 복도`, 0.5, 10.5, 60.5, 13.5, 'hall');
  // 1층
  const nurse = addRoom(0, '보건실', 0.5, 0.5, 11.5, 10, 'tile');
  const office = addRoom(0, '교무실', 12, 0.5, 25.5, 10, 'wood', 'wallDark');
  const lobby = addRoom(0, '중앙 현관', 26, 0.5, 34, 10, 'hall');
  opening(0, 26, 10, 34, 10.5);
  const c11 = addRoom(0, '1학년 1반', 34.5, 0.5, 46, 10, 'wood');
  const sci = addRoom(0, '과학실', 46.5, 0.5, 60.5, 10, 'tile');
  const store = addRoom(0, '창고', 8, 14, 19.5, 21.5, 'hall', 'wallDark');
  const cafe = addRoom(0, '급식실', 35, 14, 53.5, 21.5, 'tile');
  // 2층
  const c21 = addRoom(1, '2학년 1반', 0.5, 0.5, 11.5, 10, 'wood');
  const c22 = addRoom(1, '2학년 2반', 12, 0.5, 23.5, 10, 'wood');
  const c23 = addRoom(1, '2학년 3반', 24, 0.5, 35.5, 10, 'wood');
  const c24 = addRoom(1, '2학년 4반', 36, 0.5, 47.5, 10, 'wood');
  const avr = addRoom(1, '시청각실', 48, 0.5, 60.5, 10, 'wood', 'wallDark');
  const lib = addRoom(1, '도서실', 38, 14, 52, 21.5, 'wood', 'wallDark');
  // 3층
  const c31 = addRoom(2, '3학년 1반', 0.5, 0.5, 11.5, 10, 'wood');
  const c32 = addRoom(2, '3학년 2반', 12, 0.5, 23.5, 10, 'wood');
  const c33 = addRoom(2, '3학년 3반', 24, 0.5, 35.5, 10, 'wood');
  const c34 = addRoom(2, '3학년 4반', 36, 0.5, 47.5, 10, 'wood');
  const art = addRoom(2, '미술실', 48, 0.5, 60.5, 10, 'wood', 'wallDark');
  const radio = addRoom(2, '방송실', 38, 14, 46, 21.5, 'hall', 'wallDark');
  // 4층
  const com = addRoom(3, '컴퓨터실', 0.5, 0.5, 17.5, 10, 'tile');
  const hall = addRoom(3, '강당', 18, 0.5, 47.5, 10, 'wood', 'wallDark');
  const music = addRoom(3, '음악실', 48, 0.5, 60.5, 10, 'wood', 'wallDark');
  const club = addRoom(3, '동아리실', 36, 14, 53.5, 21.5, 'wood', 'wallDark');
  const wc = [];
  for (let f = 0; f < NF; f++) {
    wc.push(addRoom(f, `${f + 1}층 여자화장실`, 20, 14, 27, 21.5, 'tile', 'tileWall'));
    opening(f, 21, 13.5, 22.5, 14);
    wc.push(addRoom(f, `${f + 1}층 남자화장실`, 27.5, 14, 34.5, 21.5, 'tile', 'tileWall'));
    opening(f, 32, 13.5, 33.5, 14);
  }
  addStair(0.5, 3.5, 3.5, 4, 4, 7);
  addStair(57.5, 60.5, 57, 57.5, 54, 57);

  // 창문: 남쪽 외벽, 복도 북쪽 벽(바깥쪽), 복도 양끝
  for (let f = 0; f < NF; f++) {
    for (let i = 0; i < W; i++) {
      if (grid[f][idx(i, 1)] === OPEN) grid[f][idx(i, 0)] = WIN;
      if (grid[f][idx(i, 27)] === WALL && grid[f][idx(i, 26)] === OPEN && grid[f][idx(i, 28)] === WALL) grid[f][idx(i, 27)] = WIN;
    }
    for (let j = 21; j < 27; j++) { grid[f][idx(0, j)] = WIN; grid[f][idx(W - 1, j)] = WIN; }
  }
  for (let i = 56; i < 64; i++) grid[0][idx(i, 0)] = WALL;   // 현관문 자리

  /* ---------- 문 ---------- */
  const doorDefs = [
    [0, 9, 10.5, nurse], [0, 22, 23.5, office, { locked: 'keypad', kind: 'office' }], [0, 35.5, 37, c11], [0, 43.5, 45, c11], [0, 47.5, 49, sci], [0, 58, 59.5, sci],
    [1, 1.5, 3, c21], [1, 9, 10.5, c21], [1, 13, 14.5, c22], [1, 21, 22.5, c22], [1, 25, 26.5, c23], [1, 33, 34.5, c23],
    [1, 37, 38.5, c24], [1, 45, 46.5, c24], [1, 49, 50.5, avr, { locked: 'key', kind: 'av' }], [1, 58.5, 60, avr, { locked: 'key', kind: 'av' }],
    [2, 1.5, 3, c31], [2, 9, 10.5, c31], [2, 13, 14.5, c32], [2, 21, 22.5, c32], [2, 25, 26.5, c33], [2, 33, 34.5, c33],
    [2, 37, 38.5, c34], [2, 45, 46.5, c34], [2, 49, 50.5, art], [2, 58.5, 60, art],
    [3, 1.5, 3, com], [3, 15, 16.5, com], [3, 23, 24.5, hall], [3, 33, 34.5, hall], [3, 45, 46.5, hall],
    [3, 49, 50.5, music], [3, 58.5, 60, music],
  ];
  for (const [f, x0, x1, r, o] of doorDefs) addDoor(f, x0, 10, x1, 10.5, { ...(o || {}), room: r, name: r.name });
  addDoor(1, 39, 13.5, 40.5, 14, { room: lib, name: lib.name });
  addDoor(1, 49.5, 13.5, 51, 14, { room: lib, name: lib.name });
  addDoor(0, 9, 13.5, 10.5, 14, { room: store, name: store.name });
  addDoor(0, 36, 13.5, 37.5, 14, { room: cafe, name: cafe.name });
  addDoor(0, 51, 13.5, 52.5, 14, { room: cafe, name: cafe.name });
  addDoor(2, 39, 13.5, 40.5, 14, { room: radio, name: radio.name });
  addDoor(3, 37, 13.5, 38.5, 14, { room: club, name: club.name });
  addDoor(3, 51, 13.5, 52.5, 14, { room: club, name: club.name });
  // 첫 이벤트 전까진 몇몇 문 열어둠
  for (const d of doors) if (d.kind === 'class' && Math.random() < 0.35) { d.open = d.target = 1; }
  doors.find(d => d.room === c23 && d.x0 === 33).open = 1; doors.find(d => d.room === c23 && d.x0 === 33).target = 1;

  /* ---------- 가구 ---------- */
  const code2 = code.map(String);
  classroom(B, scene, mats, c21, { board: ['2학년 1반  자습', '떠든 사람:  김** 이**'], sheet: true });
  classroom(B, scene, mats, c31, { board: ['3학년 1반', '수능 D-68  끝까지 집중!', '토요 자습 22:00까지', '주번  ' + code2[0] + '번'], clue: 0 });
  classroom(B, scene, mats, c32, { board: ['국어 - 비문학 독해', '오늘 야자 자리 바꾸지 말 것'] });
  classroom(B, scene, mats, c33, { board: ['3학년 3반', '9/13  결석 1명'], battery: true, locker: true });
  classroom(B, scene, mats, c34, { board: ['돌아와', '돌아와', '돌아와'] });
  classroom(B, scene, mats, c22, { board: ['수학 - 미적분 p.132~140', '야자 감독: 박선생님'], battery: true });
  classroom(B, scene, mats, c23, { board: ['수능 D-68', '야간자율학습  22:00까지'], start: true });
  classroom(B, scene, mats, c24, { board: ['나 여기 있어', '나 여기 있어', '나 여기 있어', '나 여기 있어'] });
  classroom(B, scene, mats, c11, { board: ['1학년 1반', '청소 당번: 3분단'], battery: false });
  artRoom(B, scene, mats, art);
  radioRoom(B, scene, mats, radio);
  computerRoom(B, scene, mats, com);
  hallRoom(B, scene, mats, hall, code2[3]);
  musicRoom(B, scene, mats, music, code2[1]);
  clubRoom(B, scene, mats, club);
  nurseRoom(B, scene, mats, nurse);
  officeRoom(B, scene, mats, office);
  lobbyRoom(B, scene, mats, lobby);
  scienceRoom(B, scene, mats, sci);
  avPianoRoom(B, scene, mats, avr);
  libraryRoom(B, scene, mats, lib);
  storeRoom(B, scene, mats, store);
  cafeteria(B, scene, mats, cafe);
  for (const r of wc) {
    const women = r.name.includes('여자');
    restroom(B, scene, mats, r, r.f === 0 && women ? code2[2] : null, women ? 21 : 32, women ? 22.5 : 33.5);
  }
  corridorProps(B, scene, mats);
  roofDoor(scene, mats);
  dressSchool(B, scene, mats, inter);

  buildShell(B);
  B.build(mats, scene);
  buildNav();
  buildTrail(scene, T);
  buildFragments(scene, T);
  buildRoof(scene, mats, T);
  buildOutside(scene, mats, T);

  /* ---------- 문 메시 ---------- */
  const doorMeshes = [];
  for (const d of doors) {
    const w = d.x1 - d.x0, base = d.f * FH;
    const tex = d.kind === 'office' || d.kind === 'av' ? mats.doorOffice : mats.door;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.12, 0.06), [mats.doorEdge, mats.doorEdge, mats.doorEdge, mats.doorEdge, tex, tex]);
    m.position.set(d.x0 + w / 2, base + 1.06, (d.z0 + d.z1) / 2);
    m.castShadow = m.receiveShadow = true; scene.add(m);
    d.mesh = m; d.home = m.position.x; doorMeshes.push(m);
    add('door', d.x0 + w / 2, base + 1.2, (d.z0 + d.z1) / 2, d.name, { door: d });
    if (d.kind === 'office') {
      const kp = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.24), mats.keypad);
      kp.position.set(d.x0 - 0.3, base + 1.3, 10.52); scene.add(kp);
      plane(scene, new THREE.MeshLambertMaterial({ map: noticeTex('경고', '괴담 연구 동아리') }), 0.42, 0.56, d.x1 + 0.45, base + 1.5, 10.515, 0);
      note(d.x1 + 0.45, base + 1.45, 10.7, '교무실 앞 경고장', '<b>경고</b>\n\n목요일 밤 교무실에 몰래 들어온 학생이 있습니다.\n서류 캐비닛이 열려 있었습니다.\n\n<b>괴담 연구 동아리</b> 부원은 월요일 아침 전원 학생부로 오세요.\n도어락 번호를 어떻게 알았는지도 그때 듣겠습니다.\n<b>4층 동아리실</b> 물건은 확인할 때까지 아무도 치우지 말 것.\n\n번호는 월요일에 바꿉니다.\n\n2026. 9. 11.  학생부장 <b>박태수</b>', { notice: true });
    }
  }
  scene.userData.mats = mats;
  return { mats, doorMeshes };
}

/* ======================================================= */
function makeMats(T) {
  const L = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
  const col = (c) => new THREE.MeshLambertMaterial({ color: c });
  return {
    default: col(0x888888),
    wall: L(T.wall), wallDark: L(T.wallDark), tileWall: L(T.tileWall),
    window: L(T.window, { emissive: 0x0a1428, emissiveMap: T.window, emissiveIntensity: 0.6 }),
    floorHall: L(T.floorHall), floorWood: L(T.floorWood), floorTile: L(T.floorTile), ceiling: L(T.ceiling),
    board: L(T.board), deskTop: L(T.deskTop), metal: L(T.metal), cabinet: L(T.cabinet), door: L(T.door), doorOffice: L(T.doorOffice),
    doorEdge: col(0x4a3420), glassDoor: L(T.glassDoor, { emissive: 0x0a1020, emissiveMap: T.glassDoor, emissiveIntensity: 0.5 }),
    exit: new THREE.MeshBasicMaterial({ map: T.exitSign }), concrete: L(T.concrete), step: L(T.step), shoeRack: L(T.shoeRack), books: L(T.books),
    stall: L(T.stall), mirror: L(T.mirror), curtain: L(T.curtain, { side: THREE.DoubleSide }), bed: L(T.bed), piano: L(T.piano), keys: L(T.keys),
    panel: L(T.panel), monitor: L(T.monitor), lab: L(T.lab), fluor: new THREE.MeshBasicMaterial({ map: T.fluor }), fluorOff: col(0x777777), poster: L(T.poster), clock: L(T.clock),
    keypad: new THREE.MeshBasicMaterial({ map: T.keypad }), legs: col(0x4a4c4e), chair: col(0x6a4a2c), dark: col(0x1c1c1e), white: col(0xc8c6be),
    box: col(0x7a5e3c), bone: col(0xcfc8b0), red: col(0x6a1414), paper: col(0xd8d4c4), porcelain: col(0xb8bcbc), sink: col(0x9ca2a4),
    green: col(0x2e4a3a), battery: new THREE.MeshLambertMaterial({ color: 0x2a6a2a, emissive: 0x0c2a0c }), key: new THREE.MeshLambertMaterial({ color: 0xc8a040, emissive: 0x302008 }),
  };
}

function plane(scene, mat, w, h, x, y, z, rotY) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = rotY; m.receiveShadow = true; scene.add(m); return m;
}
function desk(B, f, x, z, rot = 0) {
  const b = f * FH;
  B.box('deskTop', x, b + 0.72, z, 0.45, 0.03, 0.62, rot);
  B.box('metal', x, b + 0.62, z, 0.4, 0.14, 0.56, rot, 'fit', 1 + 2 + 4 + 8 + 32);
  for (const [dx, dz] of [[-0.19, -0.27], [0.19, -0.27], [-0.19, 0.27], [0.19, 0.27]]) {
    const c = Math.cos(rot), s = Math.sin(rot);
    B.box('legs', x + dx * c + dz * s, b + 0.35, z - dx * s + dz * c, 0.03, 0.7, 0.03, rot);
  }
  addCollider(f, x - 0.26, z - 0.33, x + 0.26, z + 0.33);
}
function chair(B, f, x, z, rot = 0, fallen = false) {
  const b = f * FH;
  if (fallen) { B.box('chair', x, b + 0.2, z, 0.4, 0.03, 0.4, rot + 0.3); B.box('chair', x + 0.2, b + 0.1, z, 0.03, 0.2, 0.38, rot); B.box('legs', x - 0.1, b + 0.05, z, 0.4, 0.03, 0.03, rot); return; }
  B.box('chair', x, b + 0.44, z, 0.38, 0.03, 0.38, rot);
  const c = Math.cos(rot), s = Math.sin(rot);
  B.box('chair', x + 0.18 * c, b + 0.72, z - 0.18 * s, 0.03, 0.4, 0.36, rot);
  for (const [dx, dz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) B.box('legs', x + dx * c + dz * s, b + 0.22, z - dx * s + dz * c, 0.025, 0.44, 0.025, rot);
}
function cabinetHide(B, scene, f, x, z, face, room) {
  // face: 앞면이 향하는 방향(라디안, 0 = +z)
  const b = f * FH, w = 0.9, d = 0.55, h = 1.95;
  B.box('metal', x, b + h / 2, z, w, h, d, face, 'fit', 2 + 4 + 8 + 16);
  const fx = x + Math.sin(face) * (d / 2 + 0.005), fz = z + Math.cos(face) * (d / 2 + 0.005);
  B.box('cabinet', fx, b + h / 2, fz, w, h, 0.01, face, 'fit', 1);
  const hw = Math.abs(Math.cos(face)) > 0.5 ? [w / 2, d / 2] : [d / 2, w / 2];
  addCollider(f, x - hw[0], z - hw[1], x + hw[0], z + hw[1]);
  const o = add('hide', fx, b + 1.2, fz, '청소함', { x, z, face, f, room, out: { x: x + Math.sin(face) * 0.85, z: z + Math.cos(face) * 0.85 } });
  hides.push(o);
}
function battery(scene, mats, f, x, y, z) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), mats.battery); m.rotation.z = Math.PI / 2; g.add(m);
  const m2 = m.clone(); m2.position.z = 0.07; g.add(m2);
  g.position.set(x, f * FH + y, z); scene.add(g);
  add('battery', x, f * FH + y, z, '건전지', { mesh: g });
}
function note(x, y, z, title, text, extra = {}) { return add('note', x, y, z, title, { title, text, ...extra }); }

// 벽에 붙은 안내문: 제목 + 읽히지 않는 잔글씨 + 강조 한 줄
function noticeTex(title, bold) {
  return textTexture(72, 96, '#cfc9b6', (g) => {
    g.fillStyle = '#2a2622'; g.textAlign = 'center'; g.font = 'bold 14px Galmuri11, monospace'; g.fillText(title, 36, 18); g.fillStyle = 'rgba(40,36,32,.5)';
    for (let y = 28; y < 84; y += 6) if (Math.abs(y - 52) > 6) g.fillRect(8, y, 56 - (y * 7 % 18), 2);
    g.fillStyle = '#8a1a1a'; g.font = '8px Galmuri11, monospace'; g.fillText(bold, 36, 56); g.fillStyle = 'rgba(200,190,150,.9)'; g.fillRect(2, 1, 9, 5); g.fillRect(61, 1, 9, 5);
  });
}
function classroom(B, scene, mats, r, o) {
  const f = r.f, b = f * FH, x0 = r.x0, x1 = r.x1, zc = (r.z0 + r.z1) / 2;
  // 칠판
  const tex = boardWithText(o.board, o.big); if (o.clue === 0) paints.push({ i: 0, map: tex, draw: (v) => boardWithText([...o.board.slice(0, 3), '주번  ' + v + '번']) });
  plane(scene, new THREE.MeshLambertMaterial({ map: tex }), 4.8, 1.4, x0 + 0.03, b + 1.55, zc, Math.PI / 2);
  B.box('legs', x0 + 0.1, b + 0.82, zc, 0.12, 0.04, 4.8);
  if (o.clue === 0) { const text = (v) => '칠판 구석, 주번 칸에 적힌 번호.\n\n<b>주번  ' + v + '번</b>\n\n다른 글씨는 다 선생님 글씨인데 이 숫자만 글씨체가 다르다.'; paints.push({ i: 0, text, note: note(x0 + 0.2, b + 1.5, zc, '칠판', text(o.board[3].match(/\d/)[0]), { clue: 0 }) }); }
  // 시계, 스피커
  plane(scene, mats.clock, 0.4, 0.4, x0 + 0.03, b + 2.6, zc, Math.PI / 2);
  // 교탁
  B.box('deskTop', x0 + 1.6, b + 0.55, zc, 0.55, 1.1, 1.0); addCollider(f, x0 + 1.3, zc - 0.5, x0 + 1.9, zc + 0.5);
  // 교사 책상
  B.box('deskTop', x0 + 1.2, b + 0.38, r.z0 + 1.3, 0.8, 0.76, 1.5); addCollider(f, x0 + 0.8, r.z0 + 0.55, x0 + 1.6, r.z0 + 2.05);
  // 학생 책상 5×5
  let k = 0;
  for (let cx = x0 + 3.3; cx < x1 - 2.2; cx += 1.35) for (let cz = 1.8; cz < 9.2; cz += 1.55) {
    desk(B, f, cx, cz);
    const fallen = Math.random() < 0.08;
    chair(B, f, cx + 0.45, cz + (fallen ? 0.1 : 0), 0, fallen);
    if (Math.random() < 0.3) B.box(Math.random() < 0.5 ? 'paper' : 'books', cx + (Math.random() - 0.5) * 0.2, b + 0.76, cz + (Math.random() - 0.5) * 0.3, 0.2, 0.04, 0.28, Math.random());
    if (o.start && k === 7) start = { x: cx + 0.45, z: cz, y: b, yaw: Math.PI / 2 };
    k++;
  }
  // 뒤쪽 사물함
  for (let z = 1.0; z < 6.4; z += 0.9) { B.box('metal', x1 - 0.25, b + 0.6, z + 0.45, 0.5, 1.2, 0.88); }
  addCollider(f, x1 - 0.5, 1.0, x1, 6.4);
  plane(scene, mats.poster, 0.6, 0.8, x1 - 0.02, b + 1.8, 3.5, -Math.PI / 2);
  plane(scene, mats.poster, 0.6, 0.8, x1 - 0.02, b + 1.8, 5.0, -Math.PI / 2);
  cabinetHide(B, scene, f, x1 - 0.3, 7.6, -Math.PI / 2, r);
  if (o.battery) battery(scene, mats, f, x0 + 1.2, 0.8, r.z0 + 1.2);
  if (o.sheet) {
    B.box('paper', x0 + 4.7, b + 0.745, 6.35, 0.21, 0.005, 0.3, 0.2);
    note(x0 + 4.7, b + 0.8, 6.35, '음악 수행평가지', '<b>음악 수행평가: 계이름 받아쓰기</b>\n2학년 1반\n\n1. 학교종 (첫 소절)\n<b>솔  솔  라  라  솔  솔  (       )</b>\n\n마지막 칸만 틀렸다고 빨간 줄이 그어져 있다.\n선생님 글씨: "솔에서 두 계단 내려온 소리! 시청각실 피아노로 쳐 볼 것"');
  }
  if (o.locker) {
    // 13번 사물함 (뒤에서 4번째). 핏자국을 드러내야 열 수 있음
    const lz = 4.15;
    B.box('red', x1 - 0.505, b + 1.05, lz, 0.01, 0.06, 0.12);
    const lk = add('locker', x1 - 0.55, b + 0.9, lz, '13번 사물함', {});
    lk.active = false;
    Object.assign(lockerSpot, { obj: lk, x: x1 - 0.5, y: b, z: lz });
  }
  if (o.start) {
    note(start.x - 0.45, b + 0.8, start.z, '책상 위 쪽지', '"야자 끝나면 깨워 줄게. 푹 자~"\n\n짝꿍 글씨다.\n교실 시계는 <b>2시 13분</b>에 멈춰 있다.');
    B.box('paper', start.x - 0.45, b + 0.745, start.z, 0.15, 0.005, 0.2, 0.3);
  }
}

function nurseRoom(B, scene, mats, r) {
  const f = r.f, b = f * FH;
  for (let k = 0; k < 3; k++) {
    const x = 2 + k * 2.6;
    B.box('legs', x, b + 0.3, 2.0, 0.95, 0.6, 1.9); B.box('bed', x, b + 0.62, 2.0, 0.97, 0.06, 1.92); B.box('white', x, b + 0.7, 1.25, 0.6, 0.1, 0.3);
    addCollider(f, x - 0.5, 1.05, x + 0.5, 2.95);
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), mats.curtain);
    cur.position.set(x + 1.2, b + 1.05, 2.0); cur.rotation.y = Math.PI / 2; scene.add(cur);
  }
  // 커튼 하나는 침대 앞을 가림
  const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), mats.curtain); cur.position.set(7.2, b + 1.05, 3.1); scene.add(cur);
  note(7.2, b + 0.75, 2.0, '보건 일지', '<b>2014년 보건 일지</b>\n\n<b>9/12 (금)</b>  3-3 한서연. 야자 중 두통. 약 먹이고 침대에서 쉬게 함.\n22시에 깨워서 보내기로 함.\n\n<b>9/13 (토)</b>  아침에 와 보니 침대가 비어 있고 <b>신발 한 짝</b>이 남아 있었다.\n깨우는 걸 잊고 그냥 퇴근했다. 내가 잊었다.\n당직이던 박태수 선생님은 밤새 아무도 못 봤다고 한다.\n\n그런데 왜 과학실 바닥을 새벽에 청소하셨을까.');
  battery(scene, mats, f, 3.6, 0.8, 8.4);
  B.box('paper', 7.2, b + 0.66, 2.0, 0.2, 0.01, 0.15, 0.4);
  B.box('white', 10.9, b + 1.0, 5.5, 0.5, 2.0, 1.6); addCollider(f, 10.6, 4.7, 11.5, 6.3);
  B.box('deskTop', 3, b + 0.38, 8.4, 1.4, 0.76, 0.7); addCollider(f, 2.3, 8.0, 3.7, 8.8);
  chair(B, f, 3, 7.7, Math.PI / 2);
}

function officeRoom(B, scene, mats, r) {
  const f = r.f, b = f * FH;
  for (let cx = 15.6; cx < 24; cx += 3.2) for (const cz of [3.0, 6.8]) {
    for (const dz of [-0.4, 0.4]) for (const dx of [-0.75, 0.75]) {
      B.box('deskTop', cx + dx, b + 0.38, cz + dz, 1.4, 0.76, 0.75);
      B.box('monitor', cx + dx, b + 0.98, cz + dz * 0.6, 0.45, 0.35, 0.05);
      B.box('paper', cx + dx + 0.3, b + 0.8, cz + dz, 0.25, 0.08, 0.3, 0.2);
      chair(B, f, cx + dx, cz + dz * 2.3, dz > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    addCollider(f, cx - 1.45, cz - 0.8, cx + 1.45, cz + 0.8);
  }
  // 열쇠함 (서쪽 벽)
  B.box('metal', 12.25, b + 1.4, 5.25, 0.5, 0.8, 1.2);
  const kd = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), mats.dark); kd.position.set(12.51, b + 1.4, 5.25); kd.rotation.y = Math.PI / 2; scene.add(kd);
  const key = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 8), mats.key); key.add(ring);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.01), mats.key); shaft.position.y = -0.1; key.add(shaft);
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.005), mats.red); tag.position.set(0.05, -0.05, 0.01); key.add(tag);
  key.position.set(12.56, b + 1.5, 5.25); key.rotation.y = Math.PI / 2; scene.add(key);
  add('avkey', 12.6, b + 1.45, 5.25, '열쇠', { mesh: key });
  note(15.2, b + 0.85, 2.6, '2014년 당직 일지', '<b>2014. 9. 12. (금)  당직: 박태수</b>\n\n22:00  야자 끝. 현관에 쇠사슬 채움. 열쇠는 당직자가 갖고 있음.\n01:40  보건실 쪽에서 소리 남. 확인하러 감.\n02:13  <s>학생 한 명이 과학실로</s>  (볼펜으로 여러 번 그어 지웠다)\n02:40  주 차단기 내림.\n04:00  과학실 바닥 청소.\n06:00  <b>이상 없음.</b>\n\n맨 밑에 다른 글씨: "시청각실 열쇠는 3-3 한서연이 씀 (합창대회 반주 연습). 치우지 말 것. - 음악과"', { duty: true });
  plane(scene, mats.clock, 0.4, 0.4, 25.47, b + 2.5, 5, -Math.PI / 2);
}

function lobbyRoom(B, scene, mats, r) {
  const f = 0, b = 0;
  for (const x of [26.6, 33.4]) { for (let z = 2; z < 9; z += 1.1) B.box('shoeRack', x, b + 0.9, z + 0.55, 0.9, 1.8, 1.08); addCollider(f, x - 0.45, 2, x + 0.45, 9.7); }
  for (const x of [29.4, 30.6]) {
    const gd = plane(scene, mats.glassDoor, 1.9, 2.3, x < 30 ? 29.0 : 31.0, 1.15, 0.52, 0); frontDoors.push(gd);
  }
  // 쇠사슬
  const chainMat = new THREE.MeshLambertMaterial({ color: 0x7a7c80 });
  // 양쪽 손잡이를 두 줄로 칭칭 감은 쇠사슬
  for (const [y0, sag] of [[1.18, 0.1], [0.98, 0.16]]) for (let k = 0; k < 16; k++) {
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 4, 6), chainMat);
    l.position.set(29.25 + k * 0.1, y0 - Math.sin(k / 15 * Math.PI) * sag, 0.6); l.rotation.y = k % 2 ? Math.PI / 2 : 0; scene.add(l); chainParts.push(l);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.07), mats.key); lock.position.set(30, 0.72, 0.62); scene.add(lock); chainParts.push(lock);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 4, 8, Math.PI), chainMat); shackle.position.set(30, 0.82, 0.62); scene.add(shackle); chainParts.push(shackle);
  add('front', 30, 1.2, 0.6, '중앙 현관문', {});
  plane(scene, new THREE.MeshLambertMaterial({ map: noticeTex('문단속', '교무실 열쇠함') }), 0.42, 0.56, 27.45, 1.5, 0.52, 0);
  note(27.45, 1.45, 0.7, '현관 안내문', '<b>현관 문단속 안내</b>\n\n22시가 넘으면 현관에 쇠사슬을 채웁니다.\n늦게까지 남은 학생은 당직 선생님께 말할 것.\n\n열쇠는 <b>교무실 열쇠함</b>에 있습니다.', { frontN: true });
  plane(scene, mats.exit, 0.6, 0.22, 30, 2.6, 0.53, 0);
  plane(scene, mats.clock, 0.5, 0.5, 26.03, 2.55, 5.25, Math.PI / 2);   // 서쪽 벽 (신발장 위)
}

function scienceRoom(B, scene, mats, r) {
  const f = 0, b = 0, zc = 5.25;
  plane(scene, new THREE.MeshLambertMaterial({ map: boardWithText(['실험 3. 개구리 해부', '준비물: 해부판, 핀셋'], null) }), 4.8, 1.4, r.x0 + 0.03, 1.55, zc, Math.PI / 2);
  for (const cx of [50, 53.5, 57]) for (const cz of [3, 7]) {
    B.box('lab', cx, 0.45, cz, 2.2, 0.9, 1.3); B.box('sink', cx, 0.92, cz, 0.4, 0.04, 0.3);
    addCollider(f, cx - 1.1, cz - 0.65, cx + 1.1, cz + 0.65);
  }
  // 인체 골격 모형
  const sk = (x, y, z, sx, sy, sz) => B.box('bone', 47.8 + x, y, 8.6 + z, sx, sy, sz);
  sk(0, 1.62, 0, 0.18, 0.22, 0.2); sk(0, 1.3, 0, 0.06, 0.35, 0.06); for (let k = 0; k < 5; k++) sk(0, 1.4 - k * 0.07, 0, 0.3 - k * 0.02, 0.025, 0.18);
  sk(0, 1.05, 0, 0.3, 0.1, 0.15); sk(-0.1, 0.55, 0, 0.05, 0.9, 0.05); sk(0.1, 0.55, 0, 0.05, 0.9, 0.05);
  sk(-0.2, 1.15, 0.05, 0.04, 0.55, 0.04); sk(0.2, 1.15, 0.05, 0.04, 0.55, 0.04); sk(0, 0.05, 0, 0.4, 0.1, 0.4);
  addCollider(f, 47.5, 8.3, 48.1, 8.9);
  B.box('metal', 60.25, 1.0, 5.2, 0.5, 2.0, 2.5); addCollider(f, 60.0, 3.95, 60.5, 6.45);
  for (let k = 0; k < 6; k++) B.box('white', 60.0, 1.2 + (k % 2) * 0.4, 4.3 + k * 0.35, 0.08, 0.2, 0.08);
  for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 4; cc++) B.box('dark', 59.99, 0.35 + rr * 0.28, 4.3 + cc * 0.6, 0.01, 0.2, 0.5);   // 서랍 12칸
  add('chem', 59.85, 1.0, 5.2, '약품장', {});
  plane(scene, new THREE.MeshLambertMaterial({ map: noticeTex('실험 7', '루미놀 반응') }), 0.6, 0.8, 54, 1.6, 9.97, Math.PI);
  note(54, 1.5, 9.75, '실험 안내문', '<b>실험 7. 지워진 핏자국 찾기 (루미놀 반응)</b>\n\n1. 물에 <b>수산화나트륨</b>을 녹인다.\n2. <b>루미놀</b> 가루를 넣고 젓는다.\n3. 뿌리기 직전에 <b>과산화수소</b>를 섞는다.\n4. 불을 끄고 뿌린다. 피가 묻었던 자리는 닦아 냈어도 파랗게 빛난다.\n\n쓴 약품은 제자리에! <b>약품장 서랍은 왼쪽 위부터 가나다순</b>이다.\n이름표가 떨어진 서랍이 몇 개 있으니 함부로 열지 말 것.  - 과학부', { lab: true });
  cabinetHide(B, scene, f, 60.2, 1.5, -Math.PI / 2, r);
  battery(scene, mats, f, 57, 0.95, 7);
}

function musicRoom(B, scene, mats, r, digit) {
  // 4층 음악실: 보면대 + 악기 (② 단서)
  const f = r.f, b = f * FH, zc = 5.25;
  plane(scene, new THREE.MeshLambertMaterial({ map: boardWithText(['음악 - 합창대회 연습', '알토 소리 더 크게!'], null) }), 4.8, 1.4, r.x0 + 0.03, b + 1.55, zc, Math.PI / 2);
  for (let cx = 51.5; cx < 59; cx += 1.6) for (let cz = 2.2; cz < 9; cz += 1.7) {
    chair(B, f, cx + 0.4, cz, 0, Math.random() < 0.1);
    B.box('legs', cx, b + 0.55, cz, 0.03, 1.1, 0.03); B.box('dark', cx, b + 1.1, cz, 0.04, 0.3, 0.45, 0, 'fit', 63);
  }
  for (const [x, z] of [[49.4, 8.8], [50.4, 8.8]]) { B.box('red', x, b + 0.25, z, 0.6, 0.5, 0.35); B.box('white', x, b + 0.5, z, 0.62, 0.02, 0.37); }   // 장구
  addCollider(f, 49, 8.5, 50.8, 9.1);
  B.box('paper', 51.5 - 0.03, b + 1.12, 3.9, 0.01, 0.25, 0.35);
  const text = (v) => '<b>합창대회 악보: 그리운 금강산</b>\n\n표지 구석에 형광펜으로 줄을 그어 놓았다.\n<b>참가 번호  ' + v + '번</b>\n\n맨 뒷장은 아주 오래된 종이다.\n"2014 합창대회  반주: 3학년 3반 한서연"'; paints.push({ i: 1, text, note: note(51.4, b + 1.1, 3.9, '보면대 위 악보', text(digit), { clue: 1 }) });
  cabinetHide(B, scene, f, 55, 0.8, 0, r);
}

function libraryRoom(B, scene, mats, r) {
  const f = 1, b = FH;
  for (const z of [16.2, 18.6]) for (const [x0, x1] of [[39.5, 44.5], [46, 51]]) {
    B.box('books', (x0 + x1) / 2, b + 1.0, z, x1 - x0, 2.0, 0.5); addCollider(f, x0, z - 0.25, x1, z + 0.25);
  }
  B.box('deskTop', 45.2, b + 0.38, 20.4, 3.0, 0.76, 1.1); addCollider(f, 43.7, 19.85, 46.7, 20.95);
  note(44.6, b + 0.8, 20.4, '낡은 일기장', '도서실 분실물 상자에 들어 있던 일기장. 이름 칸에 <b>한서연</b>.\n\n<b>2014. 9. 3.</b>\n합창대회 반주를 맡았다. 선생님이 시청각실 열쇠를 따로 빼 주셨다. 매일 연습!\n\n<b>2014. 9. 5.</b>\n지민이랑 쪽지는 이제 시청각실 <b>피아노 속</b>에 숨긴다. <b>미</b> 건반 뒤에 끼워 두면 칠 때 툭 걸리는 소리가 나서, 편지가 온 걸 바로 안다.\n\n<b>2014. 9. 8.</b>\n야자 끝나고 복도가 너무 어두웠다. 무서울 땐 <b>학교종</b>을 친다.\n엄마가 그랬다. 끝까지 치면 어디 있든 듣고 찾아오겠다고.\n\n<b>2014. 9. 10.</b>\n엄마가 늦는 날은 <b>옥상</b>에서 기다린다. 교문이 다 보여서 엄마가 오는 걸 제일 먼저 안다.');
  B.box('red', 44.6, b + 0.78, 20.4, 0.25, 0.04, 0.18, 0.2);
  cabinetHide(B, scene, f, 51.4, 20.9, Math.PI, r);
  battery(scene, mats, f, 46.4, 0.8, 20.4);
}

function storeRoom(B, scene, mats, r) {
  // 1층 창고: 차단기
  const f = 0;
  for (let k = 0; k < 9; k++) { const x = 11 + Math.random() * 7.5, z = 15.5 + Math.random() * 5.5, s2 = 0.4 + Math.random() * 0.4; B.box('box', x, s2 / 2 + (k % 3 === 0 ? s2 : 0), z, s2, s2, s2, Math.random()); addCollider(f, x - s2 / 2, z - s2 / 2, x + s2 / 2, z + s2 / 2); }
  B.box('metal', 19.2, 1.0, 17.8, 0.5, 2.0, 3.0); addCollider(f, 18.95, 16.3, 19.5, 19.3);
  cabinetHide(B, scene, f, 8.6, 20.9, Math.PI, r);
  battery(scene, mats, f, 19.1, 1.02, 17.4);
  // 차단기 (서쪽 벽)
  B.box('metal', 8.12, 1.45, 17, 0.24, 0.9, 0.6);
  plane(scene, mats.panel, 0.55, 0.85, 8.25, 1.45, 17, Math.PI / 2);
  add('panel', 8.4, 1.4, 17, '차단기', {});
}

function restroom(B, scene, mats, r, digit, dx0, dx1) {
  const f = r.f, b = f * FH;
  // 칸막이 4개
  for (let k = 0; k <= 4; k++) { const x = r.x0 + 0.05 + k * 1.72; B.box('stall', x, b + 1.0, 20.1, 0.05, 1.9, 2.8); addCollider(f, x - 0.05, 18.7, x + 0.05, 21.5); }
  for (let k = 0; k < 4; k++) {
    const x = r.x0 + 0.05 + k * 1.72 + 0.86;
    B.box('porcelain', x, b + 0.2, 21.1, 0.4, 0.4, 0.5);
    // 칸 문 (반쯤 열림)
    const a = 0.4 + Math.random() * 1.0;
    B.box('stall', x - 0.86 + Math.cos(a) * 0.35, b + 1.0, 18.7 - Math.sin(a) * 0.35, 0.7, 1.8, 0.04, a);
  }
  // 세면대 + 거울: 남쪽 벽에서 입구(dx0~dx1)를 피한 더 긴 구간 가운데
  const segs = [[r.x0, dx0], [dx1, r.x1]].sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]));
  const [s0, s1] = segs[0], mid = (s0 + s1) / 2, mw = Math.min(3.0, s1 - s0 - 0.8);
  const n = Math.max(1, Math.floor(mw / 1.1));
  for (let k = 0; k < n; k++) { const x = mid - mw / 2 + mw * (k + 0.5) / n; B.box('sink', x, b + 0.8, 14.3, 0.55, 0.15, 0.4); }
  addCollider(f, mid - mw / 2, 14, mid + mw / 2, 14.55);
  if (digit) {
    // 글씨만 (투명 바탕) — 거울 반사 위에 겹쳐 그림
    const draw = (v) => textTexture(192, 64, null, g => { write(g, v + '시 매점!', 34, 10, 34, { color: '176,34,58', seed: 21, w: 3 }); write(g, '유리', 128, 46, 12, { color: '176,34,58', seed: 5, w: 1.4 }); }), tex = draw(digit); paints.push({ i: 2, map: tex, draw });
    mirrors.push({ mesh: plane(scene, mats.mirror, mw, 1.1, mid, b + 1.65, 14.02, 0), text: tex, f, w: mw });
    const text = (v) => '거울에 립스틱으로 쓴 낙서.\n\n<b>' + v + '시 매점!</b>  - 유리\n\n학교 매점은 ' + (v < 4 ? '새벽에 문을 안 여는데' : v < 9 ? '4교시 끝나야 여는데' : '그 시간이면 닫는데') + '.'; paints.push({ i: 2, text, note: note(mid, b + 1.5, 14.2, '거울', text(digit), { clue: 2 }) });
  } else mirrors.push({ mesh: plane(scene, mats.mirror, mw, 1.1, mid, b + 1.65, 14.02, 0), text: null, f, w: mw });
}

function corridorProps(B, scene, mats) {
  const exitLights = [];
  const flickAt = [[16, 0], [28, 1], [40, 2], [10, 3]];
  for (let f = 0; f < NF; f++) {
    const b = f * FH;
    // 복도 형광등 (꺼져 있음)
    for (let x = 4; x < 60; x += 6) if (!flickAt.some(([fx, ff]) => fx === x && ff === f)) B.box('fluorOff', x, b + 2.97, 12, 1.2, 0.05, 0.15, 0, 'fit', 32);
    // 복도 남쪽 벽(z 10~10.5)이 x0~x1 전부 벽인지 (문·현관 트인 곳 제외)
    const wallSpan = (x0, x1) => { for (let x = x0; x <= x1; x += 0.25) if (grid[f][idx(Math.floor(x / C), 20)] !== WALL) return false; return true; };
    // 게시판/포스터
    for (let x = 6; x < 56; x += 11) { const px = [x, x + 1.5, x - 1.5].find(p => wallSpan(p - 0.45, p + 0.45)); if (px !== undefined) plane(scene, mats.poster, 0.7, 0.9, px, b + 1.7, 10.515, 0); }
    // 소화기 (바닥에 놓이고 벽에 붙음)
    let ext = 0;
    for (const x of [12.2, 17, 30, 41, 53]) {
      if (ext >= 3 || !wallSpan(x - 0.3, x + 0.3)) continue;
      B.box('red', x, b + 0.275, 10.6, 0.18, 0.55, 0.18); B.box('dark', x, b + 0.6, 10.6, 0.06, 0.1, 0.06);
      addCollider(f, x - 0.1, 10.5, x + 0.1, 10.7, false); ext++;
    }
  }
  // 비상구 표시등
  const signs = [[0.53, 0, 12, Math.PI / 2], [60.47, 1, 12, -Math.PI / 2], [0.53, 2, 12, Math.PI / 2], [60.47, 3, 12, -Math.PI / 2]];
  for (let f = 0; f < NF; f++) signs.push([3.75, f, 13.47], [57.25, f, 13.47]);
  for (const [x, f, z, ry] of signs) {
    const p = plane(scene, mats.exit, 0.5, 0.18, x, f * FH + 2.75, z, ry ?? Math.PI);
    const L = new THREE.PointLight(0x2aff66, 2.4, 6.5, 1.4); L.position.set(x, f * FH + 2.6, z + (ry === undefined ? -0.25 : 0) + 0); if (ry !== undefined) L.position.x += ry > 0 ? 0.3 : -0.3;
    scene.add(L);
  }
  // 깜빡이는 형광등 (2층 복도 가운데, 1층 교무실 앞)
  for (const [x, f] of flickAt) {
    const L = new THREE.PointLight(0xdfe8ff, 0, 9, 1.4); L.position.set(x, f * FH + 2.8, 12); scene.add(L);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.15), mats.fluor.clone()); m.position.set(x, f * FH + 2.95, 12); scene.add(m);
    flick.push({ light: L, mesh: m, base: 2.2, on: true, t: 0 });
  }
}

function artRoom(B, scene, mats, r) {
  const f = r.f, b = f * FH;
  plane(scene, new THREE.MeshLambertMaterial({ map: boardWithText(['미술 - 자화상 그리기', '거울을 보고 그릴 것'], null) }), 4.8, 1.4, r.x0 + 0.03, b + 1.55, 5.25, Math.PI / 2);
  // 이젤 + 캔버스
  for (let cx = 51; cx < 59; cx += 2) for (const cz of [3, 6.2]) {
    B.box('chair', cx, b + 0.8, cz, 0.05, 1.6, 0.05, 0.3); B.box('chair', cx + 0.2, b + 0.75, cz - 0.15, 0.04, 1.5, 0.04, -0.3);
    B.box('cv' + ((cx + (cz > 5 ? 2 : 0)) / 2 + .5 | 0) % 4, cx - 0.06, b + 1.2, cz, 0.04, 0.7, 0.55, 0, 'fit');
    addCollider(f, cx - 0.3, cz - 0.35, cx + 0.3, cz + 0.35);
  }
  // 석고상
  for (const [x, z] of [[49.5, 8.6], [59.6, 8.8]]) { B.box('white', x, b + 0.5, z, 0.5, 1.0, 0.5); B.box('white', x, b + 1.25, z, 0.3, 0.5, 0.3); B.box('white', x, b + 1.6, z, 0.24, 0.3, 0.26); addCollider(f, x - 0.25, z - 0.25, x + 0.25, z + 0.25); }
  cabinetHide(B, scene, f, 60.2, 1.5, -Math.PI / 2, r);
  note(57, b + 1.2, 6.2 - 0.3, '그리다 만 자화상', '얼굴이 비어 있는 자화상. 물감이 바싹 말라 갈라져 있다.\n이름표: <b>2014  3학년 3반 한서연</b>\n\n캔버스 뒤에 미술 선생님 글씨:\n"본인이 와서 마저 그릴 때까지 버리지 말 것"');
}
function radioRoom(B, scene, mats, r) {
  const f = r.f, b = f * FH;
  B.box('deskTop', 42, b + 0.38, 20.6, 5, 0.76, 1.0); addCollider(f, 39.5, 20.1, 44.5, 21.5);
  for (let k = 0; k < 4; k++) B.box('monitor', 40 + k * 1.3, b + 0.95, 20.7, 0.9, 0.3, 0.5);
  B.box('legs', 42, b + 1.1, 20.2, 0.02, 0.5, 0.02); B.box('dark', 42, b + 1.38, 20.2, 0.06, 0.1, 0.06);
  chair(B, f, 42, 19.6, -Math.PI / 2);
  cabinetHide(B, scene, f, 45.4, 15.0, -Math.PI / 2, r);
  add('radio', 42, b + 1.05, 20.0, '방송 장비', {});
  plane(scene, mats.poster, 0.7, 0.9, 38.03, b + 1.7, 18, Math.PI / 2);
}
function computerRoom(B, scene, mats, r) {
  const f = r.f, b = f * FH;
  for (let cx = 4; cx < 16; cx += 2.6) for (const cz of [2.5, 5.2, 7.9]) {
    B.box('deskTop', cx, b + 0.38, cz, 2.2, 0.76, 0.7);
    for (const dx of [-0.55, 0.55]) { B.box('monitor', cx + dx, b + 1.0, cz + 0.15, 0.45, 0.4, 0.06); chair(B, f, cx + dx, cz - 0.6, Math.PI / 2 * 0); }
    addCollider(f, cx - 1.1, cz - 0.35, cx + 1.1, cz + 0.35);
  }
  // 모니터 하나만 켜져 있음
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ color: 0x3a6a9a }));
  scr.position.set(9.2 - 0.55, b + 1.02, 5.2 + 0.11); scr.rotation.y = Math.PI; scene.add(scr);
  note(9.2 - 0.55, b + 1.0, 5.2 - 0.2, '켜진 모니터', '메모장이 열려 있다.\n\n나여기있어나여기있어나여기있어나여기있어\n나여기있어나여기있어나여기있어나여기있어\n나여기있어나여기있어나<b>뒤돌아보지마</b>');
  cabinetHide(B, scene, f, r.x1 - 0.3, 8.6, -Math.PI / 2, r);
  // 본체 뒤 예비 퓨즈
  const fz = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 6), mats.white); body.rotation.z = Math.PI / 2; fz.add(body);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.055, 0.055), mats.key); cap.position.x = 0.05; fz.add(cap); const cap2 = cap.clone(); cap2.position.x = -0.05; fz.add(cap2);
  fz.position.set(14.95, b + 0.8, 8.2); scene.add(fz);
  add('fuse', 14.95, b + 0.85, 8.2, '퓨즈', { mesh: fz });
  B.box('paper', 14.7, b + 0.765, 8.0, 0.24, 0.006, 0.3, 0.15);
}
function hallRoom(B, scene, mats, r, digit) {
  // 4층 강당: 무대 + 영사기 스크린(④ 단서)
  const f = r.f, b = f * FH, zc = 5.25;
  B.box('wallDark', r.x0 + 1.8, b + 0.25, zc, 3.6, 0.5, 9.4, 0, 1); addCollider(f, r.x0, 0.5, r.x0 + 3.6, 10);   // 무대
  B.box('red', r.x0 + 0.3, b + 1.6, 1.0, 0.1, 3.0, 1.2); B.box('red', r.x0 + 0.3, b + 1.6, 9.5, 0.1, 3.0, 1.0);  // 커튼
  const draw = (v) => textTexture(160, 96, '#d8d8d0', g => {
    g.fillStyle = '#101010'; g.fillRect(0, 0, 160, 96);
    for (let i = 0; i < 1400; i++) { const v = Math.random() * 200 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 160 | 0, Math.random() * 96 | 0, 1, 1); }
    g.fillStyle = 'rgba(12,16,40,0.86)'; g.fillRect(14, 12, 132, 72); g.fillStyle = '#e2e2de'; g.textAlign = 'center'; g.font = '11px Galmuri11, monospace'; g.fillText('합창대회 리허설', 80, 30); g.fillText('무대 뒤에서 대기하세요', 80, 76); g.fillStyle = '#f0d070'; g.font = '22px Galmuri11, monospace'; g.fillText('다음 순서 ' + v + '번', 80, 58); g.textAlign = 'left';
  }), tex = draw(digit); paints.push({ i: 3, map: tex, draw });
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000 });
  plane(scene, mat, 6.4, 3.4, r.x0 + 0.06, b + 1.95, zc, Math.PI / 2);
  B.box('dark', r.x0 + 0.1, b + 3.0 - 0.06, zc, 0.12, 0.12, 6.6);
  B.box('dark', r.x0 + 10, b + 2.85, zc, 0.5, 0.25, 0.45);
  const light = new THREE.SpotLight(0xdde4ff, 0, 14, 0.3, 0.3, 1.2); light.position.set(r.x0 + 9.7, b + 2.8, zc); light.target.position.set(r.x0, b + 1.9, zc);
  scene.add(light); scene.add(light.target);
  Object.assign(projector, { mat, light, f, on: false, pos: { x: r.x0 + 10, y: b + 2.8, z: zc } });
  for (let cx = r.x0 + 6; cx < r.x1 - 1.5; cx += 1.5) for (let cz = 1.4; cz < 9.4; cz += 0.9) if (Math.abs(cz - zc) > 0.7) chair(B, f, cx, cz, 0, Math.random() < 0.05);
  const text = (v) => '합창대회 리허설 안내 화면이다. 방송부에서 띄워 놓은 모양이다.\n\n<b>다음 순서  ' + v + '번</b>\n\n리허설은 다음 주인데 벌써 켜져 있다.', n = note(r.x0 + 3.8, b + 1.6, zc, '스크린', text(digit), { clue: 3 }); paints.push({ i: 3, text, note: n });
  n.active = false; projector.note = n;
  cabinetHide(B, scene, f, r.x1 - 0.3, 1.5, -Math.PI / 2, r);
  cabinetHide(B, scene, f, r.x0 + 4.1, 0.85, 0, r);
}

function cafeteria(B, scene, mats, r) {
  // 1층 급식실: 긴 식탁 + 배식대
  const f = r.f, b = 0;
  for (let cx = 37.5; cx < 51; cx += 3.4) for (const cz of [15.6, 17.6]) {
    B.box('white', cx, b + 0.72, cz, 2.6, 0.04, 0.8); B.box('legs', cx, b + 0.36, cz, 2.4, 0.7, 0.05);
    B.box('metal', cx, b + 0.42, cz - 0.62, 2.5, 0.04, 0.25); B.box('metal', cx, b + 0.42, cz + 0.62, 2.5, 0.04, 0.25);
    addCollider(f, cx - 1.3, cz - 0.4, cx + 1.3, cz + 0.4);
    for (let k = 0; k < 3; k++) if (Math.random() < 0.5) B.box('sink', cx - 0.8 + k * 0.8, b + 0.75, cz + (Math.random() - 0.5) * 0.3, 0.35, 0.02, 0.25, Math.random() * 0.4);
  }
  B.box('metal', 44, b + 0.45, 20.8, 15, 0.9, 1.1); addCollider(f, 36.5, 20.25, 51.5, 21.5);   // 배식대
  for (let k = 0; k < 6; k++) B.box('sink', 38 + k * 2.4, b + 0.93, 20.8, 1.1, 0.06, 0.6);
  plane(scene, mats.poster, 0.9, 1.2, 42, 1.7, 14.03, 0);
  note(41.5, b + 0.95, 20.8, '급식 식단표', '배식대 밑에 끼어 있던 <b>2014년 9월 식단표</b>\n\n9/11 (목) 떡볶이, 순대, 김말이\n9/12 (금) 야자 간식: 우유, 빵\n\n9/12 칸에 볼펜으로 작게:\n"서연이가 간식 먹으러 안 왔다. 빵 하나 챙겨 둠. 내일 주면서 화해해야지. - 지민"');
  cabinetHide(B, scene, f, 52.9, 14.6, -Math.PI / 2, r);
  battery(scene, mats, f, 49, 0.78, 17.6);
}

function clubRoom(B, scene, mats, r) {
  // 4층 북쪽 동아리실
  const f = r.f, b = f * FH;
  B.box('red', 44, b + 0.25, 20.8, 3.0, 0.5, 0.9); B.box('red', 44, b + 0.6, 21.2, 3.0, 0.5, 0.2); addCollider(f, 42.5, 20.3, 45.5, 21.5);   // 소파
  B.box('deskTop', 44, b + 0.38, 18.2, 3.0, 0.76, 1.2); addCollider(f, 42.5, 17.6, 45.5, 18.8);
  for (let k = 0; k < 7; k++) { const x = 47 + Math.random() * 5.5, z = 15 + Math.random() * 6, s2 = 0.35 + Math.random() * 0.35; B.box('box', x, b + s2 / 2, z, s2, s2, s2, Math.random()); addCollider(f, x - s2 / 2, z - s2 / 2, x + s2 / 2, z + s2 / 2); }
  note(44.2, b + 0.8, 18.1, '비밀 회의록', '<b>괴담 연구 동아리: 비밀 회의록</b>\n\n<b>9/9 (수)</b> 교무실 도어락 번호 알아냄! 민석이가 방송 장비 반납하러 갔다가 봤다.\n캐비닛에 2014년 <b>당직 일지</b>가 있다. 한서연 선배가 없어진 날 거.\n\n한 군데 다 적어 두면 걸리니까 <b>한 자리씩</b> 나눠서, 티 안 나게 적어 두기로 함.\n첫째 자리  재훈 : 3-1 칠판, <b>주번</b> 번호\n둘째 자리  수아 : 음악실 보면대 악보, <b>참가 번호</b>\n셋째 자리  유리 : 1층 여자화장실 거울, <b>매점</b> 시간\n넷째 자리  민석 : 강당 스크린, <b>다음 순서</b>\n\n<b>9/10 (목)</b> 들어가긴 했는데 박태수 선생님이 와서 일지는 못 봤다. 토요일에 다시.', { guest: true });
  B.box('paper', 44.2, b + 0.765, 18.1, 0.24, 0.006, 0.32, 0.1); B.box('paper', 42.9, b + 0.765, 18.35, 0.24, 0.006, 0.32, -0.3);
  note(42.9, b + 0.8, 18.35, '괴담 정리 노트', '<b>우리 학교 괴담 정리</b>\n\n1. 새벽 2시 13분이 되면 학교가 <b>2014년 그날 밤</b>으로 돌아간다. 없어진 물건이 다시 나타나고, 안 쓰는 현관 쇠사슬이 감긴다.\n2. 야자하다 잠든 학생은 그 애한테 들킨다.\n3. 그 애는 <b>빛과 소리</b>를 따라온다. 손전등을 끄고, 청소함에 숨어 숨을 참을 것.\n4. 그 애는 누가 <b>이름을 불러 주기를</b> 기다린다.\n\n(연필로) 근데 그 애는 왜 도망치는 것처럼 뛰어다닐까?');
  cabinetHide(B, scene, f, 36.6, 20.9, Math.PI, r);
}

function avPianoRoom(B, scene, mats, r) {
  // 2층 시청각실 (잠김): 피아노 퍼즐
  const f = r.f, b = f * FH, zc = 5.25;
  plane(scene, new THREE.MeshLambertMaterial({ map: boardWithText(['학교종이 땡땡땡', '어서 모이자', '선생님이 우리를', '기다리신다'], null) }), 4.8, 1.4, r.x0 + 0.03, b + 1.55, zc, Math.PI / 2);
  B.box('piano', 49.5, b + 0.65, 2.0, 1.5, 1.3, 0.6); B.box('keys', 49.5, b + 0.78, 2.4, 1.4, 0.04, 0.22, 0, 'fit', 16);
  B.box('piano', 49.5, b + 0.25, 2.4, 1.5, 0.05, 0.2);
  addCollider(f, 48.7, 1.6, 50.3, 2.55);
  add('pianoPuzzle', 49.4, b + 0.9, 2.55, '피아노', {});
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), mats.paper); m.rotation.set(-Math.PI / 2, 0, 0.25); m.position.set(48.95, b + 1.306, 2.0); scene.add(m); }
  note(48.95, b + 1.36, 2.05, '조율사 메모', '가운데 <b>미</b> 건반 소리가 둔합니다.\n안쪽에 접힌 종이 같은 게 끼어 있는데 손이 안 들어가요.\n\n노래 한 곡 제대로 치면 흔들려서 빠질 것 같습니다.\n칠판에 적힌 <b>학교종</b>이면 미가 들어가니까 딱 좋겠네요.\n\n- 피아노 조율', { tuner: true });
  // 퍼즐 풀면 떨어지는 약도
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), mats.paper); paper.rotation.x = -Math.PI / 2; paper.position.set(49.8, b + 0.012, 3.1); paper.visible = false; paper.userData.gone = true; scene.add(paper);
  const y = add('yakdo', 49.8, b + 0.3, 3.1, '접힌 종이', { mesh: paper }); y.active = false;
  for (let cx = 52; cx < 59; cx += 1.4) for (let cz = 2; cz < 9; cz += 1.6) chair(B, f, cx, cz, Math.PI, Math.random() < 0.1);
  for (let z = 1.2; z < 8; z += 1.2) B.box('books', 60.25, b + 0.9, z + 0.6, 0.5, 1.8, 1.15);
  addCollider(f, 60.0, 1.2, 60.5, 8.4);
  cabinetHide(B, scene, f, 55, 0.8, 0, r);
}

function roofDoor(scene, mats) {
  // 4층 서쪽 계단 위 옥상 문
  const b = 3 * FH;
  plane(scene, mats.doorOffice, 1.2, 2.1, 2.0, b + 1.05, 13.47, Math.PI);
  add('roof', 2.0, b + 1.2, 13.4, '옥상 문', {});
}

/* ---------- 루미놀 핏자국: 과학실 약품장 → 동쪽 계단 → 3층 3-3 13번 사물함 ---------- */
import { groundAt, inStair } from './level.js';
function buildTrail(scene, T) {
  const footMat = new THREE.MeshBasicMaterial({ map: T.foot, color: 0x60c8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const handMat = new THREE.MeshBasicMaterial({ map: T.hand, color: 0x60c8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const footGeo = new THREE.PlaneGeometry(0.17, 0.34), handGeo = new THREE.PlaneGeometry(0.26, 0.26);
  const mk = (geo, mat, x, y, z, rx, ry, rz) => {
    const m = new THREE.Mesh(geo, mat.clone()); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ');
    m.visible = false; m.userData.gone = true; m.renderOrder = 2; scene.add(m);
    blood.push({ mesh: m, pos: m.position, shown: false, t: 0 }); return m;
  };
  // 약품장 손자국
  mk(handGeo, handMat, 59.985, 1.3, 4.7, 0, -Math.PI / 2, 0.3); mk(handGeo, handMat, 59.985, 0.95, 5.7, 0, -Math.PI / 2, -0.4);
  const L = [[59.4, 5.4], [58.9, 8.2], [58.75, 9.6], [58.75, 10.6], [58.9, 11.8], [59, 13.3],
    [59, 14.3], [59, 17.8], [59, 19.7], [55.5, 19.7], [55.5, 17.8], [55.5, 14.3], [55.5, 13.1],
    [57.6, 12.6], [59, 13.3], [59, 14.3], [59, 17.8], [59, 19.7], [55.5, 19.7], [55.5, 17.8], [55.5, 14.3], [55.5, 13.1],
    [50, 12.3], [40, 12.0], [34.6, 11.6], [33.75, 10.9], [33.75, 9.6], [34.1, 7.0], [34.4, 4.6]];
  let y = 0, side = 1;
  for (let k = 0; k < L.length - 1; k++) {
    const [ax, az] = L[k], [bx, bz] = L[k + 1], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(d / 0.55));
    const hd = Math.atan2(bx - ax, bz - az);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      y = groundAt(x, z, y + 0.25);
      const ox = Math.cos(hd) * 0.11 * side, oz = -Math.sin(hd) * 0.11 * side; side = -side;
      mk(footGeo, footMat, x + ox, y + (inStair(x, z) ? 0.13 : 0.015), z + oz, -Math.PI / 2, 0, -hd + Math.PI);
    }
  }
  // 13번 사물함 손자국 (이게 드러나면 사물함이 열림)
  const ly = 2 * FH;
  mk(handGeo, handMat, 34.985, ly + 1.25, 4.15, 0, -Math.PI / 2, 0.2);
  const last = mk(handGeo, handMat, 34.985, ly + 0.9, 3.95, 0, -Math.PI / 2, -0.3);
  last.userData.locker = true;
}

/* ---------- 기억 조각 4개 (층마다 하나, 만지면 회상 장면) ---------- */
const FRAGS = [
  { f: 2, x: 25.2, y: 1.0, z: 1.8, place: '3층 3학년 3반', name: '약속', date: '2014년 4월 11일, 점심시간', scene: 'class',
    lines: ['창밖으로 벚꽃이 날리던 점심시간.', '지민 : "야, 수능 끝나면 바다 가자. 둘이서."', '나 : "부산? 강릉?"', '지민 : "아무 데나. 너만 있으면 되지."', '컴퍼스로 책상 구석에 몰래 새겼다. 「11월 14일, 바다」'],
    last: '그 책상엔 이제 다른 애가 앉는다.' },
  { f: 3, x: 50.5, y: 1.0, z: 7.4, place: '4층 음악실', name: '학교종', date: '2004년 겨울, 우리 집 거실', scene: 'piano',
    lines: ['일곱 살. 거실의 낡은 피아노.', '엄마 : "솔, 솔, 라, 라... 우리 서연이 손가락 참 작다."', '나 : "또 틀렸어. 안 할래."', '엄마 : "틀려도 괜찮아. 끝까지만 치면 돼."', '엄마 : "그럼 엄마가 어디 있든 듣고 찾아올게."', '그날부터, 무서울 때마다 학교종을 쳤다.'],
    last: '엄마. 나 끝까지 쳤어. 들려?' },
  { f: 1, x: 46.0, y: 1.0, z: 20.4, place: '2층 도서실', name: '미안해', date: '2014년 9월 11일, 사건 전날', scene: 'library',
    lines: ['사건 전날 오후. 지민이랑 처음으로 크게 싸웠다.', '지민 : "너 요즘 왜 그래? 맨날 머리 아프다고만 하고."', '나 : "넌 몰라도 돼."', '지민이는 문을 쾅 닫고 나가 버렸다.', '빌린 「어린 왕자」 마지막 장에 쪽지를 끼웠다. "지민아 미안해. 내일 꼭 말할게."'],
    last: '그 내일은 오지 않았다.' },
  { f: 0, x: 4.6, y: 0.9, z: 2.0, place: '1층 보건실', name: '그날 밤', date: '2014년 9월 12일, 밤', scene: 'nurse',
    lines: ['야자 2교시. 머리가 깨질 것 같아 보건실로 내려갔다.', '보건 선생님 : "약 먹고 푹 자. 22시에 깨워줄게."', '눈을 떴을 때, 시계는 1시 40분이었다. 아무도 없었다.', '복도 저편에서 열쇠 꾸러미가 짤랑거렸다. 술 냄새. 손전등 불빛이 바닥을 쓸고 지나갔다.', '나 : "박 선생님? 저 아직 있어요."', '불빛이 멈췄다. 그리고 천천히, 이쪽으로 다가왔다.'],
    last: '대답하지 말았어야 했다.' },
];
function buildFragments(scene, T) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xcfe6ff, fog: false });
  const halo = new THREE.SpriteMaterial({ map: T.glow, color: 0x9fcfff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  FRAGS.forEach((m, i) => {
    const { f, x, y, z } = m;
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), mat); g.add(core);
    const sp = new THREE.Sprite(halo); sp.scale.set(0.7, 0.7, 1); g.add(sp);
    g.position.set(x, f * FH + y, z); g.visible = false; g.userData.gone = true; scene.add(g);
    const o = add('frag', x, f * FH + y, z, '기억 조각', { mesh: g, title: m.place, mem: m, i }); o.active = false;
    frags.push(o);
  });
}

/* ---------- 옥상 (진엔딩) ---------- */
function buildRoof(scene, mats, T) {
  const g = new THREE.Group(), y = NF * FH;
  const B = new Batch();
  B.box('concrete', 30.5, y - 0.1, 11, 61, 0.2, 22, 0, 0.5, 16);
  for (const [cx, cz, sx, sz] of [[30.5, 0.15, 61, 0.3], [30.5, 21.85, 61, 0.3], [0.15, 11, 0.3, 21.4], [60.85, 11, 0.3, 21.4]]) B.box('concrete', cx, y + 0.5, cz, sx, 1.0, sz, 0, 0.5);
  B.box('wallDark', 4, y + 1.3, 17.8, 7, 2.6, 7.5, 0, 1);         // 계단실
  B.box('metal', 46, y + 1.2, 17, 3, 2.4, 3);                      // 물탱크
  B.box('legs', 52, y + 2, 19, 0.06, 4, 0.06);                     // 안테나
  B.build(mats, g, false);
  plane(g, mats.doorOffice, 1.2, 2.1, 4, y + 1.05, 14.03, 0);
  const light = new THREE.DirectionalLight(0x9fb4ff, 0); light.position.set(30, y + 30, -20); light.target.position.set(30, y, 11); g.add(light); g.add(light.target);
  g.visible = false; g.userData.gone = true; g.userData.floor = 99;
  scene.add(g);
  Object.assign(roof, { group: g, light, y, spawn: { x: 4, z: 13.2 }, girl: { x: 30, z: 1.2 } });
}

/* ---------- 학교 밖: 운동장 + 교문 + 건물 정면 (일반 엔딩) ---------- */
function buildOutside(scene, mats, T) {
  const g = new THREE.Group(), PXM = 8, FW = 61, FHt = NF * FH;
  // 건물 정면 그림
  const facade = textTexture(FW * PXM, Math.round(FHt * PXM), null, (c) => {
    const w = FW * PXM, h = Math.round(FHt * PXM), Y = (m) => h - m * PXM, X = (m) => (FW - m) * PXM;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 2) { const k = 0.8 + Math.random() * 0.15; c.fillStyle = `rgb(${150 * k | 0},${146 * k | 0},${134 * k | 0})`; c.fillRect(x, y, 2, 1); }
    for (let f = 0; f < NF; f++) {
      c.fillStyle = 'rgba(60,56,50,0.6)'; c.fillRect(0, Y(f * FH + 0.15), w, 2);                 // 층 경계
      for (let x = 0.6; x < FW - 0.6; x += 1) {
        if (f === 0 && x > 26 && x < 34) continue;                                                // 현관 자리
        const x0 = X(x + 1), y0 = Y(f * FH + 2.75), y1 = Y(f * FH + 1.15);
        c.fillStyle = '#0c1220'; c.fillRect(x0, y0, PXM - 1, y1 - y0);
        c.fillStyle = 'rgba(140,160,200,0.12)'; c.fillRect(x0 + 1, y0 + 1, 1, (y1 - y0) / 2);
        c.fillStyle = '#5a5c5e'; c.fillRect(x0 + PXM / 2, y0, 1, y1 - y0);
      }
    }
    // 현관 + 차양 + 학교 이름
    c.fillStyle = '#050608'; c.fillRect(X(32), Y(2.3), 4 * PXM, 2.3 * PXM);
    c.fillStyle = '#6e6a62'; c.fillRect(X(33.5), Y(2.7), 7 * PXM, 3);
    c.fillStyle = '#e8e4d8'; c.font = '7px Galmuri11, monospace'; c.fillText('한빛고등학교', X(32.3), Y(2.95));
    // 시계탑 자리 시계
    c.fillStyle = '#dcd8c8'; c.beginPath(); c.arc(X(30), Y(11.2), 6, 0, 7); c.fill();
    c.fillStyle = '#111'; c.fillRect(X(30), Y(11.2) - 5, 1, 5); c.fillRect(X(30), Y(11.2), 3, 1);
  });
  const fm = new THREE.MeshLambertMaterial({ map: facade });
  plane(g, fm, FW, FHt, FW / 2, FHt / 2, -0.03, Math.PI);
  // 불 켜진 2층 3반 창문 + 그 애 실루엣
  const winTex = textTexture(32, 26, '#e8c070', (c) => {
    const gr = c.createRadialGradient(16, 12, 2, 16, 12, 22); gr.addColorStop(0, '#ffe2a0'); gr.addColorStop(1, '#a06a30'); c.fillStyle = gr; c.fillRect(0, 0, 32, 26);
    c.fillStyle = '#0a0606'; c.fillRect(13, 4, 6, 6); c.fillRect(12, 6, 8, 10); c.fillRect(11, 10, 10, 16); c.fillRect(11, 6, 2, 12); c.fillRect(19, 6, 2, 12);
    c.fillStyle = '#5a5c5e'; c.fillRect(0, 0, 32, 1); c.fillRect(0, 25, 32, 1); c.fillRect(16, 0, 1, 26);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshBasicMaterial({ map: winTex, fog: false }));
  win.position.set(29.6, FH + 1.95, -0.05); win.rotation.y = Math.PI; g.add(win);
  // 운동장
  const gt = T.concrete.clone(); gt.repeat.set(40, 20); gt.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshLambertMaterial({ map: gt, color: 0xd8ccb8 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(30, -0.01, -30); g.add(ground);
  // 교문 + 담장
  const B = new Batch();
  for (const x of [26.5, 33.5]) B.box('concrete', x, 1.2, -30, 0.8, 2.4, 0.8, 0, 0.5);
  for (const [x0, x1] of [[-30, 26], [34, 90]]) for (let x = x0; x < x1; x += 0.3) B.box('legs', x, 0.9, -30, 0.04, 1.8, 0.04);
  for (const [x0, x1] of [[-30, 26], [34, 90]]) { B.box('legs', (x0 + x1) / 2, 1.75, -30, x1 - x0, 0.06, 0.06); B.box('legs', (x0 + x1) / 2, 0.3, -30, x1 - x0, 0.06, 0.06); }
  // 나무
  for (const [x, z] of [[8, -10], [14, -18], [48, -12], [54, -20], [4, -24], [58, -26]]) { B.box('box', x, 1.2, z, 0.3, 2.4, 0.3); B.box('green', x, 3.4, z, 2.2, 2.4, 2.2); B.box('green', x, 4.8, z, 1.4, 1.2, 1.4); }
  B.build(mats, g, false);
  // 가로등 불빛 (빛 없이 번짐만)
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xffb060, transparent: true, depthWrite: false, fog: false })); lamp.scale.set(2.5, 2.5, 1); lamp.position.set(37, 3.6, -29); g.add(lamp);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), mats.legs); pole.position.set(37, 1.8, -29); g.add(pole);
  g.visible = false; g.userData.gone = true; g.userData.floor = 99;
  scene.add(g);
  Object.assign(outside, { group: g, win });
}
