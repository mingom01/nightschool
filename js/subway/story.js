// 4장 막차: 진행
// 막차에서 졸다가 유실선으로 → 없는역(승차권) → 두고온역(가방, 보자기) → 비오는역(할머니) → 갈림역(진로) → 종점(지워진 이름) → 달빛마을
import * as THREE from '../../lib/three.module.min.js';
import { stamp, markDone } from '../chapters.js';
import { journalKey } from '../why.js';
import { doors, floorOfY, FH, setCell, cellOf, OPEN } from '../level.js';
import { textTexture } from '../textures.js';
import { ST, HOME, DOCK } from './config.js';
import { K, roll } from './codes.js';
import { inter, props, add, setClocks, drawWallMap } from './world.js';
import { nameSign } from './tex.js';
import { person, pose, SITY, walk, LOOKS, GRANNY, DRIVER } from './people.js';
import * as train from './train.js';
import * as sfx from './sfx.js';
import * as ui from './ui.js';
import * as loop from './loop.js';
import * as pz from './puzzles.js';
import { talk, busy, flush, hush, card, setHead, initTalk, update as talkUpdate } from './talk.js';
import { setStation } from './main.js';
import { pack } from '../level.js';
const tr = train.tr, $ = (id) => document.getElementById(id), KEY = 'nightschool_ch4';
let C = null; export const F = () => C.G.flags; const f_ = F;
const who = {};                      // 할머니, 김도진, 기관사
const crowd = { real: [], blank: [] };
const by = (k) => inter.find(o => o.data.key === k), kind = (k) => inter.find(o => o.kind === k), all = (k) => inter.filter(o => o.kind === k);

/* ======================= 저장 ======================= */
export function loadSave() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
export function save() { const { G, P } = C; if (!F().off || F().fin) return; F().actName = ST[G.st].name; try { localStorage.setItem(KEY, JSON.stringify({ flags: G.flags, battery: P.battery, playT: G.playT, ...stamp(objective()) })); } catch (e) { } }
const clearSave = () => { try { localStorage.removeItem(KEY); } catch (e) { } };

/* ======================= 준비 ======================= */
export function initStory(ctx) {
  C = ctx; initTalk(ctx); loop.initLoop(ctx); pz.initPz(ctx, { save, bad, train, tr, F, done });
  const T = (kindN, x, y, z, label, data = {}) => { const o = add(kindN, 0, 0, 0, label, data); o.lx = x; o.ly = y; o.lz = z; o.f = 0; tr.inter.push(o); return o; };
  T('roll', 28.95, 1.5, 3.05, '행선판'); T('cab', 29.05, 1.2, 2, '운전실 문'); T('sos', 28.95, 1.35, .82, '비상통화장치'); T('driver', 30.75, 1.25, 2, '기관사').active = false;
  who.granny = person(GRANNY); who.kim = person({ top: 0x2c3240, bottom: 0x23262e, coat: 1, face: 'none', hair: 0x14110f, front: (c) => { c.fillStyle = '#b4b2a8'; c.beginPath(); c.moveTo(12, 0); c.lineTo(24, 0); c.lineTo(18, 18); c.fill(); c.fillStyle = '#5a2028'; c.fillRect(17, 2, 3, 15); } }); who.driver = person(DRIVER);
  { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 1), new THREE.MeshLambertMaterial({ color: 0x8a3a5a, flatShading: true })); b.scale.set(1.1, .75, .9); b.position.set(0, .98, .3); who.granny.g.add(b); who.boja = b; }
  for (const k in who) if (who[k].g) { who[k].g.visible = false; C.scene.add(who[k].g); }
  for (const [n, k] of [['할머니', 'granny'], ['김도진', 'kim'], ['기관사', 'driver']]) setHead(n, () => who[k].g.visible ? who[k].head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .5, 0)) : null); setHead('역장', () => C.boss.M.g.visible ? C.boss.headPos() : null);
  tr.g.add(who.driver.g); pose(who.driver, 'drive', .1); who.driver.g.position.set(30.72, SITY + .05, 2); who.driver.g.rotation.y = Math.PI / 2; who.driver.g.visible = true;
  T('granny', 27.5, 1.1, .8, '할머니').active = false; T('kimT', 20.4, 1.1, .8, '김도진').active = false;
  const gs = props.grannySeat, kd = props.kimSeat; { const o = add('grannyS', gs.x, 1.75, 24.2 + ST[2].oz, '할머니', { far: 2.8 }); o.f = 0; o.st = 2; o.active = false; } { const o = add('kimS', kd.x - .1, FH + 1.1, kd.z, '얼굴 없는 사람'); o.f = 1; o.st = 3; }
  // 승객들: 평범한 사람들과, 불이 꺼졌을 때만 보이는 사람들
  const seat = (P, x, side, po, h) => { pose(P, po, h); P.g.position.set(x, po === 'sit' ? SITY : .02, side ? 3.26 : .74); P.g.rotation.y = side ? Math.PI : 0; pack(P.g); P.g.userData.dynamic = true; P.g.visible = false; tr.g.add(P.g); return P.g; };
  for (let c = 0; c < 2; c++) for (const [i, x, s, po, h, face] of [[0, 4.6, 1, 'sit', .55, 'sleep'], [1, 8.3, 1, 'sit', .5, 'normal'], [2, 5.4, 0, 'sit', .2, 'normal'], [3, 12.4, 0, 'sit', .6, 'sleep'], [4, 1.4, 1, 'sit', .1, 'normal'], [5, 12.6, 1, 'sit', .55, 'normal']]) crowd.real.push(seat(person({ ...LOOKS[(i + c * 3) % 8], face }), [0, 15][c] + x, s, po, h));
  { const g = seat(person({ ...LOOKS[5], face: 'normal' }), 22.4, 0, 'strap'); g.position.z = 1.5; g.rotation.y = Math.PI; crowd.real.push(g); }
  for (let i = 0; i < 12; i++) { const P = person({ ...LOOKS[i % 8], skin: 0x8c867c, face: 'none' }), st = i % 3 === 0, g = seat(P, 1.2 + i * 2.35, i % 2, st ? 'stand' : 'sit', 0); if (st) { g.position.z = i % 2 ? 2.6 : 1.4; g.rotation.y = i % 2 ? Math.PI : 0; } crowd.blank.push(g); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .012, .035), new THREE.MeshLambertMaterial({ color: 0xd8d8d4 })), w = new THREE.Mesh(new THREE.TorusGeometry(.13, .005, 4, 14, 5), m.material), g = new THREE.Group(); w.rotation.x = -Math.PI / 2; w.position.set(.1, 0, .06); g.add(m, w); g.userData.floor = 0; C.scene.add(g); props.ear = g; }
  props.nameMat = {}; C.scene.traverse(o => { }); 
  C.bossGone = () => { C.sub('찰칵거리는 소리가 안 들린다. 갔나 보다.', 3); };
}
export const people = who; export const showCrowd = (k, on) => crowd[k].forEach(g => g.visible = on);
function done(k, msg) { F()[k] = true; if (msg) C.sub(msg, 4); save(); }
// 새 게임마다 정해지는 답을 역 안 물건에 적어 넣는다
function setCodes(seed) {
  roll(seed); const f = F(), d = train.DOORS[train.doorIdx(K.car, K.door)], o = ST[0]; props.ear.position.set(o.ox + DOCK.x + d.x + 1.05, .012, o.oz + 14.95);
  const row = (i, no, t) => `${i}.  ${no}   ${t}`, what = ['양복 입은 남자 1명', '서류 가방 든 여자 1명', '이어폰 낀 학생 1명', '모자 쓴 남자 1명', '우산 든 여자 1명'];
  props.ledger.data.text = `<b>오늘 막차로 들어온 분</b>\n(번호 = 내린 칸, 내린 문, 들어온 순서 두 자리)\n\n${K.rows.map((n, i) => row(i + 1, n, what[i])).join('\n')}\n${row(K.ord - 1, K.gnum, '할머니 1명, 보자기 1개')}\n${row(K.ord, '<b>????</b>', '교복 입은 학생 1명, 가방 1개')}\n\n(마지막 줄 번호는 도장이 번져서 안 보인다. 칸이랑 문은 승강장 바닥에 적힌 숫자를 쓰는 것 같다.)`;
  const w = (v) => v ? '당김' : '밈', tb = (h, r) => `<table style="width:100%;border-collapse:collapse;text-align:center;font-size:12px"><tr>${h.map(q => `<td style="border:1px solid #8a806a;padding:2px 4px">${q}</td>`).join('')}</tr>${r.map(a => `<tr>${a.map(q => `<td style="border:1px solid #8a806a;padding:2px 4px">${q}</td>`).join('')}</tr>`).join('')}</table>`;
  props.route.data.text = `다섯 개를 표대로 맞추면 그쪽 신호가 파란불로 바뀐다.\n` + tb(['가는 곳', '1호', '2호', '3호', '4호', '5호'], [['비오는역', ...K.other[0].map(w)], ['차고', ...K.other[1].map(w)], ['<b>미개통 구간</b>', ...K.route.map(w)], ['종점', '찢', '어', '져', '있', '음']]) + `\n종점 줄은 누가 자로 대고 찢어 냈다.`;
  props.sigLog.data.text = `23:35  관제실 최명식 관제사 전화. 막차 진로를 바꾸라고 함.\n23:36  <b>${K.sw + 1}호 전환기 하나만</b> 반대로 넣으라고 함. 그러면 미개통 구간으로 들어간다고 말했더니 안다고 함.\n23:46  막차 통과. <b>종점이 아니라 미개통 구간으로 들어감.</b>\n23:52  관제실 전화 안 받음.\n\n다음 날  관제실에서 와서 진로표 종점 줄을 찢어 감. 나머지 네 개는 종점 가는 거랑 똑같다고 말해 봤자 아무도 안 들음.`;
  props.bags.forEach((b, i) => { b.tag.material.map = textTexture(48, 22, '#cfc6a4', (g) => { g.fillStyle = '#5a4a30'; g.fillRect(2, 9, 3, 3); g.fillStyle = '#1c1812'; g.font = '14px Galmuri11, monospace'; g.fillText(K.bagNum[i], 9, 16); }); b.tag.material.needsUpdate = true; b.g.visible = true; b.g.userData.gone = i === K.boja; });
  if (!props.bojaM) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x8a3a5a, flatShading: true }), a = new THREE.Mesh(new THREE.IcosahedronGeometry(.23, 1), m); a.scale.y = .75; a.position.y = .17; g.add(a); for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 5), m); k.position.set(s * .07, .37, 0); k.rotation.z = -s * .9; g.add(k); } g.userData.floor = 1; g.userData.dynamic = true; C.scene.add(g); props.bojaM = g; }
  props.bojaM.position.copy(props.bags[K.boja].g.position); props.umb.forEach((u, i) => { u.pd.userData.gone = i === K.umb; if (i !== K.umb) u.pd.visible = true; });
  pz.setup();
}

/* ======================= 시작 ======================= */
export function begin(sv) {
  const { G, P } = C;
  if (sv) { applySave(sv); G.state = 'play'; spawn(); C.sub('다시 눈을 떴다. 아직 여기다.', 3); card('4장', ST[G.st].name); return; }
  clearSave(); G.flags.seed = 1 + Math.floor(Math.random() * 2e9); setCodes(G.flags.seed); fresh(); intro();
}
function fresh() { drawWallMap(''); loop.reset(); train.lineMode('real'); setClocks(0, [1, 17]); }
const TIME = [[1, 17], [1, 48], [2, 26], [3, 9], [4, 2]];
const hide = (o) => { if (!o) return; o.active = false; if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; } };
function applySave(sv) {
  const { G, P } = C, f = G.flags; Object.assign(f, sv.flags); setCodes(f.seed); fresh(); P.battery = sv.battery ?? 100; G.playT = sv.playT || 0; train.lineMode('lost', f.st || 0);
  if (f.store) { props.storeDoor.locked = null; props.storeDoor.open = props.storeDoor.target = 1; } if (f.bag) { props.bags[K.bag].g.userData.gone = true; props.bags[K.bag].o.active = false; } if (f.boja) { props.bojaM.visible = false; props.bags[K.boja].o.active = false; }
  if (f.crank) hide(kind('crank')); if (f.crankOn) tr.crank.visible = true; if (f.gloves) hide(kind('gloves')); if (f.kimId) hide(kind('idcard')); if (f.phone0 && !f.phone) props.phone.active = true;
  if (f.drained) drain(true); if (f.loopDone) props.sigDoor.locked = null; if (f.sig) green(); if (f.pass && f.ctl) { props.ctlDoor.locked = null; } if (f.tape) hide(props.tape); if (f.report) { drawWallMap(K.name); f.tag || nameTag(); } if (f.tag) { hide(props.nametag); f.chase = true; }
  if (f.driver) freeDriver(); const at = f.st || 0; train.place(at, at > 0 || !!f.called); train.snapDoors(tr.here); setStation(at); setClocks(at, TIME[at]); train.setLed(ST[at].name); seatPeople(); train.drawRoll(ST[at].name);
}
function spawn() { const s = C.G.st, q = ST[s], f = F(); if (f.chase && !f.tag && s === 4) return C.respawnPlayer({ x: q.ox + 37, y: FH, z: q.oz + 9.6, yaw: Math.PI }); C.respawnPlayer({ x: q.ox + DOCK.x + 10.75, y: 0, z: q.oz + 15.3, yaw: Math.PI }); C.P.yaw = -2.4; }
function seatPeople() {
  const f = F(), g = who.granny, k = who.kim, on = (n, v) => { const o = inter.find(q => q.kind === n); o.active = v; };
  if (f.granny && !f.grannyHome) { tr.g.add(g.g); pose(g, 'sit', .15); g.g.position.set(27.5, SITY * .9 + .08, .74); g.g.rotation.y = 0; g.g.visible = true; who.boja.visible = !f.driver; on('granny', true); on('grannyS', false); }
  else if (f.grannyHome) { g.g.visible = false; on('granny', false); on('grannyS', false); }
  else { C.scene.add(g.g); pose(g, 'sit', .2); g.g.position.set(props.grannySeat.x, 1 + SITY * .9 - .38, ST[2].oz + 24.25); g.g.rotation.y = Math.PI; who.boja.visible = false; on('grannyS', !!f.drained); }
  if (f.kim) { k.setFace('normal'); tr.g.add(k.g); pose(k, 'sit', .1); k.g.position.set(20.4, SITY, .74); k.g.rotation.y = 0; on('kimS', false); on('kimT', !f.fin); k.g.visible = true; }
  else { C.scene.add(k.g); pose(k, 'sit', .6); k.g.position.set(props.kimSeat.x - .08, FH + SITY, props.kimSeat.z); k.g.rotation.y = -Math.PI / 2; on('kimS', true); on('kimT', false); }
}

/* ======================= 장면 ======================= */
let cut = null, camP = new THREE.Vector3(), camL = new THREE.Vector3();
function runCut(ev, cam, end) { cut = { t: 0, ev: ev.slice(), cam, end }; C.G.state = 'cut'; $('hud').classList.add('cine'); }
function endCut() { cut = null; C.G.state = 'play'; $('hud').classList.remove('cine'); $('skip').style.display = 'none'; }
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// 처음: 막차에서 졸다가 깬다
function intro() {
  const { G, P, snd, sub } = C, d = train.DOORS[train.doorIdx(K.car, K.door)], me = d.x > (d.x > 14 ? 20 : 6) ? d.x - 1.35 : d.x + 2.85, ge = me + .55, i = train.doorIdx(K.car, K.door), g = who.granny;
  G.holdBlack = true; G.black = 1; setStation(0); train.place(0); train.snapDoors(false); train.setTunnel(true); tr.v = .85; train.drawRoll('대학로'); train.setLed('이번 역은  강변'); showCrowd('real', true); crowd.real.forEach(q => { const dx = Math.abs(q.position.x - me), z = q.position.z; if (dx < 1.1 && z < 1.2 || Math.abs(q.position.x - ge) < .75 && z > 3) q.visible = false; });
  tr.g.add(g.g); pose(g, 'sit', .1); g.g.position.set(ge, SITY * .9 + .08, 3.26); g.g.rotation.y = Math.PI; g.g.visible = true; who.boja.visible = true;
  let seen = false; try { seen = !!localStorage.getItem('nightschool_ch4_seen'); localStorage.setItem('nightschool_ch4_seen', '1'); } catch (e) { } if (seen) $('skip').style.display = 'block';
  const lid = { v: 0, to: 0, sp: 1 }, eye = (to, sp) => { lid.to = to; lid.sp = sp; }, vol = (v, s = 1) => snd.ctx && snd.master.gain.linearRampToValueAtTime(v, snd.t + s);
  let rs = .85, pass = 0; cut_ = { stop() { eye(0, 9); G.lid = 0; vol(.9, .2); } };
  runCut([
    [.3, () => { G.holdBlack = false; sfx.announce('이번 역은 강변, 강변역입니다.', 1.15, .1); }],
    [1.6, () => sub('밤 11시 52분. 야자 끝나고 겨우 막차를 탔다.', 4)],
    [6.2, () => talk([['할머니', '학생, 이 시간까지 공부하고 가는 거야?'], ['나', '네. 달빛마을까지 가요.'], ['할머니', `나는 ${K.home}에서 내려. 혹시 졸고 있으면 좀 깨워 줄래?`, 4], ['나', '네, 깨워 드릴게요.']])],
    [18.6, () => { train.setLed('이번 역은  시청'); eye(.55, .35); }], [20.8, () => eye(.1, .9)], [22, () => { sub('눈이 자꾸 감긴다. 세 정거장만 버티면 되는데.', 3.5); eye(.72, .3); vol(.5, 3); }],
    [25.4, () => { eye(.25, .8); crowd.real.forEach((q, n) => { if (n % 2) q.visible = false; }); }], [27.2, () => { eye(.85, .28); vol(.28, 3); train.setLed('이번 역은  달빛마'); }], [30.4, () => { eye(.5, .5); crowd.real.forEach(q => q.visible = false); pose(g, 'sit', .6); g.setFace('sleep'); }],
    [31.6, () => { eye(1.02, .3); vol(.05, 2.5); }],
    [34.6, () => { G.holdBlack = true; G.black = 1; sfx.announce('이번 역은 달빛마을입니다. 달빛마을입니다.', .95, .05); }],
    [38.4, () => { showCrowd('real', false); g.g.visible = false; train.lineMode('lost', 0); train.setLed('          '); train.drawRoll(''); rs = 1.35; G.amb *= 1; G.holdBlack = false; G.lid = 1; lid.v = 1; eye(.3, 3); vol(.9, .4); train.blink(.6); }],
    [39.2, () => eye(.6, 2.2)], [39.8, () => eye(0, 1.6)],
    [40.6, () => sub('깜빡 졸았다. 다 어디 갔지?', 3)], [44, () => { sub('휴대폰 시계는 1시 17분. 달빛마을은 12시 8분 도착이었다.', 4.5); }],
    [47.6, () => train.blink(.5)], [49.2, () => { pass = .0001; snd.jolt(.35); }], [51.4, () => sub('방금 역을 그냥 지나쳤는데. 사람들이 다 이쪽을 보고 있었다.', 4)],
    [55.6, () => { sfx.brake(3.6); train.setLed('이번 역은  없는역'); }], [59.4, () => { train.setTunnel(false); train.blink(.3); rs = 0; tr.v = 0; }],
    [60.4, () => { train.doors(true, i); sfx.announce('이번 역은 없는역입니다. 더 갈 곳이 없습니다. 모두 내려 주세요.', .8, .13); }],
    [62.2, () => finishIntro(i, me)],
  ], (t, cam, dt) => {
    const slow = t > 55.6 ? Math.max(0, 1 - (t - 55.6) / 3.7) : 1; tr.v = t > 59.4 ? 0 : rs * (rs > 1 ? slow : 1);
    lid.v += Math.sign(lid.to - lid.v) * Math.min(Math.abs(lid.to - lid.v), dt * lid.sp); if (cut) G.lid = Math.max(0, Math.min(1, lid.v));
    // 역 하나를 스쳐 지나간다: 열차를 통째로 밀면서 터널 판을 치운다
    if (pass > 0) { pass += dt; const k = pass / 1.7, b = train.world(0, 0, 0, 0); if (k < 1) { tr.g.position.x = b.x - 34 + k * 62; train.setTunnel(k < .08 || k > .9); passers(true); } else { pass = -1; tr.g.position.x = b.x; train.setTunnel(true); passers(false); } tr.g.updateMatrixWorld(true); }
    const nod = lid.v * .5, r = tr.v; camP.set(me, 1.16 + Math.sin(t * 11) * .006 * r - nod * .06, .86); let ly = 1.18 - nod * .5, lx = ge - .15;
    if (t < 6) { lx = me + 3.4 - ease(2.2, 5.6, t) * 3; ly = 1.4; } if (t > 40.2) { const a = ease(40.4, 42, t), b2 = ease(42.4, 44.4, t), c = ease(46.4, 48.6, t); lx = me + a * 4.2 - b2 * 8.6 + c * 4.6; ly = 1.2 + c * .1; camP.y += a * .04; } if (t > 53.4) { lx = me + (d.x + .75 - me) * ease(53.4, 56, t) + (ge - me) * 0; ly = 1.35 + ease(53.4, 55, t) * .3 - ease(59.6, 61, t) * .3; }
    camL.set(lx, ly, 3.4); tr.g.updateMatrixWorld(true); cam.position.copy(tr.g.localToWorld(camP)); cam.up.set(Math.sin(t * 2.3) * .012 * r, 1, 0); cam.lookAt(tr.g.localToWorld(camL)); cam.up.set(0, 1, 0); return { flash: 0 };
  }, () => finishIntro(i, me));
}
let cut_ = null, passG = null;
function passers(on) { if (!passG && on) { passG = new THREE.Group(); passG.userData.dynamic = true; for (let i = 0; i < 13; i++) { const p = person({ ...LOOKS[i % 8], face: 'none' }); pose(p, 'stand'); p.g.position.set(ST[0].ox + 9 + i * 2.7 + (i % 3) * .4, 0, ST[0].oz + 14.8 + (i % 2) * .5); p.g.rotation.y = Math.PI; pack(p.g); passG.add(p.g); } C.scene.add(passG); } if (passG) passG.visible = on; }
function finishIntro(i, me) {
  const { G, P, snd } = C, f = F(); if (f.up) return; f.up = true; if (cut_) cut_.stop(); hush(); G.holdBlack = false; G.black = .6; G.lid = 0; tr.v = 0; train.setTunnel(false); tr.g.position.x = train.world(0, 0, 0, 0).x; passers(false); showCrowd('real', false); who.granny.g.visible = false; who.granny.setFace('old'); train.lineMode('lost', 0); train.setLed('없는역'); train.drawRoll('');
  train.snapDoors(true, i); tr.ride = null; endCut(); const q = train.world(0, me, 0, 1.55); C.respawnPlayer({ x: q.x, y: 0, z: q.z, yaw: Math.atan2(-(train.DOORS[i].x + .75 - me), -2) }); seatPeople(); f.st = 0; card('4장', '막차'); C.sub('손목에 웬 도장이 찍혀 있다. 번져서 숫자는 안 보인다.', 4.5);
}
export function cameraOverride(cam) { if (!cut) return null; return cut.cam(cut.t, cam, C.G.dt || .016) || { flash: 0 }; }

/* ======================= 할 일과 이유 ======================= */
const TG = ST.map((q, s) => ({ kind: 'train', label: '막차', st: s, f: 0, pos: new THREE.Vector3(q.ox + DOCK.x + 25.75, .5, q.oz + 14.2) })); export const trainAt = (s) => TG[s];
const at = (o) => o ? (o.st ?? C.G.st) : -1;
export function cur() {
  const f = F(), R = (a, why, o = null, list = null, st) => [a, why, o, list, st ?? (list ? at(list[0]) : at(o))], T = (s, why) => [`막차 타고 ${ST[s].name} 가기`, why, null, null, s];
  if (f.fin) return f.grannyHome ? R('달빛마을에서 내리기', '이번에는 안 졸고 내린다.') : R(`${K.home}에서 할머니 깨우기`, `역 이름은 창밖 이름판을 봐야 안다. 졸면 지나친다. 앉지 말고 계속 움직이자.`);
  if (!f.off) return R('열차에서 내리기', '도착할 시간이 한 시간이나 지났다. 내려서 어디인지 봐야겠다.');
  if (!f.at1) {
    if (!f.exit && !f.guide) return R('나가는 곳 찾기', '처음 보는 역이다. 대합실로 올라가면 출구가 있을 거다.', all('exit')[0]);
    if (!f.guide) return R('고객안내센터에 가 보기', '출구가 벽돌로 막혔다. 직원이 있으면 물어보자.', by('guide'));
    if (!f.ledger && !f.ticket) return R('접수 대장 보기', '안내문에 발매기는 접수번호를 눌러야 한다고 적혀 있었다. 번호는 창구에 있는 접수 대장에 있을 거다.', by('ledger'));
    if (!f.ticket) return R('발매기에 내 접수번호 누르기', '대장 맨 끝줄이 나다. 내린 칸, 내린 문, 들어온 순서를 붙이면 된다. 칸이랑 문은 내가 내린 자리 바닥에 적혀 있다.', kind('ticket'));
    if (!f.called) return R('승강장에서 승차권 넣기', '표 넣는 곳에 승차권을 넣어야 열차가 선다.', kind('punch'));
    return R('막차에 타기', '돌아갈 표는 두고온역 유실물센터에서 준다고 했다.', TG[0]);
  }
  if (!f.phone) {
    if (!f.bag) {
      if (!f.store) { if (!f.counter) return R('유실물센터 반환 창구 가기', '돌아가는 표는 여기서 받으라고 안내문에 있었다.', by('counter')); if (!f.key) { if (!f.clerk) return R('분류실에서 직원 메모 찾기', '돌아갈 표는 내 가방 속에 있고, 가방은 보관 창고에 있다. 창고 열쇠는 직원이 없으면 분류실 메모를 보라고 했다.', by('clerk')); return R('우산 보관실에서 열쇠 찾기', '직원이 창고 열쇠를 우산 속에 숨겼다. 물이 한 방울도 안 떨어지는 우산이라고 했다.', all('umbrella')[2], all('umbrella')); } return R('보관 창고 열기', '우산에서 창고 열쇠가 나왔다.', props.storeDoor.o); }
      return R('내 가방 찾기', `가방마다 접수번호가 달려 있다. 내 번호는 ${K.num}.`, all('bag')[4], all('bag'));
    }
    if (!f.boja) return R('할머니 보자기 찾기', '막차에서 앞에 앉았던 할머니도 여기로 온 것 같다. 접수 대장에서 내 바로 윗줄이었다. 만나면 돌려드리자.', all('bag')[4], all('bag'));
    return R('울리는 전화 받기', '반환 창구 쪽에서 전화가 울린다.', props.phone);
  }
  if (!f.granny) {
    if (!f.crank) return R('분류실에서 열차 손잡이 가져오기', '할머니가 비오는역에 갇혀 있다. 기관사는 행선판에 적힌 데로만 가는데 판을 돌릴 손잡이가 분류실에 있다.', kind('crank'));
    if (!f.crankOn) return C.G.st === 1 ? R('운전실 문 옆 행선판에 손잡이 끼우기', '손잡이를 끼워 돌리면 다른 역으로 갈 수 있다.', TG[1]) : T(1, '');
    if (C.G.st !== 2) return T(2, '할머니가 비오는역 지하보도에 갇혀 있다.');
    if (!f.drained) {
      if (!f.flood) return R('지하보도 찾아가기', '할머니가 지하보도에 있다고 했다. 승강장 층이다.', kind('floodsign'));
      if (!f.valve) return R('펌프실 찾기', '지하보도 문은 물이 빠져야 열린다. 물을 빼려면 위층 배수 펌프를 돌려야 한다.', kind('valves'));
      if (!f.gloves) return R('절연 장갑 찾기', '조작반이 젖어서 맨손으로 만지면 감전된다. 청소원들이 쓰는 장갑이 있을 거다.', kind('gloves'));
      return R('터진 배관 찾아서 밸브 맞추기', '배관 여덟 개가 역 여기저기에 있다. 물이 새는 것은 잠그고, 물길이 딱 하나만 남게 하면 펌프가 돈다.', kind('valves'), pz.pipesKnown() ? null : all('pipe').filter(o => !(F().pipes || []).includes(o.data.i)));
    }
    return R('지하보도에서 할머니 만나기', '물이 빠졌다. 보자기도 돌려드려야 한다.', kind('grannyS'));
  }
  if (!f.at4) {
    if (!f.at3 || (C.G.st !== 3 && !f.sig)) return T(3, '기관사가 할머니 아들이다. 이름은 종점에 있는 아들 사물함에 남아 있을 거다. 종점에 들어가려면 갈림역에서 선로부터 바꿔야 한다.');
    if (!f.sig) { if (!f.lamp) return R('승강장 신호기 보기', '승강장 끝 신호기에 빨간불이 켜져 있다. 종점으로 가려면 저게 바뀌어야 한다.', kind('signal')); if (!f.loopDone) return R('환승 통로 지나서 신호 취급실 가기', '종점 쪽 신호가 빨간불이다. 신호 취급실에서 선로를 종점으로 돌려야 한다. 환승 통로 끝에 있다.', props.sigDoor.o); return R('전환기를 종점으로 맞추기', '다섯 개를 종점 쪽으로 맞춰야 신호가 파란불이 된다.', kind('levers')); }
    return T(4, '종점 신호가 파란불로 바뀌었다.');
  }
  if (f.report && C.G.st !== 4) return T(4, '');
  if (!f.report) {
    if (!f.locker) return C.G.st !== 4 ? T(4, '기관사 사물함이 종점에 있다.') : f.sticky ? R('이름이 긁힌 사물함 열기', '번호는 어머니 생신 네 자리다. 이 사물함 주인 어머니라면 할머니고, 보자기 속 카드에 날짜가 있었다.', props.locker) : R('승무원 대기실에서 아들 사물함 찾기', '할머니가 아들 사물함이 종점에 있다고 했다.', props.locker);
    if (!f.rep) { if (C.G.st !== 4) return T(4, '이름을 지운 보고서가 관제실에 있다.'); if (!f.ctl) { if (!f.ctlSeen) return R('관제실 찾아가기', '사물함 편지에 이름을 지운 보고서가 관제실에 있다고 했다. 여기는 적힌 대로 되니까 그걸 고치면 된다.', props.ctlDoor.o); if (!f.pass) return R('구내식당에서 출입증 찾기', '최명식 관제사가 출입증을 식당 배식대 서랍에 두고 갔다고 문에 적혀 있다.', kind('drawer')); return R('관제실 열기', '출입증을 찾았다.', props.ctlDoor.o); } return R('사고 보고서 보기', '아들 이름을 지운 보고서가 여기 있다.', props.report); }
    if (!f.deck) { if (!f.tape) return C.G.st === 4 ? R('사고 열차에서 무전 테이프 꺼내기', '보고서를 고치려면 그날 무슨 일이 있었는지 알아야 한다. 무전 테이프가 정비고 사고 열차 운전실에 그대로 있다.', props.tape) : T(4, '정비고에 있는 무전 테이프가 필요하다.'); return C.G.st === 4 ? R('무전 테이프 순서 맞춰 듣기', '테이프가 젖어서 여섯 토막으로 끊어졌다. 관제실 녹음기에 순서대로 넣어야 한다.', props.deck) : T(4, '관제실 녹음기에 테이프를 틀어야 한다.'); }
    if (!f.e1) return C.G.st === 2 ? R('펌프실 설비 일지 읽기', '물이 찬 걸 언제 누구한테 알렸는지 적혀 있을 거다.', by('evi1')) : T(2, '그날 물이 찼다는 전화를 누가 걸었는지 모르겠다. 비오는역 펌프실 일지에 있을 거다.');
    if (!f.e2) return C.G.st === 3 ? R('신호 취급실 운전 일지 읽기', '그날 전환기를 누가 바꾸라고 했는지 적혀 있을 거다.', by('evi2')) : T(3, '막차가 왜 공사 구간으로 갔는지 아직 모른다. 갈림역 신호 취급실 일지에 있을 거다.');
    return C.G.st === 4 ? R('보고서 고쳐 쓰기', '그날 일을 다 알았다. 사실대로 고치고 이름을 적으면 된다.', props.report) : T(4, '이제 관제실 보고서를 고칠 수 있다.');
  }
  if (!f.tag) return R('명찰 집기', '보고서에 이름을 적자 책상 위 명찰에도 이름이 생겼다.', props.nametag);
  if (!f.driver) return R(`${K.name} 기관사에게 명찰 달아 주기`, '역장이 쫓아온다. 막차 안으로는 못 들어온다.', TG[4]);
  return R('행선판에 달빛마을 적기', '여기는 적힌 대로 된다. 이제 기관사가 길을 안다.', TG[C.G.st]);
}
export const objective = () => cut ? '' : cur()[0], reason = () => cur()[1], goal = () => cur()[2], area = () => cur()[3], goalSt = () => cur()[4];
export const knownSt = () => { const v = F().v || {}; return ST.map((_, i) => i === 0 || v[i] || i === 1 && F().guide || i === 2 && F().phone || i >= 3 && F().crankOn); };
function clues() {
  const f = F(); return [
    [f.memo1, '김도진 메모: 가위 소리가 나면 숨는다. 역장은 청소도구함이랑 열차 안은 못 연다.'], [f.memo1 && !f.home, '김도진 메모: 여기는 적힌 대로 된다.'],
    [f.ledger && !f.at1, `접수번호는 칸, 문, 들어온 순서(두 자리). 할머니는 ${K.gnum}이고 내가 그다음이다. 내린 자리에 이어폰을 떨어뜨렸다.`], [f.ticket && !f.boja, `내 접수번호 ${K.num}, 할머니 접수번호 ${K.gnum}`], [f.clerk && !f.key, '창고 열쇠는 물 한 방울 안 떨어지는 우산 속.'],
    [f.bag && !f.home, '반환 승차권: 유실선 밖으로 나가는 길은 자기 이름을 아는 기관사만 안다.'], [f.boja && !f.locker, `할머니 보자기 속 생신 카드: 양력 ${K.bm}월 ${K.bd}일`], [f.memo2 && !f.crankOn, '김도진 메모: 기관사는 행선판에 적힌 데로만 간다. 손잡이는 두고온역 분류실.'],
    [f.valve && !f.drained, '펌프는 물길이 딱 하나일 때만 돈다. 터진 배관은 잠근다.' + ((f.burst || []).length ? ` 터진 것: ${f.burst.slice().sort().join(', ')}번` : '')], [f.cleaner && !f.kim, `김도진 대리 사원증${f.kimId ? '을 주웠다' : '이 비오는역 청소원 휴게실에 있다'}. 주인은 갈림역 의자에 앉아 있다.`],
    [f.memo3 && !f.loopDone, '환승 통로: 파란불일 때만 걷는다. 노란불이 켜지면 바로 서고, 빨간불에는 무슨 소리가 나도 안 움직인다.'], [f.e2 && !f.sig, `신호 취급실 일지: 미개통 구간으로 보낼 때 ${K.sw + 1}호 하나만 반대로 넣었다. 나머지 네 개는 종점이랑 같다.`],
    [f.e1 && !f.report, '설비 일지: 23시 24분, 23시 31분 두 번 관제실에 전화했다. 관제실은 알았다고만 했다.'], [f.e2 && !f.report, '운전 일지: 최명식 관제사가 시켜서 전환기를 반대로 넣었다.'], [f.deck && !f.report, '무전 테이프: 기관사는 손님을 다 내보내고 끝까지 열차에 남아 있었다.'], [f.locker && !f.report, `사물함 손수건에 수놓인 이름: ${K.name}`],
    [f.driver && !f.grannyHome, `할머니는 ${K.home}에서 내린다. 졸고 계시면 깨워 드리기로 했다.`],
  ];
}

/* ======================= 틀렸을 때 / 역장 ======================= */
let want = null;
export function visit(d, room, hunt) { want = { d, room, hunt, t: 0 }; }
// 같은 문제를 세 번 틀리면 역장이 온다
export function bad(k) { const w = F().wrong ||= {}; w[k] = (w[k] || 0) + 1; if (w[k] % 3 === 0) { visit(45); setTimeout(() => C.sub('찰칵. 찰칵. 가위 소리가 이쪽으로 온다.', 3.5), 700); return '틀렸다. 누가 이쪽으로 온다.'; } if (w[k] % 3 === 2) far(); return w[k] % 3 === 2 ? '틀렸다. 멀리서 가위 소리가 난다.' : ''; }
export function far() { const p = C.P.pos; sfx.snip({ x: p.x + 14, y: p.y + 1, z: p.z + 6 }, 1.4); }

/* ======================= 상호작용 ======================= */
let hold = null; const startHold = (o, need, fn) => { hold = { o, need, t: 0, fn }; C.G.unlockMax = need; };
export function prompt(o) {
  const f = F(), d = o.data;
  switch (o.kind) {
    case 'door': { const q = d.door; if (q.kind === 'store' && q.locked) return f.key ? '[E] 보관 창고 열쇠로 열기' : '[E] 보관 창고 문 (잠김)'; if (q.kind === 'pass' && q.locked) return f.pass ? '[E] 출입증 대기' : '[E] 관제실 문'; if (q.kind === 'sig' && q.locked) return '[E] 신호 취급실 문'; if (q.kind === 'flood') return f.drained ? '' : '[E] 차수문'; return null; }
    case 'mark': return '[E] 바닥 번호 보기'; case 'exit': return '[E] 막힌 출구 살펴보기'; case 'ticket': return f.ticket ? '' : '[E] 승차권 발매기'; case 'punch': return f.called ? '' : f.ticket ? '[E] 승차권 넣기' : '[E] 표 넣는 곳';
    case 'phone': return '[E] 전화 받기'; case 'crank': return '[E] 손잡이 줍기'; case 'umbrella': return '[E] 우산 펴 보기 (누르고 있기)'; case 'bag': return f.bag && f.boja ? '' : d.i === K.boja ? (f.boja ? '' : '[E] 보자기 보기') : '[E] 가방 번호표 보기';
    case 'floodsign': return '[E] 안내문 보기'; case 'gloves': return '[E] 절연 장갑 챙기기'; case 'idcard': return '[E] 사원증 줍기'; case 'valves': return f.drained ? '' : '[E] 배관 조작반'; case 'pipe': return `[E] ${o.label} 살펴보기`; case 'grannyS': return '[E] 할머니에게 말 걸기';
    case 'kimS': return f.kimId ? '[E] 사원증 돌려주기' : '[E] 얼굴 없는 사람에게 말 걸기'; case 'kimT': return '[E] 김도진에게 말 걸기'; case 'signal': return '[E] 신호기 보기'; case 'levers': return f.sig ? '' : '[E] 전환기 조작하기';
    case 'tape': return '[E] 운전실에서 테이프 꺼내기'; case 'locker': return f.locker ? '[E] 사물함 속 다시 보기' : '[E] 이름이 긁힌 사물함'; case 'drawer': return f.pass ? '' : '[E] 배식대 서랍 열기'; case 'deck': return f.deck ? '' : '[E] 무전 녹음기'; case 'report': return f.report ? '' : '[E] 사고 보고서'; case 'nametag': return '[E] 명찰 집기';
    case 'roll': return tr.ride || tr.v > .05 || f.fin ? '' : f.crankOn ? '[E] 행선판 돌리기' : f.crank ? '[E] 손잡이 끼우기' : '[E] 행선판 보기'; case 'cab': return f.driver ? '' : f.tag ? '[E] 운전실 문 열기' : '[E] 운전실 문 두드리기'; case 'sos': return '[E] 비상통화장치'; case 'driver': return f.driver ? '[E] 기관사에게 말 걸기' : '[E] 명찰 달아 주기 (누르고 있기)'; case 'granny': return f.fin ? '[E] 할머니 깨우기' : '[E] 할머니에게 말 걸기';
  } return null;
}
export function interact(o) {
  const f = F(), { snd, sub, G, showNote } = C, d = o.data; if (busy() && /granny|kim|driver|cab/.test(o.kind)) return true;
  switch (o.kind) {
    case 'door': { const q = d.door;
      if (q.kind === 'store' && q.locked) { if (!f.key) { snd.rattle(); sub('잠겨 있다. 열쇠는 직원한테 말하라고 했다.', 3); return true; } q.locked = null; q.target = 1; snd.clunk(); snd.door(o.pos, true); done('store', '창고 문이 열렸다.'); return true; }
      if (q.kind === 'pass' && q.locked) { if (!f.pass) { snd.buzz(); done('ctlSeen', '출입증을 대라는 불이 깜빡인다. 문에 종이가 붙어 있다.'); return true; } q.locked = null; q.target = 1; snd.beep(1500, .1); snd.door(o.pos, true); done('ctl', '삑. 문이 열렸다.'); return true; }
      if (q.kind === 'sig' && q.locked) { snd.rattle(); sub('안 열린다.', 3); return true; }
      if (q.kind === 'flood') { if (!f.drained) flood(); return true; } return false; }
    case 'mark': { const n = train.DOORS[d.i].n, mine = d.i === train.doorIdx(K.car, K.door); snd.click(); sub(mine && !f.at1 ? `바닥에 ${n}이라고 적혀 있다. 옆에 내 이어폰이 떨어져 있다. 내가 내린 문이다.` : `바닥에 ${n}이라고 적혀 있다.`, 4.5); if (mine) f.markSeen = true; return true; }
    case 'exit': if (!f.exit) done('exit'); snd.knock(o.pos, 2); sub(d.n === '1' ? '계단 위가 벽돌로 막혀 있다. 우리 동네 역이랑 출구 이름까지 똑같은데.' : '여기도 벽돌이다. 틈새로 바람도 안 들어온다.', 4); return true;
    case 'ticket': if (!f.ticket) ui.keypad('승차권 발매기', '접수번호 네 자리를 눌러 주세요.', K.num, () => { snd.pickup(); f.ledger = f.guide = true; done('ticket', '승차권이 나왔다. 행선지에 두고온역이라고 찍혀 있다.'); setTimeout(() => visit(32), 5000); }, () => bad('ticket') || '없는 번호입니다.'); return true;
    case 'punch': if (f.called) return true; if (!f.ticket) { snd.buzz(); sub('표를 넣으라고 불이 깜빡인다. 승차권이 있어야 한다.', 3); f.guide || (f.exit = true); return true; } done('called'); sfx.snip(o.pos); sfx.announce('막차가 들어오고 있습니다. 노란 선 안쪽으로 한 걸음 더 오세요.', .85, .13); setTimeout(() => train.arrive(0, () => { train.setLed('두고온역 행'); save(); }), 3600); return true;
    case 'umbrella': startHold(o, .9, () => umbrella(o)); return true;
    case 'bag': return bag(o);
    case 'phone': o.active = false; f.phoneRing = false; done('phone'); talk([['나', '여보세요?'], ['할머니', '학생이야? 막차에서 앞에 앉았던.', 3], ['나', '할머니! 어디 계세요?'], ['할머니', '비 오는 역이야. 지하보도로 내려왔는데 물이 차서 못 나가겠어.', 4.2], ['할머니', '내 보자기 혹시 봤니? 우리 아들 갖다줘야 되는데.', 3.8], ['나', '제가 갖고 있어요. 지금 갈게요.']]); return true;
    case 'crank': hide(o); snd.pickup(); done('crank', '열차 행선판을 돌리는 손잡이다. 끝에 빨간 손잡이가 달려 있다.'); return true;
    case 'floodsign': case 'flood': flood(); return true;
    case 'gloves': hide(o); snd.pickup(); done('gloves', '고무 냄새가 나는 절연 장갑이다. 아직 축축하다.'); return true;
    case 'idcard': hide(o); snd.pickup(); f.cleaner = true; done('kimId', '김도진 대리. 메모를 남기던 그 사람이다. 사진 속 얼굴이 흐리다.'); return true;
    case 'valves': f.valve || done('valve'); if (f.drained) return true; if (!f.gloves) { snd.buzz(); sub('손을 대려다 말았다. 젖은 스위치에서 불꽃이 튄다. 절연 장갑이 필요하다.', 4); return true; } pz.valves(() => { sfx.pump(); setTimeout(() => { drain(); done('drained', '펌프가 돌기 시작했다. 아래층에서 물 빠지는 소리가 난다.'); setTimeout(() => visit(34), 9000); }, 1500); }); return true;
    case 'pipe': pz.pipe(o); return true;
    case 'grannyS': meetGranny(); return true;
    case 'kimS': kim(); return true; case 'kimT': talk([['김도진', f.driver ? '진짜 집에 가는 거죠? 아직도 안 믿기네.' : '저 기관사, 아무리 불러도 안 돌아봐요. 자기 이름을 불러 줘야 될 텐데.']]); return true;
    case 'signal': if (f.sig) sub('파란불이다. 종점으로 갈 수 있다.', 3); else { done('lamp'); showNote('출발 신호기에 붙은 종이', '<b>종점 방면  정지</b>\n\n진로가 종점으로 열려 있지 않으면 파란불이 안 들어옵니다.\n진로는 <b>신호 취급실</b>에서 바꿉니다. 위층 환승 통로 끝에 있습니다.\n\n담당: 신호 취급원'); } return true;
    case 'levers': pz.levers(() => { green(); done('sig', '다섯 개가 한꺼번에 덜컥 걸렸다. 신호가 파란불로 바뀌었을 거다.'); }); return true;
    case 'tape': hide(o); snd.pickup(); done('tape', '운전실 바닥에서 테이프를 건졌다. 젖어서 군데군데 끊어졌다.'); setTimeout(() => visit(34, '승강장'), 4500); return true;
    case 'locker': if (f.locker) { lockerNote(); return true; } ui.keypad('사물함', '이름표가 못으로 긁혀 있다. 번호 네 자리.', K.lock, () => { snd.door(o.pos, true); done('locker'); lockerNote(); }, () => bad('lock') || '안 열린다.'); return true;
    case 'drawer': snd.door(o.pos, true); done('pass', '숟가락 밑에 출입증이 있다. 관제실 최명식.'); return true;
    case 'deck': if (!f.tape) { sub('테이프 넣는 자리가 비어 있다. 사고 열차에서 나온 무전 테이프라고 적혀 있다.', 4); f.rep || 0; return true; } pz.deck(() => { done('deck', '무전 기록을 끝까지 들었다.'); }); return true;
    case 'report': f.rep = true; pz.report(() => fixReport()); save(); return true;
    case 'nametag': hide(o); snd.pickup(); done('tag', `명찰에 ${K.name}이라고 적혀 있다. 막차로 뛰자.`); chase(); return true;
    case 'roll': rollPanel(); return true;
    case 'cab': if (f.driver) return true; if (!f.tag) { snd.knock(o.pos, 3); sub(f.granny ? '앞만 보고 있다. 이름을 부르면 돌아볼 것 같은데 이름을 모른다.' : '유리 너머로 기관사 뒷모습이 보인다. 두드려도 앞만 본다.', 4); return true; } snd.door(o.pos, true); o.active = false; train.openCab(); f.cabOpen = true; inter.find(q => q.kind === 'driver').active = true; talk([['나', `${K.name} 기관사님.`]]); return true;
    case 'driver': if (f.driver) { talk([['기관사', '달빛마을이라고 적어 주세요. 거기까지 제가 모시겠습니다.']]); return true; } startHold(o, 1.8, reunion); return true;
    case 'granny': if (f.fin) wake(); else talk(f.driver ? [['할머니', '이제 집에 가야지. 학생도 엄마가 기다리겠다.']] : f.locker ? [['할머니', `그래, ${K.name}! 그 이름이야. 내가 왜 그걸 잊었을까.`], ['할머니', '그런데 불러도 못 듣네. 자기 이름표를 잃어버려서 그런가 봐.', 4]] : [['할머니', '저기 앉은 애가 우리 아들이야. 아무리 불러도 안 돌아봐.', 3.6], ['할머니', '이름을 불러야 되는데 입에서 안 나오네. 종점 사물함에는 써 있을 텐데.', 4]]); return true;
    case 'sos': snd.click(); if (tr.ride) return true; { const q = cur(); talk([['안내방송', q[1] || '잠시만 기다려 주세요.', Math.max(3, (q[1] || '').length * .09)]]); } return true;
  } return false;
}
export function onNote(o) { const f = F(), k = o.data.key; if (!k || f[k]) return; f[k] = true; if (k === 'evi1') f.e1 = f.valve = true; if (k === 'evi2') f.e2 = true; if (k === 'ledger') f.guide = true; if (k === 'counter') f.counter = true; if (k === 'ctldoor') f.ctlSeen = true; save(); }
export function onNoteClose() { if (after) { const a = after; after = null; a(); } }
let after = null;
function flood() { const f = F(); C.snd.rattle(); C.showNote('침수 안내문', '<b>차수문은 안쪽 물이 빠지면 저절로 내려갑니다.</b>\n\n배수 펌프는 위층 <b>펌프실</b>에 있습니다. 배관이 터지면 펌프가 헛돕니다.\n\n(유리 너머로 물이 허리까지 찬 통로가 보인다. 맨 안쪽 높은 데에 누가 앉아 있다.)'); if (!f.flood) done('flood'); }
function umbrella(o) {
  const { snd, sub } = C, f = F(), i = o.data.i; o.active = false; o.data.mesh.scale.set(3.2, .55, 3.2); snd.paper(); setTimeout(() => { o.data.mesh.scale.set(1, 1, 1); if (!f.key) o.active = true; }, 1500);
  if (i === K.umb) { if (f.key) return; snd.pickup(); all('umbrella').forEach(q => q.active = false); done('key', '바싹 마른 우산이다. 펴자마자 열쇠가 떨어졌다. 보관 창고라고 적혀 있다.'); return; }
  snd.creak(o.pos); const m = bad('umb'); sub(m ? '젖은 우산이다. 펴는 순간 누가 내 귀에 대고 숨을 쉬었다.' : '젖은 우산이다. 물만 쏟아졌다.', 3.5);
}
function bag(o) {
  const { snd, sub, showNote } = C, f = F(), i = o.data.i, b = props.bags[i]; if (f.bag && f.boja) return true;
  if (i === K.boja) { if (f.boja) return true; if (!f.bag) { sub(`분홍 보자기다. 번호는 ${K.gnum}. 그 할머니 거다. 내 가방부터 찾자.`, 4); return true; } hide(o); props.bojaM.visible = false; snd.pickup(); showNote('보자기 속 카드', `보자기를 드는데 카드 한 장이 떨어졌다. 도시락통도 들어 있다. 아직 따뜻하다.\n\n엄마, 생신 축하드려요.\n올해부터는 양력으로 쇠기로 했으니까 <b>${K.bm}월 ${K.bd}일</b>이에요.\n그날은 막차 끝나고 꼭 같이 밥 먹어요.\n\n아들 ___\n(이름만 물에 번져서 안 보인다.)`); done('boja'); after = () => ring(); return true; }
  if (i !== K.bag) { snd.click(); const m = f.ticket && i !== K.bag ? bad('bag') : ''; sub(m ? `${K.bagNum[i]}번. 내 가방이 아니다. ${m.replace('틀렸다. ', '')}` : `${K.bagNum[i]}번. 내 가방이 아니다.`, 2.5); return true; }
  if (f.bag) return true; hide(o); b.g.visible = false; b.g.userData.gone = true; snd.pickup(); done('bag'); showNote('가방 속', `내 가방이다. 앞주머니에 못 보던 표가 들어 있다.\n\n<b>반환 승차권</b>   접수번호 ${K.num}\n구간   유실선  →  ______\n\n· 내릴 역은 행선판에 적어 주세요.\n· 유실선 밖으로 나가는 길은 <b>자기 이름을 아는 기관사</b>만 압니다.\n· 첫차(05:30)가 지나면 못 씁니다.\n\n표만 있다고 집에 가는 게 아니었다.`); return true;
}
function ring() { const f = F(); if (f.phone) return; f.phone0 = true; props.phone.active = true; C.sub('반환 창구 쪽에서 전화벨이 울린다.', 3.5); save(); }
let water = 1;
function drain(now) { water = now ? 0 : .999; props.flood.locked = null; if (now) { props.flood.open = props.flood.target = 1; props.water.position.y = -.6; } pz.dry(); }
function green() { props.signalLamp.material.color.set(0x30d870); }
function meetGranny() {
  const f = F(); if (f.granny || f.talkG) return; f.talkG = true;
  talk([['할머니', '아이고, 학생이네. 아까 내가 먼저 졸아서 미안해.'], ['나', '저도 졸았어요. 여기 보자기요.'], ['할머니', '고마워라. 이거 우리 아들 저녁이야. 걔가 막차를 몰아.', 3.8], ['할머니', '97년 겨울에 일 나가고 집에를 안 와서, 내가 매일 막차를 타.', 4.2], ['나', '아드님 성함이 어떻게 되세요?'], ['할머니', '우리 아들? 이름은, 치지직', 3, () => { C.snd.buzz(); C.lightsFlicker(1.2); }], ['나', '죄송해요. 방금 못 들었어요.'], ['할머니', '이상하지. 나도 말하고 나면 기억이 안 나. 모자 쓴 사람이 이름을 지웠대.', 4.4], ['할머니', '종점에 아들 사물함이 있어. 거기까지는 못 지웠을 거야.', 4], ['할머니', '근데 종점은 갈림역에서 선로를 바꿔야 들어간대. 거기부터 들러야 될 거야.', 4.4], ['할머니', '나는 먼저 열차에 가 있을게. 조심해서 와, 학생.', 3.4]], () => { C.G.black = .9; done('granny'); f.talkG = false; seatPeople(); });
}
function kim() {
  const f = F(); if (!f.kimId) { talk([['김도진', '여기 자리 있어요. 제가 누구 기다리는 중이라서요.', 3.4], ['김도진', '누구였더라. 그것보다 내가 누구지. 사원증에 써 있을 텐데.', 4]]); f.kimMet = true; return; }
  talk([['나', '이거 떨어뜨리셨죠? 김도진 대리님.'], ['김도진', '김도진. 김도진. 맞다, 나 김도진이야.', 3.4, () => { who.kim.setFace('normal'); C.G.white = .35; }], ['김도진', '메모 봤구나. 그거 쓴 게 엊그제 같은데 오늘이 며칠이에요?', 4], ['나', '음, 일단 저랑 같이 나가요.'], ['김도진', '그 열차에 타 있을게요. 이번에는 진짜 안 졸아.', 3.4]], () => { C.G.black = .9; done('kim'); seatPeople(); });
}
function lockerNote() { C.snd.paper(); C.showNote('사물함 속', `분홍 실로 이름을 수놓은 손수건이 있다. 이름은 <b>${K.name}</b>.\n\n그 밑에 접힌 편지가 있다.\n\n동이야.\n관제실에서 네가 무단이탈했다고 보고서를 썼다. 명부에서 이름도 뺐어. 그 뒤로 다들 네 이름을 말을 못 해. 나도 자꾸 잊어버려서 이거 쓴다.\n네가 막차를 두고 도망갈 사람이 아닌 건 내가 안다. 누가 <b>관제실에 있는 그 보고서</b>만 사실대로 고쳐 줬으면 좋겠다.\n\n태식`); }
function nameTag() { const t = textTexture(48, 18, '#c8c4b4', (g) => { g.fillStyle = '#1c2a44'; g.fillRect(0, 0, 48, 4); g.fillStyle = '#16161a'; g.font = '10px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText(K.name, 24, 15); g.textAlign = 'left'; }); props.tagM.material.map = t; props.tagM.material.needsUpdate = true; props.nametag.active = true; }
function fixReport() { const f = F(); done('report'); drawWallMap(K.name); nameTag(); C.snd.clunk(); C.G.white = .3; f.chase = true; setTimeout(() => { C.snd.jolt(.6); C.lightsFlicker(2.5); }, 1600); talk([['나', '벽에 이름이 떴다.', 2.4], ['역장', '그거 지우세요.', 2.6], ['역장', '적으면 안 되는 이름입니다.', 3]], () => save()); }
function chase() { visit(9999, '승무 구역 복도', true); }
function freeDriver() { const f = F(); who.driver.setFace('normal'); if (!tr.cab) train.openCab(); f.cabOpen = true; inter.find(q => q.kind === 'cab').active = false; inter.find(q => q.kind === 'driver').active = true; tr.cabDoor.rotation.y = -1.7; }
let heldM = null;
function held(v) { if (v && !heldM) { heldM = who.boja.clone(); who.driver.g.add(heldM); } if (heldM) { heldM.visible = v; heldM.position.set(0, .93, .36); } }   // 기관사 무릎 위 보자기
function reunion() {
  const f = F(); if (f.meet) return; f.meet = true; const g = who.granny, D = who.driver; C.boss.hunt = false; f.chase = false;
  runCut([[.1, () => talk([['기관사', '저를 부르셨어요?', 2.6], ['기관사', `${K.name}. 맞아요. 그게 제 이름이에요.`, 3.6], ['할머니', '동아. 밥은 먹었어?', 2.8], ['기관사', '엄마. 엄마가 왜 여기 있어요.', 3.2], ['할머니', '도시락 두고 갔잖아. 늦어도 되니까 천천히 먹어.', 3.8], ['기관사', '손님, 어디까지 가세요? 행선판에 적어 주시면 거기까지 모실게요.', 4.2]])],
    [.4, () => { D.setFace('normal'); C.G.white = .4; C.snd.chime(.3); C.ambient.color.set(0xffe2b8); C.G.amb = .85; C.G.hemi = .7; }], [5.8, () => { g.g.position.set(28.55, .02, 2); pose(g, 'stand'); g.g.rotation.y = Math.PI / 2; who.boja.visible = true; }], [14.6, () => { who.boja.visible = false; held(true); C.snd.paper(); }], [22, () => { D.g.rotation.y = Math.PI / 2; tr.seat.rotation.y = 0; who.boja.position.z = .3; setStation(C.G.st); endCut(); done('driver'); seatPeople(); freeDriver(); const q = train.world(tr.st, 28.1, 0, 2.7); C.respawnPlayer({ x: q.x, y: 0, z: q.z, yaw: -Math.PI / 2 }); }]],
    (t, cam, dt) => { const k = ease(0, 1.4, t), gx = 28.55 + ease(9, 12.4, t) * 1.3; if (t > 5.8) { g.g.position.x = gx; if (gx > 28.6 && gx < 29.83) walk(g, dt, 1); else pose(g, 'stand'); if (t < 15.6) { const q = ease(13.2, 14.2, t) * (1 - ease(14.7, 15.6, t)); g.armL.rotation.x = g.armR.rotation.x = t < 14.7 ? -.42 - q * .75 : -1.17 * q; g.armL2.rotation.x = g.armR2.rotation.x = t < 14.7 ? -.95 + q * .8 : -.15; who.boja.position.z = .34 + q * .2; } } D.g.rotation.y = Math.PI / 2 + k * 2.25 + ease(6, 8, t) * .85; tr.seat.rotation.y = D.g.rotation.y - Math.PI / 2; if (t > .8) { D.head.rotation.x = -.05; } const a = t < 5.8; tr.g.updateMatrixWorld(true); camP.set(...(a ? [29.75, 1.42, 1.35] : t < 12.8 ? [31.3, 1.5, 1.2] : [30.15, 1.5, .5])); camL.set(...(a ? [30.72, 1.18, 2] : t < 12.8 ? [28.6 + (gx - 28.55) * .6, 1.25, 2.1] : [30.32, 1.12, 2.1])); cam.position.copy(tr.g.localToWorld(camP)); cam.up.set(0, 1, 0); cam.lookAt(tr.g.localToWorld(camL)); return { flash: 0 }; });
}

/* ======================= 열차 ======================= */
// 행선판은 지금 볼일이 있는 역까지만 돌아간다 (김도진 사원증을 찾아 주는 길은 따로 열어 둔다)
function canGo(i) { const f = F(); if (i === C.G.st || f.driver) return false; return i === goalSt() || i === 3 && f.at3 && f.kimId && !f.kim || i === 2 && f.kimMet && !f.kimId; }
function whyNot(i) { const f = F(), g = goalSt(); if (i === 4 && !f.sig && f.at3) return '종점 쪽 신호가 빨간불이라 판이 안 돌아간다.'; return g >= 0 && g !== C.G.st ? `판이 걸려서 안 돌아간다. 지금 갈 곳은 ${ST[g].name}이다.` : `판이 걸려서 안 돌아간다. 여기 볼일이 남았다. (${objective()})`; }
function rollPanel() {
  const f = F(), { snd, sub } = C; if (tr.ride || f.fin || !tr.here || tr.come) return;
  if (!f.crank) { snd.click(); sub('행선판이다. 돌리는 손잡이 자리가 비어 있다.', 3); return; }
  if (!f.crankOn) { tr.crank.visible = true; snd.clunk(); done('crankOn', '손잡이가 딱 맞는다. 이제 돌릴 수 있다.'); return; }
  const items = () => [...ST.map((s, i) => ({ t: knownSt()[i] ? s.name : '?', r: i === C.G.st ? '지금 여기' : canGo(i) ? '갈 수 있음' : i === 4 && !f.sig && f.lamp ? '빨간불' : '', off: !canGo(i) })), ...(f.driver ? [{ t: '빈칸에 직접 적기', r: HOME }] : [])];
  ui.list('행선판', items, (i, p) => {
    if (i === 5) { ui.closePanel(); done('written'); tr.crank.visible = true; train.drawRoll(HOME, true); snd.paper(); startFinal(); return; }
    if (i === C.G.st) { p.msg = '지금 있는 역이다.'; return; } if (C.boss.state === 'chase' && f.chase) { p.msg = '아직 갈 수 없다.'; return; }
    if (!canGo(i)) { snd.rattle(); p.msg = whyNot(i); return; }
    ui.closePanel(); snd.clunk(); train.drawRoll(ST[i].name); go(i);
  }, '위아래로 고르고 [E]를 누르면 출발');
}
// 칸 안으로 들여보내고 출발. 종점 신호가 빨간불이면 갈림역에서 선다
function go(to) {
  const f = F(), stop = to === 4 && !f.sig ? 3 : to, q = train.local(C.P.pos); if (stop === C.G.st) { C.sub('기관사가 출발하지 않는다. 앞에 빨간불이 켜져 있다.', 3.5); train.drawRoll(ST[to].name); return; }
  if (q.z > 3.1) C.P.pos.z -= q.z - 3.1; C.boss.sleep(); want = null; f.rides = (f.rides || 0) + 1; sfx.ding(); sfx.rain(0);
  train.depart(stop, { T: 17, onMid() { setStation(stop); train.lineMode('lost', stop); train.setLed(`이번 역은  ${ST[stop].name}`); C.sceneMid && C.sceneMid(); sfx.announce(['이번 역은 없는역입니다. 내리실 분은 없습니다.', '이번 역은 두고온역입니다. 두고 내린 물건이 있는지 확인해 주세요.', '이번 역은 비오는역입니다. 우산은 빌려드리지 않습니다.', '이번 역은 갈림역입니다. 통로에서는 신호를 지켜 주세요.', '이번 역은 종점입니다. 더 가실 분은 이름을 두고 내려 주세요.'][stop], .95, .13); }, onStop() { arrived(stop); } }); C.ride && C.ride(f.rides, stop);
}
function arrived(s) { const f = F(); f.st = s; (f.v ||= {})[s] = 1; setClocks(s, TIME[s]); const first = !f['at' + s] && s > 0; f['at' + s] = true; if (first) card(`${s + 1}번째 역`, ST[s].name); train.drawRoll(ST[s].name); if (s === 3 && !f.sig) C.sub('승강장 끝에 빨간불이 켜져 있다. 종점은 저 너머다.', 3.5); save(); }

/* ======================= 돌아가는 막차 ======================= */
let fin = null; const FD = 1;
function swapSign(name) { const m = props.signs; if (!m) return; const t = nameSign(0, '', '', name); m.map = m.emissiveMap = t; m.needsUpdate = true; }
function startFinal() {
  const f = F(), { snd, sub, G } = C; f.fin = true; snd.chime(.4); C.boss.sleep(); hush(); talk([['기관사', '출입문 닫습니다. 이번에는 끝까지 모시겠습니다.', 3.6]]);
  C.boss.M.g.visible = true; C.bow = true; const b = C.boss.M.g, p = train.world(4, 24.5, 0, 5.4); b.position.set(p.x, 0, p.z); b.rotation.y = Math.PI; showCrowd('real', false);
  who.granny.setFace('sleep'); seatPeople(); pose(who.granny, 'sit', .62); fin = { i: -1, t: 0, st: 'go', lap: 0, sleepy: 0 }; setTimeout(leg, 1200);
}
function leg() {
  const f = F(), n = ++fin.i, last = f.grannyHome, name = last ? HOME : K.stops[n]; fin.st = 'ride'; if (!last && n >= K.stops.length) { fin.i = -1; fin.lap++; talk([['기관사', '어머니가 아직 못 내리셨네요. 한 바퀴 더 돌겠습니다.', 4]]); return leg(); }
  if (last) fin.i = 99; train.setLed('막차');
  train.depart(0, { T: last ? 19 : 13, shut: !last, onMid() { C.bow = false; C.boss.M.g.visible = false; if (C.G.st !== 0) setStation(0); f.st = 0; swapSign(name); ends(last); }, onStop() { fin.name = name; fin.t = 0; fin.st = last ? 'home' : 'stop'; sfx.ding(); if (last) { train.setLed('이번 역은  달빛마을'); sfx.announce('이번 역은 달빛마을, 달빛마을역입니다.', 1.15, .13); talk([['기관사', '도착했습니다. 두고 내리신 물건 없는지 확인하세요.', 4]]); } else if (n === 0) C.sub('섰다. 창밖 이름판에 역 이름이 있을 거다.', 3.5); } });
}
function ends(last) { for (const l of props.lights) if (l.userData.st === 0) l.color.set(last ? 0xf4ecd8 : 0xd8dcc8); setClocks(0, last ? [12, 8] : [11, 58]); }
function wake() {
  const { sub } = C, f = F(); if (fin.st !== 'stop') { talk([['할머니', '으응, 벌써 다 왔어? 아직 달리는데.', 2.6]]); return; } if (fin.name !== K.home) { talk([['할머니', '여기 아니야, 학생. 조금 더 가야 돼.', 2.8]]); return; }
  fin.st = 'granny'; inter.find(q => q.kind === 'granny').active = false; who.granny.setFace('old'); talk([['나', `할머니, ${K.home}${/나무$/.test(K.home) ? '예요' : '이에요'}. 내리셔야 돼요.`, 3], ['할머니', '아이고, 진짜 깨워 줬네. 고마워, 학생.', 3.4, () => { train.doors(true, 0); }], ['기관사', '엄마, 이제 막차 그만 타세요. 제가 먼저 가서 기다릴게요.', 4.2], ['할머니', '그래. 밥 꼭 챙겨 먹고.', 2.8, () => { fin.walk = 0; }]], () => { });
}
function finalUpdate(dt) {
  const { G, P, sub } = C, f = F(); if (!fin) return; fin.t += dt; const g = who.granny.g;
  // 졸음: 가만히 있으면 눈이 감기고, 걸으면 깬다
  if (['ride', 'stop'].includes(fin.st) && G.state === 'play') { fin.sleepy = Math.max(0, Math.min(1.05, fin.sleepy + dt * (P.moving ? -.55 : .085))); if (fin.sleepy > .45 && !fin.tip) { fin.tip = true; sub('또 눈이 감긴다. 앉거나 서 있지 말고 걸어야겠다.', 3.5); } if (fin.sleepy >= 1.04) { fin.sleepy = .3; C.snd.jolt(.3); sub('깜빡 졸았다. 방금 어느 역이었지?', 3); if (fin.st === 'stop') fin.t = 99; } } else fin.sleepy = Math.max(0, fin.sleepy - dt); G.lid = fin.sleepy > .25 ? (fin.sleepy - .25) * 1.3 * (.8 + .2 * Math.sin(G.time * 1.4)) : 0;
  if (fin.st === 'stop' && fin.t > 9 && !busy()) leg();
  if (fin.walk >= 0) { fin.walk += dt; const k = fin.walk; if (k < 4.5) { if (k < 2) { who.granny.g.position.set(27.5 - k * .85, .02, .9 + k * 1.05); } else g.position.set(25.8, .02, 3 + (k - 2) * 1.05); pose(who.granny, 'stand'); walk(who.granny, dt, 1.2); g.rotation.y = k < 2 ? -.68 : 0; } else { fin.walk = -1; f.grannyHome = true; g.visible = false; train.doors(false); fin.st = 'x'; setTimeout(() => leg(), 1500); } }
  if (fin.st === 'home' && !tr.ride && !train.inside(P.pos) && P.pos.z > ST[0].oz + 14.4) { fin.st = 'end'; ending(); }
}
function ending() {
  const { G, snd } = C, f = F(), P0 = C.P.pos.clone(), b = train.world(0, 0, 0, 0).x; f.home = true;
  runCut([[.2, () => { train.doors(false); C.G.lid = 0; }], [1.6, () => { tr.end = 0; }], [2.6, () => { talk([['나', '운전석에 앉은 사람이 모자를 벗고 인사했다.', 3.6]]); }], [8.5, () => { G.holdBlack = true; }], [11, () => theEnd()]], (t, cam) => {
    if (tr.end !== undefined) { tr.end += G.dt; const k = tr.end; tr.g.position.x = b + k * k * 1.3; tr.v = Math.min(1, k / 3); } if (t > 8.5) G.black = Math.min(1, (t - 8.5) / 2); pose(who.driver, 'drive', .3); who.driver.g.rotation.y = .5;
    camP.set(b + 25, 1.6, ST[0].oz + 17.4); cam.position.lerp(camP, Math.min(1, t * .02 + .02)); const lx = b + 28 + Math.min(12, (tr.end || 0) ** 2 * 1.3); cam.up.set(0, 1, 0); cam.lookAt(lx, 1.35, ST[0].oz + 11.6); return { flash: 0 };
  });
}
function theEnd() {
  const f = F(); C.G.state = 'end'; markDone(4); clearSave(); $('hud').style.display = 'none'; const m = Math.round(C.G.playT / 60); $('endTime').textContent = `밤 12시 8분. 막차는 제시간에 도착했다.`;
  $('endKim').innerHTML = f.kim ? '같이 내린 김도진 씨는 한참 동안 전화기만 들고 서 있었다.<br>"여보세요. 나야. 나 도진이."' : '벤치에 누가 두고 간 영수증이 있었다. 뒷면에 메모가 적혀 있었다.<br>"나 대신 누가 좀 내 이름을 불러 줬으면."'; $('end').style.display = 'flex'; document.exitPointerLock && document.exitPointerLock();
}

/* ======================= 매 프레임 ======================= */
export function onRevive() { C.boss.sleep(); spawn(); C.sub('손목에 도장이 하나 더 찍혔다. 눈을 뜨니 여기다.', 3.5); if (F().chase && F().tag) chase(); }
export const creepy = () => !tr.ride && !F().fin && F().off && !busy();
export function key(e) {
  if (cut && e.code === 'Space' && $('skip').style.display === 'block' && cut.end) { const g = cut.end; $('skip').style.display = 'none'; g(); return true; } if (cut) return true;
  return journalKey(e, C, cur, clues);
}
let offT = 0, inT = 0, beat = 0;
export function update(dt) {
  const { G, P, snd } = C, f = F(); talkUpdate(dt);
  if (cut) { cut.t += dt; while (cut && cut.ev.length && cut.t >= cut.ev[0][0]) cut.ev.shift()[1](); }
  if (hold) { const o = hold.o; if (G.state !== 'play' || !C.keys.KeyE || C.focus() !== o) { hold = null; G.unlock = 0; } else { hold.t += dt; G.unlock = hold.t; if (hold.t >= hold.need) { const h = hold; hold = null; G.unlock = 0; h.fn(); } } }
  if (C.bow) { const q = C.boss; q.grab && 0; q.M.g.visible = true; C.boss.bowPose(); }
  const inn = train.inside(P.pos), play = G.state === 'play';
  // 1막: 내리면 열차가 떠난다 / 표를 넣고 타면 출발한다
  if (f.up && !f.off && G.state !== 'cut') { offT += dt; if (offT > 24 && inn) { offT = 0; sfx.announce('더 갈 곳이 없습니다. 모두 내려 주세요.', .75, .13); } if (!inn && P.pos.z > ST[0].oz + 14.6) { f.off = true; train.leave(() => { C.sub('열차가 가 버렸다.', 3); }); save(); } }
  if (f.called && !f.at1 && tr.here && !tr.come && !tr.ride && G.st === 0) { const q = train.local(P.pos); inT = inn && q.z < 3.05 ? inT + dt : 0; if (inT > 1.2) { inT = 0; train.drawRoll(ST[1].name); go(1); } }
  if (want && play && !inn && !P.hidden && !tr.ride) { want.t += dt; if (want.t > .3) { want.t = 0; if (C.boss.state !== 'dormant') { C.boss.left = Math.max(C.boss.left, want.d); C.boss.hunt ||= !!want.hunt; want = null; } else if (C.boss.visit(want.d, want.room, want.hunt)) { const h = want.hunt; want = null; if (!f.bossSeen) { f.bossSeen = true; C.sub('찰칵. 찰칵. 누가 가위질을 하면서 오고 있다.', 4); } else if (h) C.sub('복도에서 가위 소리가 난다. 막차로 뛰자.', 3.5); } else if (want.room) want.room = null; } }
  if (f.cabOpen && tr.cabDoor.rotation.y > -1.7) tr.cabDoor.rotation.y = Math.max(-1.7, tr.cabDoor.rotation.y - dt * 2.5);
  // 물 빠지기
  if (water < 1 && water > 0) { water = Math.max(0, water - dt / 7); props.water.position.y = -.6 + 1.62 * water; if (!water) { props.flood.target = 1; seatPeople(); } } { const w = props.water; w.userData.gone = water <= 0; w.visible = water > 0 && G.st === 2; if (w.visible) { const p = w.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, Math.sin(p.getX(i) * 1.7 + G.time * 1.3) * .018 + Math.sin(p.getY(i) * 2.9 - G.time) * .014); p.needsUpdate = true; } }
  // 사람들: 다른 역에 있으면 안 그린다
  who.granny.g.visible = who.granny.g.visible && (who.granny.g.parent === tr.g || G.st === 2); if (!f.granny && G.st === 2 && who.granny.g.parent === C.scene) who.granny.g.visible = true; if (!f.kim && who.kim.g.parent === C.scene) who.kim.g.visible = G.st === 3;
  if (props.ear) props.ear.visible = G.st === 0 && !!f.up && !f.fin;
  if (f.phone0 && !f.phone && G.st === 1 && play) { beat -= dt; if (beat <= 0) { beat = 3.4; snd.phone(props.phone.pos); } }
  sfx.rain(G.st === 2 && !tr.ride ? (inn ? .4 : 1) : 0); pz.update(dt); loop.update(dt, !!f.loopDone, () => { props.sigDoor.locked = null; done('loopDone'); }); if (f.fin) finalUpdate(dt);
}
let invS = ''; export function hud() {
  const f = F(), L = []; if (f.ticket && !f.at1) L.push('승차권'); if (f.key && !f.store) L.push('보관 창고 열쇠'); if (f.bag) L.push('반환 승차권'); if (f.boja && !f.granny) L.push('할머니 보자기'); if (f.crank && !f.crankOn) L.push('행선판 손잡이'); if (f.gloves && !f.drained) L.push('절연 장갑'); if (f.kimId && !f.kim) L.push('김도진 사원증'); if (f.tape && !f.deck) L.push('무전 테이프'); if (f.pass && !f.ctl) L.push('관제실 출입증'); if (f.tag && !f.driver) L.push(`${K.name} 명찰`);
  const s = L.length ? '<div class="h">가진 것</div>' + L.map(x => `<div>${x}</div>`).join('') : ''; if (s !== invS) { invS = s; $('inv').innerHTML = s; }
}
export const busy2 = () => busy();
export const dbg = { go, spawn, arrived, seatPeople, get fin() { return fin; }, get cut() { return cut; }, skip: () => cut && cut.end && cut.end(), K, startFinal, setCodes, leg };
