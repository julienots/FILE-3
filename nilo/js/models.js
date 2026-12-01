// Tous les modèles 3D du jeu, construits en géométrie (aucun fichier externe).
import { THREE, M, MS, mesh, S, CAP, rbox, bosse, TEX, texMat, R, partage, fusionLocale } from './gfx.js';
import { creerAilesComete, animerAiles, creerObjetComete } from './comete.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const blanc = M('#fffaf0', { roughness: 0.12, clearcoat: 1 });
const noir = M('#1d1622', { roughness: 0.05, clearcoat: 1 });
const eclat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const joue = M('#f08a7a', { transparent: true, opacity: 0.5 });

export function yeux(g, dx, y, z, r, iris = '#2b6f4a') {
  const im = M(iris, { roughness: 0.1, clearcoat: 1 });
  for (const s of [-1, 1]) {
    g.add(mesh(S(r), blanc, s * dx, y, z, 0.9, 1.15, 0.7));
    g.add(mesh(S(r * 0.62), im, s * dx * 0.98, y - r * 0.08, z + r * 0.42, 0.9, 1.1, 0.5));
    g.add(mesh(S(r * 0.36), noir, s * dx * 0.98, y - r * 0.08, z + r * 0.55, 0.9, 1.1, 0.5));
    g.add(mesh(S(r * 0.14, 8), eclat, s * dx * 0.98 + r * 0.18, y + r * 0.2, z + r * 0.66));
  }
}
function sourire(g, y, z, r = 0.12) {
  const b = mesh(new THREE.TorusGeometry(r, 0.03, 8, 16, Math.PI), noir, 0, y, z); b.rotation.z = Math.PI; g.add(b); return b;
}
function membre(parent, m, a, b, r) {
  const A = V(...a), B = V(...b), L = A.distanceTo(B), o = mesh(CAP(r, L), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
  parent.add(o); return o;
}
function pivot(parent, x, y, z) { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; }

// =====================================================================
// NILO, petit aviateur (pieds à y = 0, hauteur ≈ 2,5 à l'échelle 1)
// =====================================================================
export function creerNilo() {
  const root = new THREE.Group();
  const peau = M('#F1C29A', { roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffd9c4') });
  const cuir = M('#7a4a2e', { roughness: 0.45, clearcoat: 0.5 });
  const veste = M('#2f86a6', { roughness: 0.7, sheen: 0.7, sheenColor: new THREE.Color('#a9e2f2') });
  const pant = M('#c9a57a', { roughness: 0.8 });
  const metal = M('#d8b46a', { metalness: 1, roughness: 0.25 });
  const verre = M('#9fd8ef', { roughness: 0.02, transmission: 0.6, thickness: 0.2, clearcoat: 1 });
  const ech = M('#F2913D', { roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#ffd0a0') });

  const corps = pivot(root, 0, 0.62, 0);
  corps.add(mesh(CAP(0.4, 0.45), veste, 0, 0.38, 0));
  corps.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), cuir, 0, 0.1, 0));
  corps.add(mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), metal, 0, 0.1, 0.45));
  corps.add(mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 24), ech, 0, 0.78, 0).rotateX(Math.PI / 2));
  const queue = [];
  for (let i = 0; i < 5; i++) { const q = mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), ech, -0.18 - i * 0.07, 0.72 - i * 0.12, -0.36 - i * 0.05); q.rotation.z = 0.5; corps.add(q); queue.push(q); }

  const tete = pivot(corps, 0, 1.28, 0);
  tete.add(mesh(S(0.6, 32), peau));
  const bonnet = mesh(new THREE.SphereGeometry(0.65, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), cuir, 0, 0.03, -0.03);
  bonnet.rotation.x = -0.25; tete.add(bonnet);
  for (const s of [-1, 1]) {
    tete.add(mesh(S(0.22), cuir, s * 0.58, -0.12, -0.02, 0.55, 1.1, 1));
    const t = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 18), metal, s * 0.2, 0.48, 0.4); t.rotation.x = -0.9; tete.add(t);
    const v = mesh(S(0.14), verre, s * 0.2, 0.48, 0.4, 1, 1, 0.4); v.rotation.x = -0.9; tete.add(v);
    tete.add(mesh(S(0.09), joue, s * 0.36, -0.18, 0.45));
  }
  yeux(tete, 0.2, -0.02, 0.5, 0.12, '#5a3a24');
  tete.add(mesh(S(0.07), peau, 0, -0.12, 0.6));
  const bouche = sourire(tete, -0.26, 0.54, 0.1);

  const brasG = pivot(corps, -0.42, 0.62, 0), brasD = pivot(corps, 0.42, 0.62, 0);
  for (const [b, s] of [[brasG, -1], [brasD, 1]]) { membre(b, veste, [0, 0, 0], [s * 0.12, -0.42, 0], 0.12); b.add(mesh(S(0.14), cuir, s * 0.13, -0.5, 0)); }
  const jambeG = pivot(root, -0.2, 0.62, 0), jambeD = pivot(root, 0.2, 0.62, 0);
  for (const j of [jambeG, jambeD]) { membre(j, pant, [0, 0, 0], [0, -0.45, 0], 0.14); j.add(mesh(S(0.2), cuir, 0, -0.55, 0.08, 1, 0.65, 1.4)); }

  // Accessoires des pouvoirs.
  const acc = {};
  acc.plume = new THREE.Group();
  const pl = mesh(new THREE.ConeGeometry(0.09, 0.9, 8), M('#fffbea', { roughness: 0.9, sheen: 1 }), 0.35, 0.65, -0.2); pl.rotation.z = -0.7; acc.plume.add(pl);
  tete.add(acc.plume);
  acc.coque = mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#8a5a33', { roughness: 0.35, clearcoat: 0.8 }), 0, 0.45, -0.32);
  acc.coque.rotation.x = -Math.PI / 2; corps.add(acc.coque);
  acc.ressort = new THREE.Group();
  for (const j of [jambeG, jambeD]) {
    const r = mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12), metal, 0, -0.72, 0.05); r.rotation.x = Math.PI / 2; j.add(r);
    const r2 = r.clone(); r2.position.y = -0.8; j.add(r2); acc.ressort.add(r.clone());
    r.userData.acc = r2.userData.acc = 'ressort';
  }
  acc.feu = mesh(S(0.12), MS('#ff7a2a', { emissive: '#ff5a10', emissiveIntensity: 2 }), 0, 0.68, 0.05); tete.add(acc.feu);
  acc.helice = new THREE.Group(); acc.helice.position.set(0, 0.7, -0.02); tete.add(acc.helice);
  acc.helice.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), metal, 0, 0, 0));
  for (const s of [-1, 1]) { const p = mesh(S(0.3, 12), M('#c9503a', { roughness: 0.4, clearcoat: 0.6 }), s * 0.34, 0.12, 0, 1, 0.08, 0.32); acc.helice.add(p); }
  acc.comete = creerAilesComete(corps, tete);
  acc.eclair = mesh(new THREE.OctahedronGeometry(0.12), MS('#ffe46a', { emissive: '#ffc020', emissiveIntensity: 2.2 }), 0, 0.68, 0.05); tete.add(acc.eclair);
  acc.glace = mesh(new THREE.OctahedronGeometry(0.13), M('#e8f8ff', { roughness: 0.05, transmission: 0.5, emissive: '#7fd0ff', emissiveIntensity: 0.6 }), 0, 0.68, 0.05); tete.add(acc.glace);

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.userData.rig = { corps, tete, brasG, brasD, jambeG, jambeD, veste, queue, bouche, acc, t: 0 };
  habillerNilo(root, 'petit', 0x2f86a6);
  return root;
}

export function habillerNilo(nilo, pouvoir, couleurVeste) {
  const r = nilo.userData.rig;
  r.veste.color.set(couleurVeste);
  r.acc.plume.visible = pouvoir === 'plume';
  r.acc.coque.visible = pouvoir === 'coque';
  r.acc.feu.visible = pouvoir === 'feu';
  r.acc.glace.visible = pouvoir === 'glace';
  r.acc.helice.visible = pouvoir === 'helice';
  r.acc.eclair.visible = pouvoir === 'eclair';
  r.acc.comete.visible(pouvoir === 'comete');
  nilo.traverse((o) => { if (o.userData.acc === 'ressort') o.visible = pouvoir === 'ressort'; });
}

// Animation procédurale. e = { mode, vx, vy, t }
export function animerNilo(nilo, e, dt) {
  const r = nilo.userData.rig;
  r.t += dt * (e.mode === 'course' ? 1.5 : 1);
  const t = r.t, k = 1 - Math.exp(-dt * 14);
  let jg = 0, jd = 0, bg = 0, bd = 0, cx = 0, cy = 0.62, tx = 0, sq = 1;
  const v = Math.min(1, Math.abs(e.vx) / 10);
  switch (e.mode) {
    case 'marche': case 'course': {
      const f = 7 + v * 9, a = 0.5 + v * 0.5, ph = t * f;
      jg = Math.sin(ph) * a; jd = -jg; bg = -jg * 0.9; bd = -jd * 0.9; cy = 0.62 + Math.abs(Math.cos(ph)) * 0.06; cx = 0.08 + v * 0.18; break;
    }
    case 'saut': jg = -0.9; jd = 0.5; bg = -2.6; bd = 0.6; cx = 0.05; sq = 1.08; break;
    case 'chute': jg = 0.3; jd = -0.4; bg = -1.8; bd = -1.8; sq = 1.04; break;
    case 'plane': jg = 0.2; jd = 0.2; bg = -2.9; bd = -2.9; cx = 0.2; break;
    case 'accroupi': case 'glisse': jg = -1.2; jd = -1.2; cy = 0.32; cx = e.mode === 'glisse' ? -0.3 : 0.25; sq = 0.85; break;
    case 'mur': jg = -0.6; jd = 0.3; bg = -2.8; bd = 0.3; cx = -0.1; break;
    case 'plonge': jg = -1.6; jd = -1.6; bg = -0.4; bd = -0.4; cy = 0.4; cx = 0.4; break;
    case 'nage': { const ph = t * 6; jg = Math.sin(ph) * 0.7; jd = -jg; bg = -2.2 + Math.sin(ph) * 0.8; bd = -2.2 - Math.sin(ph) * 0.8; cx = 0.6; break; }
    case 'roule': break;
    case 'victoire': bg = -2.9; bd = -0.3 + Math.sin(t * 10) * 0.3; jg = 0; jd = 0; cy = 0.62 + Math.abs(Math.sin(t * 6)) * 0.15; break;
    case 'mort': bg = -2.9; bd = -2.9; jg = 0.4; jd = -0.4; break;
    default: { bg = Math.sin(t * 2) * 0.05; bd = -bg; tx = Math.sin(t * 1.3) * 0.06; cy = 0.62 + Math.sin(t * 2.6) * 0.015; }
  }
  const L = (o, val) => o + (val - o) * k;
  r.jambeG.rotation.x = L(r.jambeG.rotation.x, jg); r.jambeD.rotation.x = L(r.jambeD.rotation.x, jd);
  r.brasG.rotation.x = L(r.brasG.rotation.x, bg); r.brasD.rotation.x = L(r.brasD.rotation.x, bd);
  r.corps.rotation.x = L(r.corps.rotation.x, cx);
  r.corps.position.y = L(r.corps.position.y, cy);
  r.tete.rotation.x = L(r.tete.rotation.x, tx - cx * 0.5);
  r.corps.scale.y = L(r.corps.scale.y, sq);
  animerAiles(r.acc.comete, e.comete || (e.mode === 'saut' || e.mode === 'chute' || e.mode === 'plane' ? 'saut' : 'repos'), t, dt, nilo.rotation.y);
  if (r.acc.helice.visible) r.acc.helice.rotation.y += dt * (e.helice ? 40 : 4);
  if (e.mode === 'roule') {
    r.corps.rotation.x += dt * 18 * Math.sign(e.vx || 1);
  }
  for (let i = 0; i < r.queue.length; i++) {
    const q = r.queue[i];
    q.position.y = 0.72 - i * 0.12 * (1 - v * 0.6) + Math.sin(t * 9 - i * 0.9) * 0.04 * (i + 1) * (0.3 + v);
    q.position.z = -0.36 - i * (0.05 + v * 0.1);
  }
}

// =====================================================================
// ENNEMIS
// =====================================================================
function pattes(g, m, n, z = 0) {
  const l = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const p = pivot(g, s * 0.5, -0.12, z + (i - (n - 1) / 2) * 0.45);
    const c = mesh(CAP(0.06, 0.16), m, s * 0.08, -0.12, 0); c.rotation.z = s * 0.6; p.add(c); l.push(p);
  }
  return l;
}

export function creerGrignon(teinte = '#8e5a96') {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.3;
  const co = mesh(new THREE.SphereGeometry(0.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(teinte, { roughness: 0.25, clearcoat: 1, iridescence: 0.4 }), 0, -0.05, 0);
  co.scale.set(1, 0.9, 1.1); c.add(co);
  c.add(mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.14, 24), M('#3a2e45'), 0, -0.08, 0));
  yeux(c, 0.2, 0.28, 0.42, 0.13, '#3a2e45');
  for (const s of [-1, 1]) {
    const a = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), noir, s * 0.18, 0.68, 0.2); a.rotation.z = -s * 0.4; c.add(a);
    c.add(mesh(S(0.06), M('#F2913D'), s * 0.28, 0.9, 0.2));
  }
  const p = pattes(c, noir, 2);
  g.userData.anim = (t, vx) => { c.position.y = 0.3 + Math.abs(Math.sin(t * 10)) * 0.05; p.forEach((q, i) => (q.rotation.x = Math.sin(t * 14 + i * 2) * 0.5 * Math.min(1, Math.abs(vx)))); };
  g.scale.setScalar(0.7);
  return g;
}

export function creerCoccinelle() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.32;
  const rouge = M('#d8362e', { roughness: 0.2, clearcoat: 1 });
  const coque = new THREE.Group(); c.add(coque);
  const co = mesh(new THREE.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), rouge, 0, -0.08, 0); co.scale.set(1.05, 1, 1.1); coque.add(co);
  for (const [x, z] of [[0.25, 0.2], [-0.3, 0.1], [0.05, -0.35], [-0.15, 0.4], [0.35, -0.15]]) coque.add(mesh(S(0.1), noir, x, 0.44, z, 1, 0.4, 1));
  coque.add(mesh(new THREE.BoxGeometry(0.03, 0.05, 1.2), noir, 0, 0.5, 0));
  const tete = new THREE.Group(); c.add(tete); tete.position.set(0, 0.05, 0.55);
  tete.add(mesh(S(0.3), noir)); yeux(tete, 0.13, 0.08, 0.2, 0.1, '#d8362e');
  const p = pattes(c, noir, 3);
  g.userData.coque = coque; g.userData.tete = tete; g.userData.pattes = p;
  g.userData.anim = (t, vx) => { p.forEach((q, i) => (q.rotation.x = Math.sin(t * 16 + i * 2) * 0.5 * Math.min(1, Math.abs(vx)))); };
  g.scale.setScalar(0.7);
  return g;
}

export function creerHerisson() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.42;
  c.add(mesh(S(0.5), M('#a07858', { roughness: 0.8 }), 0, 0, 0, 1.15, 0.9, 1));
  const pic = M('#5a3a2a', { roughness: 0.5, clearcoat: 0.5 });
  for (let i = 0; i < 26; i++) {
    const a = R(-2.4, 2.4), b = R(-1.2, 1.3), d = V(Math.sin(a) * Math.cos(b), Math.cos(a) * 0.9 + 0.1, Math.sin(b) * Math.abs(Math.sin(a)) - 0.2).normalize();
    if (d.z > 0.6 && d.y < 0.5) continue;
    const k = mesh(new THREE.ConeGeometry(0.09, 0.42, 6), pic); k.position.copy(d).multiplyScalar(0.48); k.quaternion.setFromUnitVectors(V(0, 1, 0), d); c.add(k);
  }
  const mu = mesh(S(0.22), M('#f0d7b8'), 0, -0.05, 0.42, 1, 0.9, 1.2); c.add(mu); c.add(mesh(S(0.07), noir, 0, 0, 0.68));
  yeux(c, 0.18, 0.15, 0.36, 0.09, '#3a2e45');
  const p = pattes(c, M('#5a3a2a'), 2);
  g.userData.anim = (t, vx) => { p.forEach((q, i) => (q.rotation.x = Math.sin(t * 14 + i * 2) * 0.5)); c.rotation.z = Math.sin(t * 7) * 0.05; };
  g.scale.setScalar(0.72);
  return g;
}

export function creerBourdon(poisson = false) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.4;
  if (poisson) {
    c.add(mesh(S(0.45), M('#ff9a5a', { roughness: 0.25, clearcoat: 1 }), 0, 0, 0, 0.9, 1, 1.2));
    const q = mesh(new THREE.ConeGeometry(0.3, 0.45, 12), M('#ffcf7a', { roughness: 0.3 }), 0, 0, -0.6); q.rotation.x = -Math.PI / 2; q.scale.x = 0.3; c.add(q);
    yeux(c, 0.16, 0.12, 0.38, 0.1, '#1d6a8a');
    g.userData.anim = (t) => { q.rotation.y = Math.sin(t * 12) * 0.5; };
  } else {
    const j = M('#f2c14e', { roughness: 0.4, sheen: 1, sheenColor: new THREE.Color('#fff2b0') });
    c.add(mesh(S(0.42), j, 0, 0, 0, 0.95, 0.9, 1.15));
    for (const z of [-0.12, 0.12]) c.add(mesh(new THREE.TorusGeometry(0.4, 0.06, 6, 20), noir, 0, 0, z - 0.05, 1, 0.92, 1));
    const dard = mesh(new THREE.ConeGeometry(0.07, 0.22, 8), noir, 0, 0, -0.55); dard.rotation.x = -Math.PI / 2; c.add(dard);
    yeux(c, 0.15, 0.1, 0.36, 0.1, '#3a2e45');
    const ailes = [];
    for (const s of [-1, 1]) {
      const a = mesh(S(0.3), M('#e8f6ff', { roughness: 0.05, transparent: true, opacity: 0.55 }), s * 0.3, 0.4, -0.05, 0.6, 0.12, 1); c.add(a); ailes.push([a, s]);
    }
    g.userData.anim = (t) => { for (const [a, s] of ailes) a.rotation.z = s * (0.3 + Math.sin(t * 60) * 0.5); c.position.y = 0.4 + Math.sin(t * 4) * 0.06; };
  }
  g.scale.setScalar(0.75);
  return g;
}

export function creerRouillot() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.2;
  const rouille = M('#b06a3a', { metalness: 0.7, roughness: 0.45 });
  c.add(mesh(rbox(0.8, 0.75, 0.7, 0.12), rouille, 0, 0.45, 0));
  c.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), M('#2a2030'), 0, 0.55, 0.36).rotateX(Math.PI / 2));
  c.add(mesh(S(0.12), MS('#ffcf4a', { emissive: '#ffb020', emissiveIntensity: 1.6 }), 0, 0.55, 0.38));
  const ant = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), noir, 0, 0.98, 0); c.add(ant); c.add(mesh(S(0.07), MS('#ff5a3a', { emissive: '#ff3010', emissiveIntensity: 1.5 }), 0, 1.18, 0));
  const roues = [];
  for (const s of [-1, 1]) { const r = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), noir, s * 0.3, 0.02, 0.36); r.rotation.x = Math.PI / 2; c.add(r); roues.push(r); }
  g.userData.anim = (t, vx) => { roues.forEach((r) => (r.rotation.y += vx * 0.05)); c.rotation.z = Math.sin(t * 9) * 0.04; };
  g.scale.setScalar(0.8);
  return g;
}

export function creerPlanteCroc() {
  const g = new THREE.Group();
  const tige = mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.2, 10), M('#3f8a3a'), 0, 0.6, 0); g.add(tige);
  for (const s of [-1, 1]) { const f = mesh(S(0.25), M('#5DBB63', { sheen: 1 }), s * 0.25, 0.5, 0, 1, 0.3, 0.6); f.rotation.z = s * 0.5; g.add(f); }
  const tete = new THREE.Group(); tete.position.y = 1.35; g.add(tete);
  const rouge = M('#c93f6b', { roughness: 0.3, clearcoat: 1 });
  const haut = mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), rouge); tete.add(haut);
  const bas = mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rouge); tete.add(bas);
  for (const [x, z] of [[0.2, 0.2], [-0.25, 0.1], [0.05, -0.3]]) haut.add(mesh(S(0.08), blanc, x, 0.4, z));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = mesh(new THREE.ConeGeometry(0.05, 0.14, 4), blanc, Math.cos(a) * 0.42, -0.06, Math.sin(a) * 0.42); d.rotation.x = Math.PI; haut.add(d); }
  g.userData.anim = (t) => { const o = 0.25 + Math.sin(t * 8) * 0.25; haut.rotation.z = o; bas.rotation.z = -o * 0.6; tete.rotation.y = Math.sin(t * 1.5) * 0.5; };
  g.scale.setScalar(0.85);
  return g;
}

export function creerBoulet() {
  const g = new THREE.Group();
  g.add(mesh(S(0.45), M('#3a3340', { metalness: 0.8, roughness: 0.3 })));
  yeux(g, 0.16, 0.08, 0.36, 0.11, '#c93f3f');
  return g;
}

export function creerBoss(monde) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c);
  const teintes = ['#b06a3a', '#c9a05a', '#5a8fb0', '#8a6a9a', '#7fa8c0', '#c9b03a', '#9a3a2a'];
  const rouille = M(teintes[monde], { metalness: 0.75, roughness: 0.4 });
  const sombre = M('#3a2e45', { metalness: 0.6, roughness: 0.4 });
  c.add(mesh(rbox(2.2, 2, 1.6, 0.3), rouille, 0, 1.9, 0));
  c.add(mesh(rbox(1.6, 1.2, 1.3, 0.25), rouille, 0, 3.4, 0.05));
  c.add(mesh(new THREE.BoxGeometry(1.2, 0.35, 0.1), MS('#ffd24a', { emissive: '#ffb020', emissiveIntensity: 1.5 }), 0, 3.5, 0.7));
  c.add(mesh(new THREE.BoxGeometry(1.0, 0.12, 0.1), sombre, 0, 3.05, 0.7));
  const couronne = new THREE.Group(); couronne.position.y = 4.05; c.add(couronne);
  const or = M('#e2b13b', { metalness: 1, roughness: 0.25 });
  couronne.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 20, 1, true), or));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; couronne.add(mesh(new THREE.ConeGeometry(0.13, 0.4, 6), or, Math.cos(a) * 0.58, 0.32, Math.sin(a) * 0.58)); }
  couronne.visible = monde === 6;
  if (monde !== 6) { const casque = mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.4, 12), sombre, 0, 4.15, 0); c.add(casque); }
  const brasG = pivot(c, -1.3, 2.5, 0), brasD = pivot(c, 1.3, 2.5, 0);
  for (const b of [brasG, brasD]) { b.add(mesh(CAP(0.25, 0.9), sombre, 0, -0.6, 0)); b.add(mesh(S(0.4), rouille, 0, -1.3, 0)); }
  const jg = pivot(c, -0.6, 0.9, 0), jd = pivot(c, 0.6, 0.9, 0);
  for (const j of [jg, jd]) { j.add(mesh(CAP(0.28, 0.4), sombre, 0, -0.4, 0)); j.add(mesh(rbox(0.8, 0.35, 1, 0.12), rouille, 0, -0.85, 0.1)); }
  for (let i = 0; i < 3; i++) c.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8), sombre, -0.6 + i * 0.6, 2.95, -0.2));
  g.userData.parts = { c, brasG, brasD, jg, jd };
  g.userData.anim = (t, vx, mode) => {
    const f = mode === 'charge' ? 16 : 7;
    jg.rotation.x = Math.sin(t * f) * 0.5 * Math.min(1, Math.abs(vx)); jd.rotation.x = -jg.rotation.x;
    brasG.rotation.x = mode === 'lance' ? -2.4 : Math.sin(t * f) * 0.4; brasD.rotation.x = -brasG.rotation.x * (mode === 'lance' ? -0.2 : 1);
    c.rotation.z = Math.sin(t * 3) * 0.03;
  };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// =====================================================================
// BLOCS ET OBJETS DU DÉCOR JOUABLE
// =====================================================================
export const GEO = {
  cube: partage(rbox(1, 1, 1, 0.1, 2)),
  dalle: partage(rbox(1, 1, 3, 0.06, 1)),
  plaque: partage(rbox(1.02, 0.32, 3.15, 0.12, 2)),
  bloc: partage(rbox(0.96, 0.96, 0.96, 0.13, 3)),
};

export function emblemeGoutte(couleur = '#FFF3D6') {
  const s = new THREE.Shape();
  s.moveTo(0, 0.3); s.quadraticCurveTo(0.24, 0, 0.2, -0.1); s.absarc(0, -0.1, 0.2, 0, Math.PI, true); s.quadraticCurveTo(-0.24, 0, 0, 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  return mesh(g, M(couleur, { roughness: 0.3, clearcoat: 1 }), 0, 0, 0.47);
}
export const MAT = {
  blocGoutte: M('#F2913D', { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }),
  blocVide: M('#8a6a5a', { roughness: 0.6 }),
  dur: null, brique: null,
};
export function creerBlocGoutte() {
  const g = new THREE.Group(); g.add(mesh(GEO.bloc, MAT.blocGoutte)); const e = emblemeGoutte(); g.add(e);
  const e2 = emblemeGoutte(); e2.position.z = -0.47; e2.rotation.y = Math.PI; g.add(e2);
  g.userData.emb = [e, e2];
  return g;
}

export function creerTuyau(h, theme) {
  const g = new THREE.Group();
  const ec = texMat(TEX.ecorce(), 1, { roughness: 0.75 });
  if (theme === 'usine' || theme === 'forteresse') { ec.map = null; ec.bumpMap = null; ec.color.set('#6f7f86'); ec.metalness = 0.6; ec.roughness = 0.4; }
  g.add(mesh(new THREE.CylinderGeometry(0.86, 0.86, h - 0.4, 24), ec, 1, (h - 0.4) / 2, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.5, 24), M(theme === 'usine' || theme === 'forteresse' ? '#4f9e45' : '#8a5a3b', { roughness: 0.45, clearcoat: 0.6 }), 1, h - 0.25, 0));
  g.add(mesh(new THREE.CircleGeometry(0.82, 24), MS('#1d1622'), 1, h + 0.01, 0).rotateX(-Math.PI / 2));
  return g;
}

export function creerRessort() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.55, 12), M('#f4e3c6'), 0, 0.27, 0));
  const t = mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#c93f6b', { roughness: 0.3, clearcoat: 0.8 }), 0, 0.5, 0);
  t.scale.y = 0.6; g.add(t);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; const d = mesh(S(0.08), M('#FFF3D6'), Math.cos(a) * 0.32, 0.66, Math.sin(a) * 0.32, 1, 0.5, 1); g.add(d); }
  g.userData.tete = t;
  return g;
}

export function creerCanon() {
  const g = new THREE.Group();
  const m = M('#3a3340', { metalness: 0.8, roughness: 0.35 });
  g.add(mesh(rbox(0.96, 0.96, 0.96, 0.1), m, 0, 0.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.04, 16), M('#2a2030'), 0, 0.6, 0).rotateZ(Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 16), M('#e2b13b', { metalness: 1, roughness: 0.3 }), 0.5, 0.6, 0).rotateY(Math.PI / 2));
  g.add(mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 16), M('#e2b13b', { metalness: 1, roughness: 0.3 }), -0.5, 0.6, 0).rotateY(Math.PI / 2));
  return g;
}

export function creerEcraseur() {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.9, 1.9, 1.6, 0.18), texMat(TEX.pierre('#8f8a96'), 1), 0, 0, 0));
  yeux(g, 0.4, 0.2, 0.75, 0.2, '#c93f3f');
  const s = mesh(new THREE.BoxGeometry(0.9, 0.08, 0.05), noir, 0, -0.3, 0.82); s.rotation.z = 0.05; g.add(s);
  for (let i = 0; i < 6; i++) { const k = mesh(new THREE.ConeGeometry(0.12, 0.3, 6), M('#5a5560'), -0.75 + i * 0.3, -1.05, 0); k.rotation.x = Math.PI; g.add(k); }
  return g;
}

export function creerBraise() {
  return mesh(S(0.22, 12), MS('#ff8a2a', { emissive: '#ff5a10', emissiveIntensity: 2.5 }));
}

export function creerPics(n = 1) {
  const g = new THREE.Group(), m = M('#b9b4c0', { metalness: 0.8, roughness: 0.3 });
  for (let i = 0; i < n; i++) for (const z of [-0.8, 0, 0.8]) for (const x of [0.25, 0.75]) g.add(mesh(new THREE.ConeGeometry(0.18, 0.55, 6), m, i + x, 0.27, z));
  g.add(mesh(new THREE.BoxGeometry(n, 0.1, 2.4), M('#5a5560'), n / 2, 0.05, 0));
  return g;
}

export function creerRonces(n = 1) {
  const g = new THREE.Group(), m = M('#4a3a2a', { roughness: 0.7 }), f = M('#3f7a3a', { roughness: 0.8 });
  for (let i = 0; i < n * 4; i++) {
    const b = mesh(new THREE.TorusGeometry(R(0.25, 0.4), 0.05, 5, 14), m, R(0.2, n - 0.2), R(0.3, 0.6), R(-1, 1)); b.rotation.set(R(0, 3), R(0, 3), 0); g.add(b);
    if (i % 2) g.add(mesh(S(0.15, 8), f, R(0.2, n - 0.2), R(0.4, 0.8), R(-1, 1), 1, 0.6, 1));
  }
  for (let i = 0; i < n * 10; i++) { const k = mesh(new THREE.ConeGeometry(0.04, 0.16, 4), M('#d8c8b0'), R(0.1, n - 0.1), R(0.2, 0.85), R(-1, 1)); k.rotation.set(R(0, 3), 0, R(0, 3)); g.add(k); }
  return g;
}

export function creerPlateforme(w, type) {
  const couleurs = { M: '#c9a05a', V: '#c9a05a', F: '#e2a0a0', N: '#ffffff' };
  const g = new THREE.Group();
  g.add(mesh(rbox(w, 0.5, 2, 0.15), M(couleurs[type] || '#c9a05a', { roughness: 0.5, clearcoat: 0.4 }), w / 2, -0.25, 0));
  for (let i = 0; i < w; i++) g.add(mesh(new THREE.BoxGeometry(0.06, 0.52, 2.02), M('#8a6a3a'), i + 0.5, -0.25, 0));
  if (type === 'F') g.children[0].material = M('#d99a7a', { roughness: 0.7 });
  return g;
}

export function creerNuagePlateforme(w) {
  const g = new THREE.Group(), m = M('#ffffff', { roughness: 0.9, emissive: '#ffffff', emissiveIntensity: 0.15 });
  for (let i = 0; i < w * 2; i++) g.add(mesh(S(R(0.4, 0.6), 14), m, 0.3 + i * 0.47 * w / (w * 2) * 2, -0.2 + R(-0.05, 0.1), R(-0.6, 0.6)));
  return g;
}

export function creerDrapeau() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 10), M('#3A2E45', { metalness: 0.4, roughness: 0.3 }), 0, 1.3, 0));
  const f = mesh(new THREE.PlaneGeometry(1, 0.65, 8, 4), M('#9a9aa6', { side: THREE.DoubleSide, roughness: 0.7 }), 0.52, 2.2, 0); g.add(f);
  const emb = emblemeGoutte('#FFF3D6'); emb.scale.setScalar(0.8); emb.position.set(0.5, 2.2, 0.03); g.add(emb);
  g.userData.toile = f;
  return g;
}

export function creerMatFleur() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 9, 12), M('#3A2E45', { roughness: 0.3, metalness: 0.4 }), 0, 4.5, 0));
  const fl = new THREE.Group(); fl.position.y = 9.2; g.add(fl);
  fl.add(mesh(S(0.35), M('#FFF3D6')));
  for (let i = 0; i < 7; i++) { const p = mesh(S(0.36, 16), M('#F2913D', { roughness: 0.35, clearcoat: 0.8 }), Math.cos(i * 0.9) * 0.55, Math.sin(i * 0.9) * 0.55, -0.05, 1, 0.55, 0.35); p.rotation.z = i * 0.9; fl.add(p); }
  const toile = new THREE.Group(); toile.position.y = 8.2; g.add(toile);
  toile.add(mesh(new THREE.PlaneGeometry(1.3, 0.9), M('#5DBB63', { side: THREE.DoubleSide, roughness: 0.6 }), 0.7, 0, 0));
  g.add(mesh(rbox(1.2, 0.8, 1.2, 0.15), texMat(TEX.pierre(), 1), 0, 0.4, 0));
  g.userData.fleur = fl; g.userData.toile = toile;
  return g;
}

// ---------- objets à ramasser ----------
export function creerGraine() {
  const m = mesh(S(0.3, 20), M('#F7C948', { metalness: 0.9, roughness: 0.25, emissive: '#a86a00', emissiveIntensity: 0.35 }));
  m.scale.set(0.75, 1, 0.3); return m;
}
export const geoGraine = partage(new THREE.SphereGeometry(0.3, 18, 12));
export const matGraine = M('#F7C948', { metalness: 0.9, roughness: 0.25, emissive: '#a86a00', emissiveIntensity: 0.35 });

export function creerGoutte(taille = 1) {
  const pr = new THREE.SplineCurve([[0, -0.32], [0.26, -0.22], [0.3, 0], [0.16, 0.26], [0, 0.5]].map((a) => new THREE.Vector2(...a))).getPoints(20);
  const m = mesh(new THREE.LatheGeometry(pr, 28), M('#8ED6F2', { roughness: 0.05, transmission: 0.5, thickness: 0.6, ior: 1.4, clearcoat: 1, emissive: '#3aa0d0', emissiveIntensity: 0.5 }));
  m.scale.setScalar(taille * 1.4);
  return m;
}

export function creerObjet(type) {
  if (type === 'comete') return creerObjetComete();
  const g = new THREE.Group();
  switch (type) {
    case 'grand': {
      g.add(mesh(S(0.32), M('#d8362e', { roughness: 0.2, clearcoat: 1 }), 0, 0.34, 0));
      g.add(mesh(S(0.08), M('#fff', { roughness: 0.1 }), 0.12, 0.48, 0.2));
      const f = mesh(S(0.16), M('#5DBB63'), 0.1, 0.68, 0, 1, 0.35, 0.6); f.rotation.z = -0.6; g.add(f); break;
    }
    case 'feu': {
      const p = mesh(CAP(0.17, 0.4), M('#e0301e', { roughness: 0.2, clearcoat: 1 }), 0, 0.38, 0); p.rotation.z = 0.5; g.add(p);
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 6), M('#3f8a3a'), -0.18, 0.7, 0).rotateZ(0.5)); break;
    }
    case 'glace': {
      g.add(mesh(new THREE.OctahedronGeometry(0.34, 0), M('#bfeaff', { roughness: 0.05, transmission: 0.6, thickness: 0.5, emissive: '#5fb8e8', emissiveIntensity: 0.5 }), 0, 0.4, 0)); break;
    }
    case 'plume': {
      g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), M('#7a9a5a'), 0, 0.3, 0));
      for (let i = 0; i < 18; i++) { const a = i * 2.4, b = i / 18 * 3; g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 3), M('#fffbea'), Math.cos(a) * Math.sin(b) * 0.15, 0.6 + Math.cos(b) * 0.15, Math.sin(a) * Math.sin(b) * 0.15).lookAt(0, 0, 0)); }
      g.add(mesh(S(0.2), M('#fffbea', { transparent: true, opacity: 0.5, roughness: 1 }), 0, 0.6, 0)); break;
    }
    case 'coque': {
      g.add(mesh(S(0.32), M('#8a4a23', { roughness: 0.25, clearcoat: 1 }), 0, 0.36, 0, 1, 0.9, 1));
      g.add(mesh(S(0.2), M('#e8d0a0'), 0, 0.2, 0, 1.4, 0.5, 1.4)); break;
    }
    case 'ressort': {
      g.add(mesh(S(0.26), M('#9a6a3e', { roughness: 0.4, clearcoat: 0.6 }), 0, 0.3, 0, 1, 1.2, 1));
      g.add(mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#6a4a2a', { roughness: 0.9 }), 0, 0.5, 0));
      for (let i = 0; i < 3; i++) g.add(mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12), M('#d8b46a', { metalness: 1, roughness: 0.3 }), 0, 0.03 + i * 0.05, 0).rotateX(Math.PI / 2)); break;
    }
    case 'etoile': {
      g.add(mesh(S(0.28), MS('#ffe46a', { emissive: '#ffc020', emissiveIntensity: 1.4 }), 0, 0.4, 0));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(mesh(S(0.1), MS('#fff6b0', { emissive: '#ffd040', emissiveIntensity: 1.2 }), Math.cos(a) * 0.33, 0.4 + Math.sin(a) * 0.33, 0)); }
      yeux(g, 0.09, 0.45, 0.22, 0.06, '#3a2e45'); break;
    }
    case 'eclair': {
      g.add(mesh(S(0.3), M('#ffd23a', { roughness: 0.2, clearcoat: 1, emissive: '#ffb000', emissiveIntensity: 0.5 }), 0, 0.36, 0));
      const z = new THREE.Shape(); z.moveTo(0.05, 0.3); z.lineTo(-0.12, 0); z.lineTo(0.02, 0); z.lineTo(-0.06, -0.3); z.lineTo(0.14, 0.06); z.lineTo(0, 0.06); z.closePath();
      g.add(mesh(new THREE.ExtrudeGeometry(z, { depth: 0.05, bevelEnabled: false }), MS('#fff6c0', { emissive: '#fff0a0', emissiveIntensity: 1 }), 0, 0.36, 0.28)); break;
    }
    case 'helice': {
      g.add(mesh(S(0.14), M('#8a5a33', { roughness: 0.4 }), 0, 0.3, 0));
      for (const s of [-1, 1]) { const a = mesh(S(0.32, 12), M('#c9503a', { roughness: 0.5, sheen: 1 }), s * 0.3, 0.46, 0, 1, 0.12, 0.45); a.rotation.z = s * 0.4; g.add(a); } break;
    }
    case 'boomerang': {
      const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(0.35, 0.25, 0.5, 0); f.quadraticCurveTo(0.35, 0.1, 0, 0);
      const fg = new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
      for (const s of [0, 2.1, 4.2]) { const m = mesh(fg, M('#4fa84a', { roughness: 0.5, sheen: 1, side: THREE.DoubleSide }), 0, 0.4, 0); m.rotation.z = s; g.add(m); } break;
    }
    case 'bulle': {
      g.add(mesh(S(0.34), M('#f0e0ff', { roughness: 0, transmission: 0.85, thickness: 0.1, iridescence: 1, clearcoat: 1, transparent: true, opacity: 0.8 }), 0, 0.4, 0));
      g.add(mesh(S(0.07), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.12, 0.54, 0.26)); break;
    }
    case 'dragon': {
      const oeuf = mesh(S(0.3, 24), M('#fff2dc', { roughness: 0.35, clearcoat: 0.6 }), 0, 0.4, 0, 0.85, 1.1, 0.85); g.add(oeuf);
      for (const [x, y, z] of [[0.15, 0.5, 0.18], [-0.12, 0.35, 0.2], [0.05, 0.25, -0.22], [-0.18, 0.55, -0.1]]) g.add(mesh(S(0.06, 10), M('#e0502a'), x, y, z, 1, 1, 0.4));
      const f = mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 12, Math.PI), MS('#ffb040', { emissive: '#ff7a20', emissiveIntensity: 2 }), 0, 0.5, 0.22); g.add(f); break;
    }
    case 'foudre': {
      g.add(mesh(new THREE.OctahedronGeometry(0.3, 0), M('#9fc8ff', { roughness: 0.05, transmission: 0.3, emissive: '#4a8aff', emissiveIntensity: 1.2, clearcoat: 1 }), 0, 0.42, 0, 0.9, 1.2, 0.9));
      const z = new THREE.Shape(); z.moveTo(0.05, 0.25); z.lineTo(-0.1, 0); z.lineTo(0.02, 0); z.lineTo(-0.05, -0.25); z.lineTo(0.12, 0.05); z.lineTo(0, 0.05); z.closePath();
      g.add(mesh(new THREE.ExtrudeGeometry(z, { depth: 0.04, bevelEnabled: false }), MS('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.5 }), 0, 0.42, 0.3)); break;
    }
    case 'vortex': {
      g.add(mesh(S(0.22, 20), MS('#0a0612'), 0, 0.42, 0));
      const r = mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 32), MS('#b06aff', { emissive: '#8a3aff', emissiveIntensity: 2 }), 0, 0.42, 0); r.rotation.x = 1.2; g.add(r);
      const r2 = mesh(new THREE.TorusGeometry(0.46, 0.02, 6, 32), MS('#2fc4ff', { emissive: '#2fc4ff', emissiveIntensity: 2 }), 0, 0.42, 0); r2.rotation.x = 1.0; g.add(r2); break;
    }
    case 'aimant': {
      g.add(mesh(S(0.28), M('#a0703e', { roughness: 0.3, clearcoat: 0.8 }), 0, 0.34, 0, 1, 1.1, 1));
      const u = mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 16, Math.PI), M('#c93f3f', { metalness: 0.6, roughness: 0.3 }), 0, 0.72, 0); u.rotation.z = Math.PI; g.add(u); break;
    }
    case 'vie': {
      g.add(mesh(S(0.3), M('#7fd14a', { roughness: 0.2, clearcoat: 1 }), 0, 0.33, 0, 1.05, 0.95, 1));
      g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 6), M('#5a3a24'), 0, 0.68, 0));
      const f = mesh(S(0.12), M('#3f8a3a'), 0.12, 0.7, 0, 1, 0.35, 0.6); f.rotation.z = -0.5; g.add(f); break;
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function creerProjectile(type) {
  if (type === 'feu') return mesh(S(0.22, 12), MS('#ff8a2a', { emissive: '#ff6a10', emissiveIntensity: 3 }));
  if (type === 'glace') return mesh(new THREE.OctahedronGeometry(0.24), M('#dff6ff', { roughness: 0.05, emissive: '#7fd0ff', emissiveIntensity: 1 }));
  if (type === 'boomerang') { const o = creerObjet('boomerang'); o.children.forEach((c) => (c.position.y = 0)); return o; }
  if (type === 'bulle') { const g = new THREE.Group(); g.add(mesh(S(0.42, 20), M('#e6c8ff', { roughness: 0, transmission: 0.35, thickness: 0.1, iridescence: 1, clearcoat: 1, transparent: true, opacity: 0.6, emissive: '#b07ad8', emissiveIntensity: 0.35 }))); g.add(mesh(S(0.09, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.15, 0.18, 0.3)); return g; }
  if (type === 'boulon') return mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 6), M('#9a8a80', { metalness: 1, roughness: 0.3 }));
  return creerBoulet();
}

// =====================================================================
// DÉCORS PAR THÈME (arrière-plan)
// =====================================================================
const cacheMat = {};
const mat = (k, f) => cacheMat[k] || (cacheMat[k] = f());

export function arbre(h, c) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.3, h, 8), mat('ecorce', () => texMat(TEX.ecorce(), 1, { roughness: 0.9 })), 0, h / 2, 0));
  const fm = mat('feuille' + c, () => { const m = M(c, { roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#d7f7b0') }); m.userData.feuille = true; return m; });
  for (let i = 0; i < 3; i++) g.add(mesh(bosse(new THREE.SphereGeometry(R(0.8, 1.2), 16, 10), 0.12, 2), fm, R(-0.6, 0.6), h + R(-0.2, 0.9), R(-0.5, 0.5)));
  return g;
}
export function champi(h, c) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.35, h, 12), mat('pied', () => M('#f4e3c6', { roughness: 0.7 })), 0, h / 2, 0));
  const t = mesh(new THREE.SphereGeometry(1.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('chap' + c, () => M(c, { roughness: 0.35, clearcoat: 0.6 })), 0, h - 0.1, 0);
  t.scale.y = 0.6; g.add(t);
  for (let i = 0; i < 5; i++) { const a = i * 1.26, d = mesh(S(0.16, 8), mat('pois', () => M('#FFF3D6')), Math.cos(a) * 0.8, h + 0.3, Math.sin(a) * 0.8); d.scale.y = 0.4; g.add(d); }
  return g;
}
export function cactus(h) {
  const g = new THREE.Group(), m = mat('cactus', () => M('#5a9a4a', { roughness: 0.6, clearcoat: 0.3 }));
  g.add(mesh(CAP(0.35, h), m, 0, h / 2 + 0.35, 0));
  for (const s of [-1, 1]) { const y = R(h * 0.35, h * 0.7); g.add(mesh(CAP(0.22, 0.6), m, s * 0.55, y + 0.4, 0)); g.add(mesh(CAP(0.2, 0.3), m, s * 0.3, y, 0).rotateZ(Math.PI / 2)); }
  g.add(mesh(S(0.15, 8), mat('fleurC', () => M('#f28cb0')), 0, h + 0.75, 0));
  return g;
}
export function sapin(h) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.25, h * 0.4, 8), mat('ecorce', () => texMat(TEX.ecorce(), 1)), 0, h * 0.2, 0));
  for (let i = 0; i < 3; i++) {
    g.add(mesh(new THREE.ConeGeometry(1.2 - i * 0.3, h * 0.45, 10), mat('sapin', () => M('#2f6a4a', { roughness: 0.8 })), 0, h * (0.4 + i * 0.22), 0));
    g.add(mesh(new THREE.ConeGeometry(1.0 - i * 0.3, h * 0.2, 10), mat('neigeS', () => M('#f6fbff', { roughness: 0.6 })), 0, h * (0.52 + i * 0.22), 0));
  }
  return g;
}
export function palmier(h) {
  const g = new THREE.Group(), tr = mat('tronc', () => M('#a88058', { roughness: 0.8 }));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, h / 6, 8), tr, Math.sin(i * 0.3) * 0.3, i * h / 6 + h / 12, 0));
  for (let i = 0; i < 6; i++) { const f = mesh(S(0.9, 10), mat('palme', () => M('#4fa84a', { roughness: 0.7 })), Math.cos(i) * 0.9, h, Math.sin(i) * 0.9, 1, 0.12, 0.35); f.rotation.y = -i; f.rotation.z = -0.4; g.add(f); }
  return g;
}
export function corail(h) {
  const g = new THREE.Group(), m = mat('corail' + Math.floor(h), () => M(['#f28c8c', '#f2b04e', '#c98ae0'][Math.floor(h) % 3], { roughness: 0.4, clearcoat: 0.5 }));
  for (let i = 0; i < 5; i++) { const b = mesh(CAP(0.15, h * R(0.4, 0.9)), m, R(-0.5, 0.5), h * 0.4, 0); b.rotation.z = R(-0.6, 0.6); g.add(b); }
  return g;
}
export function ruche() {
  const g = new THREE.Group(), m = mat('ruche', () => texMat(TEX.ruche(), 1, { roughness: 0.5 }));
  for (let i = 0; i < 4; i++) g.add(mesh(S(1 - i * 0.18, 16), m, 0, i * 0.7, 0, 1, 0.55, 1));
  g.add(mesh(S(0.25, 10), mat('trou', () => MS('#3a2e45')), 0, 0.5, 0.75, 1, 1, 0.4));
  return g;
}
export function cheminee(h) {
  const g = new THREE.Group(), m = mat('metal', () => texMat(TEX.metal(), 1, { roughness: 0.5, metalness: 0.5 }));
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.8, h, 12), m, 0, h / 2, 0));
  g.add(mesh(new THREE.TorusGeometry(0.65, 0.12, 6, 16), mat('rouille', () => M('#b06a3a', { metalness: 0.6, roughness: 0.5 })), 0, h, 0).rotateX(Math.PI / 2));
  return g;
}
export function engrenage(r) {
  const g = new THREE.Group(), m = mat('rouille', () => M('#b06a3a', { metalness: 0.6, roughness: 0.5 }));
  g.add(mesh(new THREE.TorusGeometry(r, r * 0.25, 6, 20), m));
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(r * 0.3, r * 0.35, r * 0.4), m, Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, 0).rotateZ(a)); }
  return fusionLocale(g);
}
export function colonne(h) {
  const g = new THREE.Group(), m = mat('col', () => texMat(TEX.pierre('#8f8a96'), 1));
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.7, h, 12), m, 0, h / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(1.6, 0.4, 1.6), m, 0, h, 0));
  return g;
}
export function nuage() {
  const g = new THREE.Group(), m = mat('nuage', () => M('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.25 }));
  for (let i = 0; i < 5; i++) g.add(mesh(S(R(0.8, 1.5), 14), m, i * 0.9 - 2, R(-0.2, 0.5), R(-0.4, 0.4)));
  return fusionLocale(g);
}
export function colline(r, c) {
  return mesh(bosse(new THREE.SphereGeometry(r, 32, 16), 0.05, 0.4), mat('col' + c, () => M(c, { roughness: 0.9 })));
}
export function montagne(r, h, c, neige) {
  const g = new THREE.Group();
  g.add(mesh(bosse(new THREE.ConeGeometry(r, h, 20, 6), 0.05, 0.3), mat('mont' + c, () => M(c, { roughness: 0.9 })), 0, h / 2, 0));
  if (neige) g.add(mesh(new THREE.ConeGeometry(r * 0.32, h * 0.33, 20), mat('neige', () => M('#ffffff', { roughness: 0.6 })), 0, h * 0.84, 0));
  return g;
}
