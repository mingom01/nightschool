// 저해상도 렌더 + 디더/그레인/비네트 후처리 (PS1 공포 느낌)
import * as THREE from '../lib/three.module.min.js';

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: true, type: THREE.HalfFloatType });
    this.u = {
      tDiffuse: { value: this.rt.texture }, res: { value: new THREE.Vector2(4, 4) }, time: { value: 0 },
      fear: { value: 0 }, red: { value: 0 }, black: { value: 0 }, white: { value: 0 }, gain: { value: 1 }, jolt: { value: 0 }, hunt: { value: 0 },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec2 res; uniform float time, fear, red, black, white, gain, jolt, hunt;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float bayer(vec2 p){
          int x = int(mod(p.x,4.0)), y = int(mod(p.y,4.0)); int i = x + y*4;
          float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
          for(int k=0;k<16;k++){ if(k==i) return m[k]/16.0; } return 0.0;
        }
        void main(){
          // jolt = 깜놀: 화면이 확 당겨지고 가로로 찢기며 색이 빠짐 (일렁임 없음)
          vec2 uv = (vUv - 0.5) * (1.0 - 0.13 * jolt * jolt) + 0.5;
          float tear = step(0.45, jolt) * step(0.62, hash(vec2(floor(vUv.y * 13.0), floor(time * 24.0))));
          uv.x += tear * (hash(vec2(floor(vUv.y * 13.0), 7.0 + floor(time * 24.0))) - 0.5) * 0.09;
          uv.x += sin(uv.y*50.0 + time*23.0) * 0.0025 * fear * fear;
          float ca = (0.001 + fear*fear*0.0028);
          vec3 c;
          c.r = texture2D(tDiffuse, uv + vec2(ca, 0.0)).r;
          c.g = texture2D(tDiffuse, uv).g;
          c.b = texture2D(tDiffuse, uv - vec2(ca, 0.0)).b;
          float sk = 1.0 - texture2D(tDiffuse, uv).a;   // 하늘은 매끈하게, 건물과 땅은 거칠게
          c *= gain;
          c = pow(max(c, 0.0), vec3(1.0/2.2));
          vec2 px = floor(uv * res);
          float lv = mix(18.0, 46.0, sk);
          c = floor(c * lv + bayer(px)) / lv;
          float n = hash(px + fract(time*7.0)*100.0);
          c += (n - 0.5) * (0.05 * (1.0 - 0.6 * sk) + fear*0.06);
          float v = smoothstep(0.85, 0.25, length((vUv - 0.5) * vec2(1.1, 1.0)));
          c *= mix(mix(0.3, 0.55, sk), 1.0, v);
          c *= 1.0 - 0.07 * (1.0 - sk) * (1.0 - mod(px.y, 2.0));
          float gl = dot(c, vec3(0.3, 0.55, 0.15));
          c = mix(c, vec3(gl * 0.92, gl, gl * 1.06) * (1.0 + 0.35 * jolt), min(1.0, jolt * 1.6));
          // hunt = 추격: 가장자리가 북소리에 맞춰 붉게 조여 옴
          float edge = smoothstep(0.22, 0.62, length((vUv - 0.5) * vec2(1.0, 0.95))) * hunt;
          c = mix(c, vec3(gl * 0.7 + 0.16, gl * 0.12, gl * 0.1), edge * (0.55 + 0.35 * pow(0.5 + 0.5 * sin(time * 8.727), 3.0)));
          c = mix(c, vec3(dot(c, vec3(0.5,0.3,0.2))*1.4, c.g*0.25, c.b*0.25), red);
          c = mix(c, vec3(1.0), white);
          c = mix(c, vec3(0.0), black);
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q);
  }
  setSize(w, h, lines = 300) {
    const lh = Math.min(lines, h), lw = Math.round(lh * w / h);
    this.rt.setSize(lw, lh); this.u.res.value.set(lw, lh);
  }
  render(scene, camera) {
    this.r.setRenderTarget(this.rt); this.r.render(scene, camera);
    this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
