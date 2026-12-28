// 어느 장에서나: (await import('/tests/zall.js')).go() 뒤 window.Z 를 본다
import * as SB from './sandbox.js';
export async function go(min = .004) {
  window.Z = null; try { await SB.ready(); const N = window.__ns; document.getElementById('bNew').click(); await new Promise(r => setTimeout(r, 300)); N.G.paused = true; N.step && N.step(2);
    const z = await import('./zfight.js'), t = performance.now(), R = z.scan(N.scene, { min: .002, skip: o => { for (let p = o; p; p = p.parent) if (p.userData.dynamic && !p.visible) return true; return false; } }); window.ZR = R; window.Z = [performance.now() - t | 0, R.length, z.fmt(R.filter(h => h.s > min))]; } catch (e) { window.Z = [String(e.stack)]; }
}
