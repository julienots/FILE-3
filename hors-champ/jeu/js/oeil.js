// L'Œil : la caméra de 3e personne EST un drone de tournage présent dans le monde.
// Il ne traverse jamais un mur (rayon depuis la tête de Noé), flotte légèrement, projette son ombre,
// tombe au sol quand on le débranche (la vue passe alors en 1re personne).
import * as THREE from 'three';
import { creerOeil, basique } from './modeles.js';
import { T } from './textures.js';

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), cible = new THREE.Vector3();

export class Oeil {
  constructor(camera, scene, monde, options) {
    this.cam = camera;
    this.monde = monde;
    this.o = options;
    this.m = creerOeil();
    this.m.racine.traverse((o) => o.layers.set(1)); // visible dans les miroirs et les écrans, jamais par lui-même
    scene.add(this.m.racine);
    this.ombre = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), basique(0x000000, { transparent: true, opacity: 0.3, depthWrite: false, map: T.halo('0,0,0') }));
    this.ombre.rotation.x = -Math.PI / 2;
    scene.add(this.ombre);
    this.yaw = 0; this.pitch = 0.22; this.pitchFP = 0;
    this.dist = 3.4;
    this.mode = 'tiers';
    this.pos = new THREE.Vector3(0, 3, 5);
    this.trauma = 0;
    this.fov = 62;
    this.cine = { pos: new THREE.Vector3(), regard: new THREE.Vector3(), vitesse: 2 };
    this.droneTombe = false;
    this.vyDrone = 0;
    this.t = 0;
  }

  derriere(yawJoueur) { this.yaw = yawJoueur + Math.PI; this.pitch = 0.22; this.pitchFP = 0; }

  secouer(q) { if (this.o.secousses) this.trauma = Math.min(1, this.trauma + q); }

  cinematique(pos, regard, vitesse = 2) {
    this.mode = 'cine';
    this.cine.pos.copy(pos); this.cine.regard.copy(regard); this.cine.vitesse = vitesse;
  }

  maj(dt, r, joueur, regardCam) {
    this.t += dt;
    const sens = 0.0048 * this.o.sensi;
    if (this.mode !== 'cine') {
      this.yaw -= r.dx * sens;
      const dy = r.dy * sens * (this.o.inverserY ? -1 : 1);
      if (this.mode === 'premier') this.pitchFP = Math.max(-1.2, Math.min(1.2, this.pitchFP - dy));
      else this.pitch = Math.max(-0.3, Math.min(1.0, this.pitch + dy));
    }
    const cam = this.cam;
    let fovCible = 62 + (joueur.vitesse > 3.5 ? 5 : 0);
    const k = 1 - Math.exp(-dt * 9);

    if (this.mode === 'premier') {
      joueur.tete(tmp);
      cam.position.copy(tmp);
      cam.position.y += Math.sin(joueur.h.phase * 2) * 0.03 * Math.min(1, joueur.vitesse / 2) * (this.o.secousses ? 1 : 0);
      cam.rotation.set(this.pitchFP, this.yaw, 0, 'YXZ');
      fovCible = 70;
    } else if (this.mode === 'cine') {
      const kc = 1 - Math.exp(-dt * this.cine.vitesse);
      this.pos.lerp(this.cine.pos, kc);
      cam.position.copy(this.pos);
      cible.lerp(this.cine.regard, kc);
      cam.lookAt(cible);
      fovCible = 55;
    } else {
      cible.set(joueur.pos.x, 1.45, joueur.pos.z);
      let d = this.dist, haut = 0;
      if (regardCam) {
        // Noé se retourne : l'Œil s'approche de son visage, comme un gros plan.
        d = 1.45; haut = 0.2; fovCible = 46;
        cible.y = 1.62;
      }
      const h = Math.cos(this.pitch);
      tmp.set(Math.sin(this.yaw) * h * d, Math.sin(this.pitch) * d + haut, Math.cos(this.yaw) * h * d).add(cible);
      const t = this.monde.rayon(cible, tmp);
      if (t < 1) tmp.lerpVectors(cible, tmp, Math.max(0.12, t - 0.08));
      this.pos.lerp(tmp, k);
      // Ne jamais laisser le lissage passer derrière un mur.
      const t2 = this.monde.rayon(cible, this.pos);
      if (t2 < 1) this.pos.lerpVectors(cible, this.pos, Math.max(0.12, t2 - 0.08));
      cam.position.copy(this.pos);
      if (this.o.secousses) { cam.position.y += Math.sin(this.t * 1.7) * 0.035; cam.position.x += Math.sin(this.t * 1.13) * 0.025; }
      cam.lookAt(cible);
    }
    // Secousse par « trauma » (au carré, décroissante).
    if (this.trauma > 0) {
      const s = this.trauma * this.trauma;
      cam.rotation.z += (Math.sin(this.t * 37) * 0.5 + Math.sin(this.t * 23) * 0.5) * 0.05 * s;
      cam.position.x += Math.sin(this.t * 31) * 0.08 * s;
      cam.position.y += Math.sin(this.t * 29) * 0.08 * s;
      this.trauma = Math.max(0, this.trauma - dt * 1.4);
    }
    this.fov += (fovCible - this.fov) * (1 - Math.exp(-dt * 5));
    cam.fov = this.fov; cam.updateProjectionMatrix();

    // Le drone lui-même.
    const d3 = this.m.racine;
    if (this.mode === 'premier') {
      if (!this.droneTombe) { this.droneTombe = true; this.vyDrone = 0; }
      if (d3.position.y > 0.25) { this.vyDrone -= 14 * dt; d3.position.y = Math.max(0.25, d3.position.y + this.vyDrone * dt); }
      d3.rotation.z = 0.5;
      this.m.voyant.visible = false;
      this.ombre.visible = false;
    } else {
      this.droneTombe = false;
      d3.position.copy(this.mode === 'cine' ? this.pos : cam.position);
      tmp2.set(joueur.pos.x, 1.4, joueur.pos.z);
      d3.lookAt(tmp2);
      this.m.voyant.visible = Math.sin(this.t * 6) > -0.3;
      for (const hh of this.m.helices) hh.rotation.y += dt * 40;
      this.ombre.visible = true;
      this.ombre.position.set(d3.position.x, 0.04, d3.position.z);
      const hs = Math.max(0.5, d3.position.y);
      this.ombre.scale.setScalar(0.8 + hs * 0.15);
      this.ombre.material.opacity = Math.min(0.35, 0.9 / hs);
    }
  }
}
