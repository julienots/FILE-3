// Tous les modèles 3D du jeu, construits en géométrie (aucun fichier externe).
import { THREE, M, MS, mesh, S, CAP, rbox, bosse, TEX, texMat, R, partage, fusionLocale } from './gfx.js';
import { creerAilesComete, animerAiles, creerObjetComete } from './comete.js';
import { rimLight } from './shaders.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const blanc = M('#fffaf0', { roughness: 0.12, clearcoat: 1 });
const noir = M('#1d1622', { roughness: 0.05, clearcoat: 1 });
const eclat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const joue = M('#f08a7a', { transparent: true, opacity: 0.45 });

// Yeux simples (décor, objets).
export function yeux(g, dx, y, z, r, iris = '#2b6f4a') {
  const im = M(iris, { roughness: 0.1, clearcoat: 1 });
  for (const s of [-1, 1]) {
    g.add(mesh(S(r), blanc, s * dx, y, z, 0.9, 1.15, 0.7));
    g.add(mesh(S(r * 0.62), im, s * dx * 0.98, y - r * 0.08, z + r * 0.42, 0.9, 1.1, 0.5));
    g.add(mesh(S(r * 0.36), noir, s * dx * 0.98, y - r * 0.08, z + r * 0.55, 0.9, 1.1, 0.5));
    g.add(mesh(S(r * 0.14, 8), eclat, s * dx * 0.98 + r * 0.18, y + r * 0.2, z + r * 0.66));
  }
}

// Yeux vivants : paupières qui clignent, pupilles qui regardent, expressions.
// maj(t, rx, ry, ouverture) : rx, ry entre -1 et 1 ; ouverture 1 = grands ouverts, 0 = fermés.
export function yeuxVivants(g, dx, y, z, r, iris = '#2b6f4a', peau = null) {
  const im = M(iris, { roughness: 0.08, clearcoat: 1 }), pm = peau || noir;
  const oeil = [];
  for (const s of [-1, 1]) {
    const o = new THREE.Group(); o.position.set(s * dx, y, z); g.add(o);
    o.add(mesh(S(r, 20), blanc, 0, 0, 0, 0.9, 1.15, 0.7));
    const pup = new THREE.Group(); o.add(pup);
    pup.add(mesh(S(r * 0.62, 18), im, 0, -r * 0.08, r * 0.42, 0.9, 1.1, 0.5));
    pup.add(mesh(S(r * 0.36, 14), noir, 0, -r * 0.08, r * 0.55, 0.9, 1.1, 0.5));
    pup.add(mesh(S(r * 0.14, 8), eclat, r * 0.18, r * 0.2, r * 0.66));
    pup.add(mesh(S(r * 0.07, 6), eclat, -r * 0.14, -r * 0.22, r * 0.66));
    const piv = new THREE.Group(); o.add(piv);
    const pau = mesh(new THREE.SphereGeometry(r * 1.08, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), pm, 0, 0, 0, 0.92, 1.18, 0.74); piv.add(pau);
    oeil.push({ pup, piv, s });
  }
  let prochain = 1 + Math.random() * 3, fin = 0;
  return {
    maj(t, rx = 0, ry = 0, ouv = 1) {
      if (t > prochain) { fin = t + 0.13; prochain = t + 2 + Math.random() * 3.5; }
      const cligne = t < fin ? 0 : 1;
      const o = Math.min(ouv, cligne);
      for (const e of oeil) {
        e.pup.position.x += (THREE.MathUtils.clamp(rx, -1, 1) * r * 0.22 - e.pup.position.x) * 0.25;
        e.pup.position.y += (THREE.MathUtils.clamp(ry, -1, 1) * r * 0.18 - e.pup.position.y) * 0.25;
        const cible = -2.1 + (1 - o) * 3.65;   // -2,1 : paupière relevée ; 1,55 : fermée
        e.piv.rotation.x += (cible - e.piv.rotation.x) * 0.45;
      }
    },
  };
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
  const peau = M('#F1C29A', { roughness: 0.55, sheen: 0.8, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffc4a8') });
  const cuir = M('#7a4a2e', { roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35 });
  const cuirF = M('#4e2e1c', { roughness: 0.5, clearcoat: 0.3 });
  const veste = M('#2f86a6', { roughness: 0.75, sheen: 0.8, sheenColor: new THREE.Color('#a9e2f2') });
  const pant = M('#c9a57a', { roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color('#fff0d0') });
  const metal = M('#d8b46a', { metalness: 1, roughness: 0.22 });
  const verre = M('#9fd8ef', { roughness: 0.02, transmission: 0.6, thickness: 0.2, clearcoat: 1 });
  const ech = M('#F2913D', { roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ffd0a0') });
  const semelle = M('#2a1c14', { roughness: 0.9 });
  const cheveux = M('#6a3a20', { roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#c08050') });

  const corps = pivot(root, 0, 0.62, 0);
  const torse = mesh(CAP(0.4, 0.45), veste, 0, 0.38, 0); corps.add(torse);
  corps.add(mesh(new THREE.TorusGeometry(0.405, 0.05, 8, 28), veste, 0, 0.16, 0).rotateX(Math.PI / 2));           // ourlet de la veste
  corps.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), cuir, 0, 0.1, 0));                            // ceinture
  corps.add(mesh(rbox(0.16, 0.12, 0.06, 0.02), metal, 0, 0.1, 0.45));                                           // boucle
  corps.add(mesh(new THREE.BoxGeometry(0.025, 0.42, 0.02), metal, 0, 0.42, 0.405));                             // fermeture éclair
  corps.add(mesh(S(0.03, 8), metal, 0.03, 0.62, 0.41));
  for (const s of [-1, 1]) { corps.add(mesh(rbox(0.16, 0.12, 0.05, 0.03), cuirF, s * 0.2, 0.3, 0.37).rotateY(s * 0.45)); }  // poches
  corps.add(mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 28), ech, 0, 0.78, 0).rotateX(Math.PI / 2));             // écharpe (col)
  // Écharpe : 8 morceaux enchaînés qui flottent.
  const queue = [];
  let parent = pivot(corps, -0.12, 0.74, -0.32);
  for (let i = 0; i < 8; i++) {
    const seg = pivot(parent, 0, 0, i ? -0.13 : 0);
    seg.add(mesh(rbox(0.22 - i * 0.008, 0.06, 0.15, 0.025), ech, 0, 0, -0.065));
    queue.push(seg); parent = seg;
  }

  const tete = pivot(corps, 0, 1.28, 0);
  tete.add(mesh(S(0.6, 36), peau));
  const bonnet = mesh(new THREE.SphereGeometry(0.65, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), cuir, 0, 0.03, -0.03);
  bonnet.rotation.x = -0.25; tete.add(bonnet);
  tete.add(mesh(new THREE.TorusGeometry(0.6, 0.045, 8, 40), cuirF, 0, 0.36, -0.05).rotateX(Math.PI / 2 - 0.25)); // sangle
  for (const [x, y, z, rz] of [[-0.18, 0.3, 0.5, 0.6], [0.02, 0.33, 0.55, 0], [0.2, 0.3, 0.5, -0.5]]) { const m = mesh(new THREE.ConeGeometry(0.08, 0.22, 8), cheveux, x, y - 0.05, z); m.rotation.set(1.9, 0, rz); tete.add(m); }
  for (const s of [-1, 1]) {
    tete.add(mesh(S(0.22), cuir, s * 0.58, -0.12, -0.02, 0.55, 1.1, 1));
    tete.add(mesh(S(0.05, 8), metal, s * 0.62, -0.05, 0.05));
    const t = mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 20), metal, s * 0.2, 0.48, 0.4); t.rotation.x = -0.9; tete.add(t);
    const v = mesh(S(0.14), verre, s * 0.2, 0.48, 0.4, 1, 1, 0.4); v.rotation.x = -0.9; tete.add(v);
    tete.add(mesh(S(0.1), joue, s * 0.36, -0.18, 0.45, 1, 0.7, 0.6));
  }
  const regard = yeuxVivants(tete, 0.2, -0.02, 0.5, 0.12, '#5a3a24', peau);
  const sourcils = [-1, 1].map((s) => { const b = mesh(CAP(0.025, 0.12), cheveux, s * 0.2, 0.16, 0.55); b.rotation.z = Math.PI / 2; tete.add(b); return b; });
  tete.add(mesh(S(0.075), peau, 0, -0.12, 0.6));
  const bouche = mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 18, Math.PI), noir, 0, -0.26, 0.54); bouche.rotation.z = Math.PI; tete.add(bouche);
  const boucheO = new THREE.Group(); boucheO.position.set(0, -0.28, 0.53); tete.add(boucheO);
  boucheO.add(mesh(S(0.09, 14), M('#5a1a24', { roughness: 0.6 }), 0, 0, 0, 1.1, 0.9, 0.5));
  boucheO.add(mesh(S(0.05, 10), M('#e8707a', { roughness: 0.5 }), 0, -0.035, 0.03, 1.2, 0.6, 0.5));
  boucheO.visible = false;

  const brasG = pivot(corps, -0.42, 0.62, 0), brasD = pivot(corps, 0.42, 0.62, 0);
  for (const [b, s] of [[brasG, -1], [brasD, 1]]) {
    membre(b, veste, [0, 0, 0], [s * 0.12, -0.42, 0], 0.12);
    b.add(mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 16), cuirF, s * 0.115, -0.38, 0).rotateX(Math.PI / 2));
    b.add(mesh(S(0.14), cuir, s * 0.13, -0.52, 0, 1, 0.9, 1)); b.add(mesh(S(0.06), cuir, s * 0.06, -0.48, 0.1));
  }
  const jambeG = pivot(root, -0.2, 0.62, 0), jambeD = pivot(root, 0.2, 0.62, 0);
  for (const j of [jambeG, jambeD]) {
    membre(j, pant, [0, 0, 0], [0, -0.45, 0], 0.14);
    j.add(mesh(S(0.21, 20), cuir, 0, -0.55, 0.08, 1, 0.68, 1.45));
    j.add(mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.05, 20), semelle, 0, -0.66, 0.08, 1, 1, 1.42));
    for (let k = 0; k < 2; k++) j.add(mesh(new THREE.BoxGeometry(0.12, 0.02, 0.025), metal, 0, -0.47 + k * 0.05, 0.24 - k * 0.02));
  }

  // Accessoires des pouvoirs.
  const acc = {};
  acc.plume = new THREE.Group();
  const pl = mesh(new THREE.ConeGeometry(0.09, 0.9, 8), M('#fffbea', { roughness: 0.9, sheen: 1 }), 0.35, 0.65, -0.2); pl.rotation.z = -0.7; acc.plume.add(pl);
  tete.add(acc.plume);
  acc.coque = mesh(new THREE.SphereGeometry(0.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#8a5a33', { roughness: 0.35, clearcoat: 0.8 }), 0, 0.45, -0.32);
  acc.coque.rotation.x = -Math.PI / 2; corps.add(acc.coque);
  acc.ressort = new THREE.Group();
  for (const j of [jambeG, jambeD]) {
    const r = mesh(new THREE.TorusGeometry(0.13, 0.035, 6, 12), metal, 0, -0.74, 0.05); r.rotation.x = Math.PI / 2; j.add(r);
    const r2 = r.clone(); r2.position.y = -0.82; j.add(r2); acc.ressort.add(r.clone());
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
  rimLight(root);
  root.userData.rig = { corps, torse, tete, brasG, brasD, jambeG, jambeD, veste, queue, bouche, boucheO, sourcils, regard, acc, t: 0 };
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

// Animation procédurale. e = { mode, vx, expr, regard: [x, y] }
export function animerNilo(nilo, e, dt) {
  const r = nilo.userData.rig;
  r.t += dt * (e.mode === 'course' ? 1.5 : 1);
  const t = r.t, k = 1 - Math.exp(-dt * 14);
  let jg = 0, jd = 0, bg = 0, bd = 0, bgz = 0, bdz = 0, cx = 0, cy = 0.62, tx = 0, ty = 0, tz = 0, sq = 1;
  const v = Math.min(1, Math.abs(e.vx) / 10);
  switch (e.mode) {
    case 'marche': case 'course': {
      const f = 7 + v * 9, a = 0.5 + v * 0.55, ph = t * f;
      jg = Math.sin(ph) * a; jd = -jg; bg = -jg * 0.9; bd = -jd * 0.9; cy = 0.62 + Math.abs(Math.cos(ph)) * 0.07; cx = 0.08 + v * 0.2; tz = Math.sin(ph) * 0.04; break;
    }
    case 'saut': jg = -0.9; jd = 0.5; bg = -2.6; bd = 0.6; bdz = 0.3; cx = 0.05; sq = 1.08; tx = -0.15; break;
    case 'chute': jg = 0.3; jd = -0.4; bg = -1.8; bd = -1.8; bgz = -0.4; bdz = 0.4; sq = 1.04; tx = 0.1; break;
    case 'plane': jg = 0.2; jd = 0.2; bg = -2.9; bd = -2.9; cx = 0.2; break;
    case 'accroupi': case 'glisse': jg = -1.2; jd = -1.2; cy = 0.32; cx = e.mode === 'glisse' ? -0.3 : 0.25; sq = 0.85; break;
    case 'mur': jg = -0.6; jd = 0.3; bg = -2.8; bd = 0.3; cx = -0.1; break;
    case 'plonge': jg = -1.6; jd = -1.6; bg = -0.4; bd = -0.4; cy = 0.4; cx = 0.4; break;
    case 'nage': { const ph = t * 6; jg = Math.sin(ph) * 0.7; jd = -jg; bg = -2.2 + Math.sin(ph) * 0.8; bd = -2.2 - Math.sin(ph) * 0.8; cx = 0.6; break; }
    case 'roule': break;
    case 'victoire': bg = -2.9; bd = -0.3 + Math.sin(t * 10) * 0.3; jg = 0; jd = 0; cy = 0.62 + Math.abs(Math.sin(t * 6)) * 0.15; tz = Math.sin(t * 6) * 0.1; break;
    case 'mort': bg = -2.9; bd = -2.9; jg = 0.4; jd = -0.4; break;
    default: {
      // Au repos : respire, regarde autour de lui, ajuste parfois ses lunettes.
      bg = Math.sin(t * 2) * 0.05; bd = -bg; tx = Math.sin(t * 1.3) * 0.06; ty = Math.sin(t * 0.7) * 0.25; cy = 0.62 + Math.sin(t * 2.6) * 0.015;
      if (Math.sin(t * 0.37) > 0.96) { bd = -2.6; bdz = 0.5; tx = -0.12; }
    }
  }
  const L = (o, val) => o + (val - o) * k;
  r.jambeG.rotation.x = L(r.jambeG.rotation.x, jg); r.jambeD.rotation.x = L(r.jambeD.rotation.x, jd);
  r.brasG.rotation.x = L(r.brasG.rotation.x, bg); r.brasD.rotation.x = L(r.brasD.rotation.x, bd);
  r.brasG.rotation.z = L(r.brasG.rotation.z, bgz); r.brasD.rotation.z = L(r.brasD.rotation.z, bdz);
  r.corps.rotation.x = L(r.corps.rotation.x, cx);
  r.corps.position.y = L(r.corps.position.y, cy);
  r.tete.rotation.x = L(r.tete.rotation.x, tx - cx * 0.5); r.tete.rotation.y = L(r.tete.rotation.y, ty); r.tete.rotation.z = L(r.tete.rotation.z, tz);
  r.corps.scale.y = L(r.corps.scale.y, sq);
  r.torse.scale.x = r.torse.scale.z = 1 + Math.sin(t * 2.6) * 0.012;                       // respiration
  // Expressions du visage.
  const ex = e.expr || 'normal';
  const ouv = { normal: 1, saut: 1, aie: 0.35, joie: 0.25, effort: 0.55, peur: 1 }[ex] ?? 1;
  const [rx, ry] = e.regard || [0, 0];
  r.regard.maj(t, rx, ry, ouv);
  const bo = ex === 'saut' || ex === 'aie' || ex === 'peur' || (ex === 'joie' && Math.sin(t * 6) > 0);
  r.boucheO.visible = bo; r.bouche.visible = !bo;
  r.boucheO.scale.setScalar(ex === 'aie' ? 1.2 : ex === 'joie' ? 1 : 0.8);
  const sc = { normal: 0, saut: 0.15, aie: -0.35, joie: 0.2, effort: -0.3, peur: 0.35 }[ex] ?? 0;
  r.sourcils.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = Math.PI / 2 + s * sc; b.position.y = 0.16 + Math.abs(sc) * 0.05 * (sc > 0 ? 1 : -0.5); });
  animerAiles(r.acc.comete, e.comete || (e.mode === 'saut' || e.mode === 'chute' || e.mode === 'plane' ? 'saut' : 'repos'), t, dt, nilo.rotation.y);
  if (r.acc.helice.visible) r.acc.helice.rotation.y += dt * (e.helice ? 40 : 4);
  if (e.mode === 'roule') r.corps.rotation.x += dt * 18 * Math.sign(e.vx || 1);
  // Écharpe : chaque morceau suit le précédent avec un retard, soulevée par la vitesse.
  const air = e.mode === 'saut' || e.mode === 'chute' || e.mode === 'plane' ? 0.5 : 0;
  r.queue.forEach((q, i) => {
    const lever = Math.min(1.3, v * 1.1 + air);
    const cible = (i === 0 ? 1.15 - lever : 0.12 - lever * 0.12) + Math.sin(t * (6 + v * 8) - i * 0.85) * (0.12 + v * 0.22);
    q.rotation.x += (cible - q.rotation.x) * Math.min(1, dt * (14 - i));
    q.rotation.y = Math.sin(t * 4.3 - i * 0.7) * 0.12 * (0.4 + v);
  });
}

// =====================================================================
// ENNEMIS (yeux vivants, pattes articulées, petites animations)
// anim(t, vx, ctx) — ctx : { dx, dy } vers Nilo, ou un mode (boss)
// =====================================================================
function pattesArticulees(g, m, n, ecart = 0.45, longueur = 0.2) {
  const l = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const hanche = pivot(g, s * 0.48, -0.08, (i - (n - 1) / 2) * ecart);
    membre(hanche, m, [0, 0, 0], [s * longueur, 0.06, 0], 0.045);
    const genou = pivot(hanche, s * longueur, 0.06, 0);
    membre(genou, m, [0, 0, 0], [s * 0.06, -longueur * 1.1, 0], 0.04);
    genou.add(mesh(S(0.045, 8), m, s * 0.06, -longueur * 1.1, 0));
    l.push({ hanche, genou, s, i });
  }
  return l;
}
// Marche en trépied : les pattes 0 et 2 d'un côté bougent avec la 1 de l'autre.
function marcher(pattes, t, vit) {
  for (const p of pattes) {
    const ph = t * 16 + ((p.i + (p.s > 0 ? 1 : 0)) % 2) * Math.PI;
    p.hanche.rotation.y = Math.sin(ph) * 0.45 * vit;
    p.genou.rotation.z = p.s * (Math.max(0, Math.cos(ph)) * 0.5 * vit);
  }
}
const ctxRegard = (ctx) => (ctx && typeof ctx === 'object' ? [THREE.MathUtils.clamp(ctx.dx / 4, -1, 1), THREE.MathUtils.clamp(ctx.dy / 3, -1, 1)] : [0, 0]);

export function creerGrignon(teinte = '#8e5a96') {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.32;
  const coque = M(teinte, { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.7, iridescenceIOR: 1.6 });
  const chitine = M('#2e2438', { roughness: 0.35, clearcoat: 0.6 });
  // Carapace en trois plaques
  for (let k = 0; k < 3; k++) { const p = mesh(new THREE.SphereGeometry(0.6 - k * 0.04, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), coque, 0, -0.05 + k * 0.012, -0.12 + k * 0.14); p.scale.set(1 - k * 0.06, 0.9 - k * 0.05, 0.7); c.add(p); }
  c.add(mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 32), chitine, 0, -0.05, 0).rotateX(Math.PI / 2));
  c.add(mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.14, 28), chitine, 0, -0.1, 0));
  const tete = new THREE.Group(); tete.position.set(0, 0.1, 0.5); c.add(tete);
  tete.add(mesh(S(0.28, 20), chitine, 0, 0, 0, 1.2, 0.9, 0.9));
  const regard = yeuxVivants(tete, 0.16, 0.12, 0.18, 0.12, '#3a2e45', coque);
  const mand = [-1, 1].map((s) => { const p = pivot(tete, s * 0.12, -0.12, 0.2); const m = mesh(new THREE.ConeGeometry(0.05, 0.22, 8), chitine, s * 0.03, 0, 0.1); m.rotation.set(Math.PI / 2, 0, s * 0.6); p.add(m); return [p, s]; });
  const antennes = [-1, 1].map((s) => { const p = pivot(tete, s * 0.1, 0.22, 0.05); membre(p, noir, [0, 0, 0], [s * 0.12, 0.35, 0.1], 0.02); const b = mesh(S(0.055, 10), MS('#F2913D', { emissive: '#c0601a', emissiveIntensity: 0.3 }), s * 0.12, 0.37, 0.1); p.add(b); return p; });
  const pattes = pattesArticulees(c, chitine, 3, 0.32);
  g.userData.anim = (t, vx, ctx) => {
    const vit = Math.min(1, Math.abs(vx));
    c.position.y = 0.32 + Math.abs(Math.sin(t * 16)) * 0.025 * vit;
    marcher(pattes, t, vit);
    mand.forEach(([p, s]) => (p.rotation.y = s * (0.2 + Math.sin(t * 7) * 0.2)));
    antennes.forEach((p, i) => (p.rotation.z = Math.sin(t * 5 + i) * 0.2));
    const [rx, ry] = ctxRegard(ctx); regard.maj(t, rx, ry, 1);
  };
  g.scale.setScalar(0.7);
  return rimLight(g);
}

export function creerCoccinelle() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.34;
  const rouge = M('#d8362e', { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const coque = new THREE.Group(); c.add(coque);
  const elytres = [];
  for (const s of [-1, 1]) {
    const p = pivot(coque, 0, -0.08, 0);
    const e = mesh(new THREE.SphereGeometry(0.62, 28, 14, s > 0 ? 0 : Math.PI, Math.PI, 0, Math.PI / 2), rouge, 0, 0, 0); e.scale.set(1.05, 1, 1.1); e.rotation.y = -Math.PI / 2; p.add(e);
    for (const [x, z] of [[0.28, 0.25], [0.34, -0.2], [0.12, 0.42], [0.18, -0.4]]) {
      const yy = Math.sqrt(Math.max(0.01, 0.62 * 0.62 - (x / 1.1) ** 2 - (z / 1.05) ** 2)) - 0.015;
      const n = new THREE.Vector3(-s * x / 1.1, yy, z / 1.05).normalize();
      const tache = mesh(S(0.09, 12), noir, -s * x, yy, z, 1, 0.3, 1); tache.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); p.add(tache);
    }
    elytres.push([p, s]);
  }
  const tete = new THREE.Group(); c.add(tete); tete.position.set(0, 0.04, 0.56);
  tete.add(mesh(S(0.3, 20), noir));
  for (const s of [-1, 1]) tete.add(mesh(S(0.08, 10), blanc, s * 0.17, 0.16, 0.12, 1, 0.6, 0.6));
  const regard = yeuxVivants(tete, 0.12, 0.06, 0.2, 0.1, '#d8362e', noir);
  const antennes = [-1, 1].map((s) => { const p = pivot(tete, s * 0.08, 0.22, 0.1); membre(p, noir, [0, 0, 0], [s * 0.15, 0.25, 0.12], 0.018); p.add(mesh(S(0.04, 8), noir, s * 0.15, 0.25, 0.12)); return p; });
  const p = pattesArticulees(c, noir, 3, 0.33, 0.18);
  g.userData.coque = coque; g.userData.tete = tete; g.userData.pattes = p.map((q) => q.hanche);
  g.userData.anim = (t, vx, ctx) => {
    const vit = Math.min(1, Math.abs(vx)); marcher(p, t, vit);
    antennes.forEach((a, i) => (a.rotation.x = Math.sin(t * 6 + i * 2) * 0.25));
    elytres.forEach(([q, s]) => (q.rotation.z = s * (Math.sin(t * 0.8) > 0.97 ? 0.5 : 0)));
    const [rx, ry] = ctxRegard(ctx); regard.maj(t, rx, ry, 1);
  };
  g.scale.setScalar(0.7);
  return rimLight(g);
}

export function creerHerisson() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.42;
  const fourrure = M('#a07858', { roughness: 0.9, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#e8c8a0') });
  c.add(mesh(bosse(new THREE.SphereGeometry(0.5, 28, 18), 0.04, 6), fourrure, 0, 0, 0, 1.15, 0.9, 1));
  const pic = M('#4a2e20', { roughness: 0.45, clearcoat: 0.5 }), pointe = M('#efe0c8', { roughness: 0.4 });
  for (let i = 0; i < 46; i++) {
    const a = R(-2.5, 2.5), b = R(-1.25, 1.35), d = V(Math.sin(a) * Math.cos(b), Math.cos(a) * 0.9 + 0.1, Math.sin(b) * Math.abs(Math.sin(a)) - 0.25).normalize();
    if (d.z > 0.55 && d.y < 0.5) continue;
    const l = R(0.36, 0.5), k = mesh(new THREE.ConeGeometry(0.075, l, 6), pic); k.position.copy(d).multiplyScalar(0.46); k.quaternion.setFromUnitVectors(V(0, 1, 0), d); c.add(k);
    const t = mesh(new THREE.ConeGeometry(0.03, 0.1, 5), pointe); t.position.copy(d).multiplyScalar(0.46 + l * 0.5); t.quaternion.copy(k.quaternion); c.add(t);
  }
  const museau = new THREE.Group(); museau.position.set(0, -0.06, 0.42); c.add(museau);
  museau.add(mesh(S(0.22, 18), M('#f0d7b8', { roughness: 0.7, sheen: 0.6 }), 0, 0, 0, 1, 0.9, 1.25));
  const nez = mesh(S(0.075, 12), noir, 0, 0.04, 0.27); museau.add(nez);
  for (const s of [-1, 1]) c.add(mesh(S(0.1, 10), M('#c8a080'), s * 0.3, 0.32, 0.22, 1, 1, 0.5));
  const regard = yeuxVivants(c, 0.17, 0.16, 0.36, 0.09, '#3a2e45', fourrure);
  const p = pattesArticulees(c, M('#5a3a2a'), 2, 0.4, 0.14);
  g.userData.anim = (t, vx, ctx) => {
    marcher(p, t, 1); c.rotation.z = Math.sin(t * 7) * 0.05; c.position.y = 0.42 + Math.abs(Math.sin(t * 14)) * 0.02;
    nez.scale.setScalar(1 + Math.max(0, Math.sin(t * 13)) * 0.18); museau.rotation.x = Math.sin(t * 2) * 0.05;
    const [rx, ry] = ctxRegard(ctx); regard.maj(t, rx, ry, 0.85);
  };
  g.scale.setScalar(0.72);
  return rimLight(g);
}

export function creerBourdon(poisson = false) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.4;
  if (poisson) {
    const ecailles = M('#ff9a5a', { roughness: 0.2, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.5 });
    c.add(mesh(S(0.45, 28), ecailles, 0, 0, 0, 0.9, 1, 1.2));
    c.add(mesh(S(0.3, 20), M('#fff0d8', { roughness: 0.4 }), 0, -0.15, 0.08, 0.85, 0.7, 1.1));
    const q = pivot(c, 0, 0, -0.5); const qm = mesh(new THREE.ConeGeometry(0.3, 0.45, 14), M('#ffcf7a', { roughness: 0.3, transparent: true, opacity: 0.92 }), 0, 0, -0.18); qm.rotation.x = -Math.PI / 2; qm.scale.x = 0.25; q.add(qm);
    const nageoires = [-1, 1].map((s) => { const n = pivot(c, s * 0.38, -0.05, 0.05); const m = mesh(S(0.16, 10), M('#ffcf7a', { transparent: true, opacity: 0.85 }), s * 0.08, 0, 0, 1.2, 0.2, 0.6); n.add(m); return [n, s]; });
    const dors = mesh(new THREE.ConeGeometry(0.16, 0.3, 10), M('#ffcf7a'), 0, 0.44, -0.05); dors.scale.z = 0.25; c.add(dors);
    const regard = yeuxVivants(c, 0.17, 0.12, 0.36, 0.1, '#1d6a8a', ecailles);
    g.userData.anim = (t, vx, ctx) => { q.rotation.y = Math.sin(t * 12) * 0.5; nageoires.forEach(([n, s]) => (n.rotation.z = s * Math.sin(t * 9) * 0.5)); const [rx, ry] = ctxRegard(ctx); regard.maj(t, rx, ry, 1); };
  } else {
    const jaune = M('#f2c14e', { roughness: 0.85, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#fff2b0') });
    c.add(mesh(bosse(new THREE.SphereGeometry(0.42, 28, 18), 0.05, 9), jaune, 0, 0, 0, 0.95, 0.9, 1.15));
    for (const z of [-0.2, 0.05]) c.add(mesh(new THREE.TorusGeometry(0.39, 0.075, 8, 24), M('#2a2026', { roughness: 0.9, sheen: 0.8, sheenColor: new THREE.Color('#5a4a50') }), 0, 0, z, 1, 0.93, 1));
    const dard = mesh(new THREE.ConeGeometry(0.06, 0.24, 8), noir, 0, -0.02, -0.56); dard.rotation.x = -Math.PI / 2; c.add(dard);
    const regard = yeuxVivants(c, 0.15, 0.1, 0.34, 0.11, '#3a2e45', jaune);
    const ailes = [];
    const forme = new THREE.Shape(); forme.moveTo(0, 0); forme.quadraticCurveTo(0.25, 0.55, 0.08, 0.7); forme.quadraticCurveTo(-0.15, 0.45, 0, 0);
    const matAile = M('#e8f6ff', { roughness: 0.05, transparent: true, opacity: 0.45, iridescence: 1, side: THREE.DoubleSide, depthWrite: false });
    for (const s of [-1, 1]) { const p = pivot(c, s * 0.15, 0.32, -0.05); const a = mesh(new THREE.ShapeGeometry(forme), matAile, 0, 0, 0); a.rotation.set(-0.3, 0, -s * 0.9); p.add(a); ailes.push([p, s]); }
    const pattes = [];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = pivot(c, s * 0.18, -0.3, 0.12 - i * 0.14); membre(p, noir, [0, 0, 0], [s * 0.05, -0.22, 0.04], 0.025); pattes.push(p); }
    const antennes = [-1, 1].map((s) => { const p = pivot(c, s * 0.08, 0.3, 0.3); membre(p, noir, [0, 0, 0], [s * 0.1, 0.22, 0.12], 0.02); return p; });
    g.userData.anim = (t, vx, ctx) => {
      for (const [p, s] of ailes) p.rotation.y = s * Math.sin(t * 70) * 0.7;
      c.position.y = 0.4 + Math.sin(t * 4) * 0.07; c.rotation.x = Math.sin(t * 3) * 0.06;
      pattes.forEach((p, i) => (p.rotation.x = Math.sin(t * 3 + i) * 0.25));
      antennes.forEach((p, i) => (p.rotation.z = Math.sin(t * 7 + i) * 0.15));
      const [rx, ry] = ctxRegard(ctx); regard.maj(t, rx, ry, 0.9);
    };
  }
  g.scale.setScalar(0.75);
  return rimLight(g);
}

export function creerRouillot() {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c); c.position.y = 0.22;
  const t = TEX.metal(); const rouille = M('#c07848', { metalness: 0.75, roughness: 0.5, map: t, bumpMap: t, bumpScale: 1.5 });
  const sombre = M('#3a3036', { metalness: 0.7, roughness: 0.35 });
  c.add(mesh(rbox(0.82, 0.7, 0.72, 0.13), rouille, 0, 0.42, 0));
  for (const [x, y] of [[-0.32, 0.68], [0.32, 0.68], [-0.32, 0.16], [0.32, 0.16]]) c.add(mesh(S(0.035, 8), sombre, x, y, 0.37));
  const tete = new THREE.Group(); tete.position.y = 0.82; c.add(tete);
  tete.add(mesh(new THREE.SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), rouille, 0, 0, 0));
  tete.add(mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), sombre, 0, 0.12, 0.25).rotateX(-0.4));
  const lentille = mesh(S(0.15, 18), MS('#ffcf4a', { emissive: '#ffb020', emissiveIntensity: 2.2, roughness: 0.1 }), 0, 0.12, 0.28, 1, 1, 0.5); tete.add(lentille);
  tete.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), sombre, 0.12, 0.42, 0));
  const voyant = mesh(S(0.06, 10), MS('#ff5a3a', { emissive: '#ff3010', emissiveIntensity: 2 }), 0.12, 0.62, 0); tete.add(voyant);
  const bras = pivot(c, 0.46, 0.55, 0.05);
  membre(bras, sombre, [0, 0, 0], [0.12, -0.3, 0.1], 0.06); bras.add(mesh(S(0.11, 12), rouille, 0.12, -0.34, 0.1));
  const brasG = pivot(c, -0.46, 0.55, 0.05); membre(brasG, sombre, [0, 0, 0], [-0.1, -0.32, 0.05], 0.06); brasG.add(mesh(S(0.1, 12), rouille, -0.1, -0.36, 0.05));
  const roues = [];
  for (const s of [-1, 1]) for (const z of [-0.22, 0.22]) {
    const r = new THREE.Group(); r.position.set(s * 0.34, 0.02, z); c.add(r);
    r.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 18), M('#1d1622', { roughness: 0.85 }), 0, 0, 0).rotateZ(Math.PI / 2));
    r.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), sombre, 0, 0, 0).rotateZ(Math.PI / 2)); roues.push(r);
  }
  g.userData.anim = (tt, vx, ctx) => {
    roues.forEach((r) => (r.rotation.x += vx * 0.06)); c.rotation.z = Math.sin(tt * 9) * 0.03 * Math.min(1, Math.abs(vx));
    const vise = ctx && ctx.lance;
    bras.rotation.x += ((vise ? -2.6 : Math.sin(tt * 3) * 0.15) - bras.rotation.x) * 0.2;
    tete.rotation.y = ctx ? THREE.MathUtils.clamp(ctx.dx * 0.15, -0.7, 0.7) : Math.sin(tt * 1.2) * 0.5;
    lentille.material.emissiveIntensity = 1.8 + Math.sin(tt * 12) * 0.5 + (vise ? 2 : 0);
    voyant.visible = Math.sin(tt * 5) > 0;
  };
  g.scale.setScalar(0.8);
  return rimLight(g);
}

export function creerPlanteCroc() {
  const g = new THREE.Group();
  const vert = M('#3f8a3a', { roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#b8f0a0') });
  const tige = []; let p = g;
  for (let i = 0; i < 4; i++) { const s = pivot(p, 0, i ? 0.32 : 0, 0); s.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 10), vert, 0, 0.16, 0)); tige.push(s); p = s; }
  for (const s of [-1, 1]) { const f = mesh(new THREE.SphereGeometry(0.32, 16, 10), M('#5DBB63', { sheen: 1, roughness: 0.6 }), s * 0.3, 0.35, 0, 1, 0.22, 0.55); f.rotation.z = s * 0.5; tige[1].add(f); }
  const tete = new THREE.Group(); tete.position.y = 0.38; p.add(tete);
  const rouge = M('#c93f6b', { roughness: 0.25, clearcoat: 1 }), interieur = M('#6a1030', { roughness: 0.6 });
  const haut = mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), rouge); tete.add(haut);
  const bas = mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), rouge); tete.add(bas);
  haut.add(mesh(new THREE.CircleGeometry(0.49, 28), interieur, 0, 0.001, 0).rotateX(Math.PI / 2));
  bas.add(mesh(new THREE.CircleGeometry(0.49, 28), interieur, 0, -0.001, 0).rotateX(-Math.PI / 2));
  const langue = mesh(CAP(0.08, 0.3), M('#ff7a9a', { roughness: 0.4, clearcoat: 0.5 }), 0, 0.02, 0.1); langue.rotation.x = Math.PI / 2; bas.add(langue);
  for (const [x, z] of [[0.2, 0.2], [-0.25, 0.1], [0.05, -0.3], [-0.1, 0.32]]) haut.add(mesh(S(0.07, 10), blanc, x, 0.42, z, 1, 0.6, 1));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (const [o, s] of [[haut, -1], [bas, 1]]) { const d = mesh(new THREE.ConeGeometry(0.045, 0.14, 4), blanc, Math.cos(a) * 0.42, s * 0.05, Math.sin(a) * 0.42); d.rotation.x = s > 0 ? 0 : Math.PI; o.add(d); } }
  g.userData.anim = (t) => {
    const o = 0.3 + Math.sin(t * 8) * 0.28; haut.rotation.z = o; bas.rotation.z = -o * 0.6; tete.rotation.y = Math.sin(t * 1.5) * 0.5;
    tige.forEach((s, i) => (s.rotation.z = Math.sin(t * 2 - i * 0.6) * 0.08)); langue.rotation.z = Math.sin(t * 5) * 0.3;
  };
  g.scale.setScalar(0.85);
  return rimLight(g);
}

export function creerBoulet() {
  const g = new THREE.Group();
  g.add(mesh(S(0.45, 28), M('#3a3340', { metalness: 0.85, roughness: 0.25, clearcoat: 0.5 })));
  g.add(mesh(new THREE.TorusGeometry(0.46, 0.04, 8, 28), M('#b9a060', { metalness: 1, roughness: 0.3 }), 0, 0, 0).rotateY(Math.PI / 2));
  yeux(g, 0.16, 0.08, 0.36, 0.11, '#c93f3f');
  return rimLight(g);
}

export function creerBoss(monde) {
  const g = new THREE.Group(), c = new THREE.Group(); g.add(c);
  const teintes = ['#b06a3a', '#c9a05a', '#5a8fb0', '#8a6a9a', '#7fa8c0', '#c9b03a', '#9a3a2a'];
  const tm = TEX.metal();
  const rouille = M(teintes[monde], { metalness: 0.75, roughness: 0.42, map: tm, bumpMap: tm, bumpScale: 2, clearcoat: 0.3 });
  const sombre = M('#3a2e45', { metalness: 0.65, roughness: 0.38 });
  const visiere = MS('#ffd24a', { emissive: '#ffb020', emissiveIntensity: 2.4 });
  c.add(mesh(rbox(2.2, 2, 1.6, 0.3), rouille, 0, 1.9, 0));
  for (let i = 0; i < 6; i++) c.add(mesh(S(0.07, 8), sombre, -0.9 + i * 0.36, 2.78, 0.81));
  for (const s of [-1, 1]) c.add(mesh(new THREE.SphereGeometry(0.55, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), rouille, s * 1.15, 2.7, 0, 1, 0.7, 1));  // épaulettes
  c.add(mesh(rbox(1.6, 1.2, 1.3, 0.25), rouille, 0, 3.4, 0.05));
  c.add(mesh(new THREE.BoxGeometry(1.25, 0.38, 0.1), visiere, 0, 3.5, 0.7));
  const pupilles = [-1, 1].map((s) => { const p = mesh(S(0.11, 12), MS('#ffffff', { emissive: '#fff4c0', emissiveIntensity: 3 }), s * 0.3, 3.5, 0.77, 1, 1, 0.4); c.add(p); return p; });
  c.add(mesh(new THREE.BoxGeometry(1.0, 0.12, 0.1), sombre, 0, 3.05, 0.7));
  const couronne = new THREE.Group(); couronne.position.y = 4.05; c.add(couronne);
  const or = M('#e2b13b', { metalness: 1, roughness: 0.22 });
  couronne.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 24, 1, true), or));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; couronne.add(mesh(new THREE.ConeGeometry(0.13, 0.4, 6), or, Math.cos(a) * 0.58, 0.32, Math.sin(a) * 0.58)); couronne.add(mesh(S(0.07, 8), MS('#ff3a5a', { emissive: '#c01030', emissiveIntensity: 1.5 }), Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62)); }
  couronne.visible = monde === 6;
  if (monde !== 6) c.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.4, 12), sombre, 0, 4.15, 0));
  const cheminee = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 12), sombre, -0.6, 3.2, -0.75); c.add(cheminee);
  const brasG = pivot(c, -1.3, 2.5, 0), brasD = pivot(c, 1.3, 2.5, 0);
  for (const b of [brasG, brasD]) { b.add(mesh(CAP(0.25, 0.9), sombre, 0, -0.6, 0)); b.add(mesh(S(0.42, 20), rouille, 0, -1.3, 0)); for (let k = 0; k < 3; k++) b.add(mesh(new THREE.ConeGeometry(0.08, 0.2, 6), sombre, Math.cos(k * 2.1) * 0.3, -1.55, Math.sin(k * 2.1) * 0.3)); }
  const jg = pivot(c, -0.6, 0.9, 0), jd = pivot(c, 0.6, 0.9, 0);
  for (const j of [jg, jd]) { j.add(mesh(CAP(0.28, 0.4), sombre, 0, -0.4, 0)); j.add(mesh(rbox(0.8, 0.35, 1, 0.12), rouille, 0, -0.85, 0.1)); }
  for (let i = 0; i < 3; i++) c.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8), sombre, -0.6 + i * 0.6, 2.95, -0.2));
  let flash = 0;
  g.userData.parts = { c, brasG, brasD, jg, jd };
  g.userData.toucher = () => { flash = 1; };
  g.userData.cheminee = () => cheminee.getWorldPosition(new THREE.Vector3());
  g.userData.anim = (t, vx, mode) => {
    const f = mode === 'charge' ? 16 : 7;
    jg.rotation.x = Math.sin(t * f) * 0.5 * Math.min(1, Math.abs(vx)); jd.rotation.x = -jg.rotation.x;
    brasG.rotation.x = mode === 'lance' ? -2.4 : Math.sin(t * f) * 0.4; brasD.rotation.x = -brasG.rotation.x * (mode === 'lance' ? -0.2 : 1);
    c.rotation.z = Math.sin(t * 3) * 0.03;
    visiere.emissiveIntensity = 2 + Math.sin(t * (mode === 'charge' ? 20 : 4)) * 0.6;
    pupilles.forEach((p) => (p.position.x = Math.sign(p.position.x) * 0.3 + Math.sin(t * 1.7) * 0.15));
    flash = Math.max(0, flash - 0.08);
    rouille.emissive.setRGB(flash, flash * 0.9, flash * 0.8); sombre.emissive.setRGB(flash * 0.8, flash * 0.7, flash * 0.6);
  };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return rimLight(g);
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
  return rimLight(g);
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
