// 5장 싼 방: 진행
// 안내문(하지 말라는 것들) → 장판 밑 쪽지 → 환풍구 → 파우더로 번호 → 벽장 안쪽 벽 → 열쇠 → 자는 척 → 탈출
import * as THREE from '../../lib/three.module.min.js';
import { textTexture } from '../textures.js';
import { stamp, markDone } from '../chapters.js';
import { journalKey } from '../why.js';
import { K, roll } from './codes.js';
import { inter, it, props, curl, closetCol, numberRooms, drawBoard } from './world.js';
import { person, pose, walk } from '../subway/people.js';
import * as ui from '../subway/ui.js';
import { talk, hush, card, setHead, initTalk, update as talkUpdate } from '../subway/talk.js';
const $ = (id) => document.getElementById(id), KEY = 'nightschool_ch5', PI = Math.PI;
let C = null, V = null, cut = null, hold = null, after = null, lk = 0, pend = null, out = false, ended = false; const F = () => C.G.flags;
export let man = null;

/* ======================= 저장 ======================= */
export function loadSave() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
function save() { const f = F(); if (!f.up || ended) return; f.at = f.key ? '벽 뒤' : f.code ? '열쇠' : f.vent ? '번호판' : f.guide ? '하지 말라는 것' : '새벽 3시'; try { localStorage.setItem(KEY, JSON.stringify({ flags: f, playT: C.G.playT, ...stamp(cur()[0]) })); } catch (e) { } }

/* ======================= 준비 ======================= */
export function initStory(ctx) {
  C = ctx; initTalk(ctx); $('bubble').style.zIndex = 4; $('hud').style.zIndex = 3;
  man = person({ skin: 0x8f7a68, hair: 0x24211f, top: 0x4c5044, bottom: 0x2b2926, shoe: 0x5a4a3a, face: 'old', scale: 1.03, front: (g) => { g.fillStyle = '#8a8674'; g.fillRect(11, 0, 14, 50); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(17, 2, 2, 48); g.fillStyle = '#2c2e26'; g.fillRect(3, 28, 7, 9); g.fillRect(26, 28, 7, 9); g.fillStyle = '#b0a070'; g.fillRect(28, 34, 3, 5); } }); man.g.traverse(o => { if (Array.isArray(o.material) && o.parent !== man.body) o.material = o.material.map((m, i) => i === 4 ? new THREE.MeshLambertMaterial({ map: faceTex() }) : m); }); pose(man, 'stand'); man.g.visible = false; C.scene.add(man.g);
  setHead('집주인', () => man.g.visible && !C.P.lie ? man.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .5, 0)) : null);
}
// 집주인 얼굴: 눈 밑이 꺼지고 수염이 듬성듬성. 눈만 크게 뜨고 있다
const faceTex = () => textTexture(52, 64, '#8a7564', (g) => {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; for (let i = 0; i < 900; i++) r(Math.random() * 52 | 0, Math.random() * 64 | 0, 1, 1, `rgba(${Math.random() < .5 ? '40,24,18' : '190,164,140'},${Math.random() * .12})`);
  r(0, 40, 6, 24, 'rgba(40,26,20,.35)'); r(46, 40, 6, 24, 'rgba(40,26,20,.35)'); r(0, 54, 52, 10, 'rgba(40,26,20,.28)'); for (const [y, a] of [[8, .3], [12, .4], [16, .25]]) for (let x = 11; x < 41; x++) r(x, y + Math.round(Math.sin(x * .35) * .8), 1, 1, `rgba(48,28,20,${a})`);
  for (const x of [8, 30]) { r(x, 21, 14, 14, 'rgba(38,20,18,.5)'); r(x + 1, 32, 12, 5, 'rgba(60,28,30,.45)'); r(x + 1, 20, 12, 2, '#2a201a'); r(x + 2, 25, 10, 6, '#c9c2ae'); r(x + 2, 24, 10, 1, '#1c110e'); r(x + 2, 31, 10, 1, '#54302a'); r(x + 6, 26, 3, 4, '#0d0908'); r(x + 2, 27, 2, 1, '#9a4a40'); r(x + 10, 29, 2, 1, '#9a4a40'); }
  r(24, 26, 4, 14, 'rgba(180,150,124,.35)'); r(28, 27, 2, 13, 'rgba(40,24,18,.4)'); r(21, 40, 10, 2, '#4a302a'); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) r(26 + s * (8 + i * .55) | 0, 39 + i, 1, 1, 'rgba(40,22,18,.6)');
  r(17, 49, 18, 2, '#3a1614'); r(15, 48, 2, 1, '#3a1614'); r(35, 48, 2, 1, '#3a1614'); r(19, 51, 14, 1, 'rgba(170,110,96,.5)'); for (let i = 0; i < 170; i++) { const x = 7 + Math.random() * 38 | 0, y = 43 + Math.random() * 20 | 0; r(x, y, 1, 1, 'rgba(24,20,18,.55)'); }
});
export function begin(sv) {
  const { G, P } = C; if (sv) { Object.assign(G.flags, sv.flags); G.playT = sv.playT || 0; } const f = F(); f.seed ||= 1 + Math.floor(Math.random() * 2e9); roll(f.seed); numberRooms(); apply(); G.state = 'play';
  if (!f.up) return intro();
  P.pos.set(4.7, 0, 4.6); P.yaw = -PI / 2; if (f.key) resume(); else C.sub('다시 이 방이다.', 2.5);
}
// 저장된 상태대로 방을 맞춘다
function apply() {
  const f = F(), D = props.doors; curl(f.coin ? 1 : .24); props.matNote.visible = false; props.vent.visible = true; if (f.vent) ventOff(); it('powder').active = props.powder.visible = !f.powder; it('hanger').active = false; props.hanger.visible = !f.hanger; D.panel.locked = f.panel ? null : 'hook'; props.phone.visible = it('phone').active = !f.phone; if (f.dust) dustPad(); if (f.key) takeKey(); if (f.up) { it('closet').active = true; }
  it('charger').active = !f.phone; C.snap && C.snap();
}
function ventOff() { props.vent.position.set(7.44, .26, 8.36); props.vent.rotation.set(0, 0, .28); props.ventNote.visible = false; }
function dustPad() { if (props.dusted) return; const m = new THREE.MeshLambertMaterial({ map: padTex() }); props.pad.material = m; props.dusted = true; m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -6; }
function takeKey() { drawBoard(K.no); }

/* ======================= 도입 ======================= */
function lieDown(now) { const { P } = C; P.from = { x: P.pos.x, z: P.pos.z }; P.fromYaw = P.yaw; P.lie = true; P.lieT = now ? 1 : 0; P.lookX = 0; P.lookY = 0; P.flash = false; P.crouch = false; }
export function getUp() { const { P, G } = C; if (cut || V && V.ph === 'bed') return; P.lie = false; P.pos.set(4.36, 0, 3.75); P.yaw = -PI / 2 - .3; P.pitch = 0; P.eye = 1.1; G.lid = 0; if (V && V.ph === 'rush') return; if (!F().up) { F().up = true; save(); } }
function intro() {
  const { P, G, snd } = C; P.pos.set(4.4, 0, 3.7); P.yaw = -PI / 2; lieDown(true); F().lamp = true; const p = { x: 4.6, y: 1.1, z: 9.4 };
  cut = { t: 0, lid: 0, ev: [
    [1, () => card('5장', '싼 방')], [2.2, () => C.sub('보증금 30에 월 15. 이 동네에서 이 값이면 그냥 잡는 거다.', 4)], [7, () => C.sub('짐은 내일 풀자.', 2.4)], [9, () => { F().lamp = false; snd.click(); }], [10.4, () => cut.lid = 1],
    [14, () => { for (let i = 0; i < 4; i++) setTimeout(() => snd.beep(1150, .07, .05), i * 330); }], [15.8, () => { snd.beep(1500, .1, .05); setTimeout(() => snd.beep(1950, .16, .05), 130); }], [16.4, () => snd.door(p, true)], [18, () => snd.slam(p)], [18.7, () => { snd.beep(1300, .12, .05); snd.clunk(); }],
    [20, () => { cut.lid = 0; }], [21.4, () => C.sub('방금 도어락 소리 났는데.', 2.6)], [24.4, () => C.sub('폰도 없다. 충전기만 꽂혀 있다.', 3)], [25.5, () => endIntro()]],
    end: () => { endIntro(); } };
  $('skip').style.display = 'block';
}
function endIntro() { if (!cut) return; cut = null; $('skip').style.display = 'none'; F().lamp = false; C.P.flash = false; if (!F().up) C.sub('폰도 없다. 충전기만 꽂혀 있다.', 3); }

/* ======================= 지금 할 일 ======================= */
export function cur() {
  const f = F(), P = C.P, n = K.rows || [];
  if (out) return ['계단으로 뛰기', '집주인이 따라온다.'];
  if (V && V.ph === 'warn') { const c = props.closet; if (P.lie) return ['눈 감고 있기', '']; if (P.pos.x > 7.55) return ['방으로 돌아가기', '집주인이 벽 뒤로 들어온다.']; if (c.target > .5) return ['붙박이장 닫기', '열려 있으면 들어갔던 게 들킨다.']; if (f.lamp) return ['불 끄기', '3시에는 자고 있어야 된다.']; return ['침대에 눕기', '자는 척하면 그냥 간다고 했다.']; }
  if (V && V.ph === 'bed') return ['눈 감고 있기', '벽장 문 닫히는 소리가 날 때까지.'];
  if (V && (V.ph === 'rush' || V.ph === 'chase') || f.key && f.code) return ['번호 누르고 열쇠로 문 열기', `번호는 ${K.code}. 열쇠 없어진 걸 알면 바로 온다.`];
  if (!f.up) return ['', '']; if (!f.door) return ['현관문 확인하기', '자다가 도어락 소리를 들었다.'];
  if (!f.guide) return ['문에 붙은 안내문 읽기', '문이 안에서도 안 열린다.']; if (!f.coin) return ['방구석 들뜬 장판 들춰 보기', '안내문 1번이 장판 들추지 말라는 거다. 붙박이장 옆 구석이 떠 있다.'];
  if (!f.vent) return ['욕실 환풍구 열기', '지윤이라는 사람이 다음 쪽지를 거기 넣어 뒀다. 나사는 동전으로 돌린다.']; if (!f.powder) return ['욕실 선반에서 파우더 찾기', '번호판에 뿌리면 손자국이 보인다고 했다.'];
  if (!f.dust) return ['현관 번호판에 파우더 뿌리기', '손자국 난 숫자 네 개를 찾아야 된다.']; if (!f.code) return ['번호 누르기', `누르는 순서는 ${n.join(', ')}.`];
  if (!f.panel) return f.hanger ? ['붙박이장 안쪽 벽 열기', '철사를 틈에 넣어서 걸쇠를 든다.'] : ['붙박이장에서 철사 옷걸이 빼기', '위쪽 자물쇠 열쇠는 벽장 안쪽 벽 뒤에 있다. 걸쇠를 들 철사가 있어야 된다.'];
  return ['내 방 열쇠 찾기', '열쇠판에서 내 방 호수를 찾는다. 호수는 고지서에 적혀 있다.'];
}
export const objective = () => cut ? '' : cur()[0];
function clues() {
  const f = F(); return [[f.bill, `내 방은 ${K.no}호.`], [f.guide, '하지 말라는 것: 장판, 욕실 환풍구, 붙박이장 안쪽 벽, 3시에 깨어 있기.'], [f.vent, `번호 누르는 순서: ${(K.rows || []).join(' → ')}. 한 줄에 하나.`], [f.dust, `손자국 난 숫자: ${[...(K.code || '')].sort().join(' ')}`], [f.code, `현관 번호: ${K.code}. 위쪽 자물쇠는 열쇠로 연다.`], [f.powder, '집주인은 벽장으로 들어온다. 불 끄고 누워서, 벽장 문 닫히는 소리 날 때까지 눈 감기.']];
}

/* ======================= 만지기 ======================= */
export function prompt(o) {
  const f = F(), k = o.kind, c = props.closet, d = props.doors;
  switch (k) {
    case 'front': return out ? '' : lk > 0 ? (f.key ? '[E] 꾹 눌러 열쇠 돌리기' : '[E] 문 밀어 보기') : f.powder && !f.dust ? '[E] 번호판에 파우더 뿌리기' : f.door ? '[E] 번호판 누르기' : '[E] 문 열기';
    case 'guide': return '[E] 안내문 읽기'; case 'switch': return f.lamp ? '[E] 불 끄기' : '[E] 불 켜기'; case 'mat': return f.coin ? '' : '[E] 장판 들추기';
    case 'vent': return f.vent ? '[E] 구멍 안쪽 보기' : f.coin ? '[E] 꾹 눌러 동전으로 나사 돌리기' : '[E] 환풍구 만져 보기'; case 'closet': return c.target > .5 ? '[E] 붙박이장 닫기' : '[E] 붙박이장 열기'; case 'hanger': return '[E] 철사 옷걸이 빼기';
    case 'panel': return f.panel ? (d.panel.target > .5 ? '[E] 안쪽 벽 닫기' : '[E] 안쪽 벽 열기') : f.hanger ? '[E] 꾹 눌러 철사로 걸쇠 들기' : '[E] 안쪽 벽 두드려 보기'; case 'bed': return '[E] 침대에 눕기'; case 'keys': return f.key ? '' : '[E] 열쇠 고르기'; case 'phone': return '[E] 폰 집기'; case 'powder': return '[E] 파우더 집기'; case 'bath': return d.bath.target > .5 ? '[E] 욕실 문 닫기' : '[E] 욕실 문 열기';
  } return `[E] ${o.label} 보기`;
}
export const liePrompt = () => cut ? '' : V && (V.ph === 'bed' || V.ph === 'warn') ? (C.keys.Space ? '' : '[Space] 누르고 있으면 눈 감기') : '[E] 일어나기';
const say = (t, d) => C.sub(t, d || Math.max(2.4, t.length * .11));
const note = (t, x, then) => { C.snd.paper(); after = then || null; C.showNote(t, x); };
const start = (o, need, fn) => { hold = { o, need, fn, t: 0 }; C.G.unlockMax = need; };
const bathD = () => props.doors.bath;
export function interact(o) {
  const f = F(), { snd } = C, k = o.kind;
  switch (k) {
    case 'front': return front(o);
    case 'guide': return note('입주 안내', '1. 장판 들추지 마세요. 새로 깐 겁니다.\n2. 욕실 환풍구 열지 마세요. 먼지 떨어집니다.\n3. 붙박이장 안쪽 벽 치지 마세요. 옆방에 울립니다.\n4. 밤 3시에는 꼭 자고 있으세요.\n\n집주인', () => { if (!f.guide) { f.guide = true; save(); say('3번까지는 그렇다 치고 4번은 뭐지.', 3.4); } });
    case 'switch': f.lamp = !f.lamp; props.swB.rotation.x = f.lamp ? .3 : -.3; snd.click(); return;
    case 'mat': if (f.coin) return; o.active = false; flapT = .001; props.matNote.visible = true; snd.rattle(); return;
    case 'vent': if (f.vent) { C.P.peek = 4.2; return say('의자 하나, 모니터 두 대. 왼쪽 화면에 내 방이 나온다.', 4); } if (!f.coin) { snd.rattle(); return say('나사 네 개로 박혀 있다. 맨손으로는 안 돌아간다.'); } return start(o, 2.6, () => { f.vent = true; ventOff(); snd.slam(o.pos); pend = { t: .6, fn: ventNote }; save(); });
    case 'powder': f.powder = true; o.active = props.powder.visible = false; snd.pickup(); save(); return note('파우더통 바닥에 붙은 쪽지', '위쪽 자물쇠는 열쇠로 여는 거예요. 열쇠는 붙박이장 안쪽 벽 뒤에 있어요. 그 벽이 문이에요. 틈에 철사를 넣으면 걸쇠가 들릴 텐데 나는 철사가 없었어요.\n\n그리고 제일 중요한 거요. 아저씨는 밤에 그 벽장으로 들어와요. <b>소리 나면 불 끄고 누워서 눈 감아요.</b> 가는 척도 하니까 <b>벽장 문 닫히는 소리</b> 날 때까지 절대 눈 뜨지 마요.', () => say('벽장이 문이라고?', 2.6));
    case 'closet': { const c = props.closet, open = c.target < .5; if (open) { c.target = 1; closetCol(false); } else { c.target = 0; props.doors.panel.target = 0; closetCol(true); if (C.P.pos.x > 6.6) C.P.pos.x = 6.5; } c.sp = 2.2; snd.door(o.pos, open); return; }
    case 'hanger': f.hanger = true; o.active = props.hanger.visible = false; snd.pickup(); save(); return say('세탁소 철사 옷걸이. 펴면 꽤 길다.');
    case 'panel': { const d = props.doors.panel; if (f.panel) { d.target = d.target > .5 ? 0 : 1; d.sp = 2; snd.creak(o.pos); return; } if (!f.hanger) { snd.knock(o.pos, 2); return say('속이 비었다. 가장자리 틈으로 걸쇠가 보인다. 손가락은 안 들어간다.', 4); } return start(o, 2.4, () => { f.panel = true; d.locked = null; d.target = 1; d.sp = .8; snd.clunk(); snd.creak(o.pos); say('벽이 열렸다. 안에 방이 하나 더 있다.', 3.4); save(); }); }
    case 'bed': lieDown(); return;
    case 'keys': if (!f.key) keyBoard(); return;
    case 'phone': f.phone = true; props.phone.visible = o.active = false; it('charger').active = false; snd.pickup(); save(); return say(`내 폰이다. 112에 문자를 보냈다. 달빛빌라 ${K.no}호, 갇혀 있어요. 보내자마자 꺼졌다.`, 5.5);
    case 'bath': { const d = bathD(); d.target = d.target > .5 ? 0 : 1; snd.door(o.pos, d.target > .5); return; }
    case 'bill': return note('전기요금 청구서', `달빛빌라 <b>${K.no}호</b>\n지난달 사용량 ${K.kwh}kWh\n청구 금액 ${(K.kwh * 193 / 10 | 0)}0원`, () => { if (!f.bill) { f.bill = true; save(); say('석 달 동안 비어 있던 방이라더니 전기는 계속 썼네.', 4); } });
    case 'fridge': return note('냉장고에 붙은 쪽지', '반찬 해 놨어요.\n먹고 푹 자요.\n\n집주인', () => say('저녁에 그거 먹고 바로 곯아떨어졌다.', 3.4));
    case 'log': return note('공책', `${K.no}호\n\n오후 2시 들어옴. 짐 상자 세 개.\n9시 반찬 먹음. 다 먹음.\n11시 40분 불 끔.\n3시 전화기 가지고 나옴. 안 깸.\n\n이번 사람은 오래 있었으면 좋겠다.`);
    case 'contracts': f.contracts = true; return note('임대차 계약서', `모두 <b>여덟 장</b>이다. 앞의 일곱 장에는 빨간 도장으로 '퇴실'이 찍혀 있다.\n일곱 번째 장은 한지윤.\n맨 뒤는 ${K.no}호, 내 거다. 도장 자리가 아직 비어 있다.`);
    case 'screens': return say(V ? '오른쪽 화면에 누가 걸어온다.' : '왼쪽은 내 방, 오른쪽은 복도. 자는 것도 다 보고 있었다.', 4);
  }
  const T = { window: '쇠창살 바로 앞이 옆 건물 벽이다. 소리를 질러도 들을 사람이 없다.', charger: '자기 전에 분명히 꽂아 뒀는데 폰만 없어졌다.', boxes: '아직 안 푼 짐이다. 옷만 붙박이장에 걸어 뒀다.', phoneWall: '인터폰이 있던 자리다. 떼어 가고 선만 남았다.', nextDoor: '옆방하고 이어지는 데를 판으로 막아 놨다.', backDoor: '집주인이 다니는 문이다. 밖에서 잠겨 있다.' }; if (T[k]) say(T[k], 4);
}
function ventNote() { const r = K.rows; note('환풍구 안에 말아 넣은 쪽지', `번호는 네 자리예요. 등으로 가려서 숫자는 못 봤는데 팔 높이는 보였어요. 세 번 봤는데 세 번 다 똑같았어요.\n\n맨 처음 <b>${r[0]}</b>, 다음이 <b>${r[1]}</b>, 다음이 <b>${r[2]}</b>, 끝이 <b>${r[3]}</b>.\n\n욕실 선반에 파우더 두고 왔어요. 번호판에 뿌리면 <b>손자국 난 숫자</b>만 하얗게 남아요.\n\n지윤`, () => say('구멍 안쪽에서 파란 불빛이 샌다. 의자가 보인다.', 4)); }

/* ---- 현관문 ---- */
function front(o) {
  const f = F(), { snd } = C; if (out) return;
  if (!f.door) { f.door = true; snd.rattle(); save(); return say('안 열린다. 번호판이 문 안쪽에 달려 있다. 안에서도 번호를 눌러야 나가는 문이다.', 5); }
  if (lk > 0) { if (!f.key) { snd.rattle(); return say('아래는 풀렸는데 위쪽 자물쇠가 걸려 있다. 저건 열쇠 구멍이다.', 4); } return start(o, 1.3, openFront); }
  if (f.powder && !f.dust) return start(o, 1.2, () => { f.dust = true; dustPad(); snd.spray(); save(); pad(); }); pad();
}
function padTex() { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 48; const g = cv.getContext('2d'); g.fillStyle = '#4a4c4c'; g.fillRect(0, 0, 32, 48); const L = '123456789*0#'; for (let i = 0; i < 12; i++) { g.fillStyle = K.code.includes(L[i]) ? '#f4f2ea' : '#80868a'; g.fillRect(4 + (i % 3) * 8, 6 + (i / 3 | 0) * 10, 6, 6); } const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }
function drawPad(cv, v) {
  const g = cv.getContext('2d'), L = '123456789*0#', dust = F().dust; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#151618'; g.fillRect(0, 0, 150, 168);
  for (let i = 0; i < 12; i++) {
    const x = 9 + (i % 3) * 46, y = 8 + (i / 3 | 0) * 40, c = L[i], hot = K.code.includes(c); g.fillStyle = '#2b2e31'; g.fillRect(x, y, 40, 34); g.fillStyle = '#3a3e42'; g.fillRect(x, y, 40, 2); g.fillStyle = '#c4c8c8'; g.font = '22px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText(c, x + 20, y + 25);
    if (dust && hot) { g.save(); g.beginPath(); g.ellipse(x + 21, y + 17, 12, 15, .25, 0, 7); g.clip(); g.fillStyle = 'rgba(240,238,228,.34)'; g.fillRect(x, y, 40, 34); g.strokeStyle = 'rgba(248,246,238,.8)'; g.lineWidth = 1; for (let k = 1; k < 8; k++) { g.beginPath(); g.ellipse(x + 21, y + 19, k * 2, k * 2.5, .25, 0, 7); g.stroke(); } g.restore(); g.fillStyle = '#17181a'; g.fillText(c, x + 20, y + 25); }
  }
  if (dust) for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(236,234,226,${.12 + r() * .3})`; g.fillRect(r() * 150 | 0, r() * 168 | 0, 1, 1); }
}
function pad() {
  const f = F(), { snd } = C; let v = ''; const p = {
    title: '현관 번호판', help: '숫자키로 누르기  ·  지우기 Backspace', draw: () => `${f.vent && !f.code ? `<div style="margin-bottom:8px">지윤 쪽지: ${K.rows.join(' → ')}</div>` : f.code ? `<div style="margin-bottom:8px">아까 맞은 번호: ${K.code}</div>` : ''}<canvas id="padc" width="150" height="168" style="width:300px;height:336px"></canvas><div class="scr" style="margin-top:10px">${v.padEnd(4, '_')}</div>`, after: (el) => drawPad(el.querySelector('#padc'), v),
    key(e) {
      const d = ui.digit(e); if (e.code === 'Backspace') v = v.slice(0, -1); if (d < 0 || v.length > 3) return; v += d; snd.beep(1100 + d * 40, .06, .07); if (v.length < 4) return;
      if (v === K.code) { p.busy = true; setTimeout(() => { snd.beep(1500, .1); setTimeout(() => snd.beep(1950, .16), 130); }, 150); setTimeout(() => { ui.closePanel(); right(); }, 600); }
      else { v = ''; snd.buzz(); const w = f.wrong = (f.wrong || 0) + 1; if (w % 3 === 0 && !V && !out) { ui.closePanel(); say('세 번 틀리니까 도어락이 삑삑 울린다. 벽 뒤에서 누가 움직인다.', 4); visit('check'); return; } p.msg = f.vent ? (f.dust ? '틀렸다. 하얗게 남은 숫자를 쪽지에 적힌 줄 순서대로.' : '틀렸다. 손자국부터 봐야 된다.') : `틀렸다. 찍어서 될 번호가 아니다.`; }
    } }; ui.openPanel(p);
}
function right() {
  const f = F(), first = !f.code; f.code = true; lk = 14; C.snd.clunk(); save();
  if (!f.key) return say('아래 자물쇠가 풀렸다. 그런데 문이 안 밀린다. 위에 열쇠로 여는 자물쇠가 하나 더 있다.', 5);
  if (!V || V.ph === 'warn') burstIn(4.5); say('이제 열쇠.', 1.6);
}
function openFront() { const { snd, P } = C, d = props.doors.front; out = true; d.locked = null; d.target = 1; d.sp = 3.4; snd.clunk(); snd.door(it('front').pos, true); it('front').active = it('guide').active = false; if (!V || V.ph !== 'chase') burstIn(1.6); say('열렸다.', 1.4); }

/* ---- 열쇠판 ---- */
function keyBoard() {
  const f = F(), { snd } = C; let k = 0; const p = { title: '열쇠판', help: 'WASD나 방향키로 고르고 [E]', draw: () => `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${Array.from({ length: 8 }, (_, i) => `<div style="border:2px solid ${i === k ? '#d8b040' : '#3a3d40'};background:${i === k ? '#2b2e30' : '#202224'};text-align:center;padding:10px 0"><div style="font-size:16px;color:#e8d9a0">${301 + i}</div><svg width="30" height="52" viewBox="0 0 10 18" shape-rendering="crispEdges" style="display:block;margin:6px auto 0"><path fill="#b89a48" d="M2 0h6v1h1v5h-1v1h-2v9h-2v-9h-2v-1h-1v-5h1zM6 10h2v1h-2zM6 13h3v1h-3z"/><path fill="#202224" d="M4 2h2v2h-2z"/></svg></div>`).join('')}</div>`,
    key(e) { const d = ui.DIR(e); if (d) { k = (k + d[0] + d[1] * 4 + 8) % 8; snd.click(); } if (!ui.OK(e)) return; if (301 + k !== K.no) { snd.click(); p.msg = f.bill || f.contracts ? `${301 + k}호는 내 방이 아니다.` : `${301 + k}호는 내 방이 아니다. 몇 호였지. 현관에 떨어진 고지서에 적혀 있을 거다.`; return; } ui.closePanel(); f.key = true; takeKey(); snd.pickup(); save(); say(`${K.no}호 열쇠다.`, 2); visit('key'); } }; ui.openPanel(p);
}

/* ======================= 집주인 ======================= */
let mv = null; const at = (x, z, ry) => { man.g.position.set(x, 0, z); if (ry !== undefined) man.g.rotation.y = ry; man.g.visible = true; mv = null; pose(man, 'stand'); }, go = (pts, sp) => { mv = { pts: pts.slice(), sp }; };
function slip(p, v = .5) { const s = C.snd; if (!s.ctx) return; const t = s.t, P = s.pan(p), n = s.src(s.white), b = s.filt('bandpass', 420 + Math.random() * 120, .8), g = s.gain(0, P); n.connect(b); b.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .2); n.start(t, Math.random()); n.stop(t + .25); s.thud(p, v * .3); }
function moveMan(dt) {
  if (!mv || !man.g.visible) return; const q = mv.pts[0], g = man.g; if (!q) { mv = null; pose(man, 'stand'); return; } const dx = q[0] - g.position.x, dz = q[1] - g.position.z, d = Math.hypot(dx, dz), s = mv.sp * dt; if (d <= s) { g.position.x = q[0]; g.position.z = q[1]; mv.pts.shift(); return; }
  g.position.x += dx / d * s; g.position.z += dz / d * s; const a = Math.atan2(dx, dz); let w = a - g.rotation.y; while (w > PI) w -= 2 * PI; while (w < -PI) w += 2 * PI; g.rotation.y += w * Math.min(1, dt * 8); walk(man, dt, mv.sp); mv.d = (mv.d || 0) + s; const L = mv.sp > 2 ? .8 : .62; if (mv.d > L) { mv.d = 0; slip({ x: g.position.x, y: .1, z: g.position.z }, mv.sp > 2 ? .9 : .5); }
}
const BACK = { x: 9, y: 1, z: 9.7 };
// k: key 열쇠를 집었을 때 / check 번호를 세 번 틀렸을 때
export function visit(k) { V = { k, ph: 'warn', t: 0, seen: 0, ev: [[.6, () => { C.snd.rattle(); say(C.P.pos.x > 7.55 ? '저쪽 문에서 열쇠 돌리는 소리가 난다. 돌아가서 자는 척해야 된다.' : '벽 뒤에서 문 여는 소리가 난다. 불 끄고 자는 척해야 된다.', 4.5); }], [1, () => { at(2, 11.2, PI / 2); go([[8.8, 11.2], [9, 10.3]], .62); }], [14, () => C.snd.rattle()], [22, () => { man.g.visible = false; C.snd.door(BACK, true); }], [24, () => slip({ x: 9, y: 0, z: 8.6 })], [25, () => slip({ x: 9, y: 0, z: 7.6 })], [30, () => C.snd.creak({ x: 9, y: .6, z: 8.2 })], [36, () => { if (V && V.ph === 'warn') say('벽장 쪽으로 온다.', 2.5); }]] }; if (k === 'check') V.t = 8, V.ev = V.ev.filter(e => e[0] > 8).concat([[8.6, () => C.snd.rattle()]]).sort((a, b) => a[0] - b[0]); save(); }
function bedStart() {
  const D = props.doors.panel, c = props.closet, { snd, G } = C, pc = { x: 7.2, y: 1, z: 4.5 }; man.g.visible = false; mv = null; hush();
  V.ph = 'bed'; V.t = 0; V.seen = 0; V.ev = [
    [1.4, () => { D.target = 1; D.sp = .9; snd.creak(pc); }], [2.4, () => { c.target = 1; c.sp = .8; closetCol(false); snd.creak(pc); at(8.5, 4.5, -PI / 2); go([[7.2, 4.5], [6.2, 4.4], [4.62, 3.82]], .74); }], [3.2, () => say('벽장이 열린다.', 2)],
    [8.4, () => snd.breath({ x: 4.3, y: 1, z: 3.4 }, .7)], [10.2, () => talk([['집주인', '자네.', 1.8]])], [12.4, () => { for (let i = 0; i < 5; i++) setTimeout(() => V && V.ph === 'bed' && slip({ x: 4.6 + i * .35, y: 0, z: 3.7 }, .5 - i * .08), i * 520); }], [15.6, () => snd.breath({ x: 4.2, y: .9, z: 3.3 }, .8)],
    [17.4, () => go([[6.2, 4.4], [7.2, 4.5], [8.6, 4.5]], .95)], [21.8, () => { c.target = 0; c.sp = 2; closetCol(true); D.target = 0; D.sp = 2; snd.door(pc, false); }], [22.4, () => snd.clunk()], [23, bedEnd]];
}
function bedEnd() {
  const f = F(), k = V.k; man.g.visible = false; mv = null; C.keys.Space = false;
  if (k === 'check') { V = null; return say('갔다.', 2); } f.visited = true; save();
  if (f.code) rush(); else { V = null; say('갔다. 열쇠 없어진 건 못 본 것 같다.', 3.5); }
}
function rush() { V = { k: 'key', ph: 'rush', t: 0, seen: 0, ev: [[.1, () => say('갔다. 열쇠가 없어진 걸 알기 전에 나가야 된다.', 3.6)], [10, () => { keysJ(); say('벽 뒤에서 열쇠 만지는 소리가 난다.', 3); }], [16, () => say('소리가 뚝 멈췄다.', 2.2)], [21, () => burst()]] }; save(); }
function keysJ() { const s = C.snd; if (s.ctx) for (let i = 0; i < 9; i++) setTimeout(() => s.beep(3200 + Math.random() * 1800, .03, .018), i * 130 + Math.random() * 60); }
function burstIn(t) { if (V && V.ph === 'chase') return; V = { k: 'key', ph: 'rush', t: 0, seen: 0, ev: [[t, () => burst()]] }; }
function burst() {
  const D = props.doors.panel, c = props.closet, { snd, G, P } = C, p = { x: 7.2, y: 1, z: 4.5 }; V = { k: 'key', ph: 'chase', t: 0, seen: 0, ev: [] }; D.target = 1; D.sp = 6; c.target = 1; c.sp = 6; closetCol(false); snd.slam(p); snd.alarm(1); G.shake = .4;
  at(...(P.pos.x > 7.55 ? [9, 9.1, PI] : [7.6, 4.5, -PI / 2])); if (P.lie) { C.caught('안 자네'); }
}
export function chasing() { return !!(V && V.ph === 'chase'); }
function chase(dt) {
  const P = C.P.pos, g = man.g.position, room = (p) => p.x > 7.5 && p.z < 9.6 ? 'b' : p.z > 9.75 ? 'h' : p.x > 5.3 && p.z > 7.2 ? 't' : p.z > 7 ? 'e' : 'r', a = room(g), b = room(P); let t = [P.x, P.z];
  if (a !== b) { if (a === 'b') t = [g.z > 4.9 || g.z < 4.1 ? 8.5 : 7.3, 4.5]; else if (a === 'r' && b === 'b') t = Math.abs(g.z - 4.5) > .3 ? [6.3, 4.5] : [8, 4.5]; else if (a === 'r') t = g.z < 6.2 ? [4.45, 6.6] : [4.45, 7.4]; else if (a === 'e' && b === 'h') t = g.z < 8.9 ? [4.45, 9] : [4.5, 10.3]; else if (a === 'e' && b === 't') t = [5.6, 8]; else if (a === 'e') t = [4.45, 6.6]; else if (a === 't') t = [4.6, 8]; }
  mv = { pts: [t], sp: b === 'h' && a === 'h' ? 3.6 : 2.7, d: mv ? mv.d : 0 }; moveMan(dt); man.armL.rotation.x = man.armR.rotation.x = -1.2;
  if (Math.hypot(P.x - g.x, P.z - g.z) < .78) { V.ph = 'chase'; C.caught('어디 가'); }
}
export function grab() { man.body.rotation.x = .08; man.armL.rotation.x = man.armR.rotation.x = -1.5; man.armL.rotation.z = .25; man.armR.rotation.z = -.25; man.armL2.rotation.x = man.armR2.rotation.x = -.25; man.head.rotation.x = -.05; }
function resume() { const f = F(); if (f.visited) { if (!f.code) return C.sub('다시 이 방이다.', 2.5); C.P.pos.set(4.4, 0, 3.7); lieDown(true); rush(); } else { C.P.pos.set(4.4, 0, 3.7); C.P.yaw = -PI / 2; visit('key'); } }
export function onRevive() {
  const f = F(), k = V && V.k, D = props.doors; man.g.visible = false; mv = null; pose(man, 'stand'); hold = null; lk = 0; out = false; D.front.target = D.front.open = 0; D.front.locked = 'code'; it('front').active = it('guide').active = true; D.panel.target = D.panel.open = 0; D.back.target = D.back.open = 0; props.closet.target = props.closet.open = 0; closetCol(true); f.lamp = false; C.P.vel.set(0, 0, 0); C.P.eye = 1.6; C.P.yaw = -PI / 2; C.P.pitch = 0; C.G.lid = 0; C.keys.Space = false;
  C.P.pos.set(4.4, 0, 3.7); lieDown(true); if (f.visited && f.key && f.code) return rush(); V = { k: k || 'check', ph: 'warn', t: 0, seen: 0, ev: [] }; bedStart(); C.sub('다시 누웠다. 이번에는 눈을 뜨면 안 된다.', 3);
}

/* ======================= 끝 ======================= */
function finish() {
  const f = F(), { G } = C; ended = true; G.state = 'cut'; G.holdBlack = true; V = null; man.g.visible = false; const p = f.phone ? '계단을 반쯤 내려갔을 때 경찰이 올라왔다. 문자를 보낸 지 11분 만이었다.' : '큰길 편의점까지 뛰어가서 신고했다. 경찰은 11분 만에 왔다.';
  $('endA').textContent = p; $('endB').innerHTML = '3층 방 여덟 개는 벽 뒤로 다 이어져 있었다. 문을 두드리던 옆방 사람도 그날 같이 나왔다.'; $('endC').innerHTML = '한지윤 씨는 살아 있었다. 보일러 기사가 온 날 빠져나왔고, 세 번 신고했는데 세 번 다 그냥 돌려보냈다고 한다.'; $('endD').innerHTML = f.contracts ? '경찰이 벽 뒤에서 찾은 계약서는 일곱 장이다.<br>내가 봤을 때는 여덟 장이었다. 없어진 건 내 거다.' : '집주인은 벽 뒤에 없었다.<br>내 이름이 적힌 계약서도 없었다.';
  markDone(5); try { localStorage.removeItem(KEY); } catch (e) { } cut = { t: 0, ev: [[2.4, () => { G.state = 'end'; $('hud').style.display = 'none'; $('end').style.display = 'flex'; document.exitPointerLock && document.exitPointerLock(); }]], fade: 1 };
}

/* ======================= 매 프레임 ======================= */
export function onNoteClose() { if (after) { const a = after; after = null; a(); } }
export function key(e) { if (cut && !cut.fade) { if (e.code === 'Space' && !e.repeat && cut.end) cut.end(); return true; } return journalKey(e, C, cur, clues); }
let flapT = 0, tick = 0, passed = 0, sirT = 0;
export function update(dt) {
  const { G, P, snd } = C, f = F(); talkUpdate(dt);
  if (cut) { cut.t += dt; while (cut && cut.ev.length && cut.t >= cut.ev[0][0]) cut.ev.shift()[1](); if (cut && cut.fade) G.black = Math.min(1, G.black + dt * .8); }
  if (hold) { const o = hold.o; if (G.state !== 'play' || !C.keys.KeyE || C.focus() !== o) { hold = null; G.unlock = 0; } else { hold.t += dt; G.unlock = hold.t; if ((tick -= dt) <= 0) { tick = .38; o.kind === 'vent' ? snd.click() : o.kind === 'panel' ? snd.click() : 0; } if (hold.t >= hold.need) { const h = hold; hold = null; G.unlock = 0; C.keys.KeyE = false; h.fn(); } } }
  if (pend && G.state === 'play' && (pend.t -= dt) <= 0) { const q = pend; pend = null; q.fn(); }
  // 눈꺼풀
  const want = P.lie ? cut ? cut.lid || 0 : V && (V.ph === 'bed' || V.ph === 'warn') && C.keys.Space ? 1 : 0 : 0; if (G.state !== 'dead') G.lid += Math.sign(want - G.lid) * Math.min(Math.abs(want - G.lid), dt * (cut ? .7 : 5));
  if (flapT > 0 && flapT < 1) { flapT = Math.min(1, flapT + dt * 1.8); curl(.24 + .76 * flapT * (2 - flapT)); if (flapT >= 1) { flapT = 0; f.coin = true; props.matNote.visible = false; save(); note('장판 밑에 있던 쪽지', '새로 온 사람에게\n\n먼저 살던 한지윤이에요. 이 방은 자고 일어나면 문이 안 열려요. 안에서 열려면 번호가 있어야 되는데 아저씨가 안 알려 줘요.\n\n아저씨는 종이만 보이면 다 버려서 나눠서 숨겼어요. 안내문에 하지 말라고 써 놓은 데 있죠. 거긴 자기도 안 들여다봐요.\n\n다음 건 <b>욕실 환풍구</b> 안에 있어요. 나사는 이 동전으로 돌아가요.', () => say('백 원짜리 하나를 챙겼다.', 2.6)); } }
  if (lk > 0 && G.state !== 'panel') { lk -= dt; if (lk <= 0 && !out) { snd.beep(1300, .1, .06); snd.clunk(); if (Math.hypot(P.pos.x - 4.5, P.pos.z - 9) < 2.5) say('도어락이 다시 잠겼다.', 2.2); } }
  // 붙박이장 안 물건은 열려 있을 때만
  const co = props.closet.open > .6; it('hanger').active = co && !f.hanger; it('panel').active = co && P.pos.x < 8.6; { const o = it('closet'); if (props.closet.target > .5) o.pos.set(6.35, 1.15, 5.5); else o.pos.set(6.85, 1.15, 4.5); if (co && P.pos.x > 7.4) { it('panel').pos.set(8.4, 1.15, 4.1); o.active = false; } else { it('panel').pos.set(7.5, 1.15, 4.55); o.active = true; } }
  if (V && (V.ph === 'bed' ? G.state !== 'dead' : G.state !== 'dead')) step(dt); if (G.state !== 'dead' && !chasing()) moveMan(dt);
  { const o = it('bath'), op = bathD().target > .5, L = P.pos.x < 5.25; o.pos.set(L ? 4.96 : op ? 5.9 : 5.54, 1.1, L ? 8.3 : op ? 7.62 : 8.1); }
  // 복도
  if (out && G.state === 'play') { if (!passed && P.pos.x > 10.2 && P.pos.z > 10) { passed = 1; snd.knock({ x: 11.6, y: 1.2, z: 12 }, 5); say('옆방 안에서 누가 문을 두드린다.', 3); } if (P.pos.x > 16.2) finish(); }
}
function step(dt) {
  const { G, P } = C, v = V; if (G.state === 'note' && v.ph === 'warn') { dt *= .5; } v.t += dt; while (V === v && v.ev.length && v.t >= v.ev[0][0]) v.ev.shift()[1](); if (V !== v) return;
  if (v.ph === 'warn') {
    if (P.lie && P.lieT >= 1 && !F().lamp && props.closet.target < .5 && v.t > 4) return bedStart();
    if (P.lie && P.lieT >= 1 && (F().lamp || props.closet.target > .5) && !v.told) { v.told = true; say(F().lamp ? '불부터 꺼야 된다.' : '붙박이장이 열려 있다.', 2.5); P.lie && getUp(); }
    if (P.pos.x > 7.55 && v.t > 22.5 || v.t > 48) burst();
  } else if (v.ph === 'bed') {
    if (v.t > 5.4 && v.t < 21.6 && G.lid < .55) { const d = man.g.visible ? Math.hypot(man.g.position.x - 3.9, man.g.position.z - 3.4) : 9; v.seen += dt / (d < 2 ? .5 : 1.5); if (v.seen > .3 && !v.turn && d >= 2) v.turn = 1; if (v.seen >= 1) C.caught('안 자네'); } else v.seen = Math.max(0, v.seen - dt * .5);
    if (v.t > 7.8 && v.t < 17.3) { man.g.rotation.y += (-2.19 - (man.g.rotation.y > 0 ? man.g.rotation.y - 2 * PI : man.g.rotation.y)) * Math.min(1, dt * 3); man.body.rotation.x = Math.min(.72, man.body.rotation.x + dt * .45); man.head.rotation.x = -.12; } else if (man.body.rotation.x > 0) { man.body.rotation.x = Math.max(0, man.body.rotation.x - dt * 1.2); man.head.rotation.x = 0; }
  } else if (v.ph === 'chase' && G.state !== 'cut') chase(dt);
}
export function fear() { if (!V || C.G.state === 'dead') return 0; if (V.ph === 'chase') return .9; if (V.ph === 'bed') return man.g.visible ? .55 : .2; return .15; }

/* 불빛 */
const L = { room: 0, bath: 0, back: 0, hall: 0, siren: 0 }; let amb = .2;
export function light(dt) {
  const { P, G } = C, f = F(), c = props.closet, D = props.doors, inB = P.pos.x > 7.6 && P.pos.z < 9.7, inT = P.pos.x > 5.3 && P.pos.x < 7.6 && P.pos.z > 7.3 && P.pos.z < 9.6, inH = P.pos.z > 9.7, fo = D.front.open;
  const to = { room: f.lamp ? (inB ? .12 : inT ? .3 : inH ? .4 : 1) : 0, bath: inT && !(V && V.ph !== 'chase' && !P.lie && 0) ? 1 : 0, back: inB ? 1 : inT && f.vent ? .55 : Math.min(c.open, D.panel.open) * 1.9, hall: inH || fo > .05 ? 1 : 0, siren: out ? 1 : 0 };
  for (const k in L) L[k] += (to[k] - L[k]) * Math.min(1, dt * (k === 'room' || k === 'bath' ? 14 : 8)); sirT += dt; const s = sirT % 1 < .5;
  for (const l of props.lights) { l.intensity = l.userData.base * L[l.userData.k] * (l.userData.k === 'back' ? .92 + Math.sin(G.time * 13) * .05 : 1); } if (out) props.siren.color.set(s ? 0xff2418 : 0x2848ff);
  props.lamp.material.color.setScalar(.1 + L.room * .85); props.lamp2.material.color.setScalar(.1 + L.bath * .85);
  const a = inH ? .3 : inB ? .16 : inT ? .3 : .24 + (f.lamp ? .14 : 0); amb += (a - amb) * Math.min(1, dt * 10); C.ambient.intensity = amb; C.hemi.intensity = amb * .55;
}
let invS = ''; export function hud() { const f = F(), A = []; if (f.coin && !f.vent) A.push('백 원짜리'); if (f.powder && !f.dust) A.push('베이비파우더'); if (f.hanger && !f.panel) A.push('철사 옷걸이'); if (f.phone) A.push('꺼진 폰'); if (f.key) A.push(`${K.no}호 열쇠`); const s = A.length ? '<div class="h">가진 것</div>' + A.map(x => `<div>${x}</div>`).join('') : ''; if (s !== invS) { invS = s; $('inv').innerHTML = s; } }
export const dbg = { K, get V() { return V; }, get cut() { return cut; }, get out() { return out; }, visit, lieDown, skip: () => cut && cut.end && cut.end() };
