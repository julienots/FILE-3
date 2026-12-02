// Noé : contrôleur cinématique (on calcule la position, collisions par boîtes),
// accélération et freinage séparés, vitesse proportionnelle au joystick, pas fixe.
import * as THREE from 'three';
import { creerHumain, animerHumain } from './modeles.js';

const MARCHE = 2.1, COURSE = 4.6;
const ACCEL = 16, DECEL = 22, ROTATION = 10;

export class Joueur {
  constructor(scene, monde) {
    this.monde = monde;
    this.h = creerHumain({ peau: '#d9a27c', haut: '#c94f3a', bas: '#3d3a4a', cheveux: '#3b261c', visage: 'noe' });
    scene.add(this.h.racine);
    this.pos = this.h.racine.position;
    this.vel = new THREE.Vector2();
    this.yaw = Math.PI; // orientation du corps (0 = regarde vers +z)
    this.vitesse = 0;
    this.dernierPas = 0;
    this.regarde = 0; // 0..1 : se retourne vers la caméra
    this.bloque = false;
  }

  placer(p, yaw) {
    this.pos.set(p.x, 0, p.z);
    this.vel.set(0, 0);
    this.yaw = yaw;
    this.h.racine.rotation.y = yaw;
  }

  // entree : { x, y, sprint } ; yawCam : angle de la caméra ; ciblePos : position de l'Œil (pour se retourner)
  maj(dt, entree, yawCam, oeilPos, regardCam, premiere, son) {
    let ix = this.bloque ? 0 : entree.x, iy = this.bloque ? 0 : entree.y;
    if (regardCam) { ix = 0; iy = 0; }
    const mag = Math.min(1, Math.hypot(ix, iy));
    // Direction voulue, relative à la caméra.
    const fx = -Math.sin(yawCam), fz = -Math.cos(yawCam);
    const rx = Math.cos(yawCam), rz = -Math.sin(yawCam);
    let dx = rx * ix + fx * iy, dz = rz * ix + fz * iy;
    const l = Math.hypot(dx, dz);
    if (l > 0) { dx /= l; dz /= l; }
    const vMax = (entree.sprint ? COURSE : MARCHE) * Math.pow(mag, 1.3);
    const cx = dx * vMax, cz = dz * vMax;
    const freine = mag < 0.05 || (this.vel.x * cx + this.vel.y * cz) < 0;
    const a = (freine ? DECEL : ACCEL) * dt;
    this.vel.x = versCible(this.vel.x, cx, a);
    this.vel.y = versCible(this.vel.y, cz, a);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.y * dt;
    this.monde.resoudre(this.pos, 0.33);
    this.vitesse = this.vel.length();

    // Orientation du corps : vers le mouvement, ou vers l'Œil quand on le regarde.
    let cible = this.yaw;
    if (regardCam && oeilPos) cible = Math.atan2(oeilPos.x - this.pos.x, oeilPos.z - this.pos.z);
    else if (premiere) cible = yawCam + Math.PI;
    else if (this.vitesse > 0.15) cible = Math.atan2(this.vel.x, this.vel.y);
    let d = cible - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.yaw += d * (1 - Math.exp(-dt * (regardCam ? 6 : ROTATION)));
    this.h.racine.rotation.y = this.yaw;

    this.regarde += ((regardCam ? 1 : 0) - this.regarde) * (1 - Math.exp(-dt * 5));
    animerHumain(this.h, this.vitesse, dt);
    // Tête levée vers l'objectif, épaules raides.
    this.h.tete.rotation.x = -this.regarde * 0.35;
    this.h.brasG.rotation.x *= 1 - this.regarde; this.h.brasD.rotation.x *= 1 - this.regarde;

    // Sons de pas synchronisés avec la foulée.
    const pasIdx = Math.floor(this.h.phase / Math.PI);
    if (this.vitesse > 0.3 && pasIdx !== this.dernierPas) {
      this.dernierPas = pasIdx;
      if (son) son.jouer('pas', { v: this.vitesse > 3 ? 1.3 : 0.8, dur: this.pos.z < -75 });
    }
  }

  tete(v = new THREE.Vector3()) { return v.set(this.pos.x, 1.62, this.pos.z); }
}

const versCible = (x, c, pas) => (x < c ? Math.min(x + pas, c) : Math.max(x - pas, c));
