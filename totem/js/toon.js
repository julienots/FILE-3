// Rendu cartoon partagé : palette, matériaux toon 3 bandes, contours « inverted hull ».
import * as THREE from '../vendor/three.module.js';

export const P = {
  grass: 0x86d05a, grass2: 0x76c24c, edge: 0x5aa53c, edgeDark: 0x4a8f33,
  wood: 0xe7a356, woodTop: 0xf7cd7e, woodDark: 0xa8642c,
  stone: 0xaab7cf, stoneTop: 0xd3dcec, stoneDark: 0x7d8aa8,
  bush: 0x3fa83d, bushTop: 0x63c94f,
  water: 0x3db7f2, waterDeep: 0x1f86d6,
  blue: 0x2e8bff, red: 0xff3b4e, shadow: 0x2b3a67, outline: 0x1b1f3b,
  gold: 0xffd23f, white: 0xfff8ec, trunk: 0x8a5a33, leaf: 0x4fb43e, leaf2: 0x3a9a35,
};

const ramp = new Uint8Array([95, 95, 95, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
export const GRAD = new THREE.DataTexture(ramp, 3, 1);
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
GRAD.needsUpdate = true;

const cache = new Map();
export function toon(color) {
  let m = cache.get(color);
  if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD }); cache.set(color, m); }
  return m;
}
export function toonUnique(color, extra = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
}

export const OUTLINE = new THREE.MeshBasicMaterial({ color: P.outline, side: THREE.BackSide });

// Ajoute un contour d'épaisseur t (unités monde) autour d'un mesh convexe centré.
export function outline(mesh, t = 0.035, mat = OUTLINE) {
  const geo = mesh.geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
  const ms = mesh.scale;
  const o = new THREE.Mesh(geo, mat);
  o.scale.set(
    (s.x * ms.x + 2 * t) / (s.x * ms.x),
    (s.y * ms.y + 2 * t) / (s.y * ms.y),
    (s.z * ms.z + 2 * t) / (s.z * ms.z));
  o.raycast = () => {};
  mesh.add(o);
  return o;
}

// Mesh instancié + son contour instancié (décor statique).
export function instanced(scene, geo, color, items, t = 0.04, cast = true) {
  const m = new THREE.InstancedMesh(geo, toon(color), items.length);
  if (!(t > 0)) {
    const d = new THREE.Object3D();
    items.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry || 0, 0);
      if (it.s !== undefined) { Array.isArray(it.s) ? d.scale.set(...it.s) : d.scale.setScalar(it.s); } else d.scale.setScalar(1);
      d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.castShadow = cast; m.receiveShadow = true; m.userData.outline = null;
    scene.add(m);
    return m;
  }
  const og = geo.clone();
  og.computeBoundingBox();
  const s = new THREE.Vector3(); og.boundingBox.getSize(s);
  og.scale((s.x + 2 * t) / s.x, (s.y + 2 * t) / s.y, (s.z + 2 * t) / s.z);
  const o = new THREE.InstancedMesh(og, OUTLINE, items.length);
  const d = new THREE.Object3D();
  items.forEach((it, i) => {
    d.position.set(it.x, it.y, it.z);
    d.rotation.set(0, it.ry || 0, 0);
    if (it.s !== undefined) { Array.isArray(it.s) ? d.scale.set(...it.s) : d.scale.setScalar(it.s); } else d.scale.setScalar(1);
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix); o.setMatrixAt(i, d.matrix);
  });
  m.castShadow = cast; m.receiveShadow = true;
  m.userData.outline = o;
  scene.add(m, o);
  return m;
}

export const SPHERE = new THREE.SphereGeometry(1, 16, 12);
export const SPHERE_LO = new THREE.SphereGeometry(1, 11, 8);
export const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;

// Fusionne des géométries (positions + normales) déjà transformées : un seul appel de dessin.
export function mergeGeometries(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, c = p.count;
    for (let i = 0; i < c; i++) {
      pos[(vo + i) * 3] = p.getX(i); pos[(vo + i) * 3 + 1] = p.getY(i); pos[(vo + i) * 3 + 2] = p.getZ(i);
      nor[(vo + i) * 3] = n.getX(i); nor[(vo + i) * 3 + 1] = n.getY(i); nor[(vo + i) * 3 + 2] = n.getZ(i);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo;
    else for (let i = 0; i < c; i++) idx[io++] = vo + i;
    vo += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

// Regroupe les meshes d'un groupe par matériau (les contours ensemble), sauf ceux marqués keep.
export function bakeGroup(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map(), victims = [];
  group.traverse((o) => {
    if (!o.isMesh || o.userData.keep) return;
    let p = o.parent, kept = false;
    while (p && p !== group) { if (p.userData.keep) kept = true; p = p.parent; }
    if (kept) return;
    const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (o.matrixWorld.determinant() < 0) g.index && g.index.array.reverse();
    const key = o.material;
    if (!buckets.has(key)) buckets.set(key, { geos: [], cast: false });
    const b = buckets.get(key); b.geos.push(g); b.cast = b.cast || o.castShadow;
    victims.push(o);
  });
  for (const v of victims) v.parent && v.parent.remove(v);
  for (const [mat, b] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(b.geos), mat);
    m.castShadow = b.cast && mat !== OUTLINE;
    group.add(m);
  }
}

// Plastique de jouet : toon 3 bandes + liseré de lumière + reflet net (style « jouet verni »).
const plasticCache = new Map();
export function plastic(color, { rim = 0.45, spec = 0.55, map = null, emissive = 0x000000, unique = false, rimColor = 0xcfe0ff } = {}) {
  const key = `${color}|${rim}|${spec}|${emissive}|${rimColor}`;
  if (!unique && !map && plasticCache.has(key)) return plasticCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, map, emissive });
  m.userData.rim = { value: rim }; m.userData.spec = { value: spec }; m.userData.rimColor = { value: new THREE.Color(rimColor) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = m.userData.rim; sh.uniforms.uSpec = m.userData.spec; sh.uniforms.uRimColor = m.userData.rimColor;
    sh.fragmentShader = 'uniform float uRim; uniform float uSpec; uniform vec3 uRimColor;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `
      vec3 Vd = normalize(vViewPosition);
      vec3 Nn = normalize(normal);
      float ndv = clamp(dot(Nn, Vd), 0.0, 1.0);
      gl_FragColor.rgb += uRimColor * smoothstep(0.6, 0.7, 1.0 - ndv) * uRim;
      vec3 Hh = normalize(normalize(vec3(-0.35, 0.8, 0.5)) + Vd);
      gl_FragColor.rgb += vec3(smoothstep(0.955, 0.965, dot(Nn, Hh))) * uSpec;
      #include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => 'plastic';
  if (!unique && !map) plasticCache.set(key, m);
  return m;
}
