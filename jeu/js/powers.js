// Les 12 pouvoirs d'Ilan. Chacun agit sur la physique ou sur le « code » du monde.
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon-es.js';
import { GROUPE as G, GRAVITE, ENERGIE_MAX, PALETTE as P } from './config.js';
import { Double } from './actors.js';

const S = 'stroke="#2A2522" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"';
export const ICONES = {
  telekinesie: `<path d="M12 36c0-10 5-13 10-13s10 3 10 13" ${S}/><rect x="16" y="5" width="12" height="11" rx="2" fill="#F25C45" stroke="#2A2522" stroke-width="3"/><path d="M22 18v3" ${S} stroke-dasharray="2 3"/>`,
  filaire: `<path d="M9 9h26v26H9z" ${S} stroke-dasharray="5 4"/><path d="M9 22h26M22 9v26" stroke="#2FB8B3" stroke-width="3"/>`,
  passemuraille: `<rect x="19" y="5" width="7" height="34" fill="#2FB8B3" stroke="#2A2522" stroke-width="3"/><path d="M5 22h30m-8-8 8 8-8 8" ${S}/>`,
  gel: `<rect x="13" y="13" width="18" height="18" fill="#2FB8B3" stroke="#2A2522" stroke-width="3"/><path d="M22 3v7M22 34v7M3 22h7M34 22h7" ${S}/>`,
  masse: `<path d="M9 36h26L29 15H15z" fill="#2A2522"/><circle cx="22" cy="10" r="4.5" ${S} stroke-width="3"/>`,
  copier: `<rect x="7" y="7" width="19" height="19" ${S}/><rect x="18" y="18" width="19" height="19" fill="#F25C45" stroke="#2A2522" stroke-width="3"/>`,
  gravite: `<path d="M22 34V9m-9 9 9-9 9 9" ${S}/><path d="M8 39h28" ${S}/><circle cx="22" cy="24" r="17" stroke="#2FB8B3" stroke-width="2" fill="none" stroke-dasharray="3 4"/>`,
  ralenti: `<circle cx="22" cy="22" r="15" ${S}/><path d="M22 12v10l7 4" ${S}/>`,
  rembobinage: `<path d="M31 13a12 12 0 1 0 3 11" ${S}/><path d="M24 6l8 7-9 3z" fill="#2A2522"/>`,
  sautlag: `<circle cx="13" cy="22" r="6.5" fill="#2A2522"/><circle cx="31" cy="22" r="6.5" stroke="#2A2522" stroke-width="3" fill="none" stroke-dasharray="3 3"/><path d="M19 22h5" ${S}/>`,
  double: `<circle cx="16" cy="13" r="5" fill="#2A2522"/><path d="M7 36c0-9 4-12 9-12s9 3 9 12" fill="#2A2522"/><circle cx="29" cy="13" r="5" stroke="#2A2522" stroke-width="3" fill="none"/><path d="M20 36c0-9 4-12 9-12s9 3 9 12" stroke="#2A2522" stroke-width="3" fill="none"/>`,
  effacer: `<rect x="9" y="9" width="26" height="26" ${S} stroke-dasharray="4 4"/><path d="M14 14l16 16M30 14 14 30" stroke="#F25C45" stroke-width="4.5" stroke-linecap="round"/>`,
};

export const NOMS_COUCHES = ['Maison', 'Quartier', 'Coulisses', 'Noyau'];

export const POUVOIRS = [
  { id: 'telekinesie', nom: 'Télékinésie', couche: 0, cout: 8, desc: 'Saisis un objet à distance, puis appuie encore pour le lancer.', niv: ['Portée 7 m, lancer moyen', 'Portée 9 m, lancer fort', 'Portée 11 m, lancer très fort'] },
  { id: 'filaire', nom: 'Vue Filaire', couche: 0, cout: 0, desc: 'Vois le décor tel qu\'il est codé : chemins cachés et murs bugués apparaissent.', niv: ['Consomme 10 /s', 'Consomme 7 /s', 'Consomme 4 /s'] },
  { id: 'passemuraille', nom: 'Passe-Muraille', couche: 0, cout: 26, desc: 'Traverse les murs qui grésillent pendant quelques secondes.', niv: ['3 s', '4,5 s', '6 s'] },
  { id: 'gel', nom: 'Gel', couche: 1, cout: 16, desc: 'Fige un objet dans l\'espace : il devient une plateforme solide.', niv: ['7 s', '10 s', '13 s'] },
  { id: 'masse', nom: 'Masse', couche: 1, cout: 12, desc: 'Rend un objet très lourd, puis léger comme une plume, puis normal.', niv: ['Coût 12', 'Coût 8', 'Coût 4'] },
  { id: 'copier', nom: 'Copier-Coller', couche: 1, cout: 30, desc: 'Duplique l\'objet visé devant toi. Les copies disparaissent à la boucle suivante.', niv: ['2 copies', '3 copies', '4 copies'] },
  { id: 'gravite', nom: 'Gravité', couche: 2, cout: 36, desc: 'Crée une bulle où la gravité s\'inverse : objets et toi flottez vers le haut.', niv: ['5 s, rayon 3,5 m', '7 s, rayon 4,2 m', '9 s, rayon 5 m'] },
  { id: 'ralenti', nom: 'Ralenti', couche: 2, cout: 34, desc: 'Le monde rame, toi non : objets, ventilateurs et Correcteurs ralentissent.', niv: ['4 s', '5,5 s', '7 s'] },
  { id: 'rembobinage', nom: 'Rembobinage', couche: 2, cout: 32, desc: 'Ramène les objets proches là où ils étaient il y a 5 secondes.', niv: ['Rayon 9 m', 'Rayon 12 m', 'Rayon 15 m'] },
  { id: 'sautlag', nom: 'Saut Lag', couche: 3, cout: 22, desc: 'Téléporte-toi quelques mètres devant, comme un bug de connexion.', niv: ['5 m', '6,5 m', '8 m'] },
  { id: 'double', nom: 'Double', couche: 3, cout: 38, desc: 'Laisse un clone de toi sur place. Il pèse autant que toi sur les plaques.', niv: ['12 s', '17 s', '22 s'] },
  { id: 'effacer', nom: 'Effacer', couche: 3, cout: 50, desc: 'Supprime un objet ou un pare-feu, ou étourdit un Correcteur.', niv: ['Coût 50, étourdit 8 s', 'Coût 42, étourdit 12 s', 'Coût 34, étourdit 16 s'] },
];
export const PAR_ID = Object.fromEntries(POUVOIRS.map((p) => [p.id, p]));
export const COUT_AMELIORATION = [0, 3, 5]; // fragments pour passer au niveau 2 puis 3

export class Pouvoirs {
  constructor(jeu) {
    this.jeu = jeu;
    this.energie = ENERGIE_MAX;
    this.choisi = null;
    this.tenu = null;
    this.filaire = false;
    this.passe = 0;
    this.ralenti = 0;
    this.bulles = [];
    this.double = null;
    this.visee = null;
    this.ray = new CANNON.RaycastResult();
    this.dir = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
  }

  niveau(id) { return this.jeu.partie.pouvoirs[id] || 0; }
  debloques() { return POUVOIRS.filter((p) => this.niveau(p.id) > 0); }

  cout(id) {
    const n = this.niveau(id);
    if (id === 'masse') return [12, 8, 4][n - 1] ?? 12;
    if (id === 'effacer') return [50, 42, 34][n - 1] ?? 50;
    return PAR_ID[id].cout;
  }

  choisir(id) {
    if (!this.niveau(id)) return;
    this.choisi = id;
    this.jeu.ui.majAction();
  }

  // Remise à zéro des effets (changement de couche ou nouvelle boucle).
  reinitialiser() {
    this.lacher(false);
    this.basculerFilaire(false);
    this.passe = 0;
    this.jeu.joueur.definirPasseMuraille(false);
    this.ralenti = 0;
    for (const b of this.bulles) b.mesh.parent?.remove(b.mesh);
    this.bulles = [];
    if (this.double) { this.double.retirer(); this.double = null; }
    this.energie = ENERGIE_MAX;
  }

  viser(portee = 12) {
    const cam = this.jeu.cameraThree;
    cam.getWorldDirection(this.dir);
    const o = cam.position;
    const m = this.jeu.monde;
    const masque = G.STATIQUE | G.OBJET | G.CORRECTEUR | (this.jeu.joueur.passeMuraille ? 0 : G.GLITCH);
    const ok = m.phys.raycastClosest(
      new CANNON.Vec3(o.x, o.y, o.z),
      new CANNON.Vec3(o.x + this.dir.x * portee, o.y + this.dir.y * portee, o.z + this.dir.z * portee),
      { collisionFilterMask: masque, skipBackfaces: true }, this.ray,
    );
    if (!ok) return { ent: null, point: null, distance: portee };
    const b = this.ray.body;
    return {
      ent: b.ent || null,
      acteur: b.acteur || null,
      point: new THREE.Vector3(this.ray.hitPointWorld.x, this.ray.hitPointWorld.y, this.ray.hitPointWorld.z),
      distance: this.ray.distance,
    };
  }

  // La cible visée est-elle valable pour le pouvoir choisi ? (pour le réticule)
  cibleValide(v) {
    if (!v || !this.choisi) return false;
    const e = v.ent;
    switch (this.choisi) {
      case 'telekinesie': return !!this.tenu || (e && e.saisissable && !e.efface && v.distance < this.porteeTk());
      case 'gel': return (e && e.corps && !e.efface && e.type !== 'parefeu') || !!v.acteur;
      case 'masse':
      case 'copier': return e && e.saisissable && !e.efface;
      case 'effacer': return (e && e.effacable && !e.efface) || (v.acteur && v.acteur.etourdir);
      default: return false;
    }
  }

  porteeTk() { return 7 + 2 * (this.niveau('telekinesie') - 1); }

  depenser(n) {
    if (this.energie < n) {
      this.jeu.son.jouer('refus');
      this.jeu.ui.toast('Pas assez d\'énergie', 'refus');
      return false;
    }
    this.energie -= n;
    return true;
  }

  refus(msg) {
    this.jeu.son.jouer('refus');
    this.jeu.ui.toast(msg, 'refus');
  }

  utiliser() {
    const id = this.choisi;
    if (!id) { this.jeu.ui.ouvrirRoue(); return; }
    const n = this.niveau(id);
    const j = this.jeu;
    const m = j.monde;
    const v = this.viser(id === 'telekinesie' ? this.porteeTk() : 14);
    const effet = (glitch = 0.4, fov = 4) => {
      j.son.jouer('pouvoir', POUVOIRS.findIndex((p) => p.id === id));
      j.glitch = Math.max(j.glitch, glitch);
      j.camera.coup(fov);
      j.vibrer(15);
    };

    switch (id) {
      case 'telekinesie': {
        if (this.tenu) { this.lancer(); return; }
        const e = v.ent;
        if (!e || !e.saisissable || e.efface || v.distance > this.porteeTk()) { this.refus('Vise un objet'); return; }
        if (!this.depenser(this.cout(id))) return;
        if (e.gel > 0) { e.gel = 0; m.majApparence(e); }
        if (e.corps.type !== CANNON.Body.DYNAMIC) m.changerType(e, CANNON.Body.DYNAMIC);
        this.tenu = e;
        e.corps.angularDamping = 0.9;
        e.corps.wakeUp();
        effet(0.2, 2);
        break;
      }
      case 'filaire':
        this.basculerFilaire(!this.filaire);
        if (this.filaire) effet(0.6, -3);
        break;
      case 'passemuraille':
        if (!this.depenser(this.cout(id))) return;
        this.passe = 3 + 1.5 * (n - 1);
        j.joueur.definirPasseMuraille(true);
        effet(0.7, 6);
        break;
      case 'gel': {
        if (v.acteur && v.acteur.geler) {
          if (!this.depenser(this.cout(id))) return;
          v.acteur.geler(5 + 2 * (n - 1));
          effet(0.3, -2);
          return;
        }
        const e = v.ent;
        if (!e || !e.corps || e.efface || e.type === 'parefeu') { this.refus('Vise un objet'); return; }
        if (!this.depenser(this.cout(id))) return;
        if (this.tenu === e) this.lacher(false);
        e.gel = 7 + 3 * (n - 1);
        e.chute = -1;
        m.changerType(e, CANNON.Body.STATIC);
        m.majApparence(e);
        effet(0.3, -2);
        break;
      }
      case 'masse': {
        const e = v.ent;
        if (!e || !e.saisissable || e.efface) { this.refus('Vise un objet'); return; }
        if (!this.depenser(this.cout(id))) return;
        const suivant = { normal: 'lourd', lourd: 'leger', leger: 'normal' }[e.etatMasse];
        m.definirMasse(e, suivant);
        j.ui.toast(suivant === 'lourd' ? 'Objet très lourd' : suivant === 'leger' ? 'Objet léger comme une plume' : 'Masse normale');
        effet(0.25, suivant === 'lourd' ? -4 : 4);
        if (suivant === 'lourd') j.camera.secouer(0.2);
        break;
      }
      case 'copier': {
        const e = v.ent;
        if (!e || !e.saisissable || e.efface) { this.refus('Vise un objet'); return; }
        const max = 2 + (n - 1);
        const copies = m.objets.filter((o) => o.copie);
        if (copies.length >= max) m.supprimerObjet(copies[0]);
        if (!this.depenser(this.cout(id))) return;
        const cam = j.cameraThree;
        cam.getWorldDirection(this.dir);
        const d = 1.4 + e.taille * 0.5;
        const pj = j.joueur.corps.position;
        const c = m.objet(e.type, pj.x + this.dir.x * d, Math.max(pj.y + 1.0, cam.position.y + this.dir.y * d), pj.z + this.dir.z * d, { copie: true });
        if (e.etatMasse !== 'normal') m.definirMasse(c, e.etatMasse);
        effet(0.5, 3);
        break;
      }
      case 'gravite': {
        if (!this.depenser(this.cout(id))) return;
        const cam = j.cameraThree;
        cam.getWorldDirection(this.dir);
        const pt = v.point && v.distance < 9 ? v.point.clone().addScaledVector(this.dir, -0.6) : cam.position.clone().addScaledVector(this.dir, 4);
        const rayon = 3.5 + 0.75 * (n - 1);
        if (pt.distanceTo(j.joueur.oeil) < rayon) pt.y = Math.max(pt.y, j.joueur.corps.position.y + 1);
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(rayon, 20, 14), new THREE.MeshBasicMaterial({ color: P.eau, wireframe: true, transparent: true, opacity: 0.35 }));
        mesh.position.copy(pt);
        j.scene.add(mesh);
        this.bulles.push({ centre: pt, rayon, t: 5 + 2 * (n - 1), mesh });
        effet(0.5, 5);
        break;
      }
      case 'ralenti':
        if (!this.depenser(this.cout(id))) return;
        this.ralenti = 4 + 1.5 * (n - 1);
        effet(0.4, -6);
        break;
      case 'rembobinage': {
        if (!this.depenser(this.cout(id))) return;
        const c = j.joueur.corps.position;
        const k = m.rembobiner(new CANNON.Vec3(c.x, c.y + 1, c.z), 9 + 3 * (n - 1), 5);
        if (!k) { this.energie += this.cout(id); this.refus('Rien à rembobiner ici'); return; }
        effet(0.8, -5);
        break;
      }
      case 'sautlag':
        if (!this.depenser(this.cout(id))) return;
        this.sautLag(5 + 1.5 * (n - 1));
        effet(1, 18);
        j.son.jouer('teleport');
        break;
      case 'double': {
        if (!this.depenser(this.cout(id))) return;
        if (this.double) this.double.retirer();
        const pj = j.joueur.corps.position;
        this.double = new Double(m, pj.x, pj.y, pj.z, j.joueur.yaw, 12 + 5 * (n - 1));
        effet(0.6, 3);
        break;
      }
      case 'effacer': {
        if (v.acteur && v.acteur.etourdir) {
          if (!this.depenser(this.cout(id))) return;
          v.acteur.etourdir(8 + 4 * (n - 1));
          effet(0.9, 6);
          return;
        }
        const e = v.ent;
        if (!e || !e.effacable || e.efface) { this.refus('Rien d\'effaçable ici'); return; }
        if (!this.depenser(this.cout(id))) return;
        if (e.type === 'parefeu') m.effacerParefeu(e);
        else m.effacerObjet(e);
        effet(0.9, 6);
        j.camera.secouer(0.3);
        break;
      }
      default: break;
    }
    j.ui.majAction();
  }

  basculerFilaire(actif) {
    if (this.filaire === actif) return;
    const j = this.jeu;
    this.filaire = actif;
    j.scene.overrideMaterial = actif ? j.matFilaire : null;
    j.monde.caches.visible = actif;
    j.majAmbiance();
  }

  sautLag(distance) {
    const j = this.jeu;
    const c = j.joueur.corps;
    const fx = -Math.sin(j.joueur.yaw), fz = -Math.cos(j.joueur.yaw);
    let d = distance;
    const masque = G.STATIQUE | G.CORRECTEUR | (j.joueur.passeMuraille ? 0 : G.GLITCH);
    for (const h of [0.3, 0.95, 1.5]) {
      const de = new CANNON.Vec3(c.position.x, c.position.y + h, c.position.z);
      const a = new CANNON.Vec3(de.x + fx * distance, de.y, de.z + fz * distance);
      if (j.monde.phys.raycastClosest(de, a, { collisionFilterMask: masque, skipBackfaces: false }, this.ray)) d = Math.min(d, this.ray.distance - 0.5);
    }
    d = Math.max(0, d);
    c.position.x += fx * d;
    c.position.z += fz * d;
    if (c.velocity.y < 0) c.velocity.y = 0;
  }

  lancer() {
    const e = this.tenu;
    if (!e) return;
    const j = this.jeu;
    j.cameraThree.getWorldDirection(this.dir);
    const f = 13 + 4 * (this.niveau('telekinesie') - 1);
    const facteur = e.etatMasse === 'lourd' ? 0.45 : 1;
    e.corps.velocity.set(this.dir.x * f * facteur, this.dir.y * f * facteur + 1.5, this.dir.z * f * facteur);
    e.corps.angularVelocity.set(Math.random() * 4 - 2, Math.random() * 4 - 2, Math.random() * 4 - 2);
    this.lacher(true);
    j.son.jouer('lancer');
    j.camera.coup(3);
    j.camera.secouer(0.1);
  }

  lacher(lance) {
    const e = this.tenu;
    if (!e) return;
    e.corps.angularDamping = 0.12;
    if (!lance) e.corps.velocity.scale(0.3, e.corps.velocity);
    this.tenu = null;
    this.jeu.ui.majAction();
  }

  // Forces à chaque sous-pas physique : objet tenu et bulles de gravité.
  avantPas() {
    const j = this.jeu;
    if (this.tenu) {
      const e = this.tenu;
      const c = e.corps;
      const cam = j.cameraThree;
      cam.getWorldDirection(this.dir);
      const d = 2.0 + e.taille * 0.6;
      this.tmp.copy(cam.position).addScaledVector(this.dir, d);
      const k = e.etatMasse === 'lourd' ? 5 : 11;
      c.velocity.set((this.tmp.x - c.position.x) * k, (this.tmp.y - c.position.y) * k, (this.tmp.z - c.position.z) * k);
      c.force.y -= c.mass * GRAVITE; // annule la gravité pendant la saisie
    }
    for (const b of this.bulles) {
      for (const o of j.monde.objets) {
        const c = o.corps;
        if (c.type !== CANNON.Body.DYNAMIC || o === this.tenu) continue;
        const dx = c.position.x - b.centre.x, dy = c.position.y - b.centre.y, dz = c.position.z - b.centre.z;
        if (dx * dx + dy * dy + dz * dz < b.rayon * b.rayon) {
          c.force.y -= c.mass * GRAVITE * 1.45;
          c.wakeUp();
        }
      }
    }
  }

  // Multiplicateur de gravité pour le joueur (négatif dans une bulle).
  graviteJoueur() {
    const p = this.jeu.joueur.corps.position;
    for (const b of this.bulles) {
      const dx = p.x - b.centre.x, dy = p.y + 0.9 - b.centre.y, dz = p.z - b.centre.z;
      if (dx * dx + dy * dy + dz * dz < b.rayon * b.rayon) return -0.42;
    }
    return 1;
  }

  maj(dt) {
    const j = this.jeu;
    let regen = 9;
    if (this.tenu) {
      regen = -3;
      const c = this.tenu.corps;
      if (c.position.distanceTo(new CANNON.Vec3(j.cameraThree.position.x, j.cameraThree.position.y, j.cameraThree.position.z)) > 6.5) this.lacher(false);
    }
    if (this.filaire) regen = -(10 - 3 * (this.niveau('filaire') - 1));
    this.energie = Math.max(0, Math.min(ENERGIE_MAX, this.energie + regen * dt));
    if (this.energie <= 0) {
      if (this.filaire) { this.basculerFilaire(false); j.ui.toast('Énergie épuisée'); }
      if (this.tenu) this.lacher(false);
    }

    if (this.passe > 0) {
      this.passe -= dt;
      if (this.passe <= 0) {
        if (j.dansMurGlitch()) this.passe = 0.1;
        else { this.passe = 0; j.joueur.definirPasseMuraille(false); }
      }
    }
    if (this.ralenti > 0) this.ralenti = Math.max(0, this.ralenti - dt);
    for (const b of this.bulles) {
      b.t -= dt;
      b.mesh.rotation.y += dt * 0.6;
      b.mesh.material.opacity = 0.25 + Math.sin(j.temps * 6) * 0.08 + (b.t < 1 ? -0.2 * (1 - b.t) : 0);
    }
    this.bulles = this.bulles.filter((b) => {
      if (b.t > 0) return true;
      j.scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      return false;
    });
    if (this.double && this.double.t <= 0) this.double = null;

    this.visee = this.viser(this.choisi === 'telekinesie' ? this.porteeTk() : 14);
  }

  // Effets actifs pour l'affichage (icône + temps restant).
  effetsActifs() {
    const l = [];
    if (this.passe > 0) l.push(['passemuraille', this.passe]);
    if (this.ralenti > 0) l.push(['ralenti', this.ralenti]);
    for (const b of this.bulles) l.push(['gravite', b.t]);
    if (this.double) l.push(['double', this.double.t]);
    if (this.filaire) l.push(['filaire', -1]);
    if (this.tenu) l.push(['telekinesie', -1]);
    return l;
  }
}
