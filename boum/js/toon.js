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
  scene.add(m, o);
  return m;
}

export const SPHERE = new THREE.SphereGeometry(1, 22, 16);
export const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
