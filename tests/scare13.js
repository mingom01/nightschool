// 1장·3장: 놀람 화면(윗줄)과 추격 화면(아랫줄) 비교. import('/tests/scare13.js').then(m => m.go())
import { setup } from './t13.js';
export async function go() {
  const N = await setup(), G = N.G, m = N.monster || N.monsters[0], cv = document.createElement('canvas'), W = 300, H = 225, g = cv.getContext('2d'); cv.width = W * 4; cv.height = H * 2;
  cv.id = 'strip'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100%'; const shot = (i, j, t) => { g.drawImage(N.renderer.domElement, i * W, j * H, W, H); g.fillStyle = '#fff'; g.fillText(t, i * W + 5, j * H + 14); }, R = [];
  for (let i = 0; i < 2500 && G.state !== 'play'; i++) N.step(1, .05);
  G.black = 0; if (!N.monsters) N.step(150, .05); N.step(5, .03); shot(0, 0, '평소');
  N.snd.jolt(1); for (let i = 1; i < 4; i++) { N.step(1, .06 + i * .04); shot(i, 0, '놀람'); } R.push(['놀람', G.jolt.toFixed(2), G.hunt.toFixed(2), G.fear.toFixed(2)]); N.step(40, .05); R.push(['놀람 뒤', G.jolt, G.hunt.toFixed(2)]);
  const p = N.P.pos; m.update = () => { }; m.state = 'chase'; m.pos.set(p.x + 60, p.y, p.z);
  for (let i = 0; i < 4; i++) { N.step(14, .05); shot(i, 1, '추격'); } N.snd.jolt(1); R.push(['추격 중 놀람은 안 나와야 함', G.jolt, G.hunt.toFixed(2)]);
  m.state = 'dormant'; N.step(120, .05); R.push(['추격 뒤', G.hunt.toFixed(2)]); document.body.appendChild(cv); return R;
}
