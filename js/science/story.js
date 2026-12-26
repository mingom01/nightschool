// 2장 "별이 지는 학교" 진행
// 0막(현실) 뒤뜰→토론학습실 창문→1-3 : 폴터가이스트 → 칠판 "도와줘" → 이면세계
// 1막 학습동 2층 / 2막 학습동 3층 / 3막 실험동 2층 / 4막 실험동 1층 / 5막 지하 / 6막 별관 / 7막 학습동 1층 / 8막 옥상
import { stamp, markDone } from '../chapters.js';
import * as THREE from '../../lib/three.module.min.js';
import { FH, doors, floorOfY, roomOf, collide } from '../level.js';
import { props, inter, frameOf } from './world.js';
import { LAB_Z, mz, EDGE } from './config.js';
import { textTexture } from '../textures.js';
import * as fx from './fx.js';
import { initPuzzles, openPuzzle, closePuzzle, tick as pzTick, key as pzKey, isOpen, SKY } from './puzzles.js';
import { buildSpots, STEPS, RULES, SCARES, ITEMS, spotList, eyeVision, refreshCodes, LOCKS, CARRY, red, visions, rankWord } from './acts.js';
import { K, roll, newSeed } from './codes.js';
import { initMirrors, updateMirrors } from './mirror.js';
import { initMood, updateMood } from './mood.js';

const $ = (id) => document.getElementById(id), KEY = 'nightschool_ch2';
let C = null, G = null, P = null;
const F = () => G.flags;
export const did = (id) => !!F().done[id], has = (id) => !!F().items[id];
const R = Math.random, V3 = (x, y, z) => new THREE.Vector3(x, y, z), at = fx.at, doorOf = fx.doorOf;
export const ACT_NAME = ['', '도와줘', '전교 2등', '같이 찾은 별', '침묵', '현상', '1등에게 박수', '기록', '별이 지는 밤'];
export const DIARY = [
  '3월 4일\n입학식. 옆자리 애도 별을 본다고 했다. 이름은 서윤재.\n천문대 열쇠를 둘이 같이 받았다. 학교가 좋아질 것 같다.',
  '7월 6일\n또 1등이란다. 윤재가 축하한다고 했다.\n그런데 웃는 얼굴이 이상했다. 물어볼걸. 나는 못 본 척했다.',
  '8월 17일\n새벽 2시. 목록에 없는 별을 찾았다!\n사실은 <b>윤재가 먼저 봤다.</b> 나는 받아 적기만 했다.\n둘이 소리 지르다가 숙직 선생님한테 혼났다.',
  '9월 9일\n제출 칸이 하나라서 내 이름만 적었다. 나중에 고치려고 했다. 정말로.\n축하를 받을 때마다 말할 기회가 하나씩 없어진다.\n<b>나는 비겁하다.</b>',
  '10월 22일\n윤재가 수업 중에 코피를 쏟았다. 매일 새벽 네 시까지 한단다.\n그 별만 제대로 적혔어도 장학생은 둘 중 누가 됐을지 모른다.',
  '11월 3일\n오늘 말한다. 천문대로 오라고 했다.\n화내도 괜찮다. 맞아도 괜찮다. 그래도 그건 <b>우리 별</b>이니까.',
];

/* ======================= 저장 ======================= */
export function loadSave() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(KEY); } catch (e) { } }
export function save() { if (F().act < 1 || F().ended) return; try { localStorage.setItem(KEY, JSON.stringify({ flags: { ...F(), actName: ACT_NAME[F().act] }, battery: P.battery, playT: G.playT, ...stamp(objective()) })); } catch (e) { } }
function setCP(p) { F().cp = p || { x: P.pos.x, y: Math.round(P.pos.y / FH) * FH, z: P.pos.z, yaw: P.yaw }; }

/* ======================= 초기화 ======================= */
export function initStory(ctx) {
  C = ctx; G = C.G; P = C.P;
  Object.assign(F(), { seed: 0, act: 0, done: {}, items: {}, clues: [], diary: [], wrong: 0, miss: {}, cp: null, chase: null, name: null });
  initPuzzles(C); fx.initFx(C); initMirrors(C); initMood(C);
  // 막힌 자리: [이름, 층, x0, x1, z]
  for (const v of [['cu1', 1, 35, 37, 59.25], ['cd1', 1, 37.5, 39.5, 59.25], ['eu1', 1, 69, 71, 63.75], ['ed1', 1, 71.5, 73.5, 63.75], ['cu2', 2, 35, 37, 59.25], ['b1', 1, 41, 45, 52.25], ['b2', 2, 41, 45, 52.25], ['ld2', 2, 43.5, 45, 32.25], ['ld1', 1, 43.5, 45, 32.25], ['lu1', 1, 41.5, 43, 32.25]]) fx.voidWall(...v);
  for (const d of doors) d.base = d.locked;
  buildSpots(API);
  injectUI();
}
let pend = null;      // 쪽지를 덮은 다음에 할 일
const API = { boardScene: () => boardScene(),
  get C() { return C; }, get G() { return G; }, get P() { return P; }, get F() { return F(); }, did, has, fin, give, star, wrong, vision, fight, talk, card, lockIn, unlockIn, chase, setCP, then: (fn) => { pend = fn; }, save, endLoop: () => { }, fx, DIARY, clue, star8: () => vision(eyeVision(), () => { clue('11월 3일 23:40: 하람이 사과했고, 윤재가 밀었다'); fin('eye8'); C.sub('돔 안으로 돌아왔다. 책상 위 보고서의 이름 칸이 비어 있다.', 4.5); }), puzzle: (p, ok, bad) => openPuzzle(p, (s) => { delete F().miss[p.title]; ok && ok(s); }, (s) => { wrong(p.title); bad && bad(s); }), startFinal,
};
function injectUI() {
  const css = document.createElement('style');
  css.textContent = `#inv { position: absolute; right: 18px; bottom: 18px; text-align: right; font-size: 12px; line-height: 1.8; color: #b8b09a; text-shadow: 2px 2px 0 #000; } #inv .h { color: #6a6454; font-size: 10px; } #inv .st { color: #ffd860; letter-spacing: 3px; font-size: 14px; }
  #keysH { position: absolute; right: 18px; top: 16px; font-size: 11px; color: #6a6454; text-shadow: 2px 2px 0 #000; }
  #hud.cine > *:not(#sub) { display: none !important; } #chap { position: fixed; left: 0; right: 0; top: 28%; text-align: center; pointer-events: none; opacity: 0; transition: opacity 1.2s; z-index: 4; text-shadow: 3px 3px 0 #000; }
  #chap .n { font-size: 14px; letter-spacing: 8px; color: #a03030; } #chap .t { font-size: 34px; letter-spacing: 10px; color: #d8d2bc; margin-top: 8px; } .paper { max-height: 80vh; overflow: hidden; }`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', '<div id="chap"><div class="n"></div><div class="t"></div></div>');
  $('hud').insertAdjacentHTML('beforeend', '<div id="inv"></div><div id="keysH"></div>');
}
export function card(n, t) { const c = $('chap'); c.querySelector('.n').textContent = n; c.querySelector('.t').textContent = t; c.style.opacity = 1; clearTimeout(card.t); card.t = setTimeout(() => c.style.opacity = 0, 3400); }

/* ======================= 시작 / 불러오기 ======================= */
// 비밀번호: 새로 시작하면 새로 뽑고, 이어하기는 저장된 번호 그대로
function setCodes() { roll(F().seed); refreshCodes(); }
// 퍼즐이 바뀌기 전 저장: 막은 그대로 두고 그 막의 처음부터
function migrate(f) {
  if (f.ver === 2) return; const a = f.act, done = {}, items = { usb: 1 }; for (const k in f.done) if (/^e_/.test(k)) done[k] = 1; for (let n = 1; n < a; n++) done['star' + n] = 1; for (const s of STEPS) if (s.act < a) done[s.id] = 1;
  for (const [k, n] of [['keybox', 1], ['nurseDoor', 1], ['prinDoor', 1], ['li_nurse', 1], ['li_quake', 3], ['li_knock', 3], ['dutyDoor', 4], ['counDoor', 4], ['relic', 4], ['li_dark', 5], ['club', 5], ['adminDoor', 7], ['comDoor', 7], ['lecDoor', 7], ['login', 7], ['liar', 7]]) if (n < a) done[k] = 1;
  for (const r of RULES) if (r.done && STEPS.some(s => s.act < a && s.id === r.done)) done[r.done] = 1; for (const k of CARRY[a] || []) { items[k] = 1; done['got_' + k] = 1; }
  if (a > 2) for (let i = 0; i < 4; i++) done['note' + i] = 1; if (a > 5) done.seenPh = 1; for (const k in STEPS.used) if (done[STEPS.used[k]]) done['got_' + k] = 1;
  const P0 = { 1: [64.5, FH, 67.5], 2: [60, FH, 61.5], 3: [43, FH * 2, 49], 4: [40, FH * 2, 34.5], 5: [43, FH, 34.5], 6: [55.75, FH, 6], 7: [43, FH, 34.5], 8: [38.5, FH * 3, 60.5] }[a]; Object.assign(f, { ver: 2, done, items, chase: null, clues: f.clues.filter(c => c[0] < a), cp: { x: P0[0], y: P0[1], z: P0[2], yaw: 0 } });
}
export function begin(sv) {
  if (sv) { sv.flags.clues = (sv.flags.clues || []).map(c => [c[0], String(c[1]).replace(/별누리는/g, '별벗은').replace(/별누리/g, '별벗'), ...c.slice(2)]); migrate(sv.flags); if (!sv.flags.rev) { sv.flags.rev = 3; if (sv.flags.done.li_knock) sv.flags.done.knockOut = 1; } if (sv.flags.act < 8 && sv.flags.done['star' + sv.flags.act]) sv.flags.act++; sv.flags.miss ??= {}; if (sv.flags.items.lecKey) sv.flags.items.lockKey = 1;
    Object.assign(F(), sv.flags); F().seed = sv.flags.seed || 0; setCodes(); P.battery = Math.max(50, sv.battery ?? 100); G.playT = sv.playT || 0; G.state = 'play';
    fx.setOther(true); apply(); if (did('roofOpen')) props.slideRoof.target = 1; fx.help(did('c13') ? '' : '꽃은 내 자리에'); C.respawnPlayer(F().cp || { ...at('1-3 교실', 1, 4.6, 4, 0), yaw: Math.PI / 2 });
    card(F().act + '막', ACT_NAME[F().act]); if (F().chase) setTimeout(() => chase(F().chase), 1200); if (F().act === 8 && did('names')) startFinal(true);
    if (did('notes') && !did('star2')) pend = () => { F().chase = 'lib'; star(2, visions.v2, () => chase('lib')); }; if (did('darkOut') && !did('star5')) pend = () => { F().chase = 'dark'; star(5, visions.v5, () => chase('dark')); }; return;
  }
  clearSave(); F().ver = 2; F().rev = 3; F().seed = newSeed(); setCodes(); G.state = 'play'; apply();
  const T = [[900, '토요일 저녁. 월요일 발표 파일이 든 USB를 교실에 두고 왔다.', 4.5], [6000, '정문은 잠겼고. 토론학습실 창문은 늘 열려 있지.', 4], [11000, '얼른 1-3 교실만 들렀다 가자.', 3.5]];
  for (const [t, s, d] of T) setTimeout(() => F().act === 0 && !did('e_in') && C.sub(s, d), t);
}
// 진행 상황 → 문 잠금 / 끊긴 자리 (몇 번을 불러도 같은 결과)
export function apply() {
  const f = F(), a = f.act;
  for (const d of doors) {
    if (['front', 'back', 'side', 'elev', 'cafe'].includes(d.base)) continue;
    if (d.kind === 'window') { const lk = a > 0 ? !did('star5') : did('e_win'); d.locked = lk ? 'win' : null; if (lk) d.target = 0; else if (a > 0) d.target = 1; continue; }
    let lk = null;
    if (a === 0) lk = did('e_usb') ? 'x' : /^(토론학습실|1-3|미술실|사이언스 카페)$/.test(d.name) ? null : 'x';
    else for (const r of RULES) if (r.room === d.name && (r.f ?? d.f) === d.f && (r.n === undefined || doorOf(d.name, d.f, r.n) === d) && r.when(API)) { lk = r.id; break; }
    if (lk && !d.locked) d.target = 0; d.locked = lk; if (lk) { d.target = 0; if (d.open > 0.5) d.open = 0.5; }
  }
  const V = (id, on) => fx.setVoid(id, on, a > 0);
  V('cu1', !did('star1')); V('eu1', !did('star1')); V('b2', !did('star2')); V('ld2', !did('star3')); V('ld1', !did('star4')); V('lu1', a === 0);
  V('b1', a > 0 && !did('star6')); V('cd1', !did('star6')); V('ed1', !did('star6')); V('cu2', !did('star7'));
  if (props.darkLight) props.darkLight.intensity = did('power') && red.on ? 1.6 : 0;
  refresh();
}
function refresh() { for (const s of spotList) { const on = s.when(API); s.o.active = on; if (s.mesh) fx.show(s.mesh, on || !!(s.keep && s.keep(API))); if (s.glint) fx.show(s.glint, on); } }

/* ======================= 진행 도우미 ======================= */
export function fin(id, o = {}) { F().done[id] = 1; apply(); if (!o.nocp && !F().chase && P.pos.y > -1) setCP(); save(); }
export function give(id, txt) { F().items[id] = 1; C.snd.pickup(); C.sub(txt || `${ITEMS[id]}을(를) 얻었다.`, 3); refresh(); save(); }
// 그림자는 같은 퀴즈를 세 번 틀렸을 때만 온다. 두 번째에 미리 알려 준다
function wrong(key = '') {
  const f = F(); f.miss ??= {}; f.wrong++; const n = f.miss[key] = (f.miss[key] || 0) + 1; G.shake = 0.25; fx.st.calm = Math.max(fx.st.calm, 8);
  const b = { x: P.pos.x - P.lookDir.x, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z };
  if (n >= 3) { f.miss[key] = 0; if (!fx.st.lockIn && f.act > 0) { closePuzzle(true); fx.summon(); } else { C.snd.jolt(.9); C.lightsFlicker(1.4); } }
  else if (n === 2) { for (let i = 0; i < 3; i++) setTimeout(() => C.snd.monsterStep({ x: b.x - P.lookDir.x * (7 - i * 1.4), y: P.pos.y, z: b.z - P.lookDir.z * (7 - i * 1.4) }, .9), i * 620); if (!fx.st.lockIn) C.sub('복도에서 누가 멈춰 섰다. 한 번 더 틀리면 들어올 것 같다.', 4); }
  else { C.snd.whisper(b); C.lightsFlicker(.8); }
}
// 별 조각 획득 → 환영 → 다음 막
function star(n, v, after) {
  C.snd.chime(0.25); G.white = 0.8; fin('star' + n, { nocp: true });
  const next = () => { F().act = n + 1; apply(); if (!F().chase) setCP(); save(); card((n + 1) + '막', ACT_NAME[n + 1]); after && after(); };
  C.sub(`별 조각을 얻었다. (${n} / 7)`, 2.5); fx.st.mute = true; setTimeout(() => { fx.st.mute = false; vision(v, next); }, 1500);
}
export function talk(t, who, text, d = 3) { return [t, () => C.sub(who ? `${who}: "${text}"` : text, d)]; }
// 환영: {cam, ev, dur, up}
export function vision(v, end) {
  if (G.state === 'puzzle') closePuzzle(true); const o = v(); G.white = 1; C.snd.howl(2); fx.haramGo(false); fx.visionLight(true, o.tint);
  fx.runCut({ dur: o.dur, cam: o.cam, ev: o.ev, up: o.up, end: () => { fx.hideAll(); o.clean && o.clean(); fx.visionLight(false); G.white = 1; C.lightsFlicker(0.6); end && end(); } });
}

/* ---------- 방에 갇히기 ---------- */
let li = null;
function lockIn(id, o) { F().done['li_' + id] = 1; fx.st.lockIn = id; li = { id, t: 0, k: 0, ...o }; apply(); setCP(); save(); G.shake = 0.5; G.jolt = .7; for (const d of doors) if (d.locked === o.rule) C.snd.slam(fx.dc(d)); C.sub(o.text || '밖에서 누가 문을 잠갔다!', 3.5); }
function unlockIn(id) { fx.st.lockIn = null; li = null; fin(id + 'Out'); C.snd.clunk(); for (const d of doors) if (!d.locked && d.f === floorOfY(P.pos.y + 0.2) && Math.hypot((d.x0 + d.x1) / 2 - P.pos.x, (d.z0 + d.z1) / 2 - P.pos.z) < 9 && /보건실|지구과학교과교실|암실|지구과학실험실/.test(d.name)) d.target = 1; }
const LI = {      // 다시 불러왔을 때도 이어지는 갇힘 정보
  nurse: { rule: 'nurseIn', room: '보건실', f: 1 }, knock: { rule: 'knockIn', room: '지구과학교과교실', f: 2 }, dark: { rule: 'darkIn', room: '암실', f: 0 }, quake: { rule: 'quakeIn', room: '지구과학실험실', f: 2 },
};
function lockUpdate(dt) {
  if (!li) { for (const k in LI) if (did('li_' + k) && !did(k + 'Out')) { li = { id: k, t: 5, k: 0, ...LI[k] }; fx.st.lockIn = k; } if (!li) return; }
  li.t += dt; const d = doorOf(LI[li.id].room, LI[li.id].f), p = fx.dc(d), T = li.t;
  if (li.id === 'dark') return hideUpdate(dt, d, p);
  if (li.id === 'quake') { if (T > (li.next ?? 3)) { li.next = T + 6 + R() * 6; G.shake = 0.5 + R() * .5; C.snd.thud({ x: P.pos.x, y: P.pos.y - 2, z: P.pos.z }, 1.8); C.lightsFlicker(1.2); if (li.k++ % 3 === 1) fx.toss('jar', V3(P.pos.x + 2, P.pos.y + 1.8, P.pos.z + 1), V3(-1, .6, 0)); } return; }
  if (li.id === 'knock') { if (T > (li.next ?? 3)) { li.next = T + 8 + R() * 5; const n = [2, 1, 3][li.k++ % 3]; for (let q = 0; q < n; q++) setTimeout(() => { C.snd.knock(p, 1); d.mesh && fx.rattle(d.mesh, .15, .04); }, q * 380); if (li.k === 1) C.sub('똑똑. 대답을 기다리는 것 같다.', 3.5); } return; }
  if (T > (li.next ?? 4)) {
    li.next = T + 7 + R() * 6; const k = li.k++ % 6;
    if (k === 0) { for (let i = 0; i < 4; i++) setTimeout(() => C.snd.rattle(), i * 300); d.mesh && fx.rattle(d.mesh, 1.3, 0.05); }
    if (k === 1) { C.snd.voice(2, 0.6, 0.25, 1.5); C.sub('"나갈 거야?"', 3); }
    if (k === 2) { C.lightsFlicker(2.5); const r = d.room, x = r.x0 + 1 + R() * (r.x1 - r.x0 - 2), z = r.z0 + 1 + R() * (r.z1 - r.z0 - 2); fx.haram(V3(x, r.f * FH + 0.1, z), { life: 5, near: 1.2 }); }
    if (k === 3) { C.snd.slam(p); G.shake = 0.4; setTimeout(() => C.snd.slam(p), 700); setTimeout(() => { C.snd.slam(p); G.shake = 0.6; }, 1300); d.mesh && fx.rattle(d.mesh, 1.6, 0.07); }
    if (k === 4) for (let i = 0; i < 4; i++) fx.toss(R() < 0.5 ? 'jar' : 'book', V3(P.pos.x + (R() - .5) * 3, P.pos.y + 2, P.pos.z + (R() - .5) * 3), V3((R() - .5) * 3, 1, (R() - .5) * 3), { delay: i * 0.3 });
    if (k === 5) { const b = { x: P.pos.x - P.lookDir.x, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z }; C.snd.breath(b, 1.4); setTimeout(() => C.snd.whisper(b), 700); }
  }
}

// 암실: 발소리가 오면 빨간 등과 손전등을 끄고 가만히. 세 번 넘기면 간다
function hideUpdate(dt, d, p) {
  const h = li.h ??= { n: 0, ph: 'wait', t: 7, st: 0 }; h.t -= dt; h.st -= dt; const mv = Math.hypot(P.vel.x, P.vel.z) > .25, seen = red.on || P.flash || mv;
  if (h.ph === 'come' || h.ph === 'here') { if (h.st <= 0) { h.st = h.ph === 'come' ? .62 : 1.9; if (h.ph === 'come') { h.k = (h.k || 0) + 1; C.snd.monsterStep ? C.snd.monsterStep(p, Math.min(1.6, .4 + h.k * .2)) : C.snd.thud(p, .5); } else C.snd.breath(p, 1.5); } }
  if (h.t > 0 && h.ph !== 'here') return;
  if (h.ph === 'wait') { h.ph = 'come'; h.t = h.n ? 3.6 : 5.5; h.k = 0; C.sub(h.n ? '또 온다.' : '발소리가 온다. 빨간 등이랑 손전등을 꺼야 한다. 그리고 가만히.', h.n ? 2.4 : 5); return; }
  if (h.ph === 'come') { h.ph = 'here'; h.t = 4.2 + h.n * 1.1; h.bad = 0; C.snd.creak(p); d.mesh && fx.rattle(d.mesh, .5, .02); return; }
  if (h.ph === 'here') {
    if (seen) h.bad += dt; G.fear = Math.max(G.fear, .7);
    if (h.bad > .35) { C.snd.jolt(1.3); C.snd.slam(p); G.shake = 1; G.white = .3; d.mesh && fx.rattle(d.mesh, 1.2, .09); fx.haram(V3(P.pos.x - P.lookDir.x * 1.3, P.pos.y, P.pos.z - P.lookDir.z * 1.3), { life: 2.5, near: .2, vanish: .8, reach: true }); C.sub(red.on ? '빨간 등이 문틈으로 샜다.' : P.flash ? '손전등 불빛을 들켰다.' : '발소리를 들켰다.', 3.5); h.ph = 'wait'; h.t = 7; h.n = Math.max(0, h.n - 1); return; }
    if (h.t <= 0) { h.n++; h.ph = 'wait'; h.t = 5; C.sub(['', '지나갔다. 아직 안 간 것 같다.', '문 앞에 한참 서 있다 갔다. 한 번 더 올 것 같다.', ''][h.n], 3); if (h.n >= 3) { unlockIn('dark'); setTimeout(() => { F().chase = 'dark'; star(5, visions.v5, () => chase('dark')); }, 400); } }
  }
}

/* ---------- 추격 ---------- */
const CH = {
  lib: { p: () => P.pos.x > 72 ? at('한결 책도랑', 2, 0.7, 11.8, 0) : V3(Math.min(71, P.pos.x + 22), FH * 2, 61.5), floors: [2], head: 5, mul: 0.88, safe: () => P.pos.z < 51.8, sub: '뭐야 저거! 카페 다리로 뛰어!', done: '다리를 못 건넌다. 살았다.' },
  dark: { p: () => V3(73, 0, 34.5), floors: [0, 1], head: 1.5, mul: 1.05, safe: () => P.pos.y > 2.5 && P.pos.z < 7.4, sub: '온다! 들어왔던 토론학습실 창문으로!', done: '창문은 못 넘는 것 같다.' },
  hall: { p: () => at('영상강의실', 0, 10, 2, 0), floors: null, head: 5, mul: 0.9, safe: () => P.pos.y > 9, sub: '화면에서 나왔어! 가운데 계단으로 옥상까지!', done: '옥상 문을 닫았다. 안 따라온다.' },
};
// 이야기에서 정해진 추격은 겁만 준다. 닿으면 얼굴을 들여다보고 사라진다 (안 잡힘)
function chase(id) { const c = CH[id]; F().chase = id; save(); fx.haramGo(false); fx.hunt(c.p(), { time: 9999, head: c.head, floors: c.floors, mul: c.mul, tame: true }); C.sub(c.sub, 5); }
export function touched() {
  const id = F().chase, last = id === 'hall'; fx.calmShadow(); C.snd.jolt(1.1); C.lightsFlicker(1.6); G.white = .5; G.shake = .5; F().chase = null; setCP(); save(); fx.st.calm = 25;
  C.sub(last ? '"하람아. 너 맞잖아. 왜 모르는 척해."' : '"하람이야?"', 3); setTimeout(() => C.sub(last ? '그림자가 옥상 쪽으로 올라갔다.' : '내 얼굴을 들여다보더니 그냥 사라졌다.', 3.5), 3100);
}
const CALL = ['"하람아."', '"하람이 너지."', '"왜 대답을 안 해."', '"또 못 들은 척해?"'];
export function spotted() { if (!fx.st.shadow.tame) { C.snd.voice(1.3, .62, .3, 1, '하람아'); C.sub(CALL[R() * CALL.length | 0], 2.4); } }
function chaseUpdate() {
  const id = F().chase; if (!id) return; const c = CH[id];
  if (c.safe()) { F().chase = null; fx.calmShadow(); C.snd.slam(P.pos); C.sub(c.done, 4); setCP(); save(); fx.st.calm = 25; }
}

/* ======================= 칠판 장면 (반드시 보게) ======================= */
export function boardScene() {
  const Fm = frameOf('1-3 교실', 1), { snd } = C, eye = C.camera.position.clone(), look0 = eye.clone().addScaledVector(P.lookDir, 3), bd = Fm.pt(0.05, fx.BOARD_S, 1.5), near = Fm.pt(2.0, 2.45, 1.54), foot = Fm.pt(0.6, fx.BOARD_S, 0.4);
  const e = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  fin('e_usb', { nocp: true }); F().items.usb = 1; fx.clearChalk(); snd.pickup();
  const W0 = 3.4; let W1 = 99, tip = null, look = bd.clone(), began = false;
  fx.runCut({
    dur: 60, noSkip: true, flash: 26,
    cam: (t) => { const p = eye.clone().lerp(near, e(t, 4.6, 11)); p.y += Math.sin(t * 1.5) * 0.012; look.lerp(tip ? bd.clone().lerp(tip, .4) : bd, .06); return [p, look0.clone().lerp(look, e(t, 1.5, 3))]; },
    ev: [[0.9, () => snd.click()], [1.05, () => snd.click()], [1.3, () => snd.click()]],
    up: (t, dt) => {
      const c = fx.st.cut;
      if (t > W0 && !began) { began = true; fx.helpStart(1.45); }
      if (began && W1 === 99) { tip = fx.helpUpdate(dt); if (!tip && t > W0 + 1) { W1 = t; tip = null; fx.chalkDrop.start(); } }
      fx.chalkDrop.update(dt); const u = t - W1; if (u < 0) return;
      // 조용해졌다가 손전등이 죽고, 켜지면 칠판 앞에 등이 보인다
      if (u > 1.9 && u < 2.5) c.flash = R() < .5 ? 3 : 24; else if (u >= 2.5 && u < 4.1) c.flash = 0.001; else if (u >= 4.1 && u < 6.9) c.flash = R() < .06 ? 8 : 24; else if (u >= 6.9) c.flash = 0.001;
      if (u >= 2.6 && !c.b1) { c.b1 = 1; fx.place('haram', Fm.pt(0.62, fx.BOARD_S + 0.12, 0), Fm.th - Math.PI / 2, 'write'); snd.breath(bd, 1.6); }
      if (u >= 5.7) { const H = fx.ppl.haram; if (!c.b2) { c.b2 = 1; snd.creak(bd); } H.head.rotation.y = Math.min(1.25, (u - 5.7) * 1.5); H.armR.rotation.x = -1.9 + Math.min(1.8, (u - 5.7) * 2); }
      if (u >= 6.85 && !c.b3) { c.b3 = 1; snd.jolt(1); }
      if (u > 7.9) c.t = 60;
    },
    end: () => { fx.hideAll(); fx.hideStick(); vision(firstVision, () => {
      F().act = 1; fx.setOther(true); fx.help('꽃은 내 자리에'); P.pos.copy(Fm.pt(4.6, 3.98, 0)); P.yaw = Math.PI / 2; P.pitch = 0; P.flash = true; P.battery = 100; apply(); setCP(); save();
      setTimeout(() => card('2장', '별이 지는 학교'), 900); setTimeout(() => C.sub('의자가 왜 천장에 있어.', 3), 5200);
    }); },
  });
}
// 살아 있던 때의 하람. 칠판에 동아리 모집을 쓰다가 나와 눈이 마주친다
function firstVision() {
  const Fm = frameOf('1-3 교실', 1), h = Fm.pt(0.62, fx.BOARD_S + .35, 0), P1 = fx.place('haram', h, Fm.th - Math.PI / 2, 'write');
  fx.boardText([['별벗 신입 모집', 22, 16, 25, { seed: 8 }], ['토요일 밤 천문대', 30, 58, 19, { seed: 12, w: 2 }], ['2-3 강하람', 34, 92, 18, { seed: 5, w: 2 }], ['2-1 서윤재', 34, 118, 18, { seed: 15, w: 2 }]]);
  return {
    dur: 15.5, tint: 0xfff2dc, cam: (t) => [Fm.pt(3.3 - t * 0.04, 3.15, 1.5), Fm.pt(0.6, 2.2, 1.42)],
    ev: [talk(0.8, '', '낮이다. 모르는 선배가 칠판에 뭘 쓰고 있다.', 3), talk(4.2, '', '(또 이러네. 중학교 때 이후로는 없었는데.)', 3), [7.4, () => { fx.pose(P1, ''); }], talk(8.6, '선배', '어... 너, 나 보여?', 2.6), talk(11.6, '선배', '진짜 보이는구나. 그럼 나 좀 도와줘.', 3)],
    up: (t) => { if (t > 7.4) P1.g.rotation.y = Fm.th - Math.PI / 2 + Math.min(1, (t - 7.4) / .9) * 2.75; else P1.armR2.rotation.z = Math.sin(t * 9) * .12; },
  };
}

/* ======================= 마지막 전: 하람과 윤재 ======================= */
// 관측 데크(x 76~83.5, z 57~59.5)에서 둘이 맞붙는다. a, b는 데크 위의 자리 (난간을 따라 x 방향)
function fight(end) {
  const { snd } = C, H = fx.ppl.haram, Y = fx.ppl.yunjae, b = EDGE.y, z = 57.85, sm = (t, a, c) => { const k = Math.max(0, Math.min(1, (t - a) / (c - a))); return k * k * (3 - 2 * k); }, mix = (a, c, k) => a + (c - a) * k;
  const e0 = V3(82.7, b + 1.55, 58.2), hp = V3(82, b, z), yp = V3(76.6, b, z); let hx = 0, kick = 0, steps = 0;
  P.flash = true; fx.st.mute = true; fx.calmShadow(); const d = doorOf('천문대', 3, 1); fx.shade(Y, 1); fx.pose(Y, ''); fx.pose(H, '');
  const hit = (v = 1, at) => { snd.thud(at || V3(79.5, b + 1, z), 1.2 * v); G.shake = .35 * v; kick = .16 * v; };
  const say = (t, who, tx, dur, pt) => [t, () => { C.sub(who + ': "' + tx + '"', dur); snd.voice(dur - .3, pt, .24, 1, tx); }];
  fx.runCut({
    dur: 34, noSkip: false, flash: 13,
    // 앞은 내 눈, 뒤는 난간 끝과 바깥에서
    cam: (t) => {
      const q = kick * (R() - .5), mid = hp.clone().add(yp).multiplyScalar(.5);
      if (t < 7.2) return [e0.clone().add(V3(sm(t, 4.6, 6) * .5, Math.sin(t * 1.7) * .012 - sm(t, 5, 6.2) * .12, q)), V3(76.6, b + 1.35 + q, 58).lerp(V3(80, b + 1.42 + q, z), sm(t, 4.6, 6.2))];
      const side = (dx, h, ay = 1.08, zz = 59.35) => [V3(mid.x + dx, b + h + q, zz), V3(mid.x, b + ay + q, z)];
      if (t < 10.5) return side(1.5 - (t - 7.2) * .12, 1.5); if (t < 13.5) return side(-1.5 + (t - 10.5) * .1, 1.3); if (t < 15.4) return side(-.7, 1.45, 1.0, 59.4);
      if (t < 18.2) return side(1.2 - (t - 15.4) * .1, 1.35); if (t < 20.0) return side(-1.15, 1.5, 1.2); if (t < 22.2) return side(.9, .8, .8);
      return side(.35 - (t - 22.2) * .06, 1.2, .92, 59.4);
    },
    ev: [[0.05, () => { d.locked = null; d.target = 1; snd.slam(fx.dc(d)); C.lightsFlicker(.7); fx.place('yunjae', yp, Math.PI / 2, 'down'); }],
      [0.3, () => C.sub('문이 열렸다. 난간 끝에 그림자가 서 있다.', 2.4)], say(2.9, '그림자', '하람아. 찾았다.', 2.2, .62),
      [4.7, () => { fx.pose(Y, 'push'); snd.breath(yp, 1.6); }], [6.0, () => { fx.place('haram', hp, -Math.PI / 2, 'push'); snd.jolt(1.1); hit(1.2); G.white = .35; }],
      say(7.4, '하람', '걔 나 아니야. 나 여기 있어, 윤재야.', 3, .78), say(10.6, '윤재', '왜 말 안 했어! 두 달이나 있었잖아!', 3.1, .7), [13.6, () => { hit(1.3, hp); }], [14.3, () => { snd.rattle(); hit(.8, hp); }],
      say(15.6, '하람', '너는! 나 밀어 놓고 거기 없었다며!', 3, .8), [17.0, () => { hit(1.4); fx.toss('jar', V3(79, b + .4, 58.9), V3(.6, 1.4, .1)); }], [18.9, () => { snd.jolt(.6); hit(1.2, hp); }], [20.7, () => { hit(1.5, yp); snd.rattle(); }],
      [22.3, () => { snd.breath(yp, 1.4); }], say(23.0, '하람', '화내도 되는데, 왜 너까지 그랬어.', 3.2, .78), say(26.8, '윤재', '미안하다고 하려고. 너 찾으려고.', 3.2, .7),
      [30.4, () => { C.sub('돔 시계가 11시 40분에서 멈췄다.', 2.8); snd.howl(3); for (let i = 0; i < 4; i++) setTimeout(() => snd.click(), i * 500); }], [33.3, () => { G.white = 1; }]],
    up: (t, dt) => {
      kick = Math.max(0, kick - dt * .45); if (fx.st.cut) fx.st.cut.flash = t < 7.2 ? 13 : t < 22.2 ? 4.5 : 3; if (R() < .05 && t < 21) G.white = Math.max(G.white, .06);
      const w = Math.sin(t * 17), w2 = Math.sin(t * 5.3), walk = (Q, k, sp = 13) => { Q.legL.rotation.x = Math.sin(t * sp) * k; Q.legR.rotation.x = -Math.sin(t * sp) * k; };
      const grab = (Q, lean, k) => { Q.armL.rotation.set(-1.45 + w * .06 * k, 0, .16); Q.armR.rotation.set(-1.3 - w * .07 * k, 0, -.16); Q.armL2.rotation.x = -.5 + w2 * .12; Q.armR2.rotation.x = -.35 - w2 * .14; Q.body.rotation.x = lean; };
      let sw = 0;
      if (t < 4.7) { Y.head.rotation.x = .5 * (1 - sm(t, 2.6, 3.2)); Y.head.rotation.z = Math.sin(t * 27) * .05; }
      else if (t < 6) { yp.x = mix(76.6, 81.35, sm(t, 4.7, 6)); walk(Y, .7, 16); }                                   // 나에게 달려든다
      else if (t < 13.6) { sw = Math.sin(t * 2.1) * .3 + Math.sin(t * 5) * .05; hp.x = 82 + sw * sm(t, 6, 7.5) - sm(t, 7, 9.5) * 1.9; yp.x = hp.x - .62; grab(H, .28 + sw * .3, 1); grab(Y, .28 - sw * .3, 1); walk(H, .16, 9); walk(Y, .2, 10); H.head.rotation.x = -.15; }
      else if (t < 15.4) { const k = sm(t, 13.6, 14.2); hp.x = mix(80.1, 82.1, k); fx.pose(Y, 'push'); H.armL.rotation.set(-.5, 0, -.9 * k); H.armR.rotation.set(-.5, 0, .9 * k); H.body.rotation.x = -.42 * k + sm(t, 14.6, 15.3) * .6; H.legL.rotation.x = -.5 * k; H.legR.rotation.x = .25 * k; }      // 밀려서 난간에 부딪힌다
      else if (t < 17) { const k = sm(t, 15.9, 17); hp.x = mix(82.1, yp.x + .55, k); H.body.rotation.x = .2 + k * .35; walk(H, .7, 17); H.armL.rotation.x = H.armR.rotation.x = -1.2 * k; if (t > 16.4) grab(Y, 0, .4); }
      else if (t < 18.3) { const k = sm(t, 17, 18); yp.x = mix(79.5, 78.4, k); hp.x = yp.x + .58; grab(H, .4, 1); grab(Y, -.22, 1); walk(Y, .4, 14); walk(H, .4, 14); }                                    // 몸으로 들이받는다
      else if (t < 19.9) { const u = t - 18.3; grab(H, .15, .5); Y.armR.rotation.set(u < .5 ? -.4 + u * 1.6 : mix(.4, -1.75, sm(u, .5, .66)), 0, u < .5 ? .7 : .1); Y.armR2.rotation.x = u < .5 ? -1.7 : -.25; Y.body.rotation.y = u < .5 ? -.45 : mix(-.45, .5, sm(u, .5, .68)); H.head.rotation.y = -.9 * sm(u, .62, .74) * (1 - sm(u, 1.1, 1.6)); H.body.rotation.x = .15 - .4 * sm(u, .62, .8) * (1 - sm(u, 1.1, 1.6)); hp.x = yp.x + .62 + .3 * sm(u, .62, .85) * (1 - sm(u, 1.1, 1.6)); }     // 휘두른 주먹에 맞고 버틴다
      else if (t < 21.2) { const k = sm(t, 20.1, 20.8); grab(H, .5 * (1 - k) + .1, 1); yp.x = mix(78.4, 77.7, k); hp.x = yp.x + .62 + k * .35; Y.body.rotation.set(-.35 * k, 0, 0); Y.legL.rotation.x = -1.35 * k; Y.legR.rotation.x = -1.5 * k; Y.armL.rotation.set(.6 * k, 0, -.3); Y.armR.rotation.set(.6 * k, 0, .3); yp.y = b - .74 * k; }     // 윤재가 주저앉는다
      else { const k = sm(t, 22.2, 25); fx.shade(Y, 1 - k); Y.head.rotation.x = .5 - sm(t, 26.2, 27) * .7; Y.body.rotation.x = .1; Y.armL.rotation.set(-.35, 0, -.05); Y.armR.rotation.set(-.35, 0, .05); fx.pose(H, 'down'); H.body.rotation.x = .06 + Math.sin(t * 3.2) * .02; H.armR.rotation.x = -1.05 * sm(t, 29.4, 30.6); H.armR2.rotation.x = -.15; }
      H.g.position.set(hp.x, b, z); Y.g.position.set(yp.x, yp.y, z);
    },
    end: () => { fx.hideAll(); fx.shade(Y, 0); H.g.rotation.x = Y.g.rotation.x = 0; fx.pose(H, ''); fx.pose(Y, ''); fx.st.mute = false; end(); },
  });
  fx.hideAll();
}
/* ======================= 마지막: 천문대 앞 난간 ======================= */
let fl = null;
function startFinal(resume) {
  fl = { t: -2.5, n: F().loops || 0, hold: 0 }; const d = doorOf('천문대', 3, 1); d.locked = null; d.target = 1; fx.st.mute = true; fx.calmShadow();
  if (resume) return; fin('names'); C.snd.slam(fx.dc(d)); C.sub('둘 다 사라졌다. 난간 쪽에서 그날 밤 목소리가 다시 들린다.', 4); 
}
function finalUpdate(dt) {
  if (!fl || G.state !== 'play') return; const H = fx.ppl.haram, Y = fx.ppl.yunjae, d = Math.hypot(P.pos.x - EDGE.x, P.pos.z - EDGE.z), f = F();
  if (P.pos.y < 9 || d > 11) { return; }
  const slow = fl.hold > 0 ? 0.12 : 1; fl.t += dt * slow; const t = fl.t, hp = V3(EDGE.x, EDGE.y, EDGE.z), yp = V3(EDGE.x, EDGE.y, EDGE.z + 1.5);
  const say = (k, a, who, s) => { if (t > a && !fl['s' + k]) { fl['s' + k] = 1; C.sub(who ? `${who}: "${s}"` : s, 2.6); } };
  if (t < 0) { H.g.visible = Y.g.visible = false; return; }
  fx.visionLightOn || (fx.st.finalLight || (fx.st.finalLight = true, C.setFog(0x101626, 0.05), C.ambient.intensity = 0.7, C.ambient.color.set(0x9ab0e0)));
  if (t < 9.2) { fx.place('haram', hp, 0, t < 6 ? 'down' : ''); fx.place('yunjae', yp.clone().lerp(hp.clone().add(V3(0, 0, 0.75)), Math.max(0, Math.min(1, (t - 7.6) / 1.4))), Math.PI, t > 8.6 ? 'push' : t > 5.6 ? 'point' : ''); }
  if (fl.n === 0) { say(1, 0.3, '하람', '네 이름 일부러 안 고쳤어. 미안해.'); say(2, 3.2, '윤재', '그거 하나는 내 거였는데.'); say(3, 6.2, '하람', '월요일에 선생님한테 다 말할게.'); }
  else { say(1, 0.3, '하람', '네 이름 일부러 안 고쳤어. 미안해.'); say(2, 3.6, '', '(아까랑 똑같다.)'); say(3, 6.4, '', '(떨어질 때 손을 잡아야 해.)'); }
  say(4, 8.4, '윤재', '이제 와서?');
  if (t >= 9.2) {
    const k = Math.min(1, (t - 9.2) / 2.6); if (!fl.push) { fl.push = 1; C.snd.jolt(1); G.shake = 0.5; }
    fx.place('yunjae', V3(EDGE.x, EDGE.y, EDGE.z + 0.75), Math.PI, 'push'); const q = fx.place('haram', V3(EDGE.x, EDGE.y - k * k * 1.5, EDGE.z - 0.25 - k * 0.9), 0, 'reach'); q.g.rotation.x = -k * 0.9; q.armL.rotation.x = -2.0;
    const near = d < 2.3; fl.can = near;
    if (near && C.keys.KeyE) { if (!fl.hold) { C.snd.heart && C.snd.heart(1); } fl.hold += dt; G.unlock = fl.hold; G.unlockMax = 2.4; G.shake = Math.max(G.shake, 0.12); if (fl.hold >= 2.4) return caughtHand(); }
    else { fl.hold = 0; G.unlock = 0; }
    if (k >= 1) {      // 놓쳤다 → 되감기
      fl.n++; f.loops = fl.n; save(); G.unlock = 0; fl.can = false; G.white = 1; C.snd.distantScream(hp); C.snd.thud(hp, 1.6); H.g.visible = false; Y.g.visible = false;
      if (fl.n >= 6) return ending('A'); C.sub(['', '다시 처음으로 돌아왔다.', '늦었다. 난간 바로 앞에 붙어 있어야 해.', '하늘에 별이 줄었다.', '별이 두 개 남았다.', '별이 하나 남았다. 이번이 마지막이다.'][fl.n], 4); fl = { t: -3.5, n: fl.n, hold: 0 };
    }
  }
}
function caughtHand() { G.unlock = 0; fl = null; const both = F().name === 2; ending(both ? 'C' : 'B'); }
function ending(k) {
  F().ended = k; clearSave(); markDone(2); fx.st.mute = true; const H = fx.ppl.haram, Y = fx.ppl.yunjae, e = V3(EDGE.x, EDGE.y, EDGE.z), Fm = frameOf('1-3 교실', 1), { snd } = C;
  const last = (title, lines) => { G.black = 1; G.state = 'end'; const m = G.playT / 60 | 0; $('hud').style.display = 'none'; $('end').querySelector('h2').textContent = title; $('endTime').innerHTML = lines.join('<br>') + `<br><br>걸린 시간 ${m}분 · 하람의 일기 ${F().diary.length} / 6 · 잡힌 횟수 ${F().deaths}<br><span class="last">클릭하면 처음 화면으로</span><br><span style="font-size:11px;color:#6a6454">혼자 버티기 힘들 때: 자살예방 상담전화 109 (24시간)</span>`; $('end').style.display = 'flex'; if (document.exitPointerLock) document.exitPointerLock(); };
  const room = (dawn, ev, dur, end) => { fx.hideAll(); fx.setOther(false); if (dawn) { C.setFog(0x6a5a50, 0.02); C.ambient.color.set(0xffd0a0); C.ambient.intensity = 1.5; C.hemi.color.set(0xffe0c0); C.hemi.intensity = 0.8; } fx.runCut({ dur, noSkip: true, flash: dawn ? 0.001 : 20, cam: (t) => [Fm.pt(4.6 - t * 0.12, 3.5 - t * .04, 1.5), Fm.pt(0.1, 2.3, 1.45)], ev, up: (t, dt) => fx.helpUpdate(dt), end: () => { fx.hideStick(); end(); } }); };
  if (k === 'A') return room(false, [[0.2, () => { fx.clearChalk(); C.sub('1-3 교실이다. 문이 없다.', 3.5); }], [4.2, () => C.sub('누가 오면 알려 줘야 하는데.', 3.5)], [6.5, () => fx.helpStart(1.15)]], 17, () => last('되감기는 밤', ['다음 토요일 저녁,', '누군가 토론학습실 창문을 넘어온다.', '', '엔딩 1 / 3']));
  const both = k === 'C', fall = V3(e.x, e.y - 0.35, e.z - 0.35), stand = V3(e.x - 0.9, e.y, e.z + 0.5);
  const ev = [[0.1, () => { G.white = 0.6; fx.place('haram', fall, 0, 'reach'); fx.place('yunjae', V3(e.x + 0.9, e.y, e.z + 1.6), Math.PI + 0.6, 'down'); snd.howl(3); }], talk(1.0, '', '잡았다!', 3), [4.4, () => { G.white = 0.8; fx.place('haram', stand, Math.PI - 1.2, ''); }]];
  if (both) ev.push(talk(5.2, '하람', '잡아 준 사람 네가 처음이야.', 3.4), talk(9.0, '하람', '윤재야, 먼저 본 건 너잖아. 일부러 안 고쳤어. 혼날까 봐 무서웠어. 미안해.', 5), [14.4, () => fx.place('yunjae', V3(e.x + 0.6, e.y, e.z + 1.2), Math.PI + 1.2, 'down')], talk(14.6, '윤재', '민 건 나야. 거짓말하고 도망친 것도 나고. 미안해, 하람아.', 4.6), talk(19.6, '', '보고서에 두 이름이 나란히 적혀 있다.', 3.4), [23.2, () => { fx.place('haram', stand, Math.PI, 'up'); fx.place('yunjae', V3(e.x + 0.3, e.y, e.z + 0.5), Math.PI, 'up'); }], talk(23.4, '하람', '이제 이름 둘 다 있네.', 3.4), [27.2, () => { G.white = 1; fx.hideAll(); snd.chime(0.3); }], talk(27.6, '', '별 두 개가 나란히, 천천히 졌다.', 3.2));
  else ev.push(talk(5.2, '하람', '고마워. 근데 이름이 하나네.', 3.6), talk(9.2, '하람', F().name === 1 ? '내 이름은 뺐구나. 그럴 만하지.' : '윤재가 먼저 봤는데. 나는 끝까지 말을 못 했네.', 4), talk(13.6, '', '하람은 더 말하지 않았다.', 4), [17.6, () => { G.white = 1; fx.hideAll(); }]);
  fx.runCut({
    dur: both ? 31.5 : 19, noSkip: true, flash: 0.001, cam: (t) => both && t > 23 ? [V3(e.x - 0.2, e.y + 1.5 + (t - 23) * 0.05, e.z + 2.75), V3(e.x - 0.2, e.y + 1.8 + Math.min(4, (t - 23) * 0.9), e.z - 4)] : t < 4.4 ? [V3(e.x + 0.2, e.y + 1.7, e.z + 0.9), V3(fall.x, fall.y + 1.4, fall.z)] : [V3(e.x + 2.3, e.y + 1.5, e.z + 0.15), V3(e.x - 0.2, e.y + 1.2, e.z + 0.95)], ev,
    end: () => both ? room(true, [[0.1, () => { fx.clearChalk(); snd.chime(0.35); C.sub('일요일 새벽. 1-3 교실이다. 손에 USB가 있다.', 4); }], [4.6, () => { fx.thanks(); snd.paper(); }], [5.4, () => 0]], 12, () => last('두 사람의 별', ['USB에 하람 선배의 메일과 천문대 사진, 윤재 선배의 공책이 들어 있었다.', '월요일 아침, 학교 말고 교육청에 냈다.', '교장은 물러났고 전학이라고 적힌 서류는 고쳐졌다.', '', '별은 두 사람 이름으로 다시 등록됐다.', '진엔딩']))
      : room(true, [[0.1, () => { fx.clearChalk(); C.sub('일요일 새벽. 1-3 교실이다. 끝난 걸까.', 4); }], [6, () => { fx.helpStart(.8); C.sub('사각, 사각.', 2.5); }]], 9.2, () => last('반쪽짜리 진실', ['1-3 교실에서는 아직도 밤마다 분필 소리가 난다.', '복도에서는 누가 하람이를 부르며 돌아다닌다.', '', '(하람의 일기를 4장 이상 찾으면 다른 이름을 적을 수 있다)', '엔딩 2 / 3'])),
  });
}

/* ======================= 메인 루프에서 부르는 것들 ======================= */
export function key(e) {
  if (isOpen() && G.state === 'puzzle') return pzKey(e);
  if (G.state === 'cut') { if (e.code === 'Space' || e.code === 'KeyE') fx.skipCut(); return true; }
  if (G.state === 'note' && jr && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD')) { jr = Math.max(1, Math.min(F().act, jr + (/Left|KeyA/.test(e.code) ? -1 : 1))); C.showNote(...journal(jr)); return true; }
  if (G.state === 'note' && e.code === 'KeyJ' && jr) { jr = 0; G.state = 'play'; $('note').style.display = 'none'; return true; }
  if (G.state !== 'play' || F().act < 1) return false;
  if (e.code === 'KeyJ') { jr = F().act; C.snd.paper(); C.showNote(...journal(jr)); return true; }
  if (e.code === 'KeyH') { hint(); return true; }
  return false;
}
let jr = 0;
function journal(a) { const L = F().clues.filter(c => c[0] === a).map(c => '· ' + c[1]); return [`수첩  ${a}막 ${ACT_NAME[a]}   (← → 넘기기)`, (a === F().act && reason() ? `<b>${cur().obj}</b>\n${reason()}\n\n` : '') + (L.length ? L.join('\n') : '아직 적은 게 없다.') + (F().diary.length ? `\n\n<b>하람의 일기 ${F().diary.length} / 6</b>` : '')]; }
export function clue(t) { const f = F(); if (!f.clues.some(c => c[1] === t)) { f.clues.push([Math.max(1, f.act), t]); save(); } }
const past = (s) => did(s.id) || has(s.id) || !!s.or?.some(k => did(k) || has(k));
export function cur() { return STEPS.find(s => s.act === F().act && !past(s)); }
// 왜 거기로 가는지 (안내도 목표 밑)
export function reason() { if (!C || F().chase || !F().act || fx.st.lockIn || fl) return ''; const s = cur(), w = s && s.why; return (typeof w === 'function' ? w() : w) || ''; }
// 정확한 자리를 직접 찾아야 하는 일: 후보만 보여 준다
export function area() { const s = !F().chase && cur(); return s && s.area ? s.area().map(id => spotList.find(q => q.id === id).o) : null; }
let hs = null, hn = 0;
function hint() { const s = cur(); if (!s) return; if (hs !== s.id) { hs = s.id; hn = 0; } let t = s.hint[Math.min(hn, s.hint.length - 1)]; if (typeof t === 'function') t = t(); C.sub(`(힌트 ${Math.min(hn + 1, s.hint.length)}/${s.hint.length}) ${t}`, 7); hn++; }
export function prompt(o) {
  if (o.kind === 'sp') return '[E] ' + (typeof o.label === 'function' ? o.label() : o.label);
  if (o.kind === 'void') return F().act ? '[E] 밤하늘' : '[E] 계단';
  if (o.kind === 'roofSwitch') return props.slideRoof.target ? '[E] 지붕 닫기' : '[E] 지붕 열기';
  if (o.kind === 'look') return `[E] ${o.label} 보기`;
  if (o.kind === 'telescope') return `[E] ${o.label} 들여다보기`;
  return null;
}
export function interact(o) {
  if (fl && fl.can) return true;
  if (o.kind === 'sp') { o.data.fn(API, o); return true; }
  if (o.kind === 'look') { const d = o.data; if (d.snd) C.snd[d.snd](o.pos); C.sub(fx.st.other && d.t[1] ? d.t[1] : d.t[0], 3.6); return true; }
  if (o.kind === 'void') { C.sub(F().act ? ['복도가 여기서 끊겼다.', '아직 못 지나간다.'][R() * 2 | 0] : '지금 저길 왜 가. 1-3 교실만 얼른 들렀다 가자.', 3); return true; }
  if (o.kind === 'door') {
    const d = o.data.door, L = d.locked && RULES.find(r => r.id === d.locked);
    if (d.locked === 'win') { C.snd.rattle(); C.sub(F().act ? '안 열린다. 밖에 땅이 없다.' : '열리지 않는다. 걸쇠도 안 걸렸는데.', 3); return true; }
    if (d.base && F().act) { C.snd.rattle(); C.sub('안 열린다. 밖이 온통 하늘이다.', 3); return true; }
    if (!L) return false;
    if (L.item && has(L.item)) { C.snd.clunk(); C.sub(`${ITEMS[L.item]}로 열었다.`, 2.5); fin(L.done); d.target = 1; C.snd.door(o.pos, true); return true; }
    if (L.code) { C.openKeypad(L.id); return true; }
    C.snd.rattle(); C.sub(L.msg || `${d.name}. 잠겨 있다.`, L.msg && L.msg.length > 30 ? 5 : 3); if (L.see && !did(L.see)) { fin(L.see, { nocp: true }); clue(`${d.name} 문: ${L.msg}`); } return true;
  }
  if (o.kind === 'piano') { spotFn('piano'); return true; }
  if (o.kind === 'breaker') { spotFn('breaker'); return true; }
  if (o.kind === 'roofSwitch') { const r = props.slideRoof; r.target = r.target ? 0 : 1; C.snd.clunk(); if (r.target && F().act >= 8 && !did('roofOpen')) fin('roofOpen'); C.sub(r.target ? '지붕이 열린다.' : '지붕이 천천히 닫힌다.', 2.5); return true; }
  if (o.kind === 'telescope') { spotFn('scope', o); return true; }
  return false;
}
const spotFn = (id, o) => { const s = spotList.find(q => q.id === id); s && s.fn(API, o); };
export function keypadCode(id, code) {
  const L = RULES.find(r => r.id === id) || LOCKS[id]; if (!L) return false;
  if (code !== L.code) { wrong(id); return false; }
  setTimeout(() => { if (L.done.endsWith('Out')) unlockIn(L.done.slice(0, -3)); else fin(L.done); for (const d of doors) if (d.name === L.room && d.f === (L.f ?? d.f) && !d.locked) d.target = 1; L.after ? L.after(API) : spotFn('after_' + id); }, 520); return true;
}
export function onNote(o) { }
// 번호판에 같이 보여 줄 것 (테이프에서 들은 순서)
export function keypadNote(kind) { return kind === 'gradeC' && did('beep') ? '테이프에서 들은 소리\n' + rankWord().replace(/, /g, '\n') : ''; }
export function objective() {
  if (!C) return ''; const f = F(); if (f.chase) return '도망쳐!'; if (f.act === 0) return did('e_usb') ? '' : '1-3 교실에 두고 온 USB 찾기'; if (fx.st.lockIn) return fx.st.lockIn === 'dark' ? '불 끄고 가만히 숨기' : fx.st.lockIn === 'nurse' ? '시력 검사 받기' : '나갈 방법 찾기';
  if (fl) return '떨어지는 손 잡기'; const s = cur(); return s ? `${f.act}막 · ${s.obj}` : ACT_NAME[f.act];
}
export function goal() {
  const f = F(); if (f.chase) { const g = { lib: 'g_bridge', dark: 'g_window', hall: 'g_roof' }[f.chase]; return spotList.find(s => s.id === g)?.o; } if (f.act === 0) return spotList.find(s => s.id === 'usb')?.o;
  const s = cur(); return s && s.sp ? spotList.find(q => q.id === (typeof s.sp === 'function' ? s.sp() : s.sp))?.o : null;
}
let invS = '';
export function hud() {
  const f = F(), n = [1, 2, 3, 4, 5, 6, 7].filter(k => did('star' + k)).length, it = Object.keys(f.items).filter(k => ITEMS[k] && !(STEPS.used[k] && did(STEPS.used[k])));
  const s = (f.act ? `<div class="st">${'★'.repeat(n)}${'☆'.repeat(7 - n)}</div>` : '') + it.map(k => `<div>${ITEMS[k]}</div>`).join(''); if (s !== invS) { invS = s; $('inv').innerHTML = s; $('keysH').textContent = f.act ? '[J] 수첩   [H] 힌트   [M] 안내도' : ''; }
  if (fl && fl.can) $('prompt').textContent = '[E] 꾹 눌러 손 잡기'; 
}
let rt = 0;
export function update(dt) {
  fx.updateFx(dt); updateMirrors(dt); updateMood(dt, fx.st.other); if (G.state === 'puzzle') pzTick(dt); if (G.state !== 'note') jr = 0;
  rt -= dt; if (rt <= 0) { rt = 0.3; refresh(); }
  if (G.state !== 'play') return;
  if (pend) { const fn = pend; pend = null; return fn(); }
  lockUpdate(dt); chaseUpdate(); finalUpdate(dt);
  if (F().chase) return;
  for (const s of SCARES) if (s.act.includes(F().act) && !did('e_' + s.id) && s.when(API)) { F().done['e_' + s.id] = 1; if (s.act[0] > 0) save(); s.fn(API); if (s.apply) apply(); break; }
}
export function cameraOverride(cam) { return G.state === 'cut' ? fx.cutCam(cam) : null; }
export function creepy() { return fx.st.other && !fx.st.lockIn && !fl; }
export function onRevive() {
  const f = F(); closePuzzle(true); fx.calmShadow(); C.respawnPlayer(f.cp || { ...at('1-3 교실', 1, 4.6, 4, 0), yaw: Math.PI / 2 }); fx.st.calm = 20;
  if (f.chase) { const id = f.chase; setTimeout(() => chase(id), 900); } else C.sub('갔다. 다시 가 보자.', 3);
}
export { apply as _apply };
