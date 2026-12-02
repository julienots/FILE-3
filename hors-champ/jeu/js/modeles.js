// Modèles 3D construits par le code : humains (Noé, figurants, régisseurs), l'Œil (drone-caméra).
// Ombres en 3 paliers (MeshToonMaterial + dégradé à 3 tons) pour suivre la charte du studio.
import * as THREE from 'three';
import { T } from './textures.js';

let degrade = null;
function rampe() {
  if (degrade) return degrade;
  const d = new Uint8Array([90, 170, 255]);
  degrade = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  degrade.minFilter = degrade.magFilter = THREE.NearestFilter;
  degrade.needsUpdate = true;
  return degrade;
}

const mats = new Map();
export function mat(couleur, opts = {}) {
  const cle = couleur + '|' + (opts.map ? opts.map.uuid : '') + '|' + (opts.emissive || '') + '|' + (opts.side || '') + '|' + (opts.transparent ? 't' : '');
  if (mats.has(cle)) return mats.get(cle);
  const m = new THREE.MeshToonMaterial({ color: couleur, gradientMap: rampe(), map: opts.map || null });
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei || 1; }
  if (opts.side) m.side = opts.side;
  if (opts.transparent) { m.transparent = true; m.alphaTest = 0.5; }
  mats.set(cle, m);
  return m;
}

export function basique(couleur, opts = {}) {
  return new THREE.MeshBasicMaterial(Object.assign({ color: couleur }, opts));
}

const G = {};
function geos() {
  if (G.jambe) return G;
  G.jambe = new THREE.CapsuleGeometry(0.085, 0.62, 3, 8);
  G.bras = new THREE.CapsuleGeometry(0.06, 0.44, 3, 8);
  G.torse = new THREE.CapsuleGeometry(0.19, 0.34, 4, 10);
  G.tete = new THREE.SphereGeometry(0.16, 16, 12);
  G.cheveux = new THREE.SphereGeometry(0.168, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  G.masque = new THREE.CircleGeometry(0.135, 20);
  G.main = new THREE.SphereGeometry(0.06, 8, 6);
  G.pied = new THREE.BoxGeometry(0.12, 0.08, 0.24);
  G.cou = new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8);
  G.ombre = new THREE.CircleGeometry(0.4, 16);
  return G;
}

const matOmbre = () => basique(0x000000, { transparent: true, opacity: 0.22, depthWrite: false, map: T.halo('0,0,0') });

// Fabrique un humain. Tous partagent les mêmes géométries : peu de mémoire, beaucoup de figurants.
export function creerHumain({ peau = '#f0c9a5', haut = '#7FB8A4', bas = '#3d3a4a', cheveux = '#5b3b2b', visage = 'sourire', taille = 1, chauve = false } = {}) {
  const g = geos();
  const racine = new THREE.Group();
  const corps = new THREE.Group();
  corps.scale.setScalar(taille);
  racine.add(corps);
  const mPeau = mat(peau), mHaut = mat(haut), mBas = mat(bas), mChev = mat(cheveux), mPied = mat('#2a2328');

  const hanches = new THREE.Group(); hanches.position.y = 0.92; corps.add(hanches);
  const jambe = (x) => {
    const p = new THREE.Group(); p.position.set(x, 0, 0); hanches.add(p);
    const m = new THREE.Mesh(g.jambe, mBas); m.position.y = -0.4; p.add(m);
    const pied = new THREE.Mesh(g.pied, mPied); pied.position.set(0, -0.86, 0.04); p.add(pied);
    return p;
  };
  const jambeG = jambe(-0.1), jambeD = jambe(0.1);
  const torse = new THREE.Group(); hanches.add(torse);
  const tr = new THREE.Mesh(g.torse, mHaut); tr.position.y = 0.32; tr.scale.set(1, 1, 0.75); torse.add(tr);
  const cou = new THREE.Mesh(g.cou, mPeau); cou.position.y = 0.72; torse.add(cou);
  const bras = (x) => {
    const p = new THREE.Group(); p.position.set(x, 0.6, 0); torse.add(p);
    const m = new THREE.Mesh(g.bras, mHaut); m.position.y = -0.27; p.add(m);
    const main = new THREE.Mesh(g.main, mPeau); main.position.y = -0.56; p.add(main);
    return p;
  };
  const brasG = bras(-0.26), brasD = bras(0.26);
  const tete = new THREE.Group(); tete.position.y = 0.9; torse.add(tete);
  const crane = new THREE.Mesh(g.tete, mPeau); tete.add(crane);
  if (!chauve) { const ch = new THREE.Mesh(g.cheveux, mChev); ch.rotation.x = -0.35; ch.position.y = 0.01; tete.add(ch); }
  const masque = new THREE.Mesh(g.masque, mat('#ffffff', { map: T.visage(visage, peau) }));
  masque.position.set(0, -0.005, 0.142);
  tete.add(masque);
  const ombre = new THREE.Mesh(g.ombre, matOmbre()); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02; racine.add(ombre);

  racine.traverse((o) => { if (o.isMesh && o !== ombre) o.castShadow = true; });
  return {
    racine, corps, hanches, torse, tete, brasG, brasD, jambeG, jambeD, masque, peau,
    phase: Math.random() * 6, figeAnim: false,
    setVisage(type) { this.masque.material = mat('#ffffff', { map: T.visage(type, this.peau) }); },
  };
}

// Animation de marche liée à la vitesse réelle (pas de patinage des pieds).
export function animerHumain(h, vitesse, dt, extra = {}) {
  if (h.figeAnim) return;
  const pas = Math.min(vitesse, 6);
  h.phase += dt * (pas > 0.05 ? 2.2 + pas * 1.6 : 0);
  const a = Math.min(1, pas / 2.2) * (pas > 3.5 ? 0.85 : 0.6);
  const s = Math.sin(h.phase);
  h.jambeG.rotation.x = s * a;
  h.jambeD.rotation.x = -s * a;
  const repos = Math.sin(performance.now() * 0.0016 + h.phase) * 0.03; // respiration
  h.brasG.rotation.x = -s * a * 0.8 + (extra.brasG || 0);
  h.brasD.rotation.x = s * a * 0.8 + (extra.brasD || 0);
  h.brasG.rotation.z = -0.08 - repos; h.brasD.rotation.z = 0.08 + repos;
  h.hanches.position.y = 0.92 + Math.abs(Math.cos(h.phase)) * 0.04 * a + repos * 0.3;
  h.torse.rotation.x = pas > 3.5 ? 0.18 : 0.03;
}

// L'Œil : drone rond, un seul voyant rouge, quatre hélices.
export function creerOeil() {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), mat('#3a3340'));
  g.add(corps);
  const objectif = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 18), mat('#18131c'));
  objectif.rotation.x = Math.PI / 2; objectif.position.z = 0.22; g.add(objectif);
  const lentille = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18), basique(0xE8402F));
  lentille.position.z = 0.285; g.add(lentille);
  const voyant = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.halo('232,64,47'), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  voyant.scale.setScalar(0.5); voyant.position.z = 0.3; g.add(voyant);
  const helices = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    const bras = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.04), mat('#2B2233'));
    bras.position.set(Math.cos(a) * 0.26, 0.06, Math.sin(a) * 0.26); bras.rotation.y = -a; g.add(bras);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 12), basique(0x2B2233, { transparent: true, opacity: 0.45 }));
    h.position.set(Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42); g.add(h); helices.push(h);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { racine: g, voyant, helices, lentille };
}
