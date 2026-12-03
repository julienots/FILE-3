// Petits shaders de réalisme ajoutés aux matériaux existants :
// lumière de contour (rim light), eau à vagues, lave en fusion, ombres de contact douces.
import { THREE } from './gfx.js';
import { TEMPS } from './rendu.js';

// ---------------------------------------------------------------------
// Lumière de contour : un liseré de lumière sur les bords des personnages,
// comme dans les films d'animation. La couleur suit le ciel de chaque niveau.
// ---------------------------------------------------------------------
export const RIM = { couleur: { value: new THREE.Color('#fff2d8') }, force: { value: 0.55 } };
export function regleRim(couleur, force) { RIM.couleur.value.set(couleur); RIM.force.value = force; }

export function rimLight(racine) {
  racine.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || !m.isMeshStandardMaterial || m.userData.rim || m.onBeforeCompile.toString().includes('uTemps')) continue;
      m.userData.rim = true;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uRimC = RIM.couleur; sh.uniforms.uRimF = RIM.force;
        sh.fragmentShader = 'uniform vec3 uRimC; uniform float uRimF;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           float rimK = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
           totalEmissiveRadiance += uRimC * uRimF * pow(rimK, 2.6);`);
      };
      m.customProgramCacheKey = () => 'rim';
      m.needsUpdate = true;
    }
  });
  return racine;
}

// ---------------------------------------------------------------------
// Eau : vagues qui ondulent (sommets) et reflets qui bougent (normales recalculées).
// À utiliser sur un PlaneGeometry assez subdivisé, couché à l'horizontale.
// ---------------------------------------------------------------------
export function eauVivante(mat, ampl = 0.12) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTemps = TEMPS;
    sh.vertexShader = 'uniform float uTemps;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec2 pw = position.xy;
        float d1 = cos(pw.x * 0.45 + uTemps * 1.3) * 0.45, d2 = cos(pw.y * 0.6 + pw.x * 0.2 + uTemps * 1.7) * 0.6;
        vec3 objectNormal = normalize(vec3(-d1 * ${ampl.toFixed(3)} * 1.6, -d2 * ${ampl.toFixed(3)} * 1.6, 1.0));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.z += (sin(pw.x * 0.45 + uTemps * 1.3) + sin(pw.y * 0.6 + pw.x * 0.2 + uTemps * 1.7)) * ${ampl.toFixed(3)};`);
  };
  mat.customProgramCacheKey = () => 'eau' + ampl;
  return mat;
}

// ---------------------------------------------------------------------
// Lave : croûte sombre qui se fissure, coeur incandescent qui pulse (bruit animé).
// ---------------------------------------------------------------------
export function laveVivante(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTemps = TEMPS;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uTemps; varying vec3 vMonde;\n' +
      `float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
       float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
         return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
       float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * bruit(p); p *= 2.03; a *= 0.5; } return s; }\n` +
      sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 lp = vMonde.xz * 0.55 + vec2(uTemps * 0.08, -uTemps * 0.05);
        float n = fbm(lp + fbm(lp * 1.7 + uTemps * 0.1));
        float fente = smoothstep(0.42, 0.62, n);
        diffuseColor.rgb = mix(vec3(0.12, 0.05, 0.04), diffuseColor.rgb, fente);
        totalEmissiveRadiance = mix(vec3(0.25, 0.04, 0.0), vec3(3.2, 1.1, 0.15), fente) * (0.85 + 0.15 * sin(uTemps * 2.0 + n * 6.0));`);
  };
  mat.customProgramCacheKey = () => 'lave';
  return mat;
}

// ---------------------------------------------------------------------
// Ombres de contact : une tache douce sous chaque créature (un seul appel de dessin).
// ---------------------------------------------------------------------
let texOmbre = null;
function texture() {
  if (texOmbre) return texOmbre;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  texOmbre = new THREE.CanvasTexture(c); return texOmbre;
}
export class OmbresContact {
  constructor(scene, n = 48) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: texture(), transparent: true, depthWrite: false, opacity: 0.85, color: '#1a1020', polygonOffset: true, polygonOffsetFactor: -2 }), n);
    this.im.frustumCulled = false; this.im.renderOrder = 1; this.n = n; scene.add(this.im);
    this.d = new THREE.Object3D();
  }
  // liste : [{ x, y, w }] ; sol(x, y) renvoie la hauteur du sol sous ce point (ou null).
  maj(liste, sol) {
    const d = this.d; let i = 0;
    for (const o of liste) {
      if (i >= this.n) break;
      const gy = sol(o.x, o.y); if (gy == null) continue;
      const h = Math.max(0, o.y - gy), k = Math.max(0, 1 - h / 6);
      if (k <= 0) continue;
      d.position.set(o.x, gy + 0.045, 0.05); d.scale.set(o.w * (1.5 - (1 - k) * 0.6) , 1, o.w * 1.1 * (1.3 - (1 - k) * 0.5)); d.updateMatrix();
      this.im.setMatrixAt(i++, d.matrix);
    }
    this.im.count = i; this.im.instanceMatrix.needsUpdate = true;
  }
}
