// Les jouets de Totem Clash : Chefs, renforts et bâtiments, en plastique verni.
import * as THREE from '../vendor/three.module.js';
import { plastic, outline, bakeGroup, SPHERE } from './toon.js';

export const TEAM = [0x4fb8ff, 0xff4f5e];
export const TEAM_DARK = [0x2a6fd0, 0xc22f3c];
const CYL = new THREE.CylinderGeometry(1, 1, 1, 22);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CONE = new THREE.ConeGeometry(1, 1, 22);
const TORUS = new THREE.TorusGeometry(1, 0.28, 10, 24);
const lathe = (pts, seg = 22) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

// Fabrique de modèle : matériaux propres (pour le flash d'impact), pièces contourées puis fusionnées.
function maker() {
  const mats = [], memo = new Map();
  const M = (c, o = {}) => {
    const k = c + JSON.stringify(o);
    if (!memo.has(k)) { const m = plastic(c, { unique: true, ...o }); memo.set(k, m); mats.push(m); }
    return memo.get(k);
  };
  const add = (parent, geo, color, p = [0, 0, 0], s = 1, r = null, t = 0.03, o) => {
    // les faces planes n'ont pas de reflet net (il blanchirait toute la face d'un coup)
    if (geo.type === 'BoxGeometry') o = { ...(o || {}), spec: 0 };
    const mesh = new THREE.Mesh(geo, typeof color === 'number' ? M(color, o) : color);
    mesh.position.set(p[0], p[1], p[2]);
    Array.isArray(s) ? mesh.scale.set(s[0], s[1], s[2]) : mesh.scale.setScalar(s);
    if (r) mesh.rotation.set(r[0], r[1], r[2]);
    mesh.castShadow = true;
    parent.add(mesh);
    if (t) outline(mesh, t);
    return mesh;
  };
  const eyes = (parent, y, z, dx, r = 0.09, shiny = true) => {
    for (const sx of [-1, 1]) {
      const e = add(parent, SPHERE, 0x1b1d33, [sx * dx, y, z], [r, r * 1.1, r * 0.6], null, 0.015, { spec: 0.9, rim: 0.2 });
      if (shiny) add(e, SPHERE, 0xffffff, [0.3, 0.35, 0.7], 0.3, null, 0);
    }
  };
  return { mats, M, add, eyes };
}
let blobTex = null;
export function blobShadow(r = 0.6, opacity = 0.42) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(10,8,40,1)'); rg.addColorStop(0.55, 'rgba(10,8,40,0.55)'); rg.addColorStop(1, 'rgba(10,8,40,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }));
  m.position.y = 0.012; m.renderOrder = -1;
  return m;
}
function teamRing(team, r = 0.55) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r, 36), new THREE.MeshBasicMaterial({ color: TEAM[team], transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
  return ring;
}
function finish(root, body, mk, extra = {}) {
  const keep = [];
  body.traverse((o) => { if (o.userData.keep) keep.push(o); });
  bakeGroup(body);
  return { root, body, mats: mk.mats, ...extra };
}

// ---------------- Chefs ----------------
export function buildChief(id, team) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mk = maker(), { add, eyes } = mk;
  const tc = TEAM[team];
  let muzzle = new THREE.Object3D();
  if (id === 'pompon') {
    // Lapin en peluche, une oreille pliée, lance-pompons
    add(body, SPHERE, 0x9fd8ff, [0, 0.52, 0], [0.42, 0.46, 0.38], null, 0.035, { spec: 0.15 });
    add(body, SPHERE, 0xf4f8ff, [0, 0.46, 0.2], [0.27, 0.3, 0.2], null, 0.02, { spec: 0.1 });
    for (const sx of [-1, 1]) add(body, SPHERE, 0x7fc4f5, [sx * 0.2, 0.1, 0.06], [0.16, 0.11, 0.22], null, 0.03, { spec: 0.1 });
    add(body, SPHERE, 0x9fd8ff, [0, 1.06, 0.02], [0.36, 0.33, 0.33], null, 0.035, { spec: 0.15 });
    add(body, SPHERE, 0xf4f8ff, [0, 0.98, 0.26], [0.16, 0.12, 0.1], null, 0.015, { spec: 0.1 });
    add(body, SPHERE, 0xff7fae, [0, 1.04, 0.35], [0.06, 0.045, 0.04], null, 0.012);
    add(body, SPHERE, 0x9fd8ff, [-0.15, 1.55, -0.02], [0.1, 0.32, 0.07], [0, 0, 0.12], 0.03, { spec: 0.15 });
    add(body, SPHERE, 0xffb3cf, [-0.15, 1.55, 0.03], [0.05, 0.24, 0.03], [0, 0, 0.12], 0);
    const bent = add(body, SPHERE, 0x9fd8ff, [0.22, 1.36, -0.02], [0.1, 0.2, 0.07], [0, 0, -0.5], 0.03, { spec: 0.15 });
    add(body, SPHERE, 0x9fd8ff, [0.42, 1.45, -0.02], [0.09, 0.17, 0.065], [0, 0, -1.9], 0.03, { spec: 0.15 });
    void bent;
    eyes(body, 1.1, 0.29, 0.13, 0.085);
    add(body, BOX, 0xffd84a, [-0.24, 0.7, 0.26], [0.13, 0.13, 0.03], [0, 0, 0.3], 0.015); // pièce cousue
    add(body, CYL, tc, [0, 0.83, 0], [0.3, 0.07, 0.28], null, 0.02); // foulard d'équipe
    add(body, CONE, tc, [-0.22, 0.75, -0.25], [0.12, 0.3, 0.08], [0.9, 0, 0.4], 0.02);
    // lance-pompons
    add(body, SPHERE, 0x9fd8ff, [0.33, 0.55, 0.2], 0.1, null, 0.025, { spec: 0.15 });
    add(body, CYL, 0xffd84a, [0.3, 0.6, 0.45], [0.09, 0.42, 0.09], [Math.PI / 2, 0, 0], 0.025);
    add(body, CYL, 0xff7fae, [0.3, 0.6, 0.68], [0.12, 0.06, 0.12], [Math.PI / 2, 0, 0], 0.02);
    add(body, SPHERE, 0xffffff, [0.3, 0.6, 0.76], 0.11, null, 0.02, { spec: 0.1 });
    muzzle.position.set(0.3, 0.6, 0.85);
  } else if (id === 'brikko') {
    // Golem de briques à tenons
    const brick = (p, s, c) => {
      add(body, BOX, c, p, s, null, 0.035);
      const n = Math.max(1, Math.round(s[0] / 0.22)), m = Math.max(1, Math.round(s[2] / 0.22));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++)
        add(body, CYL, c, [p[0] - s[0] / 2 + (i + 0.5) * (s[0] / n), p[1] + s[1] / 2 + 0.035, p[2] - s[2] / 2 + (j + 0.5) * (s[2] / m)], [0.065, 0.07, 0.065], null, 0);
    };
    for (const sx of [-1, 1]) brick([sx * 0.19, 0.13, 0.03], [0.28, 0.26, 0.4], 0xb02a3a);
    brick([0, 0.6, 0], [0.74, 0.62, 0.5], 0xff5a5a);
    brick([0, 0.48, 0.26], [0.4, 0.3, 0.04], 0xffd84a);
    for (const sx of [-1, 1]) { brick([sx * 0.55, 0.78, 0], [0.32, 0.3, 0.36], 0xffd84a); brick([sx * 0.58, 0.42, 0.12], [0.3, 0.32, 0.34], 0xb02a3a); }
    brick([0, 1.12, 0.03], [0.5, 0.4, 0.42], 0xff5a5a);
    eyes(body, 1.14, 0.25, 0.12, 0.075);
    add(body, BOX, 0x1b1d33, [0, 1.0, 0.25], [0.18, 0.04, 0.02], null, 0);
    add(body, CYL, tc, [0, 1.4, 0], [0.06, 0.25, 0.06], null, 0.02); // antenne-drapeau
    add(body, BOX, tc, [0.13, 1.47, 0], [0.22, 0.13, 0.02], null, 0.015);
    muzzle.position.set(0.58, 0.42, 0.35);
  } else {
    // Diable à ressort sorti de sa boîte
    add(body, BOX, 0x8a4ee0, [0, 0.27, 0], [0.62, 0.54, 0.62], null, 0.035);
    for (const [y, c] of [[0.12, 0xffd84a], [0.42, 0xffd84a]]) add(body, BOX, c, [0, y, 0], [0.64, 0.06, 0.64], null, 0);
    add(body, BOX, tc, [0, 0.27, 0.315], [0.22, 0.22, 0.02], [0, 0, Math.PI / 4], 0.015);
    add(body, BOX, 0x8a4ee0, [-0.16, 0.6, -0.36], [0.6, 0.04, 0.5], [-1.1, 0, 0], 0.025); // couvercle ouvert
    for (let i = 0; i < 4; i++) add(body, TORUS, 0xd9dde8, [0, 0.62 + i * 0.11, 0], [0.13, 0.13, 0.13], [Math.PI / 2, 0, 0], 0, { spec: 0.9 });
    add(body, SPHERE, 0xffe0c2, [0, 1.17, 0.02], 0.27, null, 0.03);
    add(body, SPHERE, 0xff4f5e, [0, 1.12, 0.28], 0.07, null, 0.015, { spec: 0.9 });
    eyes(body, 1.24, 0.22, 0.1, 0.07);
    for (const sx of [-1, 1]) add(body, SPHERE, 0xff9ab0, [sx * 0.17, 1.1, 0.2], [0.05, 0.03, 0.02], null, 0);
    add(body, CONE, 0xb46cff, [0, 1.52, -0.02], [0.2, 0.42, 0.2], [-0.25, 0, 0.15], 0.03);
    add(body, SPHERE, 0xffd84a, [0.06, 1.74, -0.1], 0.07, null, 0.015);
    add(body, TORUS, 0xffd84a, [0, 0.95, 0], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0], 0.015); // collerette
    add(body, CYL, 0xc0c4d0, [0.36, 0.3, 0], [0.03, 0.18, 0.03], [0, 0, Math.PI / 2], 0.015); // manivelle
    const crank = add(body, BOX, 0xffd84a, [0.46, 0.35, 0], [0.04, 0.16, 0.04], null, 0.015);
    void crank;
    add(body, SPHERE, 0x2b2f4f, [0.3, 0.75, 0.22], 0.11, null, 0.02); // bombe
    muzzle.position.set(0.3, 0.8, 0.3);
  }
  body.add(muzzle);
  const ring = teamRing(team, 0.6);
  root.add(ring, blobShadow(0.75));
  const out = finish(root, body, mk, { muzzle, ring });
  return out;
}

// ---------------- Renforts ----------------
export function buildUnit(card, team) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mk = maker(), { add, eyes } = mk;
  const tc = TEAM[team], td = TEAM_DARK[team];
  let spin = null, prop = null;
  if (card === 'pions') {
    add(body, lathe([[0, 0], [0.26, 0], [0.27, 0.07], [0.2, 0.1], [0.12, 0.28], [0.1, 0.42], [0.16, 0.46], [0.0, 0.47]]), tc, [0, 0, 0], 1, null, 0.025, { spec: 0.8 });
    add(body, SPHERE, tc, [0, 0.58, 0], 0.15, null, 0.025, { spec: 0.8 });
    eyes(body, 0.6, 0.13, 0.055, 0.035);
  } else if (card === 'nounours') {
    const fur = 0xc98a52, light = 0xf0c896;
    add(body, SPHERE, fur, [0, 0.55, 0], [0.5, 0.52, 0.45], null, 0.035, { spec: 0.08 });
    add(body, SPHERE, light, [0, 0.5, 0.25], [0.3, 0.32, 0.22], null, 0.02, { spec: 0.05 });
    for (const sx of [-1, 1]) { add(body, SPHERE, fur, [sx * 0.27, 0.12, 0.12], [0.17, 0.13, 0.22], null, 0.03, { spec: 0.08 }); add(body, SPHERE, fur, [sx * 0.48, 0.55, 0.12], [0.15, 0.24, 0.15], [0, 0, sx * 0.4], 0.03, { spec: 0.08 }); }
    add(body, SPHERE, fur, [0, 1.15, 0.02], [0.38, 0.35, 0.34], null, 0.035, { spec: 0.08 });
    for (const sx of [-1, 1]) { add(body, SPHERE, fur, [sx * 0.28, 1.43, 0], [0.13, 0.13, 0.08], null, 0.03, { spec: 0.08 }); add(body, SPHERE, light, [sx * 0.28, 1.43, 0.04], [0.07, 0.07, 0.04], null, 0); }
    add(body, SPHERE, light, [0, 1.07, 0.29], [0.15, 0.11, 0.1], null, 0.015);
    add(body, SPHERE, 0x3a2418, [0, 1.11, 0.38], [0.06, 0.045, 0.04], null, 0, { spec: 0.9 });
    eyes(body, 1.2, 0.3, 0.13, 0.06);
    add(body, TORUS, tc, [0, 0.9, 0.03], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0], 0.015, { spec: 0.6 }); // nœud
    add(body, SPHERE, tc, [0.16, 0.9, 0.3], [0.1, 0.07, 0.05], [0, 0, 0.4], 0.015, { spec: 0.6 });
    add(body, SPHERE, tc, [-0.16, 0.9, 0.3], [0.1, 0.07, 0.05], [0, 0, -0.4], 0.015, { spec: 0.6 });
  } else if (card === 'toupie') {
    spin = new THREE.Group(); spin.userData.keep = true; body.add(spin);
    add(spin, lathe([[0, 0], [0.06, 0.06], [0.42, 0.34], [0.44, 0.42], [0.3, 0.5], [0.0, 0.52]], 28), tc, [0, 0.04, 0], 1, null, 0.03, { spec: 0.9 });
    add(spin, CYL, 0xffd84a, [0, 0.43, 0], [0.445, 0.05, 0.445], null, 0, { spec: 0.9 });
    add(spin, CYL, td, [0, 0.66, 0], [0.06, 0.3, 0.06], null, 0.02, { spec: 0.9 });
    add(spin, SPHERE, 0xffd84a, [0, 0.82, 0], 0.08, null, 0.015);
    for (let i = 0; i < 4; i++) add(spin, BOX, 0xffffff, [Math.cos(i * 1.57) * 0.34, 0.39, Math.sin(i * 1.57) * 0.34], [0.12, 0.05, 0.05], [0, -i * 1.57, 0], 0);
    bakeGroup(spin);
  } else if (card === 'avion') {
    const paper = 0xf7f4ea;
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.6, -0.55, 0.05, -0.4, 0, 0.1, -0.35, 0, 0, 0.6, 0, 0.1, -0.35, 0.55, 0.05, -0.4, 0, 0, 0.6, 0, -0.2, -0.35, 0, 0.1, -0.35], 3));
    wing.computeVertexNormals();
    const w = new THREE.Mesh(wing, mk.M(paper, { spec: 0.2 })); w.material.side = THREE.DoubleSide; w.castShadow = true; body.add(w);
    add(body, BOX, tc, [0, 0.08, -0.25], [0.5, 0.012, 0.08], null, 0);
    add(body, SPHERE, 0x9aa3b8, [0, -0.05, 0.25], [0.04, 0.04, 0.12], null, 0.01, { spec: 0.9 }); // trombone
    body.position.y = 1.9;
  } else if (card === 'robot') {
    const metal = 0xc9d2e3;
    for (const sx of [-1, 1]) add(body, BOX, 0x7c869c, [sx * 0.16, 0.12, 0.02], [0.18, 0.24, 0.28], null, 0.025, { spec: 0.9 });
    add(body, BOX, metal, [0, 0.55, 0], [0.56, 0.52, 0.42], null, 0.03, { spec: 0.9 });
    add(body, BOX, tc, [0, 0.58, 0.215], [0.36, 0.26, 0.02], null, 0.015, { spec: 0.9 });
    for (const [x, c] of [[-0.1, 0xffd84a], [0, 0x5effa0], [0.1, 0xff4f5e]]) add(body, SPHERE, c, [x, 0.58, 0.235], 0.035, null, 0, { emissive: 0x222222 });
    add(body, BOX, metal, [0, 1.0, 0.02], [0.42, 0.34, 0.36], null, 0.03, { spec: 0.9 });
    add(body, BOX, 0x2b3350, [0, 1.0, 0.2], [0.32, 0.14, 0.02], null, 0);
    for (const sx of [-1, 1]) add(body, SPHERE, 0x7ff3ff, [sx * 0.08, 1.0, 0.215], 0.04, null, 0, { emissive: 0x2a8fa0 });
    add(body, CYL, 0x7c869c, [0, 1.25, 0], [0.02, 0.18, 0.02], null, 0.012);
    add(body, SPHERE, 0xff4f5e, [0, 1.36, 0], 0.05, null, 0.012, { emissive: 0x551111 });
    for (const sx of [-1, 1]) add(body, CYL, metal, [sx * 0.36, 0.55, 0.12], [0.06, 0.32, 0.06], [Math.PI / 2.4, 0, 0], 0.02, { spec: 0.9 });
    prop = new THREE.Group(); prop.userData.keep = true; prop.position.set(0, 0.6, -0.26); body.add(prop);
    add(prop, CYL, 0xffd84a, [0, 0, -0.06], [0.025, 0.12, 0.025], [Math.PI / 2, 0, 0], 0.012);
    add(prop, TORUS, 0xffd84a, [0.09, 0, -0.12], [0.07, 0.07, 0.07], [0, Math.PI / 2, 0], 0.012);
    add(prop, TORUS, 0xffd84a, [-0.09, 0, -0.12], [0.07, 0.07, 0.07], [0, Math.PI / 2, 0], 0.012);
  } else if (card === 'catapulte') {
    const wood = 0xd99a5b, woodD = 0x9a6233;
    add(body, BOX, wood, [0, 0.16, 0], [0.62, 0.14, 0.9], null, 0.03, { spec: 0.3 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(body, CYL, tc, [sx * 0.34, 0.12, sz * 0.32], [0.12, 0.06, 0.12], [0, 0, Math.PI / 2], 0.02, { spec: 0.8 });
    for (const sx of [-1, 1]) add(body, BOX, woodD, [sx * 0.22, 0.48, 0.12], [0.07, 0.6, 0.07], [0.15, 0, 0], 0.02);
    add(body, CYL, 0xff7fae, [0, 0.72, 0.15], [0.03, 0.42, 0.03], [0, 0, Math.PI / 2], 0.012, { spec: 0.6 }); // élastique
    prop = new THREE.Group(); prop.userData.keep = true; prop.position.set(0, 0.28, -0.25); body.add(prop);
    add(prop, BOX, woodD, [0, 0.3, 0.1], [0.08, 0.06, 0.7], [-0.6, 0, 0], 0.02);
    add(prop, SPHERE, td, [0, 0.55, 0.38], [0.14, 0.08, 0.14], null, 0.02);
    add(body, CYL, woodD, [0.25, 0.55, -0.35], [0.02, 0.5, 0.02], null, 0.01);
    add(body, BOX, tc, [0.34, 0.72, -0.35], [0.18, 0.12, 0.01], null, 0.01);
  }
  else if (card === 'voiture') {
    // petite voiture à friction
    add(body, BOX, tc, [0, 0.3, 0], [0.62, 0.28, 0.95], null, 0.03);
    add(body, BOX, tc, [0, 0.52, -0.08], [0.5, 0.22, 0.48], null, 0.03);
    add(body, BOX, 0xbfe9ff, [0, 0.53, 0.17], [0.44, 0.16, 0.02], null, 0);
    add(body, BOX, 0xffd84a, [0, 0.34, 0.48], [0.5, 0.08, 0.02], null, 0);
    for (const sx of [-1, 1]) {
      add(body, SPHERE, 0xfff6c0, [sx * 0.2, 0.33, 0.48], [0.07, 0.06, 0.03], null, 0, { emissive: 0x665522 });
      for (const sz of [-0.3, 0.3]) { add(body, CYL, 0x23253f, [sx * 0.33, 0.17, sz], [0.16, 0.1, 0.16], [0, 0, Math.PI / 2], 0.02, { spec: 0.4 }); add(body, CYL, 0xd9dde8, [sx * 0.39, 0.17, sz], [0.07, 0.02, 0.07], [0, 0, Math.PI / 2], 0); }
    }
    add(body, BOX, 0xffffff, [0, 0.64, -0.08], [0.06, 0.02, 0.4], null, 0);
  } else if (card === 'ballon') {
    const col = team === 0 ? 0x7fd6ff : 0xff8fa0;
    add(body, SPHERE, col, [0, 0, 0], [0.42, 0.48, 0.42], null, 0.035, { spec: 0.9, rim: 0.6 });
    add(body, CONE, col, [0, -0.5, 0], [0.08, 0.1, 0.08], [Math.PI, 0, 0], 0.015);
    add(body, CYL, 0xffffff, [0.02, -0.85, 0], [0.012, 0.6, 0.012], [0, 0, 0.05], 0);
    add(body, SPHERE, 0xffffff, [-0.14, 0.18, 0.3], [0.08, 0.12, 0.04], [0, 0, 0.4], 0);
    eyes(body, 0.05, 0.38, 0.12, 0.06);
    body.position.y = 2.1;
  } else if (card === 'dino') {
    const g = 0x5ee06a, belly = 0xcff59a;
    add(body, SPHERE, g, [0, 0.7, -0.05], [0.55, 0.55, 0.7], null, 0.035, { spec: 0.5 });
    add(body, SPHERE, belly, [0, 0.6, 0.25], [0.38, 0.4, 0.4], null, 0.02);
    for (const sx of [-1, 1]) { add(body, SPHERE, g, [sx * 0.3, 0.2, 0.05], [0.2, 0.22, 0.26], null, 0.03); add(body, SPHERE, g, [sx * 0.4, 0.75, 0.42], [0.09, 0.15, 0.09], [0.6, 0, 0], 0.02); }
    add(body, SPHERE, g, [0, 0.62, -0.75], [0.22, 0.22, 0.5], [-0.3, 0, 0], 0.03);
    add(body, SPHERE, g, [0, 0.45, -1.15], [0.12, 0.12, 0.3], [-0.5, 0, 0], 0.025);
    add(body, SPHERE, g, [0, 1.25, 0.25], [0.36, 0.32, 0.45], null, 0.035, { spec: 0.5 });
    add(body, SPHERE, belly, [0, 1.12, 0.6], [0.26, 0.12, 0.18], null, 0.02);
    for (let i = 0; i < 4; i++) add(body, CONE, 0xffd84a, [0, 1.25 - i * 0.18 + (i ? -0.15 : 0.32), -0.1 - i * 0.28], [0.1, 0.22, 0.06], [-0.3 - i * 0.2, 0, 0], 0.02);
    eyes(body, 1.36, 0.55, 0.16, 0.075);
    for (const sx of [-1, 1]) add(body, CONE, 0xffffff, [sx * 0.12, 1.02, 0.7], [0.03, 0.08, 0.03], [Math.PI, 0, 0], 0);
    add(body, TORUS, tc, [0, 0.98, 0.15], [0.3, 0.3, 0.3], [Math.PI / 2, 0, 0], 0.015, { spec: 0.6 });
  }
  const ring = teamRing(team, card === 'nounours' || card === 'catapulte' || card === 'dino' ? 0.66 : card === 'pions' ? 0.34 : 0.5);
  if (card === 'avion') { ring.material.opacity = 0.5; }
  root.add(ring, blobShadow(card === 'nounours' || card === 'catapulte' || card === 'dino' ? 0.8 : card === 'pions' ? 0.38 : 0.58, card === 'avion' || card === 'ballon' ? 0.25 : 0.42));
  return finish(root, body, mk, { spin, prop, ring });
}

// ---------------- Bâtiments ----------------
const letterCache = new Map();
function letterTex(ch, bg, fg) {
  const k = ch + bg + fg;
  if (letterCache.has(k)) return letterCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  g.fillStyle = hex(bg); g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(8, 8, 112, 112);
  g.fillStyle = hex(bg); g.fillRect(14, 14, 100, 100);
  g.fillStyle = hex(fg); g.font = '900 86px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  letterCache.set(k, t);
  return t;
}
function letterBlock(parent, size, y, letters, bg, fg, mats, rot = 0) {
  const ms = letters.map((l) => { const m = plastic(0xffffff, { unique: true, map: letterTex(l, bg, fg), spec: 0, rim: 0.3 }); mats.push(m); return m; });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), [ms[0], ms[1], ms[2], ms[2], ms[3 % ms.length], ms[0]]);
  mesh.position.y = y; mesh.rotation.y = rot; mesh.castShadow = mesh.receiveShadow = true;
  outline(mesh, 0.05);
  parent.add(mesh);
  return mesh;
}
function starShape(R = 0.5, r = 0.22) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return s;
}
export function buildBuilding(kind, team) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mats = [];
  const tc = TEAM[team], td = TEAM_DARK[team];
  const palette = team === 0 ? [0x4fb8ff, 0xffd84a, 0x5ee0a0] : [0xff4f5e, 0xffd84a, 0xff9a3a];
  let star = null, turret = null;
  if (kind === 'cube') {
    letterBlock(body, 1.5, 0.75, team === 0 ? ['A', 'B', 'C', 'D'] : ['W', 'X', 'Y', 'Z'], palette[0], 0xffffff, mats);
    letterBlock(body, 1.1, 2.05, team === 0 ? ['P', 'L', 'U', 'M'] : ['B', 'R', 'I', 'K'], palette[1], td, mats, 0.35);
    turret = new THREE.Group(); turret.position.y = 2.6; body.add(turret);
    const tm = plastic(tc, { unique: true, spec: 0.8 }); mats.push(tm);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.32, 22), tm); base.castShadow = true; outline(base, 0.035); turret.add(base);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 16), tm); gun.rotation.x = Math.PI / 2; gun.position.set(0, 0.12, 0.38); gun.castShadow = true; outline(gun, 0.03); turret.add(gun);
    const pom = new THREE.Mesh(SPHERE, plastic(0xffffff, { spec: 0.1 })); pom.scale.setScalar(0.13); pom.position.set(0, 0.12, 0.76); outline(pom, 0.02); turret.add(pom);
  } else {
    letterBlock(body, 2.2, 1.1, team === 0 ? ['N', 'O', 'É', 'L'] : ['R', 'O', 'U', 'X'], palette[0], 0xffffff, mats);
    letterBlock(body, 1.7, 3.05, team === 0 ? ['M', 'O', 'I', 'S'] : ['T', 'O', 'T', 'M'], palette[2], td, mats, 0.4);
    letterBlock(body, 1.25, 4.5, ['★', '★', '★', '★'], palette[1], tc, mats, -0.3);
    star = new THREE.Group(); star.position.y = 5.9; body.add(star);
    const sg = new THREE.ExtrudeGeometry(starShape(0.75, 0.33), { depth: 0.25, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2 });
    sg.center();
    const sm = plastic(0xffd84a, { unique: true, emissive: 0x6a4a00, spec: 0.9, rim: 0.6, rimColor: 0xfff3c0 }); mats.push(sm);
    const st = new THREE.Mesh(sg, sm); st.castShadow = true; outline(st, 0.05); star.add(st);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.18, depthWrite: false }));
    star.add(glow);
    const flagPole = new THREE.Mesh(CYL, plastic(0xffffff)); flagPole.scale.set(0.04, 1.6, 0.04); flagPole.position.set(0.95, 4.9, 0); body.add(flagPole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45, 6, 1), new THREE.MeshToonMaterial({ color: tc, side: THREE.DoubleSide }));
    flag.position.set(1.32, 5.45, 0); body.add(flag); root.userData.flag = flag;
  }
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(kind === 'totem' ? 1.7 : 1.15, 32), new THREE.MeshBasicMaterial({ color: 0x0d1030, transparent: true, opacity: 0.25, depthWrite: false }));
  shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.position.y = 0.015; root.add(shadowDisc);
  return { root, body, mats, star, turret };
}
