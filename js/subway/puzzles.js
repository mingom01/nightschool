// 4장 퍼즐: 배관, 전환기, 무전 테이프, 보고서
import * as THREE from '../../lib/three.module.min.js';
import { K } from './codes.js';
import { props } from './world.js';
import { FH } from '../level.js';
import { openPanel, closePanel, digit, DIR, OK } from './ui.js';
import { txt } from './tex.js';
import { talk } from './talk.js';
let C, S; const F = () => S.F();
export function initPz(ctx, s) { C = ctx; S = s; const g = new THREE.PlaneGeometry(.035, .16), m = new THREE.MeshBasicMaterial({ color: 0x9ab8c0, transparent: true, opacity: .7, side: THREE.DoubleSide }); for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.userData.dynamic = true; q.visible = false; for (let k = 0; k < 16; k++) { const p = new THREE.Mesh(g, m); p.userData.t = k / 16; p.userData.a = (k * 7 % 16) / 16 - .5; q.add(p); } C.scene.add(q); props.spray.push(q); } }
export function setup() { const f = F(); f.vopen ||= Array(8).fill(true); f.lev ||= K.other[0].slice(); props.pipes.forEach((p, i) => { const b = K.burst.includes(i + 1) && !f.drained; p.pd.userData.gone = !b; p.pd.visible = b; }); K.burst.forEach((n, i) => { const p = props.pipes[n - 1], q = props.spray[i]; q.position.copy(p.p); q.rotation.y = Math.atan2(p.n.x, p.n.z); q.userData.f = p.f; }); lever3d(); }
export function dry() { props.pipes.forEach(p => { p.pd.userData.gone = true; p.pd.visible = false; }); }
export const pipesKnown = () => (F().burst || []).length >= 3;
let hs = 0;
export function update(dt) {
  const on = C.G.st === 2 && !F().drained, P = C.P.pos; hs -= dt; let near = null, nd = 99;
  for (const q of props.spray) { q.visible = on && Math.abs(P.y - q.userData.f * FH) < 2.2; if (!q.visible) continue; const d = Math.hypot(P.x - q.position.x, P.z - q.position.z); if (d < nd) { nd = d; near = q; } for (const p of q.children) { const t = p.userData.t = (p.userData.t + dt * 1.5) % 1; p.position.set(p.userData.a * t * .8, .1 * t - t * t * 1.35, t * .95); p.rotation.x = -1.2 + t * 1.2; } }
  if (near && nd < 9 && hs <= 0 && C.snd.ctx) { hs = .5; const s = C.snd, n = s.src(s.white), b = s.filt('bandpass', 3600, .6), g = s.gain(0, s.pan(near.position)); n.connect(b); b.connect(g); g.gain.setValueAtTime(.0001, s.t); g.gain.linearRampToValueAtTime(.7, s.t + .2); g.gain.linearRampToValueAtTime(.0001, s.t + .75); n.start(s.t, Math.random()); n.stop(s.t + .8); }
}
export function pipe(o) {
  const f = F(), n = o.data.i + 1, L = f.pipes ||= []; if (!L.includes(o.data.i)) L.push(o.data.i); if (f.drained) return C.sub(`${n}번 배관. 물이 안 샌다.`, 2.5);
  if (K.burst.includes(n)) { const b = f.burst ||= []; if (!b.includes(n)) b.push(n); C.sub(`${n}번 배관이 터졌다. 물이 줄줄 샌다. (터진 배관 ${b.length} / 3)`, 3.5); } else C.sub(`${n}번 배관. 녹은 슬었는데 멀쩡하다.`, 2.5); S.save();
}
/* ---- 배관 조작반 ---- */
const N = { S: [34, 80], A: [120, 34], B: [120, 126], C: [230, 34], D: [230, 126], E: [316, 80] }, E = [['S', 'A'], ['S', 'B'], ['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E']];
export function valves(ok) {
  const f = F(), v = f.vopen; let k = 0;
  openPanel({
    title: '배수 펌프실 배관 조작반', help: '숫자 1~8: 밸브 열고 잠그기  ·  [E] 펌프 돌리기<br>터진 배관을 잠그고, 지하보도에서 배수구까지 물길을 하나만 남긴다.', draw: () => '<canvas width="350" height="164" style="width:525px"></canvas>',
    after(el) {
      const g = el.querySelector('canvas').getContext('2d'); g.fillStyle = '#26332f'; g.fillRect(0, 0, 350, 164);
      E.forEach(([a, b], i) => { const [x, y] = N[a], [p, q] = N[b], bu = (f.burst || []).includes(i + 1); g.lineWidth = 7; g.strokeStyle = v[i] ? '#4aa0b8' : '#46504c'; g.beginPath(); g.moveTo(x, y); g.lineTo(p, q); g.stroke(); const mx = (x + p) / 2, my = (y + q) / 2; g.fillStyle = v[i] ? '#d8e8e8' : '#7a2a24'; g.fillRect(mx - 9, my - 9, 18, 18); txt(g, String(i + 1), mx, my + 6, v[i] ? '#122' : '#f0d8d0', 14, 'center'); if (bu) txt(g, '터짐', mx, my + 21, '#ff9a5a', 9, 'center'); });
      for (const n in N) { const [x, y] = N[n]; g.fillStyle = '#c8c4b0'; g.fillRect(x - 5, y - 5, 10, 10); } txt(g, '지하보도', 36, 106, '#c8c4b0', 10, 'center'); txt(g, '배수구', 316, 106, '#c8c4b0', 10, 'center');
    },
    key(e) {
      const d = digit(e); if (d >= 1 && d <= 8) { v[d - 1] = !v[d - 1]; C.snd.clunk(); this.msg = `${d}번 밸브를 ${v[d - 1] ? '열었다' : '잠갔다'}.`; S.save(); return; } if (!OK(e)) return;
      const op = v.map((q, i) => q ? i + 1 : 0).filter(Boolean); if (op.length === K.path.length && op.every(n => K.path.includes(n))) { closePanel(); return ok(); }
      C.snd.buzz(); const m = S.bad('valve'), path = K.path.every(n => op.includes(n)); this.msg = (op.some(n => K.burst.includes(n)) ? '펌프가 헛돈다. 터진 데로 물이 샌다.' : path ? '펌프가 헛돈다. 물이 갈라지는 데가 있다.' : '물이 배수구까지 안 간다.') + (m ? ' ' + m.replace('틀렸다. ', '') : '');
    },
  });
}
/* ---- 전환기 ---- */
function lever3d() { props.levers.forEach((g, i) => { g.rotation.x = F().lev[i] ? -.45 : .4; }); }
export function levers(ok) {
  const f = F(), v = f.lev, w = (a) => a.join() === v.join(); let k = 0;
  openPanel({
    title: '선로 전환 조작대', help: '숫자 1~5: 전환기 당기고 밀기  ·  [E] 진로 정하기', draw: () => `<div class="lv">${v.map((q, i) => `<div class="${q ? 'dn' : ''}">${i + 1}호<i></i>${q ? '당김' : '밈'}</div>`).join('')}</div>`,
    key(e) { const d = digit(e); if (d >= 1 && d <= 5) { v[d - 1] = 1 - v[d - 1]; C.snd.clunk(); lever3d(); S.save(); return; } if (!OK(e)) return; if (w(K.good)) { closePanel(); C.snd.clunk(); return ok(); } C.snd.buzz(); const m = S.bad('lever'); this.msg = (w(K.route) ? '미개통 구간 쪽으로 맞춰졌다. 신호는 빨간불이다.' : w(K.other[0]) ? '비오는역 쪽 진로다.' : w(K.other[1]) ? '차고 쪽 진로다.' : '아무 신호도 안 바뀐다.') + (m ? ' ' + m.replace('틀렸다. ', '') : ''); },
  });
}
/* ---- 무전 테이프 ---- */
const TAPE = [['기관사', '막차, 비오는역 지났습니다. 선로에 물이 고였는데 그냥 가도 됩니까?'], ['관제실', '그냥 오세요. 갈림역에서 진로 열어 놨습니다.'], ['기관사', '갈림역 지났는데 길이 다릅니다. 종점 쪽이 아닌데요.'], ['기관사', '앞이 막혔습니다. 여기 공사 구간이에요. 물이 문턱까지 왔습니다. 관제실 나와 주세요.'], ['기관사', '손님들은 뒤로 다 내보냈습니다. 열차에는 저만 있습니다. 관제실, 두 번째 부릅니다.'], ['기관사', '세 번째 부릅니다. 어머니가 종점에서 기다리세요. 조금 늦는다고만 전해 주세요.']];
export function deck(ok) {
  let sq = [], k = 0;
  openPanel({
    title: '무전 녹음기  (토막 난 테이프 여섯 개)', help: '위아래로 고르고 [E]로 먼저 들을 순서대로 넣기  ·  다시 누르면 빼기', draw: () => K.lines.map((n, i) => `<div class="row ${i === k ? 'on' : ''}" style="padding:5px 10px"><span style="color:#8a8674;width:44px;flex:none">${TAPE[n][0]}</span><span>${TAPE[n][1]}</span><span class="r">${sq.includes(i) ? sq.indexOf(i) + 1 : ''}</span></div>`).join(''),
    key(e) {
      const d = DIR(e); if (d) { k = (k + d[1] + 6) % 6; C.snd.click(); } if (!OK(e)) return; if (sq.includes(k)) { sq = sq.filter(q => q !== k); return; } sq.push(k); C.snd.click(); if (sq.length < 6) return;
      if (sq.every((r, i) => K.lines[r] === i)) { closePanel(); C.snd.beep(700, .1); talk(TAPE.map(([w, t]) => [w === '관제실' ? '역장' : w, t, 2 + t.length * .1]), ok); return; } sq = []; C.snd.buzz(); const m = S.bad('deck'); this.msg = '말이 이어지지 않는다. 빼서 다시 넣자.' + (m ? ' ' + m.replace('틀렸다. ', '') : '');
    },
  });
}
/* ---- 사고 보고서 ---- */
const Q = [['막차가 미개통 구간으로 간 까닭', ['기관사가 길을 잘못 들었음', '전환기가 저절로 고장 났음', '관제실이 전환기를 반대로 넣으라고 시켰음'], 2], ['물이 찼다는 전화', ['받은 적 없음', '한 번 받았으나 늦었음', '두 번 받고도 막차를 안 세웠음'], 2], ['기관사는', ['막차를 두고 무단이탈함', '손님을 다 내보내고 끝까지 남았음', '운전 중에 졸았음'], 1]];
export function report(ok) {
  const f = F(), know = f.locker && f.e1 && f.e2 && f.deck, v = [0, 0, 0, -1, -1]; let k = 0; C.snd.paper();
  const need = [[!f.locker, '기관사 이름'], [!f.deck, '그날 무전'], [!f.e1, '물이 찼다는 전화를 몇 번 했는지'], [!f.e2, '전환기를 누가 바꾸라고 했는지']].filter(q => q[0]).map(q => q[1]);
  const nm = (i) => v[3 + i] < 0 ? '■' : K.syl[i][v[3 + i]], row = (i, t, r) => `<div class="row ${know && i === k ? 'on' : ''}" style="padding:4px 8px"><span>${t}</span><span class="r">${know && i === k && i < 5 ? '◀ ' : ''}${r}${know && i === k && i < 5 ? ' ▶' : ''}</span></div>`;
  openPanel({
    title: '사고 보고서  1997. 12. 19.', help: know ? '위아래: 칸 옮기기  ·  좌우: 고쳐 쓰기  ·  맨 아래 칸에서 [E]' : '아직 고칠 수 없다.',
    draw: () => `<div class="paper2">작성  관제사 최명식<br><br>${Q.map((q, i) => row(i, q[0], q[1][v[i]])).join('')}${row(3, '기관사 성', nm(0))}${row(4, '기관사 이름 첫 글자', nm(1))}<div style="padding:4px 8px">기관사: <b>${nm(0)}${nm(1)}${know ? '동' : '■'}</b></div>${know ? row(5, '이대로 고쳐 쓰기', '[E]') : ''}</div>${know ? '' : `<div style="margin-top:10px">전부 기관사 탓으로 적혀 있다. 고치려면 이걸 알아야 한다: <span style="color:#e8d9a0">${need.join(', ')}</span></div>`}`,
    key(e) {
      if (!know) return; const d = DIR(e); if (d) { if (d[1]) k = (k + d[1] + 6) % 6; else if (k < 5) { const n = k < 3 ? 3 : K.syl[k - 3].length; v[k] = (Math.max(v[k], d[0] < 0 && v[k] < 0 ? 0 : v[k]) + d[0] + n) % n; } C.snd.click(); } if (!OK(e)) return; if (k !== 5) { k++; return; }
      if (v.slice(3).includes(-1)) { this.msg = '이름 칸이 비어 있다.'; return; } const w = Q.filter((q, i) => v[i] !== q[2]).length + (nm(0) + nm(1) + '동' !== K.name ? 1 : 0); if (!w) { closePanel(); return ok(); } C.snd.buzz(); const m = S.bad('report'); this.msg = `잉크가 번지더니 글씨가 지워졌다. 사실이 아닌 게 ${w}개 있다.` + (m ? ' ' + m.replace('틀렸다. ', '') : '');
    },
  });
}
