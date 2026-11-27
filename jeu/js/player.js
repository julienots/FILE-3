// Ilan, à la première personne : corps physique (deux sphères empilées), marche,
// course, saut avec tolérance de bord (« coyote time ») et mémoire d'appui.
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon-es.js';
import { GROUPE as G, GRAVITE } from './config.js';

const MARCHE = 3.4;
const COURSE = 5.8;
const SAUT = 5.4;

export class Joueur {
  constructor() {
    this.corps = null;
    this.yaw = 0;
    this.pitch = 0;
    this.auSol = false;
    this.tempsAir = 0;
    this.memoSaut = 0;
    this.vyAvant = 0;
    this.recul = 0;
    this.passeMuraille = false;
    this.oeil = new THREE.Vector3();
    this.hauteurOeil = 1.62;
    this.ray = new CANNON.RaycastResult();
    this.lateral = 0;
    this.sprint = false;
  }

  attacher(monde) {
    this.monde = monde;
    const c = new CANNON.Body({
      mass: 70,
      fixedRotation: true,
      material: monde.matJoueur,
      linearDamping: 0,
      allowSleep: false,
      collisionFilterGroup: G.JOUEUR,
      collisionFilterMask: G.STATIQUE | G.OBJET | G.GLITCH | G.CORRECTEUR,
    });
    c.addShape(new CANNON.Sphere(0.34), new CANNON.Vec3(0, 0.34, 0));
    c.addShape(new CANNON.Sphere(0.34), new CANNON.Vec3(0, 0.95, 0));
    c.addShape(new CANNON.Sphere(0.3), new CANNON.Vec3(0, 1.45, 0));
    c.updateMassProperties();
    monde.phys.addBody(c);
    this.corps = c;
    c.addEventListener('collide', (e) => {
      if (e.body.estVentilo) {
        const d = new CANNON.Vec3(c.position.x - e.body.position.x, 0, c.position.z - e.body.position.z);
        d.normalize();
        this.repousser(d.x * 9, 3.5, d.z * 9);
      }
    });
  }

  placer(x, y, z, yaw = 0) {
    const c = this.corps;
    c.position.set(x, y, z);
    c.velocity.setZero();
    this.yaw = yaw;
    this.pitch = 0;
    this.recul = 0;
    this.tempsAir = 0;
  }

  repousser(vx, vy, vz) {
    const ts = this.monde.jeu.echelleTemps || 1;
    this.corps.velocity.set(vx / ts, vy / ts, vz / ts);
    this.recul = 0.35;
    this.monde.jeu.camera.secouer(0.45);
    this.monde.jeu.son.jouer('choc', 6);
    this.monde.jeu.vibrer(40);
  }

  definirPasseMuraille(actif) {
    this.passeMuraille = actif;
    this.corps.collisionFilterMask = actif ? (G.STATIQUE | G.OBJET | G.CORRECTEUR) : (G.STATIQUE | G.OBJET | G.GLITCH | G.CORRECTEUR);
  }

  sautDemande() { this.memoSaut = 0.14; }

  // dt : temps réel ; ts : échelle de temps du monde (Ralenti < 1, le joueur reste à vitesse normale).
  maj(dt, ts, mouv) {
    const c = this.corps;
    const p = c.position;

    // Détection du sol par rayon sous les pieds.
    const masque = this.passeMuraille ? (G.STATIQUE | G.OBJET) : (G.STATIQUE | G.OBJET | G.GLITCH);
    const touche = this.monde.phys.raycastClosest(
      new CANNON.Vec3(p.x, p.y + 0.4, p.z), new CANNON.Vec3(p.x, p.y - 0.12, p.z),
      { collisionFilterMask: masque, skipBackfaces: true }, this.ray,
    );
    const etaitAuSol = this.auSol;
    const vyReel = c.velocity.y * ts;
    this.auSol = touche && vyReel < 2.5;
    if (this.auSol) {
      if (!etaitAuSol && this.tempsAir > 0.12) this.surAtterrissage?.(-this.vyAvant);
      this.tempsAir = 0;
    } else this.tempsAir += dt;
    this.vyAvant = vyReel;

    // Vitesse souhaitée (en temps réel, convertie en temps du monde).
    this.sprint = mouv.sprint && mouv.y > 0.2;
    const vmax = this.sprint ? COURSE : MARCHE;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const dx = (fx * mouv.y + rx * mouv.x) * vmax;
    const dz = (fz * mouv.y + rz * mouv.x) * vmax;
    this.lateral += (mouv.x - this.lateral) * Math.min(1, dt * 8);

    if (this.recul > 0) this.recul -= dt;
    else {
      const k = Math.min(1, dt * (this.auSol ? 14 : 4));
      const vx = c.velocity.x * ts, vz = c.velocity.z * ts;
      c.velocity.x = (vx + (dx - vx) * k) / ts;
      c.velocity.z = (vz + (dz - vz) * k) / ts;
    }

    // Saut (mémoire d'appui + tolérance de bord).
    if (this.memoSaut > 0) this.memoSaut -= dt;
    if (this.memoSaut > 0 && this.tempsAir < 0.13) {
      c.velocity.y = SAUT / ts;
      this.memoSaut = 0;
      this.tempsAir = 1;
      this.auSol = false;
      this.surSaut?.();
    }
    // Plafonnement de la chute (évite de traverser le décor).
    if (c.velocity.y * ts < -28) c.velocity.y = -28 / ts;

    this.oeil.set(p.x, p.y + this.hauteurOeil, p.z);
  }

  // Force appliquée à chaque sous-pas physique : compense le Ralenti pour le joueur.
  avantPas(ts, gravMult) {
    const c = this.corps;
    const gEff = GRAVITE * gravMult;
    const extra = gEff / (ts * ts) - GRAVITE;
    c.force.y += c.mass * extra;
  }

  vitesseH(ts) { return Math.hypot(this.corps.velocity.x, this.corps.velocity.z) * ts; }
}
