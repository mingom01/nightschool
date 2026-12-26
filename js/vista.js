// 학교 바깥 진짜 풍경: 뒷산, 앞 골짜기의 논과 동네, 멀어지는 가로등 길, 먼 산줄기.
// 그림이 아니라 실제 거리(60m ~ 2.6km)에 서 있어서 걸으면 가까운 것과 먼 것이 다르게 움직인다. 안개 대신 거리 공기색(sky 의 지평선 색)으로 흐려진다.
import * as THREE from '../lib/three.module.min.js';

const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mixf = (a, b, k) => a + (b - a) * k;
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return mixf(mixf(h2(i, j), h2(i + 1, j), u), mixf(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fb = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 9, y * 2.1) * .28 + vn(x * 4.3, y * 4.3 + 5) * .17;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 공기색: 멀수록, 골짜기 바닥일수록 지평선 색에 가까워진다
const AIR = `uniform vec3 hor, glow, zen, moonD; uniform vec2 gdir, town; uniform float starK;
vec3 airCol(vec3 w){ vec2 d = normalize(w.xz - cameraPosition.xz + 1e-4); float ga = pow(dot(d, gdir) * .5 + .5, 2.5); return hor * .60 + glow * ga * .42; }
vec3 air(vec3 c, vec3 w, float low){ float D = distance(w, cameraPosition), f = 1. - exp(-D / 1700.), m = exp(-max(w.y - low, 0.) / 17.) * smoothstep(260., 1500., D) * .55; float t = exp(-dot(w.xz - town, w.xz - town) / 260000.); return mix(c, airCol(w) + vec3(.030, .017, .006) * t, clamp(f * .92 + m * (1. - f), 0., .95)); }
`;

export function makeVista(scene, sky, opt) {
  const o = { rect: [0, 0, 96, 75], ring: 60, y: () => 0, seed: 77, mount: 1, low: -36, town: [260, 900], roadX: 0, homes: 230, apart: true, trees: 2600, ...opt };
  const [X0, Z0, X1, Z1] = o.rect, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, G = new THREE.Group(), r = rng(o.seed); G.userData.dynamic = true; G.userData.floor = 99; scene.add(G);
  const U = { ...sky.uniforms, town: { value: new THREE.Vector2(cx + o.town[0], cz + o.town[1]) }, roadX: { value: cx + o.roadX }, low: { value: o.low }, hz: { value: 206 } };
  const dist = (x, z) => Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1));
  // 뒷산 쪽인지: 북쪽(-z)이 산, 남쪽이 골짜기
  const north = (x, z) => { const a = x - cx, b = z - cz, q = Math.hypot(a, b) || 1; return ss(-.12, .62, -b / q + (fb(a / 420 + 3, b / 420) - .5) * .5) * o.mount; };
  const road = (z) => U.roadX.value + Math.sin((z - Z1) / 210) * 46, cross = (x) => Z1 + 330 + Math.sin(x / 260) * 38;
  const height = (x, z) => {
    const d = dist(x, z), n = north(x, z), R = Math.hypot(x - cx, z - cz), pl = mixf(o.r0 ? o.y(x, z) - .8 : -6, o.y(x, z) - .8, ss(0, 18, d)), away = ss(o.ring + 2, o.ring + 230, d);
    let h = mixf(pl, o.low, away * (1 - n));
    h += n * (ss(o.ring - 14, 640, d) * (150 + 90 * fb(x / 260, z / 260)) + ss(o.ring, 260, d) * 26 * (fb(x / 70, z / 70) - .35));                // 뒷산
    h += (1 - n) * ss(300, 620, d) * 62 * ss(.5, .74, fb(x / 330 + 7, z / 330 + 2)) * (1 - Math.exp(-((x - road(z)) ** 2) / 9000));              // 골짜기의 야트막한 동산
    const far = ss(1250, 2250, R); h += far * (1 - n * .6) * (110 + 330 * Math.max(0, fb(x / 520 + 1, z / 520 + 4) - .18)); return h;
  };
  const add = (m, ro = 0) => { m.frustumCulled = false; m.renderOrder = ro; m.userData.floor = 99; G.add(m); return m; };

  /* 땅 */
  { const NA = 240, NR = 92, P = [], I = [], C = [], r0 = o.r0 || 30, r1 = 2900;
    for (let j = 0; j <= NR; j++) { const R = r0 * Math.pow(r1 / r0, j / NR); for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; P.push(x, height(x, z), z); C.push(north(x, z)); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('nn', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals();
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, fog: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float nn; varying vec3 vW, vN; varying float vA; void main(){ vW = position; vN = normal; vA = nn; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float roadX, low; varying vec3 vW, vN; varying float vA; ${AIR}
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 n = normalize(vN); if (n.y < 0.) n = -n; float D = distance(vW, cameraPosition), li = max(dot(n, moonD), 0.);
        float flatK = smoothstep(.985, .998, n.y) * (1. - smoothstep(.15, .4, vA)) * smoothstep(low + 9., low + 3., vW.y);
        vec2 q = floor(vW.xz / 3.2); vec3 wood = vec3(.0030, .0042, .0040) * (.55 + .9 * hh(q)) , c = wood;
        // 논: 네모난 논바닥과 두렁
        vec2 s = vec2(46., 26.), p = vW.xz + vec2(floor(vW.z / 260.) * 17., 0.), id = floor(p / s), f = fract(p / s) * s; float e = min(min(f.x, s.x - f.x), min(f.y, s.y - f.y)), aa = 1. - smoothstep(300., 1100., D);
        vec3 fld = mix(vec3(.0110, .0108, .0086), vec3(.0210, .0196, .0148), hh(id)); if (hh(id + 9.) > .8) fld = vec3(.0110, .0150, .0220); fld *= mix(1., smoothstep(.6, 2.2, e) * .75 + .3, aa); c = mix(c, fld, flatK);
        c *= .55 + 1.5 * li * starK;
        // 길 두 개와 가로등 불빛이 떨어진 자리
        float rx = roadX + sin((vW.z - ${Z1.toFixed(1)}) / 210.) * 46., cz2 = ${(Z1 + 330).toFixed(1)} + sin(vW.x / 260.) * 38., south = smoothstep(${(Z1 + 60).toFixed(1)}, ${(Z1 + 90).toFixed(1)}, vW.z);
        float a = abs(vW.x - rx), b = abs(vW.z - cz2); vec3 lamp = vec3(.115, .062, .018);
        float k1 = (1. - smoothstep(3.4, 4.6, a)) * south, k2 = (1. - smoothstep(3.0, 4.2, b)) * (1. - vA); c = mix(c, vec3(.0090, .0092, .0100), max(k1, k2));
        float l1 = (fract(vW.z / 34.) - .5) * 34., l2 = (fract(vW.x / 38.) - .5) * 38.;
        c += lamp * south * exp(-(a * a + l1 * l1) / 62.) + lamp * (1. - vA) * exp(-(b * b + l2 * l2) / 62.);
        float tw = exp(-dot(vW.xz - town, vW.xz - town) / 90000.); c += vec3(.012, .0075, .0032) * tw * (.4 + hh(floor(vW.xz / 14.)));
        gl_FragColor = vec4(air(c, vW, low), 1.);
      }` })), -20); }

  /* 나무: 늘 나를 보는 실루엣 */
  { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 40; const g = cv.getContext('2d'), q = rng(o.seed + 3); g.fillStyle = '#fff';
    for (let y = 2; y < 40; y++) { const w = 1 + (y - 2) * .3 + (y % 5) * 1.0; for (let x = -w; x <= w; x++) if (q() > .1 + Math.abs(x) / w * .25) g.fillRect(16 + x | 0, y, 1, 1); }          // 소나무
    const blob = (cx, cy, R, n) => { for (let i = 0; i < n; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * R; g.fillRect(cx + Math.cos(a) * d | 0, cy + Math.sin(a) * d * .85 | 0, 2, 2); } };
    blob(48, 14, 13, 420); g.fillRect(47, 20, 2, 20); blob(74, 12, 8, 160); blob(86, 18, 8, 160); blob(80, 20, 11, 220); g.fillRect(79, 24, 2, 16);
    const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    const g0 = new THREE.InstancedBufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g0.setIndex([0, 1, 2, 0, 2, 3]);
    const at = [], sz = []; let n = 0;
    for (let i = 0; i < o.trees * 12 && n < o.trees; i++) {
      const near = i % 3 === 0, a = r() * 6.283, R = near ? 105 + r() * 90 : 130 + Math.pow(r(), 1.5) * 900, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R, d = dist(x, z), m = north(x, z);
      if (d < o.ring - 8 || r() > (m > .25 ? 1 : d < o.ring + 40 ? .07 : .05) || (m < .3 && Math.abs(x - road(z)) < 16)) continue;
      const y = height(x, z), h = (m > .25 ? 7 : 5) + r() * 7, k = r() * 3 | 0; at.push(x, Math.max(y, d < o.ring ? o.y(x, z) : -999) - .4, z); sz.push(h * (k ? .85 : .72), h, m > .25 ? (r() < .72 ? 0 : k) : k, .5 + r()); n++;
    }
    g0.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g0.setAttribute('sz', new THREE.InstancedBufferAttribute(new Float32Array(sz), 4)); g0.instanceCount = n;
    add(new THREE.Mesh(g0, new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: t } }, fog: false,
      vertexShader: 'attribute vec3 at; attribute vec4 sz; varying vec2 vU; varying vec3 vW; varying float vT; void main(){ vec2 d = normalize(cameraPosition.xz - at.xz); vW = at + vec3(d.y * position.x * sz.x, position.y * sz.y, -d.x * position.x * sz.x); vU = vec2((position.x + .5 + sz.z) / 3., position.y); vT = sz.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float low; varying vec2 vU; varying vec3 vW; varying float vT; ${AIR} void main(){ if (texture2D(map, vU).a < .5) discard; vec3 c = vec3(.0026, .0036, .0034) * vT * (.5 + vU.y * 1.3); gl_FragColor = vec4(air(c, vW, low), 1.); }` })), -18); }

  /* 집과 아파트: 불 켜진 창 */
  const L = [], put = (x, y, z, c, s, bl = 0) => L.push([x, y, z, c, s, bl]);
  { const g0 = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); g0.index = b.index; g0.setAttribute('position', b.attributes.position); g0.setAttribute('normal', b.attributes.normal);
    const A = [], S = [], K = []; const box = (x, z, w, h, d, rot, kind) => { A.push(x, height(x, z) - 1.2, z, rot); S.push(w, h + 1.2, d); K.push(r(), kind); };
    const T = U.town.value; let n = 0;
    for (let i = 0; i < 6000 && n < o.homes; i++) {
      let x, z; const k = r(); if (k < .30) { z = Z1 + 110 + r() * 700; x = road(z) + (r() < .5 ? -1 : 1) * (13 + r() * r() * 70); } else if (k < .42) { x = cx + (r() - .5) * 1300; z = cross(x) + (r() < .5 ? -1 : 1) * (13 + r() * 40); } else { const a = r() * 6.283, d = Math.sqrt(r()) * 310; x = T.x + Math.cos(a) * d; z = T.y + Math.sin(a) * d * .7; }
      if (north(x, z) > .2 || dist(x, z) < o.ring + 40 || height(x, z) > o.low + 14) continue; const f = r() < .75 ? 1 : 2; box(x, z, 8 + r() * 7, f * 3.1 + .6, 7 + r() * 4, Math.round(r() * 4) * .785 + r() * .2, 0); n++;
      if (r() < .4) put(x + 6, height(x, z) + 5, z + 5, r() < .7 ? 0xffc070 : 0xdfe8ff, 1.0);
    }
    if (o.apart) for (const [ax, az, m] of [[-150, -60, 7], [120, 40, 8], [30, 210, 6]]) for (let i = 0; i < m; i++) { const x = T.x + ax + (i % 4) * 62 + r() * 8, z = T.y + az + (i / 4 | 0) * 58, h = 36 + (r() * 5 | 0) * 6; box(x, z, 44, h, 13, .18, 1); if (r() < .6) put(x, height(x, z) + h + 2, z, 0xff2a14, 2.2, 1); }
    g0.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g0.setAttribute('sz', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g0.setAttribute('kd', new THREE.InstancedBufferAttribute(new Float32Array(K), 2)); g0.instanceCount = K.length / 2;
    add(new THREE.Mesh(g0, new THREE.ShaderMaterial({ uniforms: U, fog: false,
      vertexShader: 'attribute vec4 at; attribute vec3 sz; attribute vec2 kd; varying vec3 vW, vN; varying vec2 vF, vK; void main(){ float c = cos(at.w), s = sin(at.w); vec3 p = position * sz; vW = at.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); vN = vec3(normal.x * c + normal.z * s, normal.y, -normal.x * s + normal.z * c); vF = vec2((abs(normal.x) > .5 ? position.z * sz.z : position.x * sz.x) + 40., p.y - 1.2); vK = kd; if (normal.y > .5) vF.y = -9.; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader: `uniform float low; varying vec3 vW, vN; varying vec2 vF, vK; ${AIR} float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){ vec3 c = (vF.y < 0. ? vec3(.0046, .0050, .0060) : vec3(.0082, .0080, .0076)) * (.5 + 1.4 * max(dot(vN, moonD), 0.)); vec2 g = vK.y > .5 ? vec2(3.6, 3.) : vec2(3.1, 3.1), id = floor(vF / g), f = fract(vF / g);
        if (vF.y > 0. && f.x > .2 && f.x < .8 && f.y > .3 && f.y < .78) { float q = hh(id + vK.x * 91.); if (q < (vK.y > .5 ? .30 : .24)) c = mix(vec3(.34, .20, .075), vec3(.24, .27, .27), step(.72, fract(q * 57.))) * (.5 + fract(q * 31.)); }
        gl_FragColor = vec4(air(c, vW, low), 1.); }` })), -19); }

  /* 불빛: 가로등, 교회 십자가, 송신탑, 멀리 있는 동네들 */
  const lampY = (x, z) => height(x, z) + 7;
  for (let k = Math.ceil((Z1 + 75) / 34); k < (Z1 + 1500) / 34; k++) { const z = (k + .5) * 34, x = road(z) + (k % 2 ? 4.2 : -4.2); put(x, lampY(x, z), z, 0xffa850, 1.9); }
  for (let k = Math.floor((cx - 1100) / 38); k < (cx + 1100) / 38; k++) { const x = (k + .5) * 38, z = cross(x) + (k % 2 ? 4 : -4); if (north(x, z) < .3) put(x, lampY(x, z), z, 0xffa850, 1.9); }
  for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 420, x = U.town.value.x + Math.cos(a) * d, z = U.town.value.y + Math.sin(a) * d * .7; if (north(x, z) < .2 && height(x, z) < o.low + 25) put(x, height(x, z) + 4 + r() * 5, z, [0xffb060, 0xffd9a0, 0xe4ecff, 0xffb060, 0x8fe0b0][r() * 5 | 0], .8 + r()); }
  for (const [a, R, n, s] of [[1.25, 1500, 90, 150], [-1.05, 1350, 80, 140], [-.45, 1750, 120, 210], [.75, 1900, 110, 200]]) for (let i = 0; i < n; i++) { const x = cx + Math.sin(a) * R + (r() + r() - 1) * s, z = cz + Math.cos(a) * R + (r() + r() - 1) * s * .6; put(x, height(x, z) + 6, z, r() < .75 ? 0xffb464 : 0xe8eeff, 1.2); }
  for (const [dx, dz] of [[-64, 250], [150, 520]]) { const z = Z1 + dz, x = road(z) + dx, y = height(x, z) + 15; for (const [a, b] of [[0, 0], [0, 1], [0, 2], [0, -1], [-1, 1], [1, 1]]) put(x + a * 1.1, y + b * 1.1, z, 0xff2030, 1.0); }
  { const a = Math.PI * .83, R = 760, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R, y = height(x, z); for (let k = 1; k <= 3; k++) put(x, y + k * 14, z, 0xff2a14, 1.6, 1); }
  const cars = Array.from({ length: 7 }, (_, i) => ({ road: i % 2, t: r() * 1200, v: (13 + r() * 6) * (i % 3 ? 1 : -1) })), n0 = L.length; for (const c of cars) for (let k = 0; k < 2; k++) put(0, -500, 0, k ? 0xff2010 : 0xfff0d0, 1.5);
  const pp = new Float32Array(L.length * 3), pc = new Float32Array(L.length * 3), ps = new Float32Array(L.length * 2), col = new THREE.Color(); L.forEach((q, i) => { pp.set(q.slice(0, 3), i * 3); col.set(q[3]); pc.set([col.r, col.g, col.b], i * 3); ps.set([q[4], q[5]], i * 2); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); lg.setAttribute('col', new THREE.BufferAttribute(pc, 3)); lg.setAttribute('sz', new THREE.BufferAttribute(ps, 2));
  add(new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: U, fog: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec3 col; attribute vec2 sz; uniform float time, hz; varying vec3 vC; void main(){ vec4 p = viewMatrix * vec4(position, 1.); float D = length(p.xyz), s = sz.x * hz / D; float tw = 1. - .22 * smoothstep(400., 1400., D) * (.5 + .5 * sin(time * 3.1 + position.x * 1.7)); if (sz.y > .5) tw *= step(1.2, mod(time + position.x * .01, 2.4)); vC = col * tw * exp(-D / 2100.) * clamp(sqrt(s) * .95, .16, 1.) * .8; gl_PointSize = clamp(s, 1., 4.); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }' })), -17);

  const mats = []; G.traverse(q => { if (q.material) mats.push(q.material); });
  return {
    group: G, height, mats,
    update(dt, on = true) {
      G.visible = on; if (!on) return; let i = n0; const A = lg.attributes.position;
      for (const c of cars) { c.t += c.v * dt; const s = Math.sign(c.v); let x, z, ux, uz; if (c.road) { const t = ((c.t % 1300) + 1300) % 1300; z = Z1 + 90 + t; x = road(z) + s * 1.6; ux = 0; uz = s; } else { const t = ((c.t % 1900) + 1900) % 1900 - 950; x = cx + t; z = cross(x) + s * 1.6; ux = s; uz = 0; } const y = height(x, z) + .9; for (const k of [1, -1]) { A.setXYZ(i++, x + ux * 2 * k, y, z + uz * 2 * k); } }
      A.needsUpdate = true;
    },
  };
}
