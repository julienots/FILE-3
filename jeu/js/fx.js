// Passe d'image finale : aberration chromatique, bandes de bug, grain, vignette,
// teinte de ralenti et flash. Une seule passe plein écran pour rester léger sur mobile.
import * as THREE from 'three';

const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = `
uniform sampler2D tD;
uniform float uT, uGlitch, uAber, uVig, uGrain, uLent, uFlash, uSombre;
uniform vec2 uRes;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float bande = floor(uv.y * 28.0);
  float tick = floor(uT * 14.0);
  float r = h(vec2(bande, tick));
  if (r > 1.0 - uGlitch * 0.45) uv.x += (h(vec2(bande, tick + 3.0)) - 0.5) * 0.14 * uGlitch;
  vec2 dir = uv - 0.5;
  float ab = uAber + uGlitch * 0.014;
  vec3 c;
  c.r = texture2D(tD, uv + dir * ab).r;
  c.g = texture2D(tD, uv).g;
  c.b = texture2D(tD, uv - dir * ab).b;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(0.16, 0.70, 0.68) * (l * 1.5 + 0.08), uLent * 0.38);
  c *= 1.0 - 0.05 * (0.25 + uGlitch) * sin(vUv.y * uRes.y * 1.6);
  c += (h(vUv * uRes + fract(uT) * 91.0) - 0.5) * uGrain;
  float v = smoothstep(0.95, 0.25, length(dir) * 1.25);
  c *= mix(1.0, v, uVig);
  c = mix(c, vec3(1.0, 0.97, 0.86), uFlash);
  c *= 1.0 - uSombre;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

export class PostFX {
  constructor() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
    this.rt.texture.colorSpace = THREE.SRGBColorSpace;
    this.u = {
      tD: { value: this.rt.texture },
      uT: { value: 0 },
      uGlitch: { value: 0 },
      uAber: { value: 0.0018 },
      uVig: { value: 0.45 },
      uGrain: { value: 0.032 },
      uLent: { value: 0 },
      uFlash: { value: 0 },
      uSombre: { value: 0 },
      uRes: { value: new THREE.Vector2(4, 4) },
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false });
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.scene.add(q);
    this.actif = true;
  }

  taille(w, h) {
    this.rt.setSize(Math.max(4, Math.floor(w)), Math.max(4, Math.floor(h)));
    this.u.uRes.value.set(w, h);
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
