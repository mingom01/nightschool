// 진행(2장 ~ 진엔딩): 시청각실 열쇠 → 피아노 → 지민이의 편지 → 약품 세 가지 → 루미놀 → 13번 사물함 → 퓨즈·차단기 → 방송 → 기억 조각 → 옥상
import * as THREE from '../lib/three.module.min.js';
import { openMemory, memoryKey } from './memory.js';
import { inter, chainParts, blood, frags, roof, lockerSpot, flick, frontDoors, outside } from './world.js';
import { DIFF } from './monster.js';
import { stamp, markDone } from './chapters.js';
import { journalKey } from './why.js';
import { roomOf } from './level.js';
import { doors, floorOfY, FH, rooms, randomNavPoint, navWalk, cellOf, inStair, lineOfSight } from './level.js';

let C;                                  // main 이 넘겨준 문맥
const F = () => C.G.flags;
const SAVE_KEY = 'nightschool_save_v2';

const CHAPTERS = ['', '야간자율학습', '시청각실의 열쇠', '약품장', '푸른 발자국', '13번 사물함', '전기가 들어오면', '기억 조각', '옥상'];
const MUL = [1, 1.0, 1.0, 1.02, 1.05, 1.06, 1.1, 1.12, 1.15];   // 장마다 그것이 빨라짐

const NOTES = ['도', '레', '미', '파', '솔', '라', '시', '도'];
const MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
const SONG = [5, 5, 6, 6, 5, 5, 3];                              // 솔솔라라 솔솔미
// 약품장 서랍 12칸: 가나다순. 루미놀·포르말린·하나 더 이름표가 떨어져 있어 순서로 알아내야 함
const CHEMS = ['과산화수소', '글리세린', '녹말', '루미놀', '마그네슘', '묽은 염산', '붕산', '산화구리', '수산화나트륨', '아세톤', '에탄올', '염화칼륨', '요오드', '질산은', '탄산칼슘', '페놀프탈레인', '포르말린', '황산구리'];
const NEED = ['수산화나트륨', '루미놀', '과산화수소'];
// 차단기: [전등, 기계] kW. 합이 큰 곳부터 올려야 함
const BREAKERS = ['방송', '본관', '급식실', '강당'];
const rand = (n) => Math.random() * n | 0, mix = (a) => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const byKo = (a, b) => a < b ? -1 : a > b ? 1 : 0;       // 가나다순 (한글은 코드 순서와 같음)
// 새 게임마다 약품과 배전표를 다시 뽑는다. 저장에 같이 들어감
export function newOrder() {
  const f = F();
  for (let ok = false; !ok;) {
    const must = ['과산화수소', '루미놀', '수산화나트륨', '포르말린'];
    f.chem = must.concat(mix(CHEMS.filter(c => !must.includes(c))).slice(0, 8)).sort(byKo);
    const l = f.chem.indexOf('루미놀'), p = f.chem.indexOf('포르말린'), c = mix(f.chem.map((_, i) => i).filter(i => !must.includes(f.chem[i]) && Math.abs(i - l) > 1 && Math.abs(i - p) > 1));
    f.blank = [l, p, c[0]]; ok = c.length > 0 && Math.abs(l - p) > 1;
  }
  do f.load = BREAKERS.map(() => [2 + rand(17), 2 + rand(17)]); while (new Set(f.load.map(v => v[0] + v[1])).size < 4 || [0, 1].some(k => order(f.load, k).join() === order(f.load).join()));
}
function order(load, k) { const v = load.map(a => k === undefined ? a[0] + a[1] : a[k]); return [0, 1, 2, 3].sort((a, b) => v[b] - v[a]); }
const loadTable = () => `<table style="margin:6px auto;border-collapse:collapse;text-align:center">${[['', '전등', '기계'], ...BREAKERS.map((n, i) => [n, F().load[i][0], F().load[i][1]])].map((r, i) => `<tr>${r.map(c => `<td style="border:1px solid #8a806a;padding:1px 14px;${i ? '' : 'font-size:11px'}">${c}</td>`).join('')}</tr>`).join('')}</table>`;

const FRAG_N = 4;   // 기억 조각 개수 (world.js FRAGS와 맞출 것)
/* ======================= 저장 ======================= */
export function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function save() {
  if (F().roof) return;
  const { G, P } = C;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ code: C.code(), digits: G.digits, flags: G.flags, battery: P.battery, playT: G.playT, ...stamp(objective()) })); } catch (e) { }
}

/* ======================= 초기화 ======================= */
export function initStory(ctx) {
  C = ctx;
  Object.assign(C.G.flags, {
    chapter: 1, avKey: false, avOpen: false, pianoSolved: false, yakdo: false, luminol: false, locker: false,
    notice: false, guest: false, seen: [], lab: false, mix: [], radioTried: false, sawPanel: false, fuse: false, power: false, broadcast: false, chainBroken: false, fragGot: [], roof: false,
  });
  injectUI();
  chainHome = chainParts.map(p => ({ p: p.position.clone(), r: p.rotation.clone() }));
}
let chainHome = [], huntPending = false;
// 이어하기: 저장된 진행 상황을 월드에 반영
export function applySave(sv) {
  const { G, P } = C, f = G.flags;
  for (const k of ['chem', 'blank', 'load']) delete f[k]; Object.assign(f, sv.flags); if (!f.chem || !f.load) newOrder(); f.mix = f.mix || []; f.seen = f.seen || []; if (f.officeOpen || (sv.digits || []).some(d => d !== null)) f.notice = f.guest = true; f.fragGot = (f.fragGot || []).filter(i => i < FRAG_N); G.digits = sv.digits; P.battery = sv.battery ?? 100; G.playT = sv.playT || 0;
  if (f.officeOpen) { const d = doors.find(d => d.kind === 'office'); d.locked = null; d.open = d.target = 1; }
  if (f.avOpen) for (const d of doors) if (d.kind === 'av') d.locked = null;
  const hideObj = (o) => { o.active = false; if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; } };
  if (f.avKey) hideObj(inter.find(o => o.kind === 'avkey'));
  const yk = inter.find(o => o.kind === 'yakdo');
  if (f.pianoSolved && !f.yakdo) showObj(yk); else if (f.yakdo) hideObj(yk);
  if (f.fuse) hideObj(inter.find(o => o.kind === 'fuse'));
  if (f.power && !f.broadcast) setPower(true);
  if (f.chainBroken) for (const p of chainParts) { p.position.y = 0.03; p.position.z = 0.8 + Math.random() * 0.5; p.position.x += (Math.random() - 0.5) * 0.6; }
  if (f.broadcast) { for (const o of frags) { if (f.fragGot.includes(o.data.i)) hideObj(o); else showObj(o); } huntPending = true; }
}
function showObj(o) { o.active = true; if (o.data.mesh) { o.data.mesh.visible = true; o.data.mesh.userData.gone = false; } }

/* ======================= UI ======================= */
function injectUI() {
  const css = document.createElement('style');
  css.textContent = `
  .ov { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; flex-direction: column; background: rgba(0,0,0,.6); z-index: 6; font-family: 'Galmuri11', monospace; color: #d8d2bc; }
  .pbox { background: #1a1614; border: 3px solid #3a322a; padding: 18px 20px; box-shadow: 6px 6px 0 #000; text-align: center; }
  #pnShow { font-size: 18px; letter-spacing: 6px; min-height: 26px; margin-bottom: 14px; color: #cfc6a8; }
  #pnKeys { display: flex; gap: 4px; }
  #pnKeys div { width: 46px; height: 130px; background: #e2dccb; border: 2px solid #2a241c; color: #2a241c; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding-bottom: 8px; font-size: 13px; }
  #pnKeys div small { color: #8a806a; font-size: 10px; }
  #pnKeys div.on { background: #c8a040; }
  .ph { margin-top: 12px; font-size: 11px; color: #777; line-height: 1.7; }
  #drGrid { display: grid; grid-template-columns: repeat(4, 118px); gap: 6px; }
  #drGrid div { height: 54px; background: #4a5048; border: 2px solid #2a2e2a; border-bottom-color: #1a1c1a; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #dcd8c4; position: relative; }
  #drGrid div::after { content: ''; position: absolute; bottom: 7px; width: 22px; height: 4px; background: #1a1c1a; }
  #drGrid div.sel { outline: 3px solid #c8a040; }
  #drGrid div.open { background: #262a26; color: #666; }
  #drSide { margin-top: 14px; font-size: 12px; line-height: 1.8; color: #cfc6a8; min-height: 20px; }
  #drSide b { color: #e05050; }
  #brTable { font-size: 12px; margin-bottom: 14px; color: #cfc6a8; line-height: 1.8; }
  #brRow { display: flex; gap: 22px; justify-content: center; }
  .brk { width: 70px; text-align: center; font-size: 12px; }
  .brk i { display: block; width: 40px; height: 74px; margin: 0 auto 8px; background: #2a2c2a; border: 3px solid #555; position: relative; }
  .brk i::after { content: ''; position: absolute; left: 6px; right: 6px; height: 26px; bottom: 6px; background: #c8c0a0; }
  .brk.up i::after { bottom: auto; top: 6px; background: #8fd08f; }
  #chap { position: fixed; left: 0; right: 0; top: 28%; text-align: center; pointer-events: none; opacity: 0; transition: opacity 1.2s; z-index: 4; font-family: 'Galmuri11', monospace; text-shadow: 3px 3px 0 #000; }
  #chap .n { font-size: 14px; letter-spacing: 8px; color: #8a2222; }
  #chap .t { font-size: 34px; letter-spacing: 10px; color: #d8d2bc; margin-top: 8px; }
  #inv { position: absolute; right: 18px; bottom: 18px; text-align: right; font-size: 12px; line-height: 1.9; color: #b8b09a; text-shadow: 2px 2px 0 #000; }
  #inv .h { color: #6a6454; font-size: 10px; }
  #trueEnd { position: fixed; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: #f2efe6; color: #3a342a; z-index: 9; cursor: pointer; font-family: 'Galmuri11', monospace; }
  #trueEnd h2 { font-size: 42px; letter-spacing: 16px; margin: 0 0 6px; }
  #trueEnd .s { color: #a08850; letter-spacing: 6px; margin-bottom: 34px; font-size: 13px; }
  #trueEnd p { font-size: 13px; line-height: 2.1; margin: 0; }
  #hud.cine > *:not(#sub) { display: none !important; }
  `;
  document.head.appendChild(css);
  const html = `
  <div id="pianoUI" class="ov"><div class="pbox">
    <div id="pnShow">&nbsp;</div>
    <div id="pnKeys">${NOTES.map((n, i) => `<div data-i="${i + 1}">${n}<small>${i + 1}</small></div>`).join('')}</div>
    <div class="ph">숫자키 1~8로 건반 · [E] 닫기<br>건반 소리는 학교 전체에 울린다</div>
  </div></div>
  <div id="drawerUI" class="ov"><div class="pbox">
    <div style="font-size:13px;margin-bottom:12px;color:#9a9480">과학실 약품장 <span style="color:#6a6454">(왼쪽 위부터 가나다순)</span></div>
    <div id="drGrid"></div>
    <div id="drSide"></div>
    <div class="ph">WASD / 방향키로 고르기 · [Space] 열기 · [E] 닫기</div>
  </div></div>
  <div id="breakerUI" class="ov"><div class="pbox">
    <div style="font-size:13px;margin-bottom:16px;color:#9a9480">주 차단기</div>
    <div id="brTable"></div>
    <div id="brRow">${BREAKERS.map((n, i) => `<div class="brk" data-i="${i}"><i></i>${i + 1}. ${n}</div>`).join('')}</div>
    <div class="ph">숫자키 1~4로 올리기 · [E] 닫기</div>
  </div></div>
  <div id="chap"><div class="n"></div><div class="t"></div></div>
  <div id="trueEnd">
    <h2>졸업</h2><div class="s">진엔딩</div>
    <p>2014년 9월 13일 새벽 2시 13분.<br>한서연은 그날 밤, 학교를 나서지 못했다.</p><br>
    <p>12년 만에 녹음테이프와 찢긴 당직 일지가 경찰서에 놓였다.<br>수사는 다시 시작됐고, 학생부장 박태수의 자리는 월요일 아침 비어 있었다.</p><br>
    <p>그날 저녁, 3학년 3반 13번 사물함 앞에<br>지민이 졸업장 한 장을 놓고 갔다.</p><br>
    <p style="color:#8a6a2a">한서연, 졸업을 축하합니다</p><br>
    <p id="teTime" style="color:#8a806a"></p>
    <p style="margin-top:30px;color:#a09880">클릭해서 처음부터</p>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  const hud = document.getElementById('hud'); hud.insertAdjacentHTML('beforeend', '<div id="inv"></div>');
  document.getElementById('trueEnd').addEventListener('click', () => { clearSave(); location.reload(); });
}
const $ = (id) => document.getElementById(id);

export function chapter(n, quiet) {
  if (n <= F().chapter && !quiet) return;
  F().chapter = Math.max(F().chapter, n);
  $('chap').querySelector('.n').textContent = `1장 · ${n}/8`; $('chap').querySelector('.t').textContent = CHAPTERS[n];
  $('chap').style.opacity = 1; setTimeout(() => $('chap').style.opacity = 0, 3200);
  save();
}

/* ======================= 상호작용 ======================= */
export function prompt(o) {
  const f = F();
  switch (o.kind) {
    case 'door': if (o.data.door.locked === 'key') return `[E] ${o.data.door.name} (잠김)`; return null;
    case 'avkey': return '[E] 열쇠 챙기기';
    case 'pianoPuzzle': return '[E] 피아노 치기';
    case 'yakdo': return '[E] 종이 줍기';
    case 'chem': return '[E] 약품장 열기';
    case 'locker': return '[E] 13번 사물함 열기';
    case 'radio': return '[E] 방송 장비';
    case 'panel': return '[E] 차단기';
    case 'fuse': return '[E] 퓨즈 줍기';
    case 'frag': return '[E] 기억 조각 만지기';
    case 'roof': return '[E] 옥상 문';
    case 'front': return f.chainBroken ? '[E 누르고 있기] 현관문 밀기' : '[E] 현관문';
  }
  return null;
}
// 쪽지를 읽었을 때: 회의록을 읽어야 숫자의 뜻을 안다. 먼저 본 숫자는 읽는 순간 맞춰진다
export function onNote(o) {
  const { G, sub } = C, f = F(), code = C.code(), take = (i) => { G.digits[i] = code[i]; };
  if (o.data.notice && !f.notice) { f.notice = true; setTimeout(() => sub('이 애들은 번호를 알아냈다는 거다. 4층 동아리실에 적어 둔 게 있을지도.', 4), 300); }
  if (o.data.guest && !f.guest) {
    f.notice = f.guest = true; const n = f.seen.length; f.seen.forEach(take);
    setTimeout(() => sub(n ? `그러고 보니 본 적 있는 숫자다. 벌써 ${n}개는 안다.` : '네 군데. 순서대로 모으면 교무실 번호가 된다.', 4), 300);
  }
  if (o.data.lab && !f.lab) { f.lab = true; setTimeout(() => sub('약품은 세 가지. 서랍은 가나다순이다.', 3.5), 300); }
  if (o.data.tuner) f.tuner = true;
  if (o.label === '낡은 일기장') f.oldDiary = true;
  if (!f.jTip) { f.jTip = true; setTimeout(() => sub('읽은 건 수첩에 적어 둔다. [J]', 3), 5200); }
  if (o.data.duty && !f.duty) { f.duty = true; if (f.notice) setTimeout(() => sub('박태수. 문 앞 경고장에 있던 학생부장 이름이다.', 4), 300); }
  if (o.data.clue !== undefined) {
    const i = o.data.clue;
    if (!f.guest) { if (!f.seen.includes(i)) f.seen.push(i); }
    else if (G.digits[i] === null) { take(i); setTimeout(() => sub(`비밀번호 ${i + 1}번째 자리: ${code[i]}`, 3), 300); }
  }
}
export function interact(o) {
  const { G, snd, sub, showNote } = C, f = F();
  const hideObj = () => { o.active = false; if (o.data.mesh) { o.data.mesh.visible = false; o.data.mesh.userData.gone = true; } };
  switch (o.kind) {
    case 'door': {
      const d = o.data.door;
      if (d.locked !== 'key') return false;
      if (!f.avKey) { snd.rattle(); sub('잠겨 있다. 문패: 시청각실', 2.5); return true; }
      for (const dd of doors) if (dd.kind === 'av') dd.locked = null;
      d.target = 1; f.avOpen = true; snd.clunk(); setTimeout(() => snd.door(o.pos, true), 200); C.noise(o.pos, 8);
      sub('철컥. 시청각실 문이 열렸다.', 2.5); save();
      return true;
    }
    case 'avkey':
      hideObj(); f.avKey = true; snd.pickup();
      sub('현관 열쇠 고리는 비어 있다. 걸려 있는 건 시청각실 열쇠뿐이다.', 3.8);
      // 비어 있는 시청각실에서 피아노 소리
      SONG.forEach((n, i) => setTimeout(() => snd.piano({ x: 49.4, y: FH + 1, z: 2.5 }, MIDI[n - 1], 1.4), 4200 + i * 520));
      setTimeout(() => sub('위층에서 피아노 소리가 난다. 학교종... 잠긴 시청각실 쪽이다.', 4.5), 5200);
      C.lightsFlicker(2.5); snd.jolt(0.8);
      setTimeout(() => { const m = C.monster; if (m.state !== 'chase' && m.state !== 'dormant') m.goTo(C.P.pos, 'investigate', 2.6); }, 1500);
      chapter(2);
      return true;
    case 'front':
      if (f.chainBroken) return true;              // 누르고 있기는 update 에서
      snd.rattle();
      if (!f.chain) { f.chain = true; sub('쇠사슬이 칭칭 감겨 있다. 저녁에 들어올 땐 이런 거 없었는데.', 3.8); setTimeout(() => sub('문 옆 안내문. "열쇠는 교무실 열쇠함에 있습니다."', 4), 4000); setTimeout(C.awaken, 2500); }
      else sub(f.avKey ? '열쇠함에 현관 열쇠는 없었다. 다른 방법을 찾아야 한다.' : '자물쇠가 잠겨 있다. 안내문에는 열쇠가 교무실 열쇠함에 있다고 써 있다.', 2.8);
      return true;
    case 'pianoPuzzle':
      if (f.pianoSolved) { snd.piano(o.pos, MIDI[Math.random() * 8 | 0], 0.6); C.noise(o.pos, 14); sub('이제 미 건반도 맑은 소리가 난다.', 2); return true; }
      openPiano(o); return true;
    case 'yakdo':
      hideObj(); f.yakdo = true; snd.paper();
      showNote('지민이의 편지', '<b>서연아.</b>\n네가 없어진 지 일주일째야. 학교는 네가 가출했대. 신발도 두고?\n\n청소하다 봤는데 <b>과학실 약품장 앞</b> 바닥만 하얗게 바래 있었어. 누가 피를 약품으로 닦은 것 같아.\n닦아 낸 피도 <b>루미놀</b>을 뿌리면 파랗게 빛난대. 만드는 법은 과학실 벽에 붙어 있어.\n\n선생님들은 아무도 안 믿어 줘. 나 혼자서는 무서워서 못 하겠어.\n우리 둘만 아는 자리니까 여기 넣어 둘게. 이거 읽으면 같이 가 줘.\n\n2014. 9. 20.  지민');
      chapter(3);
      return true;
    case 'chem':
      if (!f.yakdo) { snd.rattle(); sub('약품장. 서랍이 열두 칸이나 된다. 지금은 볼일이 없다.', 3); return true; }
      openDrawers(); return true;
    case 'locker': {
      o.active = false; f.locker = true; snd.door(o.pos, true); snd.jolt(0.8); C.G.shake = 0.4;
      showNote('13번 사물함', '녹음테이프 하나, 그리고 명찰. <b>3학년 3반 한서연</b>\n\n공책을 찢어 급하게 쓴 쪽지. 군데군데 마른 핏자국이 있다.\n\n"과학실에 숨었다가 깨진 유리에 다쳤어.\n방송실로 올라가서 녹음했는데, 전교에 틀려는 순간 불이 나갔어. <b>그 사람이 차단기를 내린 거야.</b>\n들키면 뺏길 것 같아서 테이프는 내 사물함에 둘게.\n찾은 사람은 <b>방송으로 틀어 줘.</b> 다들 들을 수 있게.\n\n무서워. 누가 내 이름 좀 불러 줬으면 좋겠다."');
      chapter(5);
      return true;
    }
    case 'radio':
      if (!f.power) { f.radioTried = true; showNote('방송 장비', '스위치를 눌러도 아무 반응이 없다.\n\n장비에 붙은 스티커:\n<b>"전원이 안 들어오면 1층 창고 주 차단기를 확인"</b>  - 방송부\n\n당직 일지에도 있었다. 02:40, 주 차단기 내림.'); save(); }
      else if (!f.locker) sub('전원은 들어왔다. 하지만 틀 게 없다.', 2.5);
      else if (!f.broadcast) startBroadcast();
      else sub('더 이상 아무 소리도 나지 않는다.', 2);
      return true;
    case 'panel':
      if (!f.radioTried) { sub('주 차단기다. 지금은 손댈 이유가 없다.', 2.5); return true; }
      if (f.power) sub('전기는 이미 들어와 있다.', 2);
      else if (!f.fuse) { f.sawPanel = true; showNote('주 차단기', '스위치가 전부 내려가 있고, 퓨즈 자리는 비어 있다. 다시 못 켜게 누가 뽑아 간 거다.\n\n문짝 안쪽 안내문:\n1. 예비 퓨즈와 배전표는 <b>4층 컴퓨터실</b> 전산 담당 책상에 보관.\n2. 정전 뒤에는 <b>전기를 많이 쓰는 곳부터</b> 하나씩 올릴 것. 순서가 틀리면 전부 떨어짐.  - 시설 담당'); save(); }
      else openBreaker();
      return true;
    case 'fuse':
      if (!f.sawPanel) { sub('낡은 퓨즈다. 어디에 쓰는 건지 모르겠다.', 2.5); return true; }
      hideObj(); f.fuse = true; snd.pickup();
      showNote('예비 퓨즈와 배전표', `퓨즈 밑에 배전표가 깔려 있다. 숫자는 쓰는 전기(kW).\n${loadTable()}휴대폰으로 찍어 두었다.`);
      save();
      return true;
    case 'frag': {
      hideObj(); f.fragGot.push(o.data.i); const n = f.fragGot.length;
      snd.piano(o.pos, [79, 79, 81, 81][n - 1] || 79, 0.25);
      openMemory(C, o.data.mem, n, FRAG_N, () => {
        if (n >= FRAG_N) setTimeout(() => {
          chapter(8); snd.clunk(); [79, 79, 81, 81, 79, 79, 76].forEach((m, i) => setTimeout(() => snd.piano({ x: 4, y: 4 * FH + 1, z: 16 }, m, 0.35), 1200 + i * 520));
          sub(f.oldDiary ? '천장 위에서 학교종 소리. 서연이가 엄마를 기다리던 옥상이다.' : '철컥. 천장 위에서 누가 학교종을 흥얼거린다. 옥상이다.', 5);
        }, 600);
        else { sub(`아직 남은 것: ${left().join(', ')}.`, 4); save(); }
      });
      return true;
    }
    case 'roof':
      if (f.fragGot.length < FRAG_N) { snd.rattle(); sub(f.broadcast ? `굳게 잠겨 있다. 문 너머에서 누군가 학교종을 흥얼거린다. (${f.fragGot.length}/${FRAG_N})` : '옥상 문. 굳게 잠겨 있다.', 3); }
      else goRoof();
      return true;
  }
  return false;
}

/* ---------- 피아노 ---------- */
let pianoObj = null, played = [];
function openPiano(o) { pianoObj = o; played = []; C.G.state = 'piano'; $('pnShow').innerHTML = '&nbsp;'; $('pianoUI').style.display = 'flex'; }
function closePiano() { C.G.state = 'play'; $('pianoUI').style.display = 'none'; }
function pianoKey(e) {
  if (['KeyE', 'KeyQ', 'Escape'].includes(e.code)) return closePiano();
  const m = e.code.match(/^(Digit|Numpad)([1-8])$/); if (!m) return;
  const n = +m[2], { snd } = C;
  snd.piano(pianoObj.pos, MIDI[n - 1], 0.8); C.noise(pianoObj.pos, 12);
  const k = document.querySelector(`#pnKeys [data-i="${n}"]`); k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 140);
  played.push(n); if (played.length > 7) played.shift();
  $('pnShow').textContent = played.map(i => NOTES[i - 1]).join(' ');
  if (n === 3 && !F().pianoSolved && played.join() !== SONG.join()) C.sub('툭. 미 건반만 소리가 둔하다. 안에 뭐가 끼어 있다.', 2.8);
  if (played.join() === SONG.join()) {
    F().pianoSolved = true;
    setTimeout(() => {
      closePiano();
      // 아무도 없는데 노래 뒷부분이 이어서 쳐짐
      [0, 0.45, 0.9, 1.35, 2.0].forEach((d, i) => setTimeout(() => snd.piano(pianoObj.pos, [67, 67, 64, 64, 62][i], 0.55), 600 + d * 1000));
      C.sub('아무도 건반을 누르지 않았는데, 노래가 이어진다.', 3.5);
      setTimeout(() => { snd.clunk(); C.sub('툭. 미 건반 뒤에 끼어 있던 종이가 떨어졌다.', 3); showObj(inter.find(o => o.kind === 'yakdo')); C.noise(pianoObj.pos, 25); }, 3600);
      save();
    }, 500);
  }
}

/* ---------- 약품장 ---------- */
let dsel = [0, 0]; const opened = new Set();
function openDrawers() {
  C.G.state = 'drawers'; dsel = [0, 0]; drawDrawers();
  $('drawerUI').style.display = 'flex';
}
function closeDrawers() { C.G.state = 'play'; $('drawerUI').style.display = 'none'; }
function drawDrawers() {
  const f = F();
  $('drGrid').innerHTML = f.chem.map((l, i) => `<div class="${i === dsel[0] * 4 + dsel[1] ? 'sel' : ''} ${opened.has(i) ? 'open' : ''}">${f.blank.includes(i) && !opened.has(i) ? '' : l}</div>`).join('');
  $('drSide').innerHTML = f.luminol ? '루미놀 용액은 이미 만들었다.' : f.lab ? '실험 7: ' + NEED.map(n => f.mix.includes(n) ? `<s>${n}</s>` : `<b>${n}</b>`).join(' + ') : '루미놀 용액을 만들려면 뭐가 필요할까. 벽에 실험 안내문이 붙어 있다.';
}
function drawerKey(e) {
  if (['KeyE', 'KeyQ', 'Escape'].includes(e.code)) return closeDrawers();
  const mv = { KeyW: [-1, 0], ArrowUp: [-1, 0], KeyS: [1, 0], ArrowDown: [1, 0], KeyA: [0, -1], ArrowLeft: [0, -1], KeyD: [0, 1], ArrowRight: [0, 1] }[e.code];
  if (mv) { dsel = [Math.max(0, Math.min(2, dsel[0] + mv[0])), Math.max(0, Math.min(3, dsel[1] + mv[1]))]; drawDrawers(); return; }
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  const { snd, sub } = C, f = F(), i = dsel[0] * 4 + dsel[1], name = f.chem[i], pos = { x: 59.8, y: 1, z: 5.2 };
  opened.add(i);
  if (NEED.includes(name)) {
    if (f.luminol || f.mix.includes(name)) { drawDrawers(); sub('이미 꺼낸 칸이다.', 2); return; }
    f.mix.push(name); snd.pickup(); drawDrawers();
    if (f.mix.length < 3) { sub(`${name}. 맞게 찾았다. (${f.mix.length}/3)`, 2.5); save(); return; }
    f.luminol = true; closeDrawers(); snd.spray();
    sub('분무기에 세 가지를 섞었다. 루미놀 용액이다.', 3.5);
    setTimeout(() => sub('[R] 누르고 있으면 뿌린다 · 손전등을 끄면 더 잘 보인다', 5), 3700);
    chapter(4);
  } else if (name === '포르말린') {
    drawDrawers(); snd.rattle(); snd.jolt(1); C.G.shake = 0.6; C.noise(pos, 18);
    sub('포르말린 병 속에서 눈알 하나가 이쪽을 보고 있다.', 3);
  } else { drawDrawers(); snd.rattle(); C.noise(pos, 10); sub(`${name}. 필요 없는 약품이다. 서랍 소리가 크게 울렸다.`, 2.5); }
}

/* ---------- 차단기 ---------- */
let brSeq = [];
function openBreaker() { C.G.state = 'breaker'; brSeq = []; drawBreaker(); $('brTable').innerHTML = '많이 쓰는 곳부터 하나씩 (kW)' + loadTable(); $('breakerUI').style.display = 'flex'; }
function closeBreaker() { C.G.state = 'play'; $('breakerUI').style.display = 'none'; }
function drawBreaker() { document.querySelectorAll('.brk').forEach((el, i) => el.classList.toggle('up', brSeq.includes(i))); }
function breakerKey(e) {
  if (['KeyE', 'KeyQ', 'Escape'].includes(e.code)) return closeBreaker();
  const m = e.code.match(/^(Digit|Numpad)([1-4])$/); if (!m) return;
  const i = +m[2] - 1, { snd, sub } = C;
  if (brSeq.includes(i)) return;
  brSeq.push(i); snd.clunk(); drawBreaker();
  if (order(F().load)[brSeq.length - 1] !== i) {
    setTimeout(() => {
      snd.slam({ x: 8.3, y: 1.4, z: 17 }); C.G.white = 0.7; C.G.shake = 0.5; C.noise({ x: 8.3, y: 1.4, z: 17 }, 25);
      sub('퍽! 불꽃이 튀며 차단기가 전부 내려갔다. 많이 쓰는 곳부터 올려야 한다.', 3.4); brSeq = []; drawBreaker();
    }, 250);
  } else if (brSeq.length === 4) {
    setTimeout(() => { closeBreaker(); setPower(true); F().power = true; C.P.lit = true; chapter(6); sub('웅. 형광등이 일제히 켜졌다. 밝아서 숨기 어렵다.', 4); C.noise(C.P.pos, 40); }, 400);
  }
}
let baseLight = null;
function setPower(on) {
  const { mats, ambient, hemi } = C;
  if (!baseLight) baseLight = { a: ambient.intensity, h: hemi.intensity };
  mats.fluorOff.emissive.set(on ? 0xcfdcff : 0x000000);
  ambient.intensity = on ? 0.75 : baseLight.a; hemi.intensity = on ? 0.55 : baseLight.h;
  for (const fl of flick) fl.base = on ? 3.0 : 2.2;
  C.P.lit = on;
}

/* ---------- 방송 컷신 ---------- */
let cut = null;                          // {t, events:[[t,fn]], cam}
function runCut(events) { cut = { t: 0, events: events.slice(), cam: null }; C.G.state = 'cut'; C.P.flash = C.P.flash; }
function startBroadcast() {
  const { sub, snd } = C, again = (F().bcCount || 0) > 0;
  if (again) {
    // 두 번째부터는 테이프 부분 생략
    runCut([
      [0, () => { snd.clunk(); sub('테이프를 다시 감아 재생했다.', 2.5); snd.voice(2.2, 1.05, 0.3); }],
      [2.6, () => { C.G.state = 'mic'; sub('[E] 마이크에 대고 그 애의 이름을 부른다', 99); }],
    ]);
    return;
  }
  runCut([
    [0, () => { snd.clunk(); sub('테이프를 넣고 재생 버튼을 눌렀다.', 2.5); }],
    [1.5, () => { snd.beep(880, 0.4, 0.08); }],
    [2.5, () => { sub('(지직...) "엄마. 나 서연이야. 아직 학교야."', 4); snd.voice(3.8, 1.12, 0.28, 1, '엄마, 나 서연이야. 아직 학교야.'); }],
    [7, () => { sub('"문이 안 열려. 너무 어두워. 누가 복도를... 걸어 다녀."', 4.5); snd.voice(4.4, 1.12, 0.28, 1, '문이 안 열려. 너무 어두워. 누가 복도를, 걸어 다녀.'); }],
    [11.6, () => { sub('(지직... 지지직...)', 1.5); snd.voice(0.9, 0.7, 0.2); }],
    [13, () => { C.G.state = 'mic'; sub('[E] 마이크에 대고 그 애의 이름을 부른다', 99); }],
  ]);
}
function micSpoken() {
  const { sub, snd, G } = C;
  runCut([
    [0, () => { sub('"한서연. 이제 집에 가자."', 3); }],
    [1.6, () => { snd.howl(4.2); snd.voice(3.4, 0.62, 0.25, 4); sub('스피커에서 그 애의 목소리가 흘러나온다.', 3); }],
    [3.4, () => { sub('목소리가 점점 커진다. 귀가 찢어질 것 같다.', 3); G.shake = 1.2; }],
    [5.0, () => { G.white = 1; cut.cam = 'lobby'; snd.voice(2.4, 0.5, 0.5, 2); }],
    [5.1, () => { C.lightsFlicker(3); }],
    [7.4, () => { snd.chainSnap(); G.shake = 0.6; breakChain(); sub('쨍! 쇠사슬이 끊어졌다!', 3); }],
    [10.2, () => { G.white = 1; cut.cam = null; }],
    [10.4, () => afterBroadcast()],
  ]);
}
let chainFall = null;
function breakChain() {
  chainFall = chainParts.map(p => ({ p, v: new THREE.Vector3((Math.random() - 0.5) * 2.5, Math.random() * 2, 0.8 + Math.random() * 1.6), r: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9) }));
  F().chainBroken = true;
}
function afterBroadcast() {
  const { G, snd, sub, monster, M } = C, f = F();
  f.broadcast = true; f.bcCount = (f.bcCount || 0) + 1; cut = null; G.state = 'play';
  if (f.power) { setPower(false); f.power = false; }
  // 3층 문이 전부 쾅 (방송실 문은 빼고)
  doors.filter(d => d.f === 2 && !d.locked && d.room?.name !== '방송실').forEach((d, i) => setTimeout(() => { d.target = 0; if (i % 3 === 0) snd.slam({ x: (d.x0 + d.x1) / 2, y: d.f * FH + 1, z: 10.25 }); }, i * 90));
  setTimeout(() => sub('불이 나갔다. 학교 어딘가에서 비명이 울린다.', 4), 400);
  snd.distantScream({ x: 6, y: 2 * FH + 1.5, z: 12 });
  // 방송실 안에서는 아직 안 옴 (나가는 순간 먼 곳에서 출발)
  monster.state = 'dormant'; monster.hunt = false; M.g.visible = false; monster.pos.set(100, 0, 100);
  huntPending = true;
  for (const o of frags) if (!f.fragGot.includes(o.data.i)) showObj(o);
  setTimeout(() => sub('현관 쇠사슬이 끊어졌다. 이제 나갈 수 있다.', 3.4), 4600);
  const talk = () => { if (!f.broadcast || f.escaped || f.roof || f.fragGot.length >= FRAG_N) return; if (G.state !== 'play' || G.paused) return void setTimeout(talk, 1500); const t = left().join('. ') + '. 나 거기 다 두고 왔어.'; snd.voice(5, 1.12, 0.26, 1, t); sub(`(스피커에서) "${t}"`, 6); };
  setTimeout(talk, 8200);
  chapter(7);
}
function startHunt() {
  const { P, monster, M, snd, sub } = C;
  huntPending = false;
  // 같은 층 복도 끝 중 먼 쪽 (가까우면 다른 층)
  const pf = floorOfY(P.pos.y + 0.2);
  const cands = [];
  for (let f = 0; f < 4; f++) for (const x of [3, 58]) cands.push({ x, y: f * FH, z: 12, d: Math.hypot(x - P.pos.x, 12 - P.pos.z) + Math.abs(f - pf) * 30 });
  const sp = cands.filter(c => c.d > 22).sort((a, b) => (Math.abs(a.y / FH - pf) - Math.abs(b.y / FH - pf)) || (b.d - a.d))[0] || cands[0];
  monster.respawn(sp); M.g.visible = true; monster.wait = 0;
  monster.hunt = true; monster.calmT = 0; monster.state = 'chase'; monster.aware = 1; monster.seenT = 5; monster.repath = 0;
  snd.alarm(1); C.G.fear = 0.8;
  sub('그것이 온다. 도망쳐! (청소함에 숨어 버티면 잠시 떠난다)', 4.5);
}
// 방송 뒤에 잡히면: 쇠사슬이 다시 감기고 방송을 다시 해야 함
export function onRevive() {
  const f = F(), { monster } = C;
  if (!f.broadcast || f.roof) return false;
  f.broadcast = false; f.chainBroken = false; huntPending = false; monster.hunt = false;
  chainFall = null;
  chainParts.forEach((p, i) => { p.position.copy(chainHome[i].p); p.rotation.copy(chainHome[i].r); });
  for (const o of frags) if (!f.fragGot.includes(o.data.i)) { o.active = false; o.data.mesh.visible = false; o.data.mesh.userData.gone = true; }
  f.power = true; setPower(true);
  setTimeout(() => C.sub('쇠사슬이 다시 감겨 있다. 방송실에 가서 다시 불러야 한다.', 4.5), 3200);
  save();
  return true;
}

/* ---------- 옥상 ---------- */
let roofSeq = null;
function goRoof() {
  const { G, P, scene, monster, M, T, snd } = C;
  F().roof = true; G.white = 1; G.state = 'roof'; clearSave();
  roof.group.userData.gone = false; roof.group.visible = true; roof.light.intensity = 0.9;
  scene.fog.density = 0.018; scene.fog.color.copy(C.sky.ground); scene.background.copy(C.sky.ground);
  C.ambient.intensity = 0.35;
  scene.traverse(o => { if (o.isPointLight && o.color.g > 0.9 && o.color.r < 0.3) o.intensity = 0; });   // 건물 안 비상등
  document.getElementById('room').style.opacity = 0;
  P.pos.set(roof.spawn.x, roof.y, roof.spawn.z); P.hidden = null; P.crouch = false; P.flash = false;
  P.yaw = Math.atan2(-(roof.girl.x - roof.spawn.x), -(roof.girl.z - roof.spawn.z)); P.pitch = 0;
  monster.state = 'dormant'; monster.pos.set(roof.girl.x, roof.y, roof.girl.z); monster.yaw = Math.PI;
  M.g.visible = true; M.faceMat.map = T.faceCalm; M.faceMat.needsUpdate = true;
  monster.animate(0.016, false); M.neck.rotation.set(0.1, 0, 0); M.body.rotation.set(0.02, 0, 0);
  M.armL.rotation.set(0, 0, -0.05); M.armR.rotation.set(0, 0, 0.05); M.g.scale.setScalar(0.86);
  for (const st of M.strands) st.visible = false;   // 얼굴이 보이게
  C.sub('옥상. 차가운 바람. 난간 앞에 누군가 서 있다.', 4);
  // 오르골처럼 학교종
  const song = [79, 79, 81, 81, 79, 79, 76, 0, 79, 79, 76, 76, 74];
  let k = 0; roofSeq = { t: 0, phase: 0, music: setInterval(() => { const n = song[k++ % song.length]; if (n) snd.piano({ x: roof.girl.x, y: roof.y + 1.5, z: roof.girl.z }, n, 0.18); }, 700) };
}
function roofUpdate(dt) {
  const { G, P, keys, monster, M } = C, s = roofSeq;
  if (s.phase === 0) {
    const mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw);
    let vx = -sn * mz + cs * mx, vz = -cs * mz - sn * mx; const l = Math.hypot(vx, vz) || 1;
    P.pos.x += vx / l * 2.0 * dt * (mx || mz ? 1 : 0); P.pos.z += vz / l * 2.0 * dt * (mx || mz ? 1 : 0);
    P.pos.x = Math.max(0.7, Math.min(60.3, P.pos.x)); P.pos.z = Math.max(0.7, Math.min(21.3, P.pos.z));
    for (const [x0, z0, x1, z1] of [[0.5, 14.05, 7.5, 21.55], [44.5, 15.5, 47.5, 18.5]]) {
      if (P.pos.x > x0 - 0.3 && P.pos.x < x1 + 0.3 && P.pos.z > z0 - 0.3 && P.pos.z < z1 + 0.3) {
        const d = [P.pos.x - (x0 - 0.3), x1 + 0.3 - P.pos.x, P.pos.z - (z0 - 0.3), z1 + 0.3 - P.pos.z], m = Math.min(...d);
        if (m === d[0]) P.pos.x = x0 - 0.3; else if (m === d[1]) P.pos.x = x1 + 0.3; else if (m === d[2]) P.pos.z = z0 - 0.3; else P.pos.z = z1 + 0.3;
      }
    }
    P.pos.y = roof.y;
    if (Math.hypot(P.pos.x - roof.girl.x, P.pos.z - roof.girl.z) < 2.8) { s.phase = 1; s.t = 0; $('hud').classList.add('cine'); }
  } else {
    s.t += dt;
    // 시선: 그 애를 바라보다가, 흩어지는 빛을 따라 하늘로
    const py = Math.atan2(-(monster.pos.x - P.pos.x), -(monster.pos.z - P.pos.z));
    let dyaw = py - P.yaw; while (dyaw > Math.PI) dyaw -= Math.PI * 2; while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    P.yaw += dyaw * Math.min(1, dt * 2);
    const wantPitch = s.t > 19.5 ? 0.55 : -0.05; P.pitch += (wantPitch - P.pitch) * Math.min(1, dt * (s.t > 19.5 ? 0.6 : 2));
    const want = Math.atan2(P.pos.x - monster.pos.x, P.pos.z - monster.pos.z);
    if (s.t > 0.8) { let d = want - monster.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; monster.yaw += d * Math.min(1, dt * 1.2); M.g.rotation.y = monster.yaw; }
    const lines = [[1.5, '"와 줬구나."'], [5, '"다들 나를 잊어버린 줄 알았어."'], [9, '"하나도 안 빠뜨리고 다 찾아 줬네."'],
      [13, '"지민이한테 미안하다고 해 줘. 엄마한테는 끝까지 쳤다고."'], [17.5, '"고마워. 졸업 잘 해."'], [22.5, '안녕, 서연아.']];
    for (const [t, l] of lines) if (s.t >= t && !s['l' + t]) { s['l' + t] = 1; C.sub(l, 3.8); }
    // 15초부터 새벽
    if (s.t > 15) {
      const k = Math.min(1, (s.t - 15) / 9), L = (a, b) => a + (b - a) * k;
      C.sky.blend('real', 'dawn', k); C.scene.background.copy(C.sky.ground);
      C.scene.fog.color.copy(C.scene.background);
      roof.light.color.setRGB(L(0.62, 1, k), L(0.7, 0.75, k), L(1, 0.55, k)); roof.light.intensity = L(0.9, 1.8, k);
      C.ambient.intensity = L(0.35, 0.8, k);
      if (!s.music2) { s.music2 = 1; clearInterval(s.music); C.snd.chime(0.45); }
    }
    // 19초부터 빛 조각이 되어 흩어짐
    if (s.t > 19) {
      if (!s.parts) {
        s.parts = [];
        for (let i = 0; i < 60; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: C.T.glow, color: 0xfff0d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
          sp.position.set(monster.pos.x + (Math.random() - 0.5) * 0.5, monster.pos.y + Math.random() * 1.9, monster.pos.z + (Math.random() - 0.5) * 0.5);
          sp.scale.setScalar(0.12 + Math.random() * 0.15); sp.userData.v = new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.4 + Math.random() * 0.9, (Math.random() - 0.5) * 0.4); sp.userData.d = Math.random() * 2.5;
          C.scene.add(sp); s.parts.push(sp);
        }
      }
      const k = Math.min(1, (s.t - 19) / 3.5);
      M.g.scale.set(0.86 * (1 - k * 0.6), 0.86 * (1 - k), 0.86 * (1 - k * 0.6)); if (k >= 1) M.g.visible = false;
      for (const sp of s.parts) { if (s.t - 19 < sp.userData.d) continue; sp.position.addScaledVector(sp.userData.v, dt); sp.material.opacity = Math.max(0, 1 - (s.t - 19 - sp.userData.d) / 4); }
      if (!s.song) { s.song = 1; [79, 79, 81, 81, 79, 79, 76, 0, 79, 79, 76, 76, 74].forEach((n, i) => n && setTimeout(() => C.snd.piano({ x: monster.pos.x, y: monster.pos.y + 1.5, z: monster.pos.z }, n, 0.3), 1500 + i * 520)); }
    }
    if (s.t > 25.5) G.white = Math.min(1, (s.t - 25.5) / 2.5);
    if (s.t > 28.5 && !s.done) { s.done = 1; clearInterval(s.music); endTrue(); }
  }
}

/* ---------- 엔딩 ---------- */
function timeStr() { const t = C.G.playT | 0; return `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
function endNormal() {
  const { G, P, scene, M, T, snd, monster } = C, f = F(), n = f.fragGot.length;
  f.escaped = true; clearSave(); markDone(1); $('hud').classList.add('cine');
  monster.state = 'dormant'; monster.hunt = false; M.g.visible = false;
  for (const d of frontDoors) { d.visible = false; d.userData.gone = true; }
  for (const g of [outside.group, roof.group]) { g.visible = true; g.userData.gone = false; }
  roof.light.intensity = 2.6;
  scene.fog.density = 0.02; scene.fog.color.copy(C.sky.ground); scene.background.copy(C.sky.ground);
  C.ambient.intensity = 0.9; C.hemi.intensity = 0.5; P.flash = false;
  scene.traverse(o => { if (o.isPointLight && o.color.g > 0.9 && o.color.r < 0.3) o.intensity = 0; });
  snd.door({ x: 30, y: 1, z: 0.6 }, true);
  const ev = [];
  for (let t = 0.3; t < 6; t += 0.42) ev.push([t, () => snd.step(0.35)]);
  ev.push([0.5, () => C.sub('문이 열렸다. 차가운 바깥 공기.', 2.5)]);
  ev.push([3.3, () => C.sub('나왔다. 진짜로 나왔어.', 2.5)]);
  ev.push([5.6, () => C.sub('뒤돌아보지 말자.', 2)]);
  for (let t = 6.4; t < 11.5; t += 0.75 - (t - 6.4) * 0.06) ev.push([t, () => snd.heart(0.6)]);
  ev.push([9.4, () => C.sub('2층 3반 창문에 누가 서 있다.', 2.5)]);
  ev.push([11.0, () => { outside.win.visible = false; snd.click(); }]);
  ev.push([11.95, () => {
    // 고개를 돌리자 바로 눈앞에
    M.faceMat.map = T.face; M.faceMat.needsUpdate = true; M.g.scale.setScalar(1);
    M.g.visible = true; snd.scream(); G.shake = 1; G.red = 0.5; cut.jump = true; C.sub('', 0.01);
  }]);
  ev.push([13.0, () => { G.black = 1; }]);
  ev.push([13.6, () => endScreenNormal(n)]);
  runCut(ev);
  const pos = new THREE.Vector3(), look = new THREE.Vector3();
  cut.camFn = (t, cam) => {
    const z = t < 2.5 ? 3 - 6 * (t / 2.5) : t < 6 ? -3 - 9 * ((t - 2.5) / 3.5) : -12;
    pos.set(30, 1.6 + (t < 6 ? Math.abs(Math.sin(t * 7)) * 0.04 : 0), z);
    const sm = (a) => a * a * (3 - 2 * a);
    let th = 0;
    if (t > 6.6) th = Math.PI * sm(Math.min(1, (t - 6.6) / 2.2));
    if (t > 11.6) th = Math.PI * (1 - sm(Math.min(1, (t - 11.6) / 0.35)));
    const up = th / Math.PI * 3.2;
    look.set(pos.x + Math.sin(th) * 0.2, 1.5 + up, pos.z - Math.cos(th) * 10);
    cam.position.copy(pos); cam.lookAt(look);
    if (G.shake > 0) { cam.rotation.x += (Math.random() - 0.5) * 0.05; cam.rotation.y += (Math.random() - 0.5) * 0.05; }
    if (t > 11.95) {
      const fw = new THREE.Vector3(0, 0, -1);
      M.g.position.set(pos.x, pos.y - 2.12, pos.z - Math.max(0.55, 1.1 - (t - 11.95) * 3));
      for (const st of M.strands) st.visible = false;
      M.g.rotation.y = 0; M.neck.rotation.set(-0.2, 0, Math.sin(t * 30) * 0.12); M.body.rotation.x = 0.1; M.armL.rotation.set(-0.55, 0, -0.35); M.armR.rotation.set(-0.55, 0, 0.35);
    }
  };
}
function endScreenNormal(n) {
  const { G } = C;
  G.state = 'end'; cut = null;
  document.exitPointerLock && document.exitPointerLock();
  $('end').querySelector('h2').textContent = '탈출했다?';
  $('endTime').innerHTML = `일반 엔딩 · 플레이 시간 ${timeStr()} · 잡힌 횟수 ${F().deaths} · 기억 조각 ${n}/${FRAG_N}<br><br>그날 이후 나는 다시는 야자를 하지 않았다.<br>그런데 왜 매일 밤, 2시 13분에 눈이 떠질까.`;
  $('end').querySelector('.last').textContent = n >= FRAG_N ? '옥상 문은 열려 있었는데.' : '서연이는 아직 학교에 남아 있다. (기억 조각을 모두 모으면...)';
  $('end').style.display = 'flex'; $('hud').style.display = 'none';
}
function endTrue() {
  const { G } = C;
  G.state = 'end'; clearSave(); markDone(1);
  document.exitPointerLock && document.exitPointerLock();
  $('teTime').textContent = `플레이 시간 ${timeStr()} · 잡힌 횟수 ${F().deaths}`;
  $('trueEnd').style.display = 'flex'; $('hud').style.display = 'none';
}

/* ======================= 키 입력 ======================= */
export function key(e) {
  const st = C.G.state;
  if (st === 'mem') return memoryKey(e) || true;
  if (journalKey(e, C, cur, clues)) return true;
  if (st === 'piano') { pianoKey(e); return true; }
  if (st === 'drawers') { drawerKey(e); return true; }
  if (st === 'breaker') { breakerKey(e); return true; }
  if (st === 'mic') { if (e.code === 'KeyE') { C.sub('', 0.01); micSpoken(); } return true; }
  if (st === 'cut' || st === 'roof') return true;
  return false;
}

/* ======================= 매 프레임 ======================= */
const spray = []; let sprayT = 0, hissT = 0, stalkT = 90;
export function update(dt) {
  const { G, P, keys, camera, monster, snd, scene, T } = C, f = F();
  // 컷신 진행
  if (cut) { cut.t += dt; while (cut && cut.events.length && cut.events[0][0] <= cut.t) cut.events.shift()[1](); }
  G.white = Math.max(0, G.white - dt * 0.9);
  // 쇠사슬 떨어짐
  if (chainFall) for (const c of chainFall) {
    c.v.y -= 9.8 * dt; c.p.position.addScaledVector(c.v, dt); c.p.rotation.x += c.r.x * dt; c.p.rotation.y += c.r.y * dt;
    if (c.p.position.y < 0.03) { c.p.position.y = 0.03; c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; c.r.multiplyScalar(0.5); }
  }
  if (G.state === 'roof') { roofUpdate(dt); return; }
  // 그것 속도
  monster.mul = monster.hunt ? 1 : MUL[f.chapter] || 1;
  if (huntPending && G.state === 'play') { const r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2); if (!r || r.name !== '방송실') startHunt(); }
  // 루미놀 뿌리기
  if (G.state === 'play' && f.luminol && keys.KeyR && !P.hidden) {
    sprayT -= dt; hissT -= dt;
    if (hissT <= 0) { hissT = 0.22; snd.spray(); }
    if (sprayT <= 0) {
      sprayT = 0.06;
      const sp = camera.position.clone().addScaledVector(P.lookDir, 1.4);
      emitMist(scene, T, camera.position, P.lookDir);
      for (const b of blood) if (!b.shown && b.pos.distanceTo(sp) < 1.75) {
        b.shown = true; b.mesh.userData.gone = false; b.mesh.visible = true;
        if (b.mesh.userData.locker && lockerSpot.obj && !f.locker) { lockerSpot.obj.active = true; C.sub('13번 사물함 손잡이에 피 묻은 손자국이 떠올랐다.', 3.5); snd.whisper(b.pos); }
      }
    }
  }
  for (const b of blood) if (b.shown && b.t < 1) { b.t = Math.min(1, b.t + dt * 1.5); b.mesh.material.opacity = b.t; }
  for (const m of spray) if (m.visible) { m.userData.life -= dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = Math.max(0, m.userData.life * 0.5); m.scale.setScalar(0.15 + (0.6 - m.userData.life) * 0.6); if (m.userData.life <= 0) m.visible = false; }
  // 기억 조각 회전
  for (const o of frags) if (o.active) { const g = o.data.mesh; g.children[0].rotation.y += dt * 1.5; g.position.y = o.pos.y + Math.sin(G.time * 2 + o.data.i) * 0.04; }
  // 현관: 쇠사슬이 끊어진 뒤 E 누르고 있으면 탈출
  const fo = C.focus();
  if (G.state === 'play' && f.chainBroken && fo && fo.kind === 'front' && keys.KeyE) { G.unlock += dt; if (G.unlock >= 1.2) { G.unlock = 0; endNormal(); } }
  else if (G.state === 'play') G.unlock = Math.max(0, G.unlock - dt * 2);
  // 뒤에서 나타나는 그것 (4장부터)
  if (G.state === 'play' && f.chapter >= 4 && !monster.hunt && monster.state === 'patrol' && !P.hidden) {
    stalkT -= dt;
    if (stalkT <= 0) {
      stalkT = 12;
      if (monster.dist(P.pos) > 18) {
        const pf = floorOfY(P.pos.y + 0.2), bx = P.pos.x - P.lookDir.x * 9, bz = P.pos.z - P.lookDir.z * 9;
        const head = { x: bx, y: pf * FH + 1.8, z: bz };
        if (navWalk(pf, cellOf(bx), cellOf(bz)) && !inStair(bx, bz) && !P.lookingAt(head, 1.2)) {
          monster.pos.set(bx, pf * FH, bz); monster.goTo(P.pos, 'investigate', 1.5);
          snd.whisper({ x: P.pos.x - P.lookDir.x * 2, y: P.pos.y + 1.6, z: P.pos.z - P.lookDir.z * 2 });
          stalkT = (75 + Math.random() * 50) * DIFF.director;
        }
      }
    }
  }
}
function emitMist(scene, T, from, dir) {
  let m = spray.find(s => !s.visible);
  if (!m) {
    if (spray.length >= 40) return;
    m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xcfe4ff, transparent: true, depthWrite: false, opacity: 0.3 }));
    scene.add(m); spray.push(m);
  }
  m.visible = true; m.userData.life = 0.6;
  m.position.copy(from).addScaledVector(dir, 0.35); m.position.y -= 0.15;
  m.userData.v = dir.clone().multiplyScalar(2.2).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4 - 0.4, (Math.random() - 0.5) * 0.6));
}

/* ======================= 컷신 카메라 ======================= */
export function cameraOverride(camera) {
  if (cut && cut.camFn) { cut.camFn(cut.t, camera); camera.updateMatrixWorld(); return cut.jump ? 'jump' : 'free'; }
  if (!cut || cut.cam !== 'lobby') return false;
  const sh = C.G.shake > 0 ? (Math.random() - 0.5) * 0.02 : 0;
  camera.position.set(30 + sh, 1.35, 3.0); camera.lookAt(30, 0.95, 0.55);
  camera.updateMatrixWorld();
  // 쇠사슬 흔들림 (끊어지기 전)
  if (!chainFall) for (const p of chainParts) p.position.x += (Math.random() - 0.5) * 0.01, p.position.y += (Math.random() - 0.5) * 0.008;
  return 'lobby';
}

/* ======================= HUD / 목표 / 지도 ======================= */
// 지금 할 일 [목표, 이유, 안내도 표시]. 이유는 이미 읽거나 들은 것만 적는다
const PLACE = ['내가 앉던 책상', '피아노', '반납 못 한 책', '그날 누웠던 침대'];      // world.js FRAGS 순서
const left = () => PLACE.filter((_, i) => !F().fragGot.includes(i));
const DIGIT_AT = ['3-1 칠판의 주번', '4층 음악실 악보의 참가 번호', '1층 여자화장실 거울의 매점 시간', '4층 강당 스크린의 다음 순서'];
function cur() {
  const f = F(), G = C.G, find = (k) => inter.find(o => o.kind === k && o.active), door = (k) => inter.find(o => o.kind === 'door' && o.data.door.kind === k), note = (k) => inter.find(o => o.data[k]);
  if (G.state === 'roof') return ['난간 앞의 그 애에게 다가가기', ''];
  if (!f.chain) return ['집에 가기: 1층 중앙 현관', '야자는 벌써 끝났고 다들 가 버렸다.', find('front')];
  if (!f.officeOpen) {
    if (!f.notice && !f.guest) return ['1층 교무실에서 현관 열쇠 찾기', '현관 안내문: 열쇠는 교무실 열쇠함에 있다.', note('notice')];
    if (!f.guest) return ['4층 동아리실 뒤져 보기', '교무실 앞 경고장: 괴담 연구 동아리가 도어락 번호를 알아냈다. 4층 동아리실 물건은 아직 그대로다.', note('guest')];
    const no = G.digits.map((d, i) => d === null ? DIGIT_AT[i] : 0).filter(Boolean);
    if (no.length) return [`동아리가 나눠 적은 번호 모으기 (${4 - no.length}/4)`, '비밀 회의록에서 남은 것: ' + no.join(', ') + '.'];
    return ['1층 교무실 도어락 열기', '비밀 회의록: 첫째 자리부터 넷째 자리까지 순서대로.', door('office')];
  }
  if (!f.avKey) return ['교무실 열쇠함 열어 보기', '현관 안내문: 열쇠는 교무실 열쇠함에 있다.', find('avkey')];
  if (!f.avOpen) return ['2층 시청각실 열어 보기', '남은 열쇠는 시청각실 것 하나. 그 잠긴 방에서 누가 학교종을 쳤다.', door('av')];
  if (!f.pianoSolved) return ['시청각실 피아노로 학교종 쳐 보기', f.tuner ? '조율사 메모: 미 건반 안에 종이가 끼었다. 노래 한 곡 치면 빠질 것 같다.' : '아까 빈 방에서 이 피아노가 학교종을 쳤다. 피아노 위에 메모가 있다.', find('pianoPuzzle')];
  if (!f.yakdo) return ['피아노에서 떨어진 종이 줍기', '미 건반 뒤에 끼어 있던 종이다.', find('yakdo')];
  if (!f.luminol) return f.lab ? [`과학실 약품장에서 약품 세 가지 꺼내기 (${f.mix.length}/3)`, '실험 안내문: 수산화나트륨, 루미놀, 과산화수소. 서랍은 왼쪽 위부터 가나다순.', find('chem')] : ['1층 과학실에서 루미놀 만드는 법 찾기', '지민이의 편지: 만드는 법은 과학실 벽에 붙어 있다.', note('lab')];
  if (!f.locker) return blood.some(b => b.shown) ? ['핏자국 따라가기  [R 누르고 있기]', '핏자국이 이어진다. 다친 채로 도망친 거다.'] : ['과학실 약품장 앞에 루미놀 뿌리기  [R 누르고 있기]', '지민이의 편지: 약품장 앞 바닥만 하얗게 바래 있었다.', find('chem')];
  if (f.broadcast) {
    const n = f.fragGot.length;
    if (n < FRAG_N) return [`현관으로 나가기, 아니면 서연이가 두고 온 것 찾기 (${n}/${FRAG_N})`, '스피커에서 서연이가 말했다. 두고 온 것: ' + left().join(', ') + '.', find('front')];
    return ['4층 서쪽 계단 옆 옥상 문으로 가기', f.oldDiary ? '서연이 일기: 옥상에서 교문을 내려다보며 엄마를 기다렸다. 거기서 학교종이 들린다.' : '천장 위에서 누가 학교종을 흥얼거린다.', find('roof')];
  }
  if (!f.power) {
    if (!f.radioTried) return ['3층 방송실에서 테이프 틀기', '서연이 쪽지: 찾은 사람은 방송으로 틀어 줘.', find('radio')];
    if (!f.sawPanel && !f.fuse) return ['1층 창고 주 차단기 확인하기', '방송 장비 스티커: 전원이 안 들어오면 1층 창고 주 차단기를 확인.', find('panel')];
    if (!f.fuse) return ['4층 컴퓨터실에서 예비 퓨즈 찾기', '차단기 안내문: 예비 퓨즈와 배전표는 컴퓨터실 전산 담당 책상에 있다.', find('fuse')];
    return ['1층 창고 차단기 올리기', '차단기 안내문: 전기를 많이 쓰는 곳부터 하나씩. 배전표는 수첩(J)에 있다.', find('panel')];
  }
  return f.bcCount ? ['3층 방송실에서 다시 방송하기', '쇠사슬이 다시 감겼다. 그 애 이름을 한 번 더 불러야 한다.', find('radio')] : ['3층 방송실에서 녹음테이프 틀기', '전기가 들어왔다. 서연이는 다들 듣게 해 달라고 했다.', find('radio')];
}
export const objective = () => cur()[0];
export const reason = () => cur()[1];
export const goal = () => cur()[2] || null;
// 수첩에 적히는 단서. 다 쓴 단서는 빠진다
function clues() {
  const f = F(), d = C.G.digits;
  return [
    [f.chain && !f.avKey, '현관 안내문: 22시가 넘으면 쇠사슬을 채운다. 열쇠는 교무실 열쇠함.'],
    [f.notice && !f.guest, '경고장: 괴담 연구 동아리가 교무실에 몰래 들어갔다. 동아리실은 4층.'],
    [f.guest && !f.officeOpen, '비밀 회의록, 도어락 번호:\n' + DIGIT_AT.map((t, i) => `   ${i + 1}번째  ${t}${d[i] === null ? '' : '  <b>' + d[i] + '</b>'}`).join('\n')],
    [f.duty, '당직 일지(2014. 9. 12. 박태수): 01:40 보건실 확인, 02:40 차단기 내림, 04:00 과학실 바닥 청소.'],
    [f.tuner && !f.pianoSolved, '조율사 메모: 미 건반 안에 접힌 종이. 학교종이면 빠질 것 같다.'],
    [f.oldDiary, '서연이 일기: 무서우면 학교종을 친다. 옥상에서 교문을 보며 엄마를 기다렸다.'],
    [f.yakdo && !f.locker, '지민이의 편지: 과학실 약품장 앞 바닥만 바랬다. 닦아 낸 피도 루미놀로 보인다.'],
    [f.lab && !f.luminol, '실험 안내문: 수산화나트륨 + 루미놀 + 과산화수소. 서랍은 가나다순.'],
    [f.locker && !f.broadcast, '서연이 쪽지: 과학실에서 다쳤다. 그 사람이 차단기를 내렸다. 테이프를 방송으로 틀어 줘. 누가 이름 좀 불러 줬으면.'],
    [f.sawPanel && !f.power && !f.broadcast, '차단기 안내문: 전기를 많이 쓰는 곳부터 하나씩.'],
    [f.fuse && !f.power && !f.broadcast, '배전표 (kW)' + (f.fuse ? loadTable() : '')],
    [f.broadcast && f.fragGot.length < FRAG_N, '스피커 속 서연이: 두고 온 것은 ' + left().join(', ') + '.'],
  ];
}
export function hud() {
  const f = F(), it = [];
  if (f.avKey && !f.avOpen) it.push('시청각실 열쇠');
  if (f.yakdo && !f.luminol) it.push('지민이의 편지', ...f.mix);
  if (f.luminol) it.push('루미놀 용액  [R]');
  if (f.locker && !f.broadcast) it.push('녹음테이프', '명찰: 한서연');
  if (f.fuse && !f.power && !f.broadcast) it.push('예비 퓨즈');
  if (f.broadcast) it.push(`기억 조각 ${f.fragGot.length}/${FRAG_N}`);
  $('inv').innerHTML = it.length ? '<div class="h">소지품</div>' + it.join('<br>') : '';
}
