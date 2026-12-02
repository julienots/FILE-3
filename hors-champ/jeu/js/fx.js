// Passe d'image finale unique (légère sur mobile) :
// à l'antenne = image « télé » chaude et propre ; caméra coupée = grain, désaturation, aberration.
import * as THREE from 'three';

const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = `
uniform sampler2D tD;
uniform float uT, uGlitch, uAber, uVig, uGrain, uDesat, uFlash, uNoir, uChaud, uScan;
uniform vec2 uRes;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float bande = floor(uv.y * 30.0);
  float tick = floor(uT * 16.0);
  if (h(vec2(bande, tick)) > 1.0 - uGlitch * 0.5) uv.x += (h(vec2(bande, tick + 3.0)) - 0.5) * 0.16 * uGlitch;
  vec2 dir = uv - 0.5;
  float ab = uAber + uGlitch * 0.016;
  vec3 c;
  c.r = texture2D(tD, uv + dir * ab).r;
  c.g = texture2D(tD, uv).g;
  c.b = texture2D(tD, uv - dir * ab).b;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(l), uDesat);
  c *= mix(vec3(1.0), vec3(1.06, 1.0, 0.9), uChaud);
  c *= 1.0 - uScan * 0.06 * (0.5 + 0.5 * sin(vUv.y * uRes.y * 1.4));
  c += (h(vUv * uRes + fract(uT) * 91.0) - 0.5) * uGrain;
  float v = smoothstep(0.95, 0.2, length(dir) * 1.3);
  c *= mix(1.0, v, uVig);
  c = mix(c, vec3(1.0, 0.97, 0.9), uFlash);
  c *= 1.0 - uNoir;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

export class PostFX {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
    this.rt.texture.colorSpace = THREE.SRGBColorSpace;
    const v = (x) => ({ value: x });
    this.u = {
      tD: v(this.rt.texture), uT: v(0), uGlitch: v(0), uAber: v(0.0015), uVig: v(0.35), uGrain: v(0.025),
      uDesat: v(0), uFlash: v(0), uNoir: v(0), uChaud: v(1), uScan: v(0.5), uRes: v(new THREE.Vector2(4, 4)),
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.scene.add(q);
    this.actif = true;
    // Valeurs cibles (lissées à chaque image)
    this.cible = { aber: 0.0015, vig: 0.35, grain: 0.025, desat: 0, chaud: 1, scan: 0.5 };
  }

  taille(w, h) {
    this.rt.setSize(Math.max(4, Math.floor(w)), Math.max(4, Math.floor(h)));
    this.u.uRes.value.set(w, h);
  }

  modeAntenne() { Object.assign(this.cible, { aber: 0.0015, vig: 0.35, grain: 0.025, desat: 0, chaud: 1, scan: 0.5 }); }
  modeCoupe() { Object.assign(this.cible, { aber: 0.004, vig: 0.85, grain: 0.11, desat: 0.75, chaud: 0, scan: 0 }); }
  modeCoulisses() { Object.assign(this.cible, { aber: 0.0022, vig: 0.5, grain: 0.035, desat: 0.25, chaud: 0.4, scan: 0.6 }); }

  maj(dt, t) {
    const k = 1 - Math.exp(-dt * 4);
    const u = this.u, c = this.cible;
    u.uT.value = t;
    u.uAber.value += (c.aber - u.uAber.value) * k;
    u.uVig.value += (c.vig - u.uVig.value) * k;
    u.uGrain.value += (c.grain - u.uGrain.value) * k;
    u.uDesat.value += (c.desat - u.uDesat.value) * k;
    u.uChaud.value += (c.chaud - u.uChaud.value) * k;
    u.uScan.value += (c.scan - u.uScan.value) * k;
    u.uGlitch.value = Math.max(0, u.uGlitch.value - dt * 1.5);
    u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
  }

  rendre(renderer, scene, camera) {
    if (!this.actif) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    renderer.setRenderTarget(this.rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.cam);
  }
}
