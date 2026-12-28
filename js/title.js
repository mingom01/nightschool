// 처음 화면 (세 장 공용). 배경은 각 장의 실제 장면(title_scenes.js)이고 여기는 고르는 부분만
import { CHAPTERS, progress, isDone } from './chapters.js';
import { DIFF, DIFF_PRESETS } from './monster.js';

const $ = (id) => document.getElementById(id), me = CHAPTERS.find(c => c.n === +document.body.dataset.ch) || CHAPTERS[0], root = $('title');
const KEYS = [['W A S D', '이동'], ['Shift', '달리기'], ['C', '웅크리기'], ['F', '손전등'], ['E', me.n === 5 ? '살펴보기' : '살펴보기, 숨기'], ...(me.n === 5 ? [['Space', '누워서 눈 감기']] : [['M', '안내도 (누르고 있기)']]), ['J', '수첩'], ...(me.n === 2 ? [['H', '힌트']] : me.n === 3 ? [['Q', '도윤이 부르기']] : [])];
const keyTable = KEYS.map(([k, t]) => `<div><i>${k}</i>${t}</div>`).join('');

const css = document.createElement('style');
css.textContent = `
#title { background: none; cursor: default; justify-content: flex-start; font-family: 'Galmuri11', monospace; }
#title button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; border-radius: 0; text-align: left; }
#title button:focus { outline: none; } #title button:focus-visible { box-shadow: 0 0 0 2px #000, 0 0 0 4px #e9e3cf; }
#tmenu { position: absolute; top: 58%; left: 50%; width: 396px; max-width: calc(100vw - 32px); margin-left: calc(max(-198px, -50vw + 16px)); }
#tpick { display: flex !important; width: 100%; align-items: center; height: 46px; padding: 0 14px !important; background: #0c0e0d !important; color: #e9e3cf !important; font-size: 16px !important; }
#tpick .no { color: #9c9683; width: 44px; } #tpick .nm { flex: 1; } #tpick .ar { width: 0; height: 0; border: 5px solid transparent; border-top-color: #9c9683; border-bottom: 0; }
#title.open #tpick .ar { transform: rotate(180deg); } #tpick:hover { background: #1b1f1d !important; }
#tgo { display: flex; gap: 6px; margin-top: 6px; }
#tgo button { flex: 1; height: 50px; text-align: center; font-size: 16px; background: #0c0e0d; color: #cfc8b2; }
#tgo button:hover { background: #2a2f2c; color: #fff; }
#tgo button.main { background: #e4dcc4; color: #17150f; } #tgo button.main:hover { background: #fff8e2; color: #000; }
#tgo button:disabled { color: #6a665a; background: #0c0e0d; cursor: default; }
#tinfo { margin-top: 6px; padding: 11px 14px; background: rgba(12,14,13,.82); font-size: 12px; line-height: 1.75; color: #a9a28d; text-align: left; }
#tinfo b { color: #e9e3cf; font-weight: normal; } #tinfo:empty { display: none; } #tinfo .r { float: right; }
#tinfo .ask { display: flex; gap: 18px; margin-top: 6px; } #tinfo .ask button { color: #e9e3cf; text-decoration: underline; text-underline-offset: 4px; } #tinfo .ask button:hover { color: #fff; }
#tlist { display: none; position: absolute; left: 0; right: 0; top: 48px; max-height: min(300px, 38vh); overflow-y: auto; background: #0c0e0d; z-index: 2; scrollbar-width: thin; scrollbar-color: #56534a #0c0e0d; }
#title.open #tlist { display: block; } #title.open #tgo, #title.open #tinfo { visibility: hidden; }
#tlist button { display: flex; width: 100%; align-items: center; min-height: 44px; padding: 0 14px; font-size: 14px; color: #cfc8b2; }
#tlist .no { width: 44px; color: #9c9683; } #tlist .nm { flex: 1; } #tlist .st { font-size: 12px; color: #9c9683; }
#tlist button:hover, #tlist button:focus-visible { background: #e4dcc4; color: #17150f; box-shadow: none !important; } #tlist button:hover span, #tlist button:focus-visible span { color: #17150f; }
#tlist button.on .nm::after { content: ''; display: inline-block; width: 6px; height: 6px; margin-left: 10px; background: #d9c68c; vertical-align: middle; }
#tset { position: absolute; right: 22px; bottom: 18px; font-size: 13px; color: #b5ae99; text-shadow: 1px 1px 0 #000; } #title button#tsetB { padding: 8px 10px; background: #0c0e0d; } #title button#tsetB:hover { color: #fff; }
#tpanel { display: none; position: absolute; right: 0; bottom: 42px; width: 290px; padding: 16px 18px; background: #0c0e0d; color: #cfc8b2; text-align: left; font-size: 12px; }
#title.set #tpanel { display: block; } #tpanel h4 { margin: 0 0 8px; font-size: 12px; font-weight: normal; color: #9c9683; } #tpanel h4 + * { margin-bottom: 16px; }
#diff { display: flex; gap: 4px; } #title #diff button { flex: 1; height: 32px; text-align: center; background: #202420; } #title #diff button.on { background: #e4dcc4; color: #17150f; } #sens { width: 100%; accent-color: #d9c68c; display: block; }
.keys { display: grid; grid-template-columns: 1fr; line-height: 1.95; } .keys i { display: inline-block; width: 78px; font-style: normal; color: #e9e3cf; }
#pause .keys { margin-top: 26px; font-size: 12px; color: #9c9683; text-align: left; }
@media (max-height: 560px) { #tmenu { top: 44%; } }`;
document.head.appendChild(css);
root.innerHTML = `<div id="tmenu"><button id="tpick" aria-haspopup="listbox"><span class="no">${me.n}장</span><span class="nm">${me.name}</span><span class="ar"></span></button>
<div id="tgo"></div><div id="tinfo"></div><div id="tlist"></div></div>
<div id="tset"><div id="tpanel"><h4>난이도</h4><div id="diff"><button data-d="easy">쉬움</button><button data-d="normal">보통</button><button data-d="hard">어려움</button></div><h4>마우스 감도</h4><input id="sens" type="range" min="0.3" max="2.5" step="0.1" value="1"><h4>조작</h4><div class="keys" style="margin:0">${keyTable}</div></div><button id="tsetB">설정</button></div>`;
$('pause').insertAdjacentHTML('beforeend', `<div class="keys">${keyTable}</div>`);
$('loading').textContent = `${me.n}장  ${me.name}`; document.title = me.n === 1 ? '야간자율학습' : me.name;

/* 난이도, 감도 */
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
function setDiff(d) { d = DIFF_PRESETS[d] ? d : 'normal'; Object.assign(DIFF, DIFF_PRESETS[d]); document.querySelectorAll('#diff button').forEach(b => b.classList.toggle('on', b.dataset.d === d)); ls('nightschool_diff', d); }
setDiff(ls('nightschool_diff') || 'normal'); $('diff').onclick = (e) => { const b = e.target.closest('button'); if (b) setDiff(b.dataset.d); };
$('sens').value = ls('nightschool_sens') || 1; $('sens').oninput = () => ls('nightschool_sens', $('sens').value);

/* 처음부터 / 이어하기 */
let begin = null; const pg = progress(me);
function info() {
  if (!pg) return $('tinfo').innerHTML = isDone(me) ? '끝까지 본 장이다.' : '';
  $('tinfo').innerHTML = `<span class="r">${pg.when}</span><b>${pg.name}</b>${pg.goal ? `<br>할 일: ${pg.goal}` : ''}`;
}
$('tgo').innerHTML = pg ? '<button id="bNew">처음부터</button><button id="bCont" class="main">이어하기</button>' : '<button id="bNew" class="main">처음부터</button><button id="bCont" disabled>이어하기</button>';
info();
const go = (cont) => { if (!begin) return; const b = begin; begin = null; root.classList.remove('open', 'set'); b(cont); };
$('bCont').onclick = () => go(true);
$('bNew').onclick = (e) => {
  if (!pg || !e.isTrusted) return go(false);
  $('tinfo').innerHTML = `처음부터 하면 <b>${pg.name}</b>까지 한 기록이 지워진다.<div class="ask"><button id="yes">지우고 시작</button><button id="no">취소</button></div>`;
  $('yes').onclick = () => go(false); $('no').onclick = info;
};

/* 장 고르기 */
$('tlist').innerHTML = CHAPTERS.map(c => { const p = progress(c); return `<button data-n="${c.n}" class="${c === me ? 'on' : ''}"><span class="no">${c.n}장</span><span class="nm">${c.name}</span><span class="st">${p ? p.name : isDone(c) ? '끝까지 봄' : ''}</span></button>`; }).join('');
const open = (v) => { root.classList.toggle('open', v); if (v) root.classList.remove('set'); };
$('tpick').onclick = () => open(!root.classList.contains('open'));
$('tlist').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const c = CHAPTERS.find(q => q.n === +b.dataset.n); if (c === me) return open(false); $('loading').textContent = `${c.n}장  ${c.name}`; $('loading').style.display = 'flex'; $('loading').style.zIndex = 20; location.href = c.file; };
$('tsetB').onclick = () => { root.classList.toggle('set'); open(false); };
root.addEventListener('pointerdown', (e) => { if (!e.target.closest('#tmenu')) open(false); if (!e.target.closest('#tset')) root.classList.remove('set'); });
addEventListener('keydown', (e) => {
  if (root.style.display !== 'flex' || !begin) return;
  if (e.code === 'Escape') { open(false); root.classList.remove('set'); return; }
  if (!/^Arrow(Up|Down|Left|Right)$/.test(e.code) || e.target.id === 'sens') return;
  const L = [...root.querySelectorAll(root.classList.contains('open') ? '#tpick, #tlist button' : '#tmenu button')].filter(b => !b.disabled && b.offsetParent && getComputedStyle(b).visibility !== 'hidden'), i = L.indexOf(document.activeElement);
  L[(i + (/Up|Left/.test(e.code) ? -1 : 1) + L.length) % L.length]?.focus(); e.preventDefault();
});
export function showTitle(onBegin) { begin = onBegin; $('loading').style.display = 'none'; root.style.display = 'flex'; }
