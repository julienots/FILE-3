// Post-traitement « cinéma » : rendu HDR, halo lumineux (bloom), étalonnage des couleurs,
// vignette, anticrénelage (MSAA) et léger tramage. Désactivé en qualité basse.
import { THREE } from './gfx.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const CLAIR = `uniform sampler2D tScene; uniform float uSeuil; varying vec2 vUv;
void main(){ vec3 c = texture2D(tScene, vUv).rgb; float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uSeuil, uSeuil + 0.8, l); gl_FragColor = vec4(c * k, 1.0); }`;

const FLOU = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 0.227;
  s += texture2D(tSrc, vUv + uDir * 1.385).rgb * 0.316; s += texture2D(tSrc, vUv - uDir * 1.385).rgb * 0.316;
  s += texture2D(tSrc, vUv + uDir * 3.231).rgb * 0.070; s += texture2D(tSrc, vUv - uDir * 3.231).rgb * 0.070;
  gl_FragColor = vec4(s, 1.0); }`;

const FINAL = `uniform sampler2D tScene; uniform sampler2D tHalo; uniform float uHalo, uExpo, uVign, uSat, uChaud;
varying vec2 vUv;
vec3 niloFitAces(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
vec3 niloAces(vec3 c){
  const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c *= uExpo / 0.6; c = I * c; c = niloFitAces(c); c = O * c; return clamp(c, 0.0, 1.0); }
vec3 niloSrgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec3 c = texture2D(tScene, vUv).rgb + texture2D(tHalo, vUv).rgb * uHalo;
  c = niloAces(c);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);                                             // saturation
  c = mix(c * vec3(0.94, 0.98, 1.06), c, smoothstep(0.0, 0.45, l));      // ombres un peu froides
  c = mix(c, c * vec3(1.0 + uChaud, 1.0, 1.0 - uChaud), smoothstep(0.45, 1.0, l)); // lumières chaudes
  c = c * c * (3.0 - 2.0 * c) * 0.25 + c * 0.75;                         // contraste doux (courbe en S)
  vec2 q = vUv - 0.5; c *= 1.0 - uVign * dot(q, q) * 1.8;                  // vignette
  c = niloSrgb(clamp(c, 0.0, 1.0));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; // tramage
  gl_FragColor = vec4(c, 1.0); }`;

export class PostFX {
  constructor(rd) {
    this.rd = rd; this.actif = false; this.qualite = null;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    this.mClair = mat(CLAIR, { tScene: { value: null }, uSeuil: { value: 1.5 } });
    this.mFlou = mat(FLOU, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.mFinal = mat(FINAL, { tScene: { value: null }, tHalo: { value: null }, uHalo: { value: 0.32 }, uExpo: { value: 0.95 }, uVign: { value: 0.55 }, uSat: { value: 1.12 }, uChaud: { value: 0.035 } });
    this.taille = new THREE.Vector2();
  }

  configurer(qualite) {
    if (qualite === this.qualite && this.rtScene) return;
    this.qualite = qualite; this.actif = qualite !== 'basse' && this.rd.capabilities.isWebGL2;
    this.liberer();
    if (!this.actif) { this.rd.toneMapping = THREE.ACESFilmicToneMapping; return; }
    const opts = { type: THREE.HalfFloatType, depthBuffer: true, samples: qualite === 'haute' ? 4 : 2 };
    this.rtScene = new THREE.WebGLRenderTarget(4, 4, opts);
    const p = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(4, 4, p); this.rtB = new THREE.WebGLRenderTarget(4, 4, p); this.rtC = new THREE.WebGLRenderTarget(4, 4, p);
    this.redim();
  }
  redim() {
    if (!this.actif) return;
    this.rd.getDrawingBufferSize(this.taille);
    const w = Math.max(4, this.taille.x), h = Math.max(4, this.taille.y);
    this.rtScene.setSize(w, h);
    this.rtA.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
    this.rtB.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.rtC.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
  }
  passe(mat, cible) { this.quad.material = mat; this.rd.setRenderTarget(cible); this.rd.render(this.sc, this.cam); }

  rendre(scene, cam) {
    const rd = this.rd;
    if (!this.actif) { rd.setRenderTarget(null); rd.render(scene, cam); return; }
    rd.setRenderTarget(this.rtScene); rd.render(scene, cam);
    // Halo : extraction des zones très lumineuses puis flou à quart de résolution (2 itérations).
    this.mClair.uniforms.tScene.value = this.rtScene.texture; this.passe(this.mClair, this.rtA);
    const f = this.mFlou.uniforms, w = this.rtB.width, h = this.rtB.height;
    f.tSrc.value = this.rtA.texture; f.uDir.value.set(1 / w, 0); this.passe(this.mFlou, this.rtB);
    f.tSrc.value = this.rtB.texture; f.uDir.value.set(0, 1 / h); this.passe(this.mFlou, this.rtC);
    f.tSrc.value = this.rtC.texture; f.uDir.value.set(2 / w, 0); this.passe(this.mFlou, this.rtB);
    f.tSrc.value = this.rtB.texture; f.uDir.value.set(0, 2 / h); this.passe(this.mFlou, this.rtC);
    const u = this.mFinal.uniforms; u.tScene.value = this.rtScene.texture; u.tHalo.value = this.rtC.texture;
    this.passe(this.mFinal, null);
  }
  liberer() { for (const k of ['rtScene', 'rtA', 'rtB', 'rtC']) if (this[k]) { this[k].dispose(); this[k] = null; } }
}
