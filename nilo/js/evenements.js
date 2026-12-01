// Événements des mondes : au tiers de chaque niveau, quelque chose se passe.
// Pluie de graines, tempête de sable, bulles géantes, nuit des lucioles, blizzard,
// arc-en-ciel, pluie de météores, invasion de Rouillots.
import { THREE, R, M, MS, mesh, S, rbox } from './gfx.js';
import { Ent, creerEntite } from './entites.js';
import * as MOD from './models.js';
import { C } from './niveau.js';

export const NOMS_EVENEMENTS = {
  pluieGraines: 'Pluie de graines !', tempeteSable: 'Tempête de sable !', pluieBulles: 'Bulles géantes !',
  nuitLucioles: 'La nuit des lucioles', blizzard: 'Blizzard !', arcEnCiel: 'Un arc-en-ciel apparaît !',
  pluieMeteores: 'Pluie de météores !', invasion: 'Invasion de Rouillots !',
};
const PAR_MONDE = [
  ['pluieGraines', 'nuitLucioles'], ['tempeteSable', 'pluieGraines'], ['pluieBulles'], ['nuitLucioles', 'pluieBulles'],
  ['blizzard', 'pluieGraines'], ['arcEnCiel', 'invasion'], ['pluieMeteores', 'invasion'],
];
export function evenementDuNiveau(data) {
  if (data.fort) return null;
  if (data.eau) return 'pluieBulles';
  const l = PAR_MONDE[data.m];
  return l[data.n % l.length];
}

const ARC = ['#ff5a5a', '#ffa64a', '#ffe14a', '#5DBB63', '#4ab8ff', '#8a6aff'];
const geoGraine = new THREE.SphereGeometry(0.3, 14, 10);

// Graine (ou cristal) qui tombe du ciel et rebondit.
class GraineTombante extends Ent {
  constructor(niv, x, y, vx = 0, coul = null) {
    super(niv, x, y, 0.6, 0.6); this.vx = vx; this.vy = -2; this.vie = 7; this.actif = true; this.t = 0;
    const m = coul ? mesh(new THREE.OctahedronGeometry(0.28), M(coul, { roughness: 0.05, emissive: coul, emissiveIntensity: 0.6, clearcoat: 1 })) : new THREE.Mesh(geoGraine, MOD.matGraine);
    if (!coul) m.scale.set(0.75, 1, 0.3);
    this.ajouter(m);
  }
  update(dt) {
    this.t += dt; this.vie -= dt; if (this.vie <= 0 || this.y < -3) return this.retirer();
    this.vy -= 12 * dt; this.niv.deplacer(this, dt);
    if (this.sol) { this.vy = 4; this.vx *= 0.6; }
    this.mesh.rotation.y = this.t * 5; this.sync();
    if (this.vie < 1.5) this.mesh.visible = Math.floor(this.t * 10) % 2 === 0;
  }
  contact() { this.niv.evts.push(['graine', this.x, this.y + 0.3]); this.retirer(); }
}

// Bulle géante qui monte : on rebondit dessus, elle libère des graines.
class BulleGeante extends Ent {
  constructor(niv, x, y) { super(niv, x, y, 1.3, 1.3); this.actif = true; this.t = R(0, 6); this.vie = 9; this.ajouter(MOD.creerProjectile('bulle')); this.mesh.scale.setScalar(1.6); }
  sync() { this.mesh.position.set(this.x, this.y + 0.65, 0); }
  update(dt) {
    this.t += dt; this.vie -= dt; this.y += dt * 1.3; this.x += Math.sin(this.t * 1.5) * dt * 0.8;
    this.mesh.scale.set(1.6 + Math.sin(this.t * 5) * 0.08, 1.6 - Math.sin(this.t * 5) * 0.08, 1.6);
    if (this.vie <= 0) return this.eclater(0); this.sync();
  }
  eclater(n) { this.niv.eclats(this.x, this.y + 0.6, '#f0e0ff', 8, 4); for (let i = 0; i < n; i++) this.niv.evts.push(['graine', this.x, this.y + 0.6]); this.niv.evts.push(['son', 'bulle']); this.retirer(); }
  contact(j) { if (j.vy < 0 && j.y > this.y + 0.5) { j.rebondir(true); this.eclater(3); } else this.eclater(2); }
}

// Luciole : petite lumière qui flotte et se laisse attraper.
const matLuciole = new THREE.MeshBasicMaterial({ color: '#d8ff7a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const geoLuciole = new THREE.SphereGeometry(0.12, 8, 6), geoHalo = new THREE.SphereGeometry(0.35, 10, 8);
class Luciole extends Ent {
  constructor(niv, x, y) {
    super(niv, x, y, 0.7, 0.7); this.actif = true; this.x0 = x; this.y0 = y; this.t = R(0, 10); this.vie = 18;
    const g = new THREE.Group(); g.add(new THREE.Mesh(geoLuciole, matLuciole)); const h = new THREE.Mesh(geoHalo, matLuciole.clone()); h.material.opacity = 0.25; g.add(h); this.ajouter(g);
  }
  update(dt) {
    this.t += dt; this.vie -= dt; if (this.vie <= 0) return this.retirer();
    this.x = this.x0 + Math.sin(this.t * 0.7) * 1.6 + Math.sin(this.t * 1.9) * 0.4; this.y = this.y0 + Math.sin(this.t * 1.1) * 0.9;
    this.mesh.children[1].scale.setScalar(1 + Math.sin(this.t * 6) * 0.3); this.sync();
  }
  contact() { this.niv.evts.push(['graine', this.x, this.y], ['graine', this.x, this.y]); this.niv.etincelles(this.x, this.y, '#d8ff7a', 8); this.retirer(); }
}

// Météore : une ombre rouge prévient, puis il s'écrase et explose.
class Meteore extends Ent {
  constructor(niv, cx, sol) {
    super(niv, cx + 7, sol + 13, 0.9, 0.9); this.cx = cx; this.sol = sol; this.t = 0; this.actif = true; this.ennemi = false;
    const g = new THREE.Group();
    g.add(mesh(new THREE.DodecahedronGeometry(0.55), MS('#5a3a30', { emissive: '#ff4a10', emissiveIntensity: 1.2, roughness: 0.8 })));
    g.add(mesh(new THREE.SphereGeometry(0.85, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
    this.ajouter(g);
    this.alerte = mesh(new THREE.RingGeometry(0.5, 1.2, 32), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }), cx, sol + 0.05, 0);
    this.alerte.rotation.x = -Math.PI / 2; niv.scene.add(this.alerte);
  }
  update(dt, j) {
    this.t += dt; const k = Math.min(1, this.t / 1.1);
    this.x = this.cx + 7 * (1 - k); this.y = this.sol + 13 * (1 - k);
    this.mesh.rotation.x += dt * 8; this.alerte.scale.setScalar(1.4 - k * 0.6); this.alerte.material.opacity = 0.3 + k * 0.6;
    this.niv.particule(this.x + R(-0.3, 0.3), this.y + R(-0.3, 0.3), R(-0.4, 0.4), R(1, 3), R(1, 3), Math.random() < 0.5 ? '#ff8a2a' : '#ffd84a', 0.5, 1, 0, 2.5);
    this.sync();
    if (k >= 1) {
      const n = this.niv; n.secousse = Math.max(n.secousse || 0, 0.3); n.evts.push(['son', 'impact']);
      for (let i = 0; i < 22; i++) n.particule(this.x, this.sol + 0.3, R(-0.6, 0.6), R(-7, 7), R(2, 10), ['#ff5a1a', '#ffb04a', '#5a3a30'][i % 3], R(0.5, 0.9), R(0.8, 1.5), 18, i % 3 < 2 ? 2 : 0);
      if (Math.abs(j.x - this.x) < 1.4 && Math.abs(j.y - this.sol) < 1.6) j.blesser();
      for (const e of n.entites) if (e.ennemi && !e.boss && !e.morte && !e.mort && Math.abs(e.x - this.x) < 1.6 && Math.abs(e.y - this.sol) < 1.5) e.frappe && e.frappe('etoile');
      const tx = Math.floor(this.x), ty = Math.floor(this.sol - 0.5);
      if (n.get(tx, ty) === C.BRIQUE) n.casser(tx, ty);
      n.scene.remove(this.alerte); this.retirer();
    }
  }
  contact() {}
}

// =====================================================================
export class Evenements {
  constructor(niv, joueur) {
    this.niv = niv; this.j = joueur; this.nom = evenementDuNiveau(niv.data);
    this.etat = 'attente'; this.t = 0; this.duree = 16; this.minuteur = 0; this.vagues = 0; this.ennemis = [];
    this.declenche = niv.largeurJeu * (0.28 + (niv.data.n % 2) * 0.12);
  }
  update(dt) {
    if (!this.nom || this.etat === 'fini') return;
    const n = this.niv, j = this.j;
    if (this.etat === 'attente') {
      if (j.x > this.declenche && j.x < n.largeurJeu && !j.mort) { this.etat = 'actif'; this.t = 0; n.evts.push(['evenement', this.nom, NOMS_EVENEMENTS[this.nom]]); this.demarrer(); }
      return;
    }
    this.t += dt; this.minuteur -= dt;
    const cam = n.camPos, f = this[this.nom];
    if (f) f.call(this, dt, cam);
    if (this.t > this.duree && this.nom !== 'invasion') this.finir();
  }
  demarrer() {
    const n = this.niv;
    this.brumeOrig = n.scene.fog ? [n.scene.fog.near, n.scene.fog.far] : null;
    if (this.nom === 'nuitLucioles') { this.hemi0 = n.amb.hemi.intensity; this.sol0 = n.amb.soleil.intensity; }
    if (this.nom === 'arcEnCiel') this.creerArc();
    if (this.nom === 'invasion') this.duree = 40;
  }
  finir() {
    const n = this.niv;
    this.etat = 'fini'; n.ventEvenement = 0;
    if (this.brumeOrig && n.scene.fog) [n.scene.fog.near, n.scene.fog.far] = this.brumeOrig;
    if (this.hemi0 != null) { n.amb.hemi.intensity = this.hemi0; n.amb.soleil.intensity = this.sol0; }
    n.evts.push(['evenementFin', this.nom]);
  }
  sol(x) { for (let y = 13; y >= 0; y--) if (this.niv.solide(x, y)) return y + 1; return null; }
  brume(near, far, dt) { const fo = this.niv.scene.fog; if (!fo) return; const k = 1 - Math.exp(-dt * 1.5), fin = this.t > this.duree - 2; fo.near += ((fin ? this.brumeOrig[0] : near) - fo.near) * k; fo.far += ((fin ? this.brumeOrig[1] : far) - fo.far) * k; }

  pluieGraines(dt, cam) {
    if (this.minuteur <= 0) { this.minuteur = 0.13; this.niv.entites.push(new GraineTombante(this.niv, cam.x + R(-11, 11), cam.y + 8)); }
    if (Math.random() < dt * 20) this.niv.particule(cam.x + R(-12, 12), cam.y + 7, R(-1, 1), 0, -3, '#ffe46a', 1.5, 0.5, 2, 2);
  }
  tempeteSable(dt, cam) {
    const n = this.niv, sens = Math.floor(this.t / 5) % 2 ? -1 : 1, rafale = (Math.sin(this.t * 1.4) * 0.5 + 0.5);
    n.ventEvenement = sens * 7 * rafale;
    this.brume(6, 34, dt);
    for (let i = 0; i < 4; i++) n.particule(cam.x - sens * 14, cam.y + R(-5, 6), R(-3, 3), sens * R(14, 22), R(-1, 1), Math.random() < 0.5 ? '#e7c27c' : '#caa060', 1.4, R(0.4, 0.8), 0);
    if (this.minuteur <= 0) { this.minuteur = 0.5; n.entites.push(new GraineTombante(n, cam.x - sens * 12, cam.y + R(0, 5), sens * 6)); }
  }
  pluieBulles(dt, cam) {
    if (this.minuteur <= 0) { this.minuteur = 0.9; const x = cam.x + R(-9, 11), y = this.sol(x); if (y != null) this.niv.entites.push(new BulleGeante(this.niv, x, y)); }
  }
  nuitLucioles(dt, cam) {
    const n = this.niv, k = Math.min(1, this.t / 2) * (this.t > this.duree - 2 ? (this.duree - this.t) / 2 : 1);
    n.amb.hemi.intensity = this.hemi0 * (1 - 0.65 * k); n.amb.soleil.intensity = this.sol0 * (1 - 0.7 * k);
    if (this.minuteur <= 0 && this.t < this.duree - 3) { this.minuteur = 0.5; n.entites.push(new Luciole(n, cam.x + R(-10, 12), cam.y + R(-2, 4))); }
  }
  blizzard(dt, cam) {
    const n = this.niv, sens = -1;
    n.ventEvenement = sens * (4 + Math.sin(this.t * 2) * 3);
    this.brume(5, 28, dt);
    for (let i = 0; i < 6; i++) n.particule(cam.x + 14, cam.y + R(-5, 7), R(-3, 3), R(-20, -12), R(-3, -1), '#ffffff', 1.3, R(0.3, 0.6), 0, 0.6);
    if (this.minuteur <= 0) { this.minuteur = 0.7; n.entites.push(new GraineTombante(n, cam.x + R(-6, 12), cam.y + 8, -2, '#bfeaff')); }
  }
  creerArc() {
    const n = this.niv, x0 = Math.floor(this.j.x + 3), base = (this.sol(x0) || 2), long = 16;
    this.cases = []; const g = new THREE.Group();
    for (let i = 0; i <= long; i++) {
      const x = x0 + i, y = Math.round(base + Math.sin(i / long * Math.PI) * 6);
      if (n.get(x, y) !== C.VIDE) continue;
      n.set(x, y, C.SEMI); this.cases.push([x, y]);
      for (let b = 0; b < 3; b++) { const m = mesh(rbox(1.02, 0.18, 1.6 - b * 0.4, 0.06), M(ARC[(b * 2) % 6], { emissive: ARC[(b * 2 + i) % 6], emissiveIntensity: 0.5, roughness: 0.3 }), x + 0.5, y + 0.85 - b * 0.12, 0); g.add(m); }
      if (i % 2 === 0) n.entites.push(new GraineTombante(n, x + 0.5, y + 1.6));
    }
    n.scene.add(g); this.arc = g;
  }
  arcEnCiel(dt) {
    if (this.arc) { this.arc.children.forEach((m, i) => (m.material.emissiveIntensity = 0.4 + Math.sin(this.t * 4 + i * 0.3) * 0.25)); if (this.t > this.duree - 3) this.arc.visible = Math.floor(this.t * 8) % 2 === 0; }
    if (this.t > this.duree - 0.05 && this.arc) { this.cases.forEach(([x, y]) => this.niv.get(x, y) === C.SEMI && this.niv.set(x, y, C.VIDE)); this.niv.scene.remove(this.arc); this.arc = null; }
  }
  pluieMeteores(dt) {
    if (this.minuteur <= 0 && this.t < this.duree - 1.5) {
      this.minuteur = 1.0; const x = this.j.x + R(-6, 9), s = this.sol(Math.floor(x));
      if (s != null) this.niv.entites.push(new Meteore(this.niv, Math.floor(x) + 0.5, s));
    }
  }
  invasion(dt, cam) {
    const n = this.niv;
    if (this.vagues < 3 && this.minuteur <= 0) {
      this.vagues++; this.minuteur = 7;
      const sortes = n.data.m === 6 ? ['r', 'e', 'h'] : ['b', 'e', 'k'];
      for (let i = 0; i < 3; i++) {
        const x = cam.x + R(-6, 8); const e = creerEntite(n, sortes[i % 3], Math.floor(x), Math.floor(cam.y + 6));
        if (e) { e.actif = true; if (e.vol) { e.y0 = cam.y + R(1, 4); } n.entites.push(e); this.ennemis.push(e); n.poussiere(e.x, e.y, 6); }
      }
      n.evts.push(['son', 'canon']);
    }
    const vivants = this.ennemis.filter((e) => !e.mort && !e.morte && !e.ecrasee && e.y > -3).length;
    if (this.vagues >= 3 && (vivants === 0 || this.t > this.duree)) {
      if (vivants === 0) { for (let i = 0; i < 16; i++) n.entites.push(new GraineTombante(n, cam.x + R(-6, 6), cam.y + 7 + R(0, 3))); n.evts.push(['vie', this.j.x, this.j.y + 2]); }
      this.finir();
    }
  }
}
