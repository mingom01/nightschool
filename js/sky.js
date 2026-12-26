// 밤하늘: 지평선 빛, 은하수, 별, 흐르는 구름, 달, 먼 산과 도시 불빛. 카메라를 따라다니고 맨 먼저 그려진다
import * as THREE from '../lib/three.module.min.js';
import { makeVista } from './vista.js';

const NOISE = `
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.52 + n3(p*2.03+7.)*.27 + n3(p*4.1+3.)*.14 + n3(p*8.3)*.07; }
float cloudRaw(vec3 d, float t){ vec2 q = d.xz / (d.y + .075) * .52; return fbm(vec3(q.x*.8 + t*.006, t*.004, q.y*1.35 + t*.003)); }
float cloudAt(vec3 d, float t, float amt){ if (d.y < .01) return 0.; float a = amt * mix(1.5, .62, smoothstep(.12, .5, d.y)); return smoothstep(.72 - a*.34, .92 - a*.3, cloudRaw(d, t)) * smoothstep(.015, .10, d.y); }
`;
// 값은 모두 선형 밝기 (후처리에서 감마)
const MOODS = {
  real: { zen: [.0005, .0010, .0042], hor: [.0150, .0205, .0360], glow: [.046, .027, .012], gnd: [.0022, .0029, .0052], moon: [.62, .64, .60], halo: [.030, .036, .050], mw: [.0190, .0200, .0290], star: 1.15, cloud: .56, pan: 0xffffff, moonR: .021 },
  other: { zen: [.0024, .0011, .0026], hor: [.030, .0085, .0072], glow: [.040, .007, .004], gnd: [.0034, .0015, .0017], moon: [.42, .085, .05], halo: [.060, .010, .006], mw: [.018, .006, .009], star: .85, cloud: .72, pan: 0xb06a62, moonR: .036 },
  vision: { zen: [.0022, .0042, .0125], hor: [.017, .025, .048], glow: [.026, .016, .008], gnd: [.003, .0042, .0078], moon: [.66, .68, .66], halo: [.034, .040, .054], mw: [.018, .019, .028], star: 1.3, cloud: .15, pan: 0xffffff, moonR: .021 },
};
MOODS.dawn = { zen: [.075, .085, .16], hor: [.50, .235, .14], glow: [.42, .17, .05], gnd: [.10, .06, .055], moon: [.30, .28, .27], halo: [.01, .01, .01], mw: [0, 0, 0], star: 0, cloud: .62, pan: 0xffd8c0, moonR: .021 };
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 지평선 그림 한 바퀴: 먼 산줄기, 아파트 단지, 산 아래 동네 불빛
const E0 = -12, E1 = 14, PW = 2048, PH = 128, R = 40;
const py = (deg) => { const a = Math.tan(E0 * Math.PI / 180), b = Math.tan(E1 * Math.PI / 180); return PH * (1 - (Math.tan(deg * Math.PI / 180) - a) / (b - a)); };
function panorama(seed, o) {
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d'), r = rng(seed), blink = [];
  const ridge = (base, amp, rough, col, sd) => {     // 한 바퀴 돌아도 이어지는 산줄기
    const q = rng(sd), W = Array.from({ length: 9 }, (_, i) => [i < 3 ? i + 1 : 2 + (q() * rough * (i - 1) | 0), q() * 6.28, 1 / (1 + i * .75)]), H = []; let mx = 0;
    for (let x = 0; x < PW; x++) { let v = 0; for (const [k, p, a] of W) v += Math.sin(x / PW * Math.PI * 2 * k + p) * a; H.push(v); mx = Math.max(mx, Math.abs(v)); }
    g.fillStyle = col; for (let x = 0; x < PW; x++) { const y = Math.round(py(base + amp * (H[x] / mx * .5 + .5))); H[x] = y; g.fillRect(x, y, 1, PH - y); } return H;
  };
  ridge(1.6, 8.2, 3, 'rgb(31,37,53)', seed + 11); const h2 = ridge(.8, 5.0, 5, 'rgb(23,28,41)', seed + 23);
  // 아파트 단지: 몇 군데만 모여 있다
  for (const c of o.city) {
    const cx = c / 360 * PW, n = 9 + (r() * 6 | 0);
    for (let i = 0; i < n; i++) {
      const x = Math.round(cx + (i - n / 2) * 8.5 + r() * 4), w = 4 + (r() * 3 | 0), top = Math.round(py(1.3 + r() * 2.0)), b = Math.round(py(-.6)); const v = r() * 5 | 0; g.fillStyle = `rgb(${14 + v},${17 + v},${26 + v})`; for (const d of [0, PW, -PW]) g.fillRect(x + d, top, w, b - top);
      for (let y = top + 2; y < b - 1; y += 2) for (let k = 0; k < w - 1; k += 2) if (r() < .3) { g.fillStyle = r() < .72 ? `rgba(226,178,104,${.55 + r() * .45})` : `rgba(190,206,220,${.3 + r() * .4})`; g.fillRect((x + 1 + k + PW) % PW, y, 1, 1); }
      if (r() < .3) blink.push([(x + (w >> 1) + PW) % PW / PW, top - 1]);
    }
  }
  // 산꼭대기 송신탑
  { const x = o.tower / 360 * PW | 0, y = h2[x]; g.fillStyle = 'rgb(20,24,34)'; g.fillRect(x, y - 9, 1, 10); blink.push([x / PW, y - 10]); }
  // 산 아래: 땅, 큰길, 동네 불빛 (지평선에 가까울수록 빽빽하다)
  { const y0 = Math.round(py(.15)); const G = g.createLinearGradient(0, y0, 0, PH); G.addColorStop(0, 'rgb(17,20,30)'); G.addColorStop(.25, 'rgb(13,15,22)'); G.addColorStop(1, 'rgb(11,13,19)'); g.fillStyle = G; g.fillRect(0, y0, PW, PH - y0); }
  const near = (x) => o.city.reduce((m, c) => { const d = Math.abs(((x / PW * 360 - c + 540) % 360) - 180); return Math.max(m, Math.exp(-d * d / 900)); }, 0);
  for (let i = 0; i < 9000; i++) { const x = r() * PW | 0, e = -.25 - Math.pow(r(), 2.6) * 11; if (r() > .06 + near(x) * .9) continue; const a = (.75 + e * .045) * (.35 + r() * .65), c = r(); g.fillStyle = c < .62 ? `rgba(232,164,82,${a})` : c < .92 ? `rgba(214,214,196,${a * .8})` : c < .96 ? `rgba(220,70,50,${a})` : `rgba(90,200,150,${a * .8})`; g.fillRect(x, Math.round(py(e)), 1, 1); }
  for (const c of o.city) for (let k = 0; k < 3; k++) { let x = c / 360 * PW + (r() - .5) * 90, e = -.3, dx = (r() - .5) * 5; for (let i = 0; i < 46 && e > -11; i++) { g.fillStyle = `rgba(240,170,90,${.8 - i * .008})`; g.fillRect((Math.round(x) + PW) % PW, Math.round(py(e)), 1, 1); e -= .05 + i * .012; x += dx + i * dx * .06; } }
  // 가까운 숲 가장자리
  if (o.woods) { const q = rng(seed + 77); let h = 1; for (let x = 0; x < PW; x++) { h += (q() - .5) * 1.1; h = Math.max(-.6, Math.min(1.9, h)); if (near(x) > .45) continue; const y = Math.round(py(h * .8 + (x % 5 === 0 ? .3 : 0))); g.fillStyle = 'rgb(9,11,16)'; g.fillRect(x, y, 1, Math.round(py(-1.4)) - y); } }
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return { t, blink };
}

export function makeSky(scene, opt = {}) {
  const o = { seed: 4242, moon: [-.52, .56, -.64], glowAt: [.3, 1], city: [18, 74, 150, 262], tower: 205, woods: true, signs: [], ...opt };
  const G = new THREE.Group(); G.userData.dynamic = true; G.userData.floor = 99; G.frustumCulled = false; scene.add(G); G.visible = false;
  const v3 = () => ({ value: new THREE.Vector3() }), u = { time: { value: 0 }, zen: v3(), hor: v3(), glow: v3(), gnd: v3(), moonC: v3(), halo: v3(), mw: v3(), cloud: { value: .5 }, starK: { value: 1 }, moonR: { value: .02 }, moonD: { value: new THREE.Vector3(...o.moon).normalize() }, gdir: { value: new THREE.Vector2(...o.glowAt).normalize() } };
  const flat = (x, n) => { x.renderOrder = n; x.frustumCulled = false; G.add(x); return x; };
  flat(new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float time, cloud, moonR; uniform vec3 zen, hor, glow, gnd, moonC, halo, mw, moonD; uniform vec2 gdir; varying vec3 vD; ${NOISE}
    void main(){
      vec3 d = normalize(vD); float y = max(d.y, 0.);
      vec3 c = mix(hor, zen, pow(smoothstep(-.02, .74, y), .50));
      float ga = pow(dot(normalize(d.xz + 1e-5), gdir) * .5 + .5, 2.5); vec3 gl = glow * ga * exp(-y * 7.5); c += gl;
      vec3 n = normalize(vec3(.62, .42, .66)); float t = dot(d, n), f = fbm(d * 5.5 + 11.), b = exp(-t * t * 15.);
      float m = b * smoothstep(.30, .74, f) * (1. - .75 * exp(-pow(t + (f - .5) * .22, 2.) * 260.)); c += mw * m * smoothstep(.08, .42, y);
      float md = dot(d, moonD), r = sqrt(max(0., 2. - 2. * md)) / moonR;
      c += halo * (exp(-r * .42) * 1.5 + exp(-r * .07) * .42);
      float cl = cloudAt(d, time, cloud);
      if (r < 1.) { vec3 e = normalize(cross(vec3(0,1,0), moonD)), up = cross(moonD, e); vec2 q = vec2(dot(d, e), dot(d, up)) / moonR; float z = sqrt(max(0., 1. - dot(q, q)));
        float lit = smoothstep(-.12, .35, dot(vec3(q, z), normalize(vec3(.62, .25, .74)))); float mare = smoothstep(.42, .62, fbm(vec3(q * 2.1, 5.))); c = mix(c, max(c, moonC * (1. - mare * .42) * lit), 1. - cl * .55); }
      float lit = cl > .01 ? clamp((cloudRaw(d, time) - cloudRaw(normalize(d + moonD * .045), time)) * 5. + .5, 0., 1.) : 0.;
      vec3 cc = mix(hor * .50, zen * 1.5 + vec3(.0012, .0015, .0024), smoothstep(.0, .6, y)) * (.62 + .8 * lit) + gl * 1.15 + halo * (pow(max(md, 0.), 26.) * 1.6 + pow(max(md, 0.), 5.) * .22);
      c = mix(c, cc, cl * .88);
      c = mix(c, gnd, smoothstep(.0, -.05, d.y));
      gl_FragColor = vec4(c, 0.);   // 알파 0 = 하늘 (후처리에서 줄무늬를 넣지 않음)
    }` })), -30);
  // 별
  const P = [], C = [], Z = [], rd = rng(o.seed + 5), nrm = new THREE.Vector3(.62, .42, .66).normalize(), d = new THREE.Vector3();
  const put = (v, b, sz) => { const k = rd(); P.push(v.x * R, v.y * R, v.z * R); const col = k < .14 ? [1, .74, .52] : k < .3 ? [1, .92, .78] : k < .72 ? [.95, .97, 1] : [.68, .8, 1]; C.push(col[0] * b, col[1] * b, col[2] * b); Z.push(sz, rd() * 6.28); };
  const sgnD = o.signs.map(s => { const az = s.az * Math.PI / 180, el = s.el * Math.PI / 180; return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); });   // 별자리 둘레에는 다른 밝은 별을 두지 않아 모양이 보이게
  for (let i = 0; i < 15000; i++) {
    const y = -.02 + rd() * 1.02, a = rd() * Math.PI * 2, q = Math.sqrt(1 - Math.min(1, y * y)); d.set(Math.cos(a) * q, y, Math.sin(a) * q); const t = d.dot(nrm), w = Math.exp(-t * t * 16); if (rd() > .30 + w * .7) continue;
    let m = Math.pow(rd(), 9); if (m > .22 && sgnD.some(v => v.dot(d) > .955)) m *= .22; put(d, .022 + m * 1.0 + rd() * rd() * .085, m > .80 ? 2 : 1);
  }
  for (const s of o.signs) { const az = s.az * Math.PI / 180, el = s.el * Math.PI / 180, f = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), e = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), up = new THREE.Vector3().crossVectors(e, f); for (const [x, y, w = 2.2] of s.p) { const k = Math.PI / 180 / (s.per || 6); put(d.copy(f).addScaledVector(e, x * k).addScaledVector(up, -y * k).normalize(), .72 + (w - 1.6) * .3, w >= 3 ? 3 : 2); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('col', new THREE.Float32BufferAttribute(C, 3)); sg.setAttribute('sz', new THREE.Float32BufferAttribute(Z, 2));
  flat(new THREE.Points(sg, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, transparent: false, uniforms: u,
    vertexShader: `attribute vec3 col; attribute vec2 sz; uniform float time, cloud, starK, moonR; uniform vec3 moonD; varying vec3 vC; ${NOISE}
    void main(){ vec3 d = normalize(position); float lo = 1. - smoothstep(.05, .6, d.y), tw = 1. - (.12 + .5 * lo) * (.5 + .5 * sin(time * (1.6 + fract(sz.y * 7.) * 3.4) + sz.y * 9.));
      float md = sqrt(max(0., 2. - 2. * dot(d, moonD))); vC = col * starK * tw * smoothstep(.0, .34, d.y) * (1. - .93 * cloudAt(d, time, cloud)) * smoothstep(moonR * 1.1, .34, md + .05);
      gl_PointSize = sz.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); if (max(vC.r, vC.b) < .012) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }' })), -29);
  // 지평선
  const vista = o.vista ? makeVista(scene, { uniforms: u }, o.vista) : null; if (vista) o.city = [];
  const pan = panorama(o.seed, o), a0 = Math.tan(E0 * Math.PI / 180) * R * .9, a1 = Math.tan(E1 * Math.PI / 180) * R * .9, cy = new THREE.CylinderGeometry(R * .9, R * .9, a1 - a0, 64, 1, true);
  const pm = new THREE.MeshBasicMaterial({ map: pan.t, side: THREE.BackSide, alphaTest: .5, depthTest: false, depthWrite: false, fog: false }), pMesh = flat(new THREE.Mesh(cy, pm), -28); pMesh.position.y = (a0 + a1) / 2;
  const bp = []; for (const [x, y] of pan.blink) { const a = x * Math.PI * 2, h = a1 - (y + .5) / PH * (a1 - a0); bp.push(Math.sin(a) * R * .89, h * .989, Math.cos(a) * R * .89); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  const bm = new THREE.PointsMaterial({ color: 0xff3018, size: 1, sizeAttenuation: false, depthTest: false, depthWrite: false, fog: false }), bl = flat(new THREE.Points(bg, bm), -27);
  if (vista) { pMesh.visible = bl.visible = false; }
  // 방 안에서는 창유리(스텐실 1) 자리에만 하늘과 바깥을 그린다
  const outs = [...G.children.map(q => q.material), ...(vista ? vista.mats : [])]; for (const m of outs) { m.stencilWrite = true; m.stencilRef = 1; m.stencilWriteMask = 0; }
  let mood = '', glassOnly = null;
  const S = {
    vista, glass(k) { if (k === glassOnly) return; glassOnly = k; for (const m of outs) m.stencilFunc = k ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc; },
    group: G, uniforms: u, ground: new THREE.Color(),
    mood(k) { if (k === mood) return; mood = k; const m = MOODS[k]; for (const [a, b] of [['zen', 'zen'], ['hor', 'hor'], ['glow', 'glow'], ['gnd', 'gnd'], ['moonC', 'moon'], ['halo', 'halo'], ['mw', 'mw']]) u[a].value.set(...m[b]); u.cloud.value = m.cloud; u.starK.value = m.star; u.moonR.value = m.moonR; pm.color.set(m.pan); S.ground.setRGB(...m.gnd); },
    // 두 하늘 사이 (새벽으로 넘어갈 때)
    blend(a, b, k) { mood = ''; const A = MOODS[a], Q = MOODS[b], L = (x, y) => x + (y - x) * k; for (const [q, n] of [['zen', 'zen'], ['hor', 'hor'], ['glow', 'glow'], ['gnd', 'gnd'], ['moonC', 'moon'], ['halo', 'halo'], ['mw', 'mw']]) u[q].value.set(...A[n].map((x, i) => L(x, Q[n][i]))); u.cloud.value = L(A.cloud, Q.cloud); u.starK.value = L(A.star, Q.star); pm.color.set(A.pan).lerp(new THREE.Color(Q.pan), k); pm.color.multiplyScalar(1 + k * 1.6); S.ground.setRGB(...u.gnd.value.toArray()); },
    update(cam, dt, on = true) { G.visible = on; if (vista) vista.update(dt, on); if (!on) return; cam.getWorldPosition(G.position); u.time.value += dt; const t = u.time.value; if (!vista) bl.visible = t % 2.4 < 1.1; },
  };
  S.mood('real'); return S;
}
