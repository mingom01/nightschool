// 조작판: 마우스가 잠겨 있으니 전부 자판으로 만진다. draw() 는 html 을, key(e) 는 눌린 자판을 받는다
let C = null, cur = null; const $ = (id) => document.getElementById(id);
export function initUi(ctx) {
  C = ctx; const s = document.createElement('style'); s.textContent = `
  #panel { background: rgba(0,0,0,.62); z-index: 5; font-family: 'Galmuri11', monospace; }
  .pn { width: min(620px, 94vw); background: #1b1d1f; border: 3px solid #45494c; box-shadow: 6px 6px 0 #000; padding: 18px 22px 14px; color: #cfcab8; font-size: 13px; line-height: 1.7; text-align: left; }
  .pn h3 { margin: 0 0 12px; font-size: 14px; font-weight: normal; color: #e6e0cc; } .pn .h { margin-top: 14px; font-size: 11px; color: #8a8674; line-height: 1.8; } .pn .msg { min-height: 22px; margin-top: 10px; color: #e0a050; }
  .pn .row { display: flex; align-items: center; gap: 10px; padding: 7px 10px; border: 2px solid transparent; } .pn .row.on { border-color: #d8b040; background: #26292b; } .pn .row .r { margin-left: auto; color: #e8d9a0; }
  .pn .scr { background: #0c140d; color: #6fd06f; font-size: 24px; letter-spacing: 8px; padding: 12px; text-align: center; border: 2px solid #000; }
  .pn .lv { display: flex; justify-content: center; gap: 22px; margin: 8px 0; } .pn .lv div { width: 62px; text-align: center; padding: 6px 0; border: 2px solid transparent; } .pn .lv .on { border-color: #d8b040; } .pn .lv i { display: block; margin: 4px auto; width: 16px; height: 70px; background: #0c0d0e; position: relative; } .pn .lv i::after { content: ''; position: absolute; left: -6px; width: 28px; height: 18px; background: #a03028; top: 2px; } .pn .lv .dn i::after { top: 50px; background: #56a060; }
  .pn canvas { display: block; margin: 0 auto; image-rendering: pixelated; max-width: 100%; } .pn .paper2 { background: #cfc8ae; color: #28221a; padding: 14px 18px; } .pn .paper2 .row.on { background: #bdb596; border-color: #8a2222; } .pn .paper2 .r { color: #8a1a1a; } .pn .paper2 b { color: #8a1a1a; font-weight: normal; }
  #lidT, #lidB { position: fixed; left: -5%; width: 110%; height: 0; background: #050303; z-index: 2; pointer-events: none; display: none; } #lidT { top: 0; border-radius: 0 0 50% 50% / 0 0 26% 26%; box-shadow: 0 0 40px 30px #050303; } #lidB { bottom: 0; border-radius: 50% 50% 0 0 / 26% 26% 0 0; box-shadow: 0 0 40px 30px #050303; }`;
  document.head.appendChild(s); document.body.insertAdjacentHTML('beforeend', '<div id="panel" class="full"><div class="pn"></div></div><div id="lidT"></div><div id="lidB"></div>');
}
export function openPanel(p) { cur = p; p.msg = ''; C.G.state = 'panel'; $('panel').style.display = 'flex'; redraw(); }
export function closePanel() { if (!cur) return; cur = null; $('panel').style.display = 'none'; if (C.G.state === 'panel') C.G.state = 'play'; }
export const panel = () => cur;
export function redraw() { if (!cur) return; const el = document.querySelector('#panel .pn'); el.innerHTML = `<h3>${cur.title}</h3>${cur.draw()}<div class="msg">${cur.msg || ''}</div><div class="h">${cur.help || ''}${cur.help ? '<br>' : ''}[Q] 닫기</div>`; cur.after && cur.after(el); }
export function panelKey(e) { if (!cur || cur.busy) return; if (e.code === 'KeyQ' || e.code === 'Escape') { C.snd.click(); return closePanel(); } cur.key(e); redraw(); }
const DIR = (e) => /^(ArrowUp|KeyW)$/.test(e.code) ? [0, -1] : /^(ArrowDown|KeyS)$/.test(e.code) ? [0, 1] : /^(ArrowLeft|KeyA)$/.test(e.code) ? [-1, 0] : /^(ArrowRight|KeyD)$/.test(e.code) ? [1, 0] : null;
const OK = (e) => !e.repeat && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter');
export const digit = (e) => { const m = e.code.match(/^(?:Digit|Numpad)(\d)$/); return m && !e.repeat ? +m[1] : -1; };
// 네 자리 숫자판
export function keypad(title, hint, answer, ok, bad) {
  let v = ''; const p = { title, help: '숫자키로 누르기  ·  지우기 Backspace', draw: () => `${hint ? `<div style="margin-bottom:10px">${hint}</div>` : ''}<div class="scr">${v.padEnd(4, '_')}</div>`, key(e) { const d = digit(e); if (e.code === 'Backspace') v = v.slice(0, -1); if (d < 0 || v.length > 3) return; v += d; C.snd.beep(1100 + d * 40, .06); if (v.length < 4) return; if (v === answer) { p.busy = true; C.snd.beep(1500, .1); setTimeout(() => C.snd.beep(2000, .15), 120); setTimeout(() => { closePanel(); ok(); }, 550); } else { v = ''; C.snd.buzz(); p.msg = bad() || '틀렸다.'; } } }; openPanel(p);
}
// 고르는 목록. items() → [{t, r, off}], pick(i)
export function list(title, items, pick, help = '위아래로 고르고 [E]') { let k = 0; const p = { title, help, draw: () => items().map((q, i) => `<div class="row ${i === k ? 'on' : ''}" style="${q.off ? 'opacity:.45' : ''}"><span>${q.t}</span><span class="r">${q.r || ''}</span></div>`).join(''), key(e) { const d = DIR(e), n = items().length; if (d) { k = (k + d[1] + n) % n; C.snd.click(); } if (OK(e)) pick(k, p); } }; openPanel(p); return p; }
export { DIR, OK };
