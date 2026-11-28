// Personnages : Miette (la chatte qui bugue), les Correcteurs (programmes de maintenance)
// et le Double d'Ilan.
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon-es.js';
import { GROUPE as G, PALETTE as P } from './config.js';

function boite(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

const rayon = new CANNON.RaycastResult();
function solSous(monde, x, y, z) {
  if (monde.phys.raycastClosest(new CANNON.Vec3(x, y + 1.2, z), new CANNON.Vec3(x, y - 4, z), { collisionFilterMask: G.STATIQUE | G.OBJET, skipBackfaces: true }, rayon)) return rayon.hitPointWorld.y;
  return null;
}

export class Miette {
  constructor(monde, x, y, z) {
    this.monde = monde;
    const m = monde.mats;
    const g = new THREE.Group();
    this.corpsM = boite(0.52, 0.26, 0.24, m.encre, 0, 0.3, 0);
    this.tete = boite(0.24, 0.22, 0.22, m.encre, 0.32, 0.44, 0);
    const oreille1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 4), m.encre);
    oreille1.position.set(0.32, 0.6, 0.07);
    const oreille2 = oreille1.clone();
    oreille2.position.z = -0.07;
    const yeux = [0.06, -0.06].map((zz) => boite(0.02, 0.04, 0.04, m.neonEau, 0.445, 0.47, zz));
    const collier = boite(0.06, 0.06, 0.26, m.corail, 0.2, 0.36, 0);
    this.queue = new THREE.Group();
    this.queue.position.set(-0.26, 0.36, 0);
    this.queue.add(boite(0.05, 0.36, 0.05, m.encre, 0, 0.17, 0));
    this.queue.rotation.z = 0.6;
    this.pattes = [[0.18, 0.08], [0.18, -0.08], [-0.18, 0.08], [-0.18, -0.08]].map(([px, pz]) => boite(0.06, 0.2, 0.06, m.encre, px, 0.1, pz));
    g.add(this.corpsM, this.tete, oreille1, oreille2, ...yeux, collier, this.queue, ...this.pattes);
    g.position.set(x, y, z);
    monde.racine.add(g);
    this.grp = g;
    this.position = g.position;
    this.chemin = [];
    this.vitesse = 1.6;
    this.t = Math.random() * 5;
    this.glitchT = 0;
    this.miaule = false;
    this.cap = 0;
  }

  aller(points, { vitesse = 1.6, glitch = false } = {}) {
    this.chemin = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.vitesse = vitesse;
    this.glitchEnRoute = glitch;
  }

  teleporter(x, y, z) { this.grp.position.set(x, y, z); this.chemin = []; }

  maj(dt, ts, joueur) {
    this.t += dt;
    const p = this.grp.position;
    let marche = false;
    if (this.chemin.length) {
      const c = this.chemin[0];
      const dx = c.x - p.x, dz = c.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) this.chemin.shift();
      else {
        const pas = Math.min(d, this.vitesse * dt * ts);
        p.x += (dx / d) * pas;
        p.z += (dz / d) * pas;
        const cible = Math.atan2(-dz, dx);
        let diff = cible - this.cap;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.cap += diff * Math.min(1, dt * 8);
        marche = true;
      }
    }
    const sol = solSous(this.monde, p.x, p.y, p.z);
    if (sol !== null) p.y += (sol - p.y) * Math.min(1, dt * 12);
    this.grp.rotation.y = this.cap;
    const k = marche ? Math.sin(this.t * 14) : 0;
    this.pattes.forEach((pt, i) => { pt.rotation.z = k * 0.5 * (i % 2 ? 1 : -1); });
    this.corpsM.position.y = 0.3 + Math.abs(k) * 0.02;
    this.queue.rotation.x = Math.sin(this.t * 2.2) * 0.4;
    this.tete.rotation.y = marche ? 0 : Math.sin(this.t * 0.7) * 0.4;
    // Miette « bugue » : elle clignote quand elle traverse le code.
    this.grp.visible = !(this.glitchEnRoute && marche && Math.sin(this.t * 40) > 0.3);
    const dj = joueur.corps.position.distanceTo(new CANNON.Vec3(p.x, p.y, p.z));
    if (dj < 2.2 && !this.miaule) { this.miaule = true; this.monde.jeu.son.jouer('miaou'); }
    if (dj > 5) this.miaule = false;
  }
}

export class Correcteur {
  constructor(monde, points, o = {}) {
    this.monde = monde;
    const m = monde.mats;
    this.points = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
    this.hauteur = o.hauteur ?? 1.5;
    this.yBase = o.y ?? 0;
    this.limites = o.limites || null;
    this.vitPatrouille = o.vitesse ?? 1.7;
    this.vitChasse = 3.1;
    const g = new THREE.Group();
    const c = boite(0.8, 0.8, 0.8, m.murUni);
    c.add(new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry), m.bord));
    const visiere = boite(0.82, 0.22, 0.5, m.encre, 0, 0.08, -0.18);
    this.oeil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: P.cor }));
    this.oeil.position.set(0, 0.08, -0.43);
    const antenne = boite(0.04, 0.35, 0.04, m.encre, 0.25, 0.55, 0);
    const bout = boite(0.1, 0.1, 0.1, m.neonCorail, 0.25, 0.75, 0);
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7, 16, 1, true), new THREE.MeshBasicMaterial({ color: P.cor, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }));
    this.cone.rotation.x = Math.PI / 2;
    this.cone.position.z = -3.9;
    // Anneaux en orbite et halo autour de l'œil.
    this.anneaux = [0, 1].map((i) => {
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.72 + i * 0.12, 0.035, 6, 32), i ? m.neonEau : m.neonCorail);
      a.rotation.x = Math.PI / 2 + (i ? 0.5 : -0.4);
      return a;
    });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), new THREE.MeshBasicMaterial({ color: P.cor, transparent: true, opacity: 0.35, depthWrite: false }));
    halo.position.set(0, 0.08, -0.44);
    halo.rotation.y = Math.PI;
    this.halo = halo;
    for (const [px, py] of [[-0.41, 0.41], [0.41, 0.41], [-0.41, -0.41], [0.41, -0.41]]) {
      const coin = boite(0.08, 0.08, 0.84, m.encre, px, py, 0);
      g.add(coin);
    }
    const ventre = boite(0.5, 0.12, 0.5, m.encre, 0, -0.45, 0);
    g.add(ventre, ...this.anneaux, halo);
    g.add(c, visiere, this.oeil, antenne, bout, this.cone);
    monde.racine.add(g);
    this.grp = g;
    this.corps = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionFilterGroup: G.CORRECTEUR, collisionFilterMask: G.JOUEUR | G.OBJET, allowSleep: false });
    this.corps.addShape(new CANNON.Sphere(0.5));
    this.corps.acteur = this;
    monde.phys.addBody(this.corps);
    this.reinitialiser();
  }

  reinitialiser() {
    const p0 = this.points[0];
    this.corps.position.set(p0.x, this.yBase + this.hauteur, p0.z);
    this.corps.velocity.setZero();
    this.idx = 1 % this.points.length;
    this.etat = 'patrouille';
    this.etourdi = 0;
    this.gele = 0;
    this.perdu = 0;
    this.cap = 0;
    this.t = Math.random() * 10;
    this.cooldown = 0;
  }

  get position() { return this.corps.position; }

  geler(d) { this.gele = d; this.monde.jeu.son.jouer('glitch'); }
  etourdir(d) { this.etourdi = d; this.etat = 'patrouille'; this.monde.jeu.son.jouer('glitch'); }

  voit(joueur) {
    const a = this.corps.position;
    const b = joueur.oeil;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > 8.5) return false;
    const fx = -Math.sin(this.cap), fz = -Math.cos(this.cap);
    const cos = (dx * fx + dz * fz) / Math.max(0.001, Math.hypot(dx, dz));
    if (d > 1.8 && cos < 0.6) return false;
    const touche = this.monde.phys.raycastClosest(new CANNON.Vec3(a.x, a.y, a.z), new CANNON.Vec3(b.x, b.y, b.z), { collisionFilterMask: G.STATIQUE | G.GLITCH, skipBackfaces: true }, rayon);
    return !touche;
  }

  maj(dt, ts, joueur) {
    const j = this.monde.jeu;
    const c = this.corps;
    this.t += dt * ts;
    this.cooldown = Math.max(0, this.cooldown - dt);
    const mat = this.oeil.material;
    if (this.etourdi > 0 || this.gele > 0) {
      this.etourdi = Math.max(0, this.etourdi - dt);
      this.gele = Math.max(0, this.gele - dt);
      c.velocity.setZero();
      mat.color.setHex(P.eau);
      this.cone.visible = false;
      if (this.etourdi > 0) this.grp.rotation.z = Math.sin(this.t * 8) * 0.3;
      this.sync();
      return;
    }
    this.grp.rotation.z = 0;
    this.cone.visible = !j.pouvoirs.filaire;
    this.anneaux[0].rotation.z += dt * ts * (this.etat === 'chasse' ? 6 : 1.5);
    this.anneaux[1].rotation.z -= dt * ts * (this.etat === 'chasse' ? 5 : 1.1);
    this.halo.scale.setScalar(1 + Math.sin(this.t * (this.etat === 'chasse' ? 14 : 3)) * 0.2);

    const vu = this.voit(joueur);
    if (vu) {
      if (this.etat !== 'chasse') { j.son.jouer('alerte'); j.ui.toast('Un Correcteur t\'a repéré !', 'refus'); }
      this.etat = 'chasse';
      this.perdu = 2.5;
    } else if (this.etat === 'chasse') {
      this.perdu -= dt;
      if (this.perdu <= 0) this.etat = 'patrouille';
    }
    mat.color.setHex(this.etat === 'chasse' ? P.cor : P.mur);
    this.cone.material.opacity = this.etat === 'chasse' ? 0.16 : 0.08;

    let cible, vit;
    if (this.etat === 'chasse') {
      cible = new THREE.Vector3(joueur.corps.position.x, 0, joueur.corps.position.z);
      vit = this.vitChasse;
    } else {
      cible = this.points[this.idx];
      vit = this.vitPatrouille;
      if (Math.hypot(cible.x - c.position.x, cible.z - c.position.z) < 0.3) this.idx = (this.idx + 1) % this.points.length;
    }
    if (this.limites) {
      const L = this.limites;
      cible = new THREE.Vector3(Math.max(L[0], Math.min(L[1], cible.x)), 0, Math.max(L[2], Math.min(L[3], cible.z)));
    }
    const dx = cible.x - c.position.x, dz = cible.z - c.position.z;
    const d = Math.hypot(dx, dz);
    const yCible = this.yBase + this.hauteur + Math.sin(this.t * 2) * 0.12;
    if (d > 0.05) {
      c.velocity.set((dx / d) * Math.min(vit, d * 3), (yCible - c.position.y) * 3, (dz / d) * Math.min(vit, d * 3));
      const capCible = Math.atan2(-dx, -dz);
      let diff = capCible - this.cap;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.cap += diff * Math.min(1, dt * ts * 4);
    } else c.velocity.set(0, (yCible - c.position.y) * 3, 0);

    const pj = joueur.corps.position;
    const hx = pj.x - c.position.x, hz = pj.z - c.position.z;
    const hy = pj.y + 0.9 - c.position.y;
    if (Math.hypot(hx, hz) < 1.05 && Math.abs(hy) < 1.6 && this.cooldown <= 0) {
      this.cooldown = 3;
      j.corriger();
      this.reinitialiser();
    }
    this.sync();
  }

  sync() {
    this.grp.position.copy(this.corps.position);
    this.grp.rotation.y = this.cap;
  }
}

export class Double {
  constructor(monde, x, y, z, yaw, duree) {
    this.monde = monde;
    this.t = duree;
    this.poids = 70;
    const mat = new THREE.MeshBasicMaterial({ color: P.eau, transparent: true, opacity: 0.55 });
    this.mat = mat;
    const g = new THREE.Group();
    const corpsM = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.9, 4, 10), mat);
    corpsM.position.y = 0.75;
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mat);
    tete.position.y = 1.55;
    corpsM.add(new THREE.LineSegments(new THREE.EdgesGeometry(corpsM.geometry, 40), monde.mats.bord));
    g.add(corpsM, tete);
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    monde.racine.add(g);
    this.grp = g;
    this.corps = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, collisionFilterGroup: G.STATIQUE, collisionFilterMask: -1 });
    this.corps.addShape(new CANNON.Sphere(0.32), new CANNON.Vec3(0, 0.34, 0));
    this.corps.addShape(new CANNON.Sphere(0.32), new CANNON.Vec3(0, 0.95, 0));
    this.corps.addShape(new CANNON.Sphere(0.28), new CANNON.Vec3(0, 1.45, 0));
    this.corps.position.set(x, y, z);
    // Le Double n'apparaît pas dans le joueur : on l'active quand Ilan s'est éloigné.
    this.solide = false;
    monde.acteurs.push(this);
  }

  get position() { return this.corps.position; }

  maj(dt) {
    this.t -= dt;
    this.mat.opacity = 0.45 + Math.sin(this.t * 20) * 0.1 * (Math.random() < 0.2 ? 3 : 1);
    if (!this.solide) {
      const pj = this.monde.jeu.joueur.corps.position;
      if (Math.hypot(pj.x - this.corps.position.x, pj.z - this.corps.position.z) > 0.9) {
        this.solide = true;
        this.monde.phys.addBody(this.corps);
      }
    }
    if (this.t <= 0) { this.retirer(); return false; }
    return true;
  }

  retirer() {
    if (this.solide) this.monde.phys.removeBody(this.corps);
    this.solide = false;
    this.monde.racine.remove(this.grp);
    this.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.mat.dispose();
    const i = this.monde.acteurs.indexOf(this);
    if (i >= 0) this.monde.acteurs.splice(i, 1);
    this.t = 0;
  }
}
