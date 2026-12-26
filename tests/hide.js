// 청소함 점검 (1·2·3장 공통): 바로 뒤에서 쫓기는 중에 숨기 → 20초 버티기 → 문 앞에 서 있을 때 나오기
// import('/tests/hide.js').then(m => m.go())
import * as SB from './sandbox.js';
export async function go(max = 10) {
  await SB.ready(); const N = window.__ns, L = await import('/js/level.js'), { DIFF, DIFF_PRESETS } = await import('/js/monster.js'); document.getElementById('bNew').click(); await new Promise(r => setTimeout(r, 700));
  Object.assign(DIFF, DIFF_PRESETS.hard); const G = N.G, P = N.P, M = N.monsters || [N.monster], m = M[0], H = N.inter.filter(o => o.kind === 'hide'), R = { 청소함: H.length, 숨어서잡힘: 0, 나오다잡힘: 0, 안나가고남음: 0, 확인: 0 }; G.paused = true;
  for (let i = 0; i < Math.min(max, H.length); i++) {
    const o = H[Math.floor(i * H.length / Math.min(max, H.length))], f = o.data.f, y = f * L.FH; G.state = 'play'; G.flags.deaths = 0; for (const q of M) q.state = 'dormant'; P.hidden = null; P.pos.set(o.data.out.x, y, o.data.out.z);
    m.floors = null; m.allowOutdoor = true; m.M.g.visible = true; m.pos.set(o.data.out.x + .3, y, o.data.out.z); m.leftFor = null; m.hunt = false; m.targetHide = null; m.path = null; m.state = 'chase'; m.aware = 1; m.seenT = 0; m.lastSeen = { x: P.pos.x, y, z: P.pos.z }; m.repath = 0;
    P.hidden = o; P.hiddenT = 0; for (let t = 0; t < 200; t++) N.step(1, .1); if (G.state === 'dead' || G.flags.deaths) R.숨어서잡힘++; if (Math.hypot(m.pos.x - o.pos.x, m.pos.z - o.pos.z) < 2) R.안나가고남음++;
    G.state = 'play'; G.flags.deaths = 0; m.pos.set(o.data.out.x, y, o.data.out.z); m.state = 'lurk'; m.lurkCab = o; m.lurkT = 0; P.hidden = null; P.pos.set(o.data.out.x, y, o.data.out.z); P.grace = 2.5; for (let t = 0; t < 22; t++) N.step(1, .1); if (G.state === 'dead') R.나오다잡힘++; R.확인++; await new Promise(r => setTimeout(r));
  }
  return R;
}
