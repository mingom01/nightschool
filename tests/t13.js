// 1장·3장 자동 완주 점검. 저장은 격리됨. import('/tests/t13.js').then(m => m.ch1()) / m.ch3()
import * as SB from './sandbox.js';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let N, LV; const log = window.LOG13 = [], notes = window.NOTES13 = {};
const say = (...a) => log.push(a.join(' '));
const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); };
const calm = () => { for (const m of N.monsters || [N.monster]) if (m) { m.state = 'dormant'; m.hunt = false; m.pos.set(100, 0, 100); } };
const st = (n = 2, dt = .03) => { for (let i = 0; i < n; i++) { calm(); N.step(1, dt); } };
export async function setup() { await SB.ready(); N = window.__ns; LV = await import('/js/level.js'); document.getElementById('bNew').click(); await wait(600); N.G.paused = true; N.G.flags.deaths = 0; return N; }
// 실제로 걸어갈 수 있는 자리에서 바라봤을 때 초점이 잡히는지까지 확인하고 E
export async function use(o, name) {
  if (!o) { say('X 없음:', name); return false; }
  for (let t = 0; t < 400 && N.G.state !== 'play'; t++) { st(1); if (N.G.state === 'note') key('KeyE'); if (N.G.state === 'mem') key('KeyE'); await wait(20); }
  const f = o.f, b = f * LV.FH;
  for (const R of [1.0, 1.3, .8, 1.6, 1.9, .6]) for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, x = o.pos.x + Math.sin(a) * R, z = o.pos.z + Math.cos(a) * R;
    if (!LV.navWalk(f, LV.cellOf(x), LV.cellOf(z))) continue;
    const eye = b + 1.6; N.tp(x, b, z, Math.atan2(x - o.pos.x, z - o.pos.z)); N.P.pitch = Math.atan2(o.pos.y - eye, Math.hypot(x - o.pos.x, z - o.pos.z)); st(3);
    if (N.focusObj() === o) { N.interact(); say('o', name || o.label, '거리', R); await wait(30); if (N.G.state === 'note') { notes[name || o.label] = document.getElementById('noteBody').innerText; } return true; }
  }
  say('X 초점 안 잡힘:', name || o.label, o.pos.x.toFixed(1), o.pos.y.toFixed(1), o.pos.z.toFixed(1), 'f' + f, 'active', o.active); return false;
}
const by = (k) => N.inter.find(o => o.kind === k && o.active), lab = (l) => N.inter.find(o => o.label === l && o.kind === 'note'), data = (k) => N.inter.find(o => o.data[k]);
const door = (k) => N.inter.find(o => o.kind === 'door' && o.data.door.kind === k);
const obj = () => say('  목표:', N.story.objective(), '|', N.story.reason());
const run = async (pred, sec = 30) => { for (let i = 0; i < sec * 20 && !pred(); i++) { st(2); await wait(25); } return pred(); };
const digits = async (s) => { for (const c of s) { key('Digit' + c); await wait(15); } await wait(700); };
const close = () => { if (N.G.state === 'note') key('KeyE'); };
async function hold(o, name, pred) { await use(o, name); N.keys.KeyE = true; for (let i = 0; i < 200 && !pred(); i++) { st(1); await wait(4); } N.keys.KeyE = false; say(pred() ? 'o 누르기' : 'X 누르기', name); }

export async function ch1(early = false) {
  await setup(); const F = N.G.flags, W = await import('/js/world.js'); obj();
  if (early) { await use(N.inter.find(o => o.data.clue === 0), '먼저 본 칠판'); say('  회의록 전 숫자', JSON.stringify(N.G.digits)); }
  await use(by('front'), '현관'); await wait(100); obj();
  await use(door('office'), '도어락'); key('KeyE'); await use(data('notice'), '경고장'); close(); obj();
  await use(data('guest'), '회의록'); close(); await wait(400); say('  숫자', JSON.stringify(N.G.digits)); obj(); await use(lab('괴담 정리 노트')); close();
  N.tp(25, 3 * LV.FH, 12, 0); st(10);
  for (let i = 0; i < 4; i++) { await use(N.inter.find(o => o.data.clue === i), '번호' + i); close(); }
  obj(); await use(door('office'), '도어락'); await digits(N.code().join('')); say('  열림', F.officeOpen);
  await use(data('duty'), '당직 일지'); close(); await use(by('avkey'), '열쇠'); obj();
  for (const l of ['낡은 일기장', '보건 일지', '급식 식단표', '그리다 만 자화상', '음악 수행평가지', '켜진 모니터']) { await use(lab(l)); close(); }
  await use(door('av'), '시청각실'); obj(); await use(by('pianoPuzzle'), '피아노'); for (const n of [5, 5, 6, 6, 5, 5, 3]) { key('Digit' + n); await wait(20); }
  await run(() => by('yakdo'), 12); await use(by('yakdo'), '편지'); close(); obj(); await use(data('lab'), '실험 안내문'); close(); obj();
  await use(by('chem'), '약품장'); say('  서랍', F.chem.map((c, i) => F.blank.includes(i) ? '[' + c + ']' : c).join(' '));
  for (const n of ['수산화나트륨', '루미놀', '과산화수소']) { const i = F.chem.indexOf(n); for (let k = 0; k < 3; k++) { key('ArrowUp'); key('ArrowLeft'); } key('ArrowLeft'); for (let k = 0; k < (i >> 2); k++) key('ArrowDown'); for (let k = 0; k < i % 4; k++) key('ArrowRight'); key('Space'); }
  say('  루미놀', F.luminol); obj();
  const L = W.lockerSpot; N.tp(L.x - 1.3, L.y, L.z, -Math.PI / 2); N.P.pitch = -.4; N.keys.KeyR = true; for (let i = 0; i < 60; i++) st(1); N.keys.KeyR = false; say('  사물함 드러남', L.obj.active);
  await use(L.obj, '13번 사물함'); close(); obj(); await use(by('radio'), '방송 장비'); close(); obj(); await use(by('panel'), '차단기'); close(); obj(); await use(by('fuse'), '퓨즈'); close(); obj();
  await use(by('panel'), '차단기'); say('  배전표', JSON.stringify(F.load)); window.SHOT13 = 1; const sum = F.load.map(a => a[0] + a[1]); for (const i of [0, 1, 2, 3].sort((a, b) => sum[b] - sum[a])) { key('Digit' + (i + 1)); await wait(30); } await wait(700); say('  전기', F.power); obj();
  await use(by('radio'), '방송'); await run(() => N.G.state === 'mic', 30); key('KeyE'); await run(() => F.broadcast && N.G.state === 'play', 30); obj();
  for (const o of W.frags) { await use(o, '기억'); for (let i = 0; i < 80 && N.G.state === 'mem'; i++) { key('KeyE'); await wait(60); } }
  await wait(900); obj(); await use(by('roof'), '옥상 문'); N.keys.KeyW = true; await run(() => N.G.state === 'end', 60); N.keys.KeyW = false; say('  끝 상태', N.G.state); say('DONE'); return log;
}
export async function ch3(peek = true) {
  await setup(); const F = N.G.flags, S = N.story, D = S.debug; await run(() => N.G.state === 'play', 40); say('  코드', JSON.stringify(S.codes)); obj();
  if (peek) { await use(lab('방명록')); close(); } N.tp(38, 6.4, 16, 0); st(20); await wait(100);
  await use(lab('투숙객 명부')); close(); await use(by('cctv'), 'CCTV'); close(); obj();
  F.split = true; F.frontSlam = true; F.phase = 'search'; D.friend.state = 'hidden'; F.reply = true; obj();
  await use(by('dphone'), '휴대폰'); close(); F.seek = 3; obj(); await use(door('shutter'), '셔터'); obj(); await use(lab('직원 근무표')); close(); obj(); await use(by('memo'), '수첩'); close(); await run(() => by('karaoke'), 12); obj(); await use(by('karaoke'), '노래방'); close();
  await run(() => D.st().ambushT > 0, 20); await run(() => D.st().ambushT <= 0, 90); obj(); { const H = (await import('/js/motel/world.js')).props.homeless; N.tp(H.bed.x - 2.5, H.f * LV.FH, H.bed.z, 0); await run(() => F.homeless, 20); }
  obj(); await use(by('keyring'), '열쇠꾸러미'); close(); await hold(door('shutter'), '셔터 열기', () => F.shutterOpen); obj(); await use(by('camcorder'), '캠코더'); close(); await wait(450); obj(); await use(by('boltcutter'), '볼트커터'); obj();
  await hold(door('padlock'), '자물쇠', () => F.padlockCut); st(5); obj(); await hold(by('friend'), '밧줄', () => F.friendFree); D.friend.state = 'follow'; obj(); await use(by('bear'), '곰인형'); close(); obj(); await use(by('keybox'), '열쇠 보관함'); close(); obj();
  await use(lab('문에 붙은 쪽지')); close(); obj(); await use(lab('식당 메모')); close(); await use(lab('이씨가 남긴 쪽지')); close(); obj(); await use(lab('린넨 장부')); close(); obj(); await use(lab('달력')); close(); await use(lab('신문 기사')); close();
  await use(door('keypad'), '사장실 도어락'); await digits(S.codes.boss); say('  사장실', F.bossOpen); await use(lab('사장의 일기')); close(); await use(by('vipkey'), 'VIP 열쇠'); obj(); await use(door('vipkey'), 'VIP실'); st(5); await use(lab('접대 장부')); close(); await use(lab('비디오테이프 선반')); close(); obj();
  await use(by('safe'), '금고'); await digits(S.codes.safe); say('  금고', F.safeOpen); if (N.G.state === 'note') notes['금고 안'] = document.getElementById('noteBody').innerText; close(); obj(); await use(door('key504'), '504호'); obj(); await use(by('candles'), '생일초'); obj(); await use(by('cake'), '케이크'); obj(); await use(by('girlbed'), '곰인형 돌려주기'); await run(() => by('masterkey'), 20); await use(by('masterkey'), '마스터키'); obj(); await use(by('bossbox'), '504 상자'); close(); obj();
  await hold(door('front'), '현관', () => F.frontOpen); N.tp(38, 6.4, 8, 0); st(5); obj(); say('  phase', F.phase, 'hole', F.realHole); const H = N.inter.filter(o => o.kind === 'hole'); await hold(H[F.realHole], '개구멍', () => F.phase === 'ending'); await run(() => N.G.state === 'end', 20); say('  끝 상태', N.G.state, document.getElementById('endTime').textContent); say('DONE'); return log;
}
