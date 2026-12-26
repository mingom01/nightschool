// 할 일과 그 이유를 보여 주는 곳 (1장·3장 공용): 안내도 위 두세 줄, 수첩(J)
export function drawGoal(g, obj, why, x, y, maxW) {
  g.textAlign = 'left'; g.fillStyle = '#6a1414'; g.font = '12px Galmuri11, monospace';
  if (obj) g.fillText('목표: ' + obj, x, y);
  g.fillStyle = '#4a4030'; g.font = '11px Galmuri11, monospace';
  let line = '', k = 0;
  for (const w of String(why || '').split(' ')) {
    if (line && g.measureText(line + ' ' + w).width > maxW) { g.fillText(line, x, y + 15 + 14 * k++); line = w; } else line = line ? line + ' ' + w : w;
  }
  if (line) g.fillText(line, x, y + 15 + 14 * k);
}
// 후보만 알 때: 정답 자리 대신 물음표
export function drawMaybe(g, list) {
  g.fillStyle = '#a01e1e'; g.font = 'bold 15px Galmuri11, monospace'; g.textAlign = 'center';
  for (const [x, y] of list) g.fillText('?', x, y + 5);
  g.textAlign = 'left';
}
let open = false;
// 수첩: 지금 할 일 + 아직 쓸모 있는 단서. clues = [보일 조건, 글]
export function journalKey(e, C, cur, clues) {
  const st = C.G.state;
  if (st !== 'note') open = false;
  if (e.code !== 'KeyJ' || e.repeat) return false;
  if (st === 'note' && open) { open = false; C.G.state = 'play'; document.getElementById('note').style.display = 'none'; return true; }
  if (st !== 'play') return false;
  const [obj, why] = cur(), L = clues().filter(c => c[0]).map(c => '· ' + c[1]);
  C.snd.paper(); C.showNote('수첩', (obj ? `<b>${obj}</b>\n${why || ''}\n\n` : '') + (L.length ? L.join('\n') : '아직 적은 게 없다.')); open = true;
  return true;
}
