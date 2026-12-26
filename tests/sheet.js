// 여러 자리에서 본 화면을 한 장으로 모아 보기 (자동 점검용)
export function sheet(shots, cols = 4, w = 300, h = 225) {
  const N = window.__ns, old = document.getElementById('sheet'); if (old) old.remove();
  const c = document.createElement('canvas'); c.id = 'sheet'; const rows = Math.ceil(shots.length / cols); c.width = cols * w; c.height = rows * h; c.style.cssText = `position:fixed;left:0;top:0;width:${c.width}px;height:${c.height}px;z-index:99999;background:#000`;
  const g = c.getContext('2d'); g.font = '12px sans-serif';
  shots.forEach((s, i) => {
    const [name, x, y, z, yaw, pitch = 0, before] = s; for (const m of N.monsters || [N.monster]) if (m) m.state = 'dormant'; N.G.state = 'play'; N.G.black = 0; N.G.white = 0; N.G.fear = 0; N.P.flash = true; N.P.battery = 100; N.tp(x, y, z, yaw); N.P.pitch = pitch; before && before(); N.step(6, 0.03); N.G.black = 0; N.tp(x, y, z, yaw); N.P.pitch = pitch; N.step(1, 0.001);
    g.drawImage(N.renderer.domElement, (i % cols) * w, (i / cols | 0) * h, w - 2, h - 2); g.fillStyle = '#ff0'; g.fillText(name, (i % cols) * w + 4, (i / cols | 0) * h + 13);
  });
  document.body.appendChild(c); return c.width + 'x' + c.height;
}
export const close = () => document.getElementById('sheet')?.remove();
// 컷신을 시간대별로 찍기: film([초, 초, ...])
export function film(times, FX, cols = 4, w = 302, h = 226) {
  const N = window.__ns; close(); const c = document.createElement('canvas'); c.id = 'sheet'; c.width = cols * w; c.height = Math.ceil(times.length / cols) * h; c.style.cssText = `position:fixed;left:0;top:0;width:${c.width}px;height:${c.height}px;z-index:99999;background:#000`;
  const g = c.getContext('2d'); g.font = '12px sans-serif'; let i = 0, T = 0; N.G.paused = true;
  while (i < times.length && T++ < 4000) { const t = FX.st.cut ? FX.st.cut.t : -1; if (t < times[i]) { if (t < 0 && T > 5) break; N.step(1, .04); continue; } N.step(1, .001); g.drawImage(N.renderer.domElement, (i % cols) * w, (i / cols | 0) * h, w - 2, h - 2); g.fillStyle = '#ff0'; g.fillText(t.toFixed(1) + ' ' + (document.getElementById('sub')?.textContent || '').slice(0, 40), (i % cols) * w + 4, (i / cols | 0) * h + 13); i++; }
  document.body.appendChild(c); return T;
}
