// Les trois héros originaux de Boum Arena : statistiques et modèles cartoon en primitives.
import * as THREE from '../vendor/three.module.js';
import { GRAD, SPHERE, outline, P } from './toon.js';

export const HEROES = {
  bouldo: {
    name: 'BOULDO', role: 'Tank', color: '#9a8cc4', accent: '#7a6aa8',
    desc: 'Golem de pierre au grand cœur. Encaisse tout et frappe de près.',
    hp: 5400, speed: 2.75, range: 3.8, reload: 1.45, scale: 1.12, radius: 0.48,
    attack: { type: 'spread', pellets: 5, spread: 0.55, speed: 12, dmg: 330, charge: 0.055 },
    super: { type: 'charge', name: 'Coup de bélier', dmg: 1300, range: 5.5 },
    stats: { vie: 5, degats: 4, portee: 1 },
  },
  fleche: {
    name: 'FLÈCHE', role: "Tireuse d'élite", color: '#2fbf71', accent: '#1e8f55',
    desc: "Archère des buissons. Un carreau, un K.O., de l'autre bout de l'arène.",
    hp: 2900, speed: 3.15, range: 9, reload: 1.3, scale: 1, radius: 0.4,
    attack: { type: 'bolt', speed: 21, dmg: 1080, charge: 0.3 },
    super: { type: 'pierce', name: 'Carreau perçant', dmg: 1650, range: 10.5 },
    stats: { vie: 2, degats: 4, portee: 5 },
  },
  meche: {
    name: 'MÈCHE', role: 'Artificier', color: '#3d4f8f', accent: '#ff7a2f',
    desc: 'Petite bombe sur pattes. Lance par-dessus les murs et fait tout sauter.',
    hp: 3200, speed: 3.0, range: 6.8, reload: 1.6, scale: 1, radius: 0.45,
    attack: { type: 'lob', dmg: 880, radius: 1.25, charge: 0.25 },
    super: { type: 'bigbomb', name: 'Méga-bombe', dmg: 1700, radius: 2.3, range: 7.5 },
    stats: { vie: 3, degats: 5, portee: 3 },
  },
};
export const HERO_IDS = Object.keys(HEROES);

const CYL = new THREE.CylinderGeometry(1, 1, 1, 20);
const CONE = new THREE.ConeGeometry(1, 1, 16);
const BOX = new THREE.BoxGeometry(1, 1, 1);

export function buildHero(id, teamColor) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mats = [];
  const memo = new Map();
  const M = (c) => {
    if (memo.has(c)) return memo.get(c);
    const m = new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, emissive: 0x000000 });
    memo.set(c, m); mats.push(m); return m;
  };
  const add = (parent, geo, color, p, s, r, t = 0.032) => {
    const m = new THREE.Mesh(geo, typeof color === 'number' ? M(color) : color);
    m.position.set(p[0], p[1], p[2]);
    if (s !== undefined) Array.isArray(s) ? m.scale.set(s[0], s[1], s[2]) : m.scale.setScalar(s);
    if (r) m.rotation.set(r[0], r[1], r[2]);
    m.castShadow = true;
    parent.add(m);
    if (t) outline(m, t);
    return m;
  };
  const eyes = (y, z, dx, r = 0.1) => {
    for (const sx of [-1, 1]) {
      const e = add(body, SPHERE, 0xffffff, [sx * dx, y, z], [r, r * 1.15, r * 0.7], null, 0.02);
      add(e, SPHERE, 0x1b1f3b, [0, 0.05, 0.7], [0.5, 0.55, 0.5], null, 0);
      add(e, SPHERE, 0xffffff, [0.18, 0.35, 0.9], [0.18, 0.18, 0.18], null, 0);
    }
  };
  let muzzle;

  if (id === 'bouldo') {
    for (const sx of [-1, 1]) add(body, SPHERE, 0x5d4f8a, [sx * 0.21, 0.1, 0.05], [0.17, 0.12, 0.21]);
    add(body, SPHERE, 0x9a8cc4, [0, 0.58, 0], [0.5, 0.44, 0.42]);
    add(body, SPHERE, 0xc9bde8, [0, 0.5, 0.2], [0.32, 0.28, 0.24], null, 0.02);
    for (const sx of [-1, 1]) {
      add(body, SPHERE, 0x7a6aa8, [sx * 0.5, 0.82, -0.02], [0.27, 0.25, 0.27]);
      add(body, SPHERE, 0x63c94f, [sx * 0.52, 1.02, -0.06], [0.12, 0.07, 0.12], null, 0.02);
      const f = add(body, SPHERE, 0x7a6aa8, [sx * 0.52, 0.44, 0.26], [0.23, 0.22, 0.23]);
      if (sx > 0) muzzle = f;
    }
    add(body, SPHERE, 0x9a8cc4, [0, 1.0, 0.08], [0.3, 0.26, 0.28]);
    add(body, CYL, P.gold, [0, 1.1, 0.08], [0.31, 0.08, 0.29], null, 0.025);
    add(body, SPHERE, 0xff7a2f, [0, 1.11, 0.36], [0.06, 0.06, 0.04], null, 0.015);
    eyes(1.0, 0.31, 0.11, 0.085);
    add(body, BOX, 0x5d4f8a, [0, 0.9, 0.34], [0.16, 0.035, 0.02], [0, 0, 0], 0);
  } else if (id === 'fleche') {
    for (const sx of [-1, 1]) add(body, SPHERE, 0x6b4a2a, [sx * 0.14, 0.09, 0.03], [0.12, 0.09, 0.17]);
    add(body, SPHERE, 0x2fbf71, [0, 0.5, 0], [0.29, 0.35, 0.26]);
    add(body, CYL, P.gold, [0, 0.41, 0], [0.285, 0.06, 0.26], null, 0.02);
    add(body, SPHERE, 0x1e8f55, [0, 0.6, -0.2], [0.3, 0.36, 0.1], [0.25, 0, 0]);
    add(body, SPHERE, 0xffcfa6, [0, 0.96, 0.03], [0.3, 0.29, 0.29]);
    add(body, SPHERE, 0x2fbf71, [0, 1.02, -0.05], [0.33, 0.33, 0.3]);
    add(body, CONE, 0x2fbf71, [0, 1.15, -0.32], [0.17, 0.42, 0.17], [-2.0, 0, 0]);
    add(body, CONE, P.red, [0.16, 1.25, -0.12], [0.05, 0.3, 0.05], [-0.4, 0, -0.6], 0.015);
    add(body, SPHERE, 0xff8a3d, [0, 1.15, 0.2], [0.2, 0.06, 0.1], null, 0.015);
    eyes(0.97, 0.27, 0.1, 0.085);
    add(body, SPHERE, 0xff9a8a, [0.17, 0.89, 0.23], [0.05, 0.03, 0.02], null, 0);
    add(body, SPHERE, 0xff9a8a, [-0.17, 0.89, 0.23], [0.05, 0.03, 0.02], null, 0);
    add(body, SPHERE, 0xffcfa6, [0.27, 0.55, 0.22], 0.085);
    add(body, BOX, 0xa8642c, [0.22, 0.6, 0.42], [0.09, 0.08, 0.5], null, 0.02);
    add(body, BOX, 0x6b4a2a, [0.22, 0.62, 0.62], [0.56, 0.06, 0.07], null, 0.02);
    muzzle = add(body, SPHERE, 0x7ff3ff, [0.22, 0.62, 0.72], 0.05, null, 0.015);
  } else {
    for (const sx of [-1, 1]) add(body, SPHERE, 0x2b2f4f, [sx * 0.18, 0.09, 0.03], [0.14, 0.1, 0.18]);
    add(body, SPHERE, 0x3d4f8f, [0, 0.62, 0], 0.46);
    add(body, CYL, 0xff7a2f, [0, 0.38, 0], [0.42, 0.12, 0.42], null, 0.025);
    add(body, SPHERE, 0xff7a2f, [-0.3, 0.33, -0.28], [0.12, 0.08, 0.16], [0.4, 0.5, 0], 0.02);
    add(body, CYL, 0x8f9bc0, [0, 1.06, 0], [0.14, 0.08, 0.14], null, 0.02);
    add(body, CYL, 0xe7d3a1, [0.04, 1.18, 0], [0.035, 0.2, 0.035], [0, 0, -0.35], 0.015);
    for (const sx of [-1, 1]) {
      add(body, CYL, P.gold, [sx * 0.15, 0.78, 0.38], [0.13, 0.08, 0.13], [Math.PI / 2 - 0.25, 0, 0], 0.02);
      const l = add(body, SPHERE, 0x7ff3ff, [sx * 0.15, 0.79, 0.43], [0.09, 0.09, 0.04], [-0.25, 0, 0], 0);
      add(l, SPHERE, 0xffffff, [0.3, 0.35, 0.6], 0.3, null, 0);
    }
    add(body, BOX, P.gold, [0, 0.84, 0.31], [0.5, 0.04, 0.05], null, 0);
    add(body, SPHERE, 0x1b1f3b, [0, 0.58, 0.44], [0.12, 0.05, 0.03], null, 0);
    for (const sx of [-1, 1]) add(body, SPHERE, 0x2b2f4f, [sx * 0.46, 0.55, 0.14], 0.12);
    muzzle = add(body, SPHERE, 0x1b1f3b, [0.46, 0.66, 0.3], 0.13);
  }

  // Étincelle de mèche (Mèche) ou gemme (autres) : point lumineux animé
  let spark = null;
  if (id === 'meche') {
    spark = new THREE.Mesh(SPHERE, new THREE.MeshBasicMaterial({ color: P.gold }));
    spark.position.set(0.11, 1.29, 0); spark.scale.setScalar(0.075);
    body.add(spark);
  }

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.6, 36),
    new THREE.MeshBasicMaterial({ color: teamColor, transparent: true, opacity: 0.9, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025;
  root.add(ring);

  const H = HEROES[id];
  body.scale.setScalar(H.scale);
  return { root, body, mats, muzzle, spark, ring };
}
