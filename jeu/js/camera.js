// Caméra vivante : balancement de la tête à chaque pas, inclinaison en pas chassé,
// respiration à l'arrêt, ressort à l'atterrissage, secousses (trauma), champ de vision
// qui s'élargit en courant et « coups » de FOV pour les pouvoirs.
import * as THREE from 'three';

export class CameraVivante {
  constructor(camera) {
    this.cam = camera;
    this.phase = 0;
    this.amp = 0;
    this.roulis = 0;
    this.creux = 0;
    this.creuxV = 0;
    this.trauma = 0;
    this.fovBase = 74;
    this.coupFov = 0;
    this.t = 0;
    this.intensite = 1;
    this.surPas = null;
    this.indexPas = 0;
    this.retardYaw = 0;
    this.retardPitch = 0;
    this.droite = new THREE.Vector3();
  }

  secouer(q) { this.trauma = Math.min(1, this.trauma + q); }
  atterrir(vitesse) { this.creuxV -= Math.min(5, vitesse * 0.55); }
  coup(f) { this.coupFov += f; }

  maj(dt, e) {
    const k = this.intensite;
    this.t += dt;
    const v = e.vitesseH;
    const enMarche = e.auSol && v > 0.4;

    // Balancement : la phase avance avec la distance parcourue (≈ 0,75 m par pas).
    const cibleAmp = enMarche ? Math.min(v / 3.4, 1.6) : 0;
    this.amp += (cibleAmp - this.amp) * Math.min(1, dt * 7);
    if (enMarche) this.phase += dt * (v / 1.5) * Math.PI * 2;
    else this.phase += (Math.round(this.phase / Math.PI) * Math.PI - this.phase) * Math.min(1, dt * 4);
    const idx = Math.floor(this.phase / Math.PI + 0.5);
    if (idx !== this.indexPas) {
      this.indexPas = idx;
      if (enMarche && this.surPas) this.surPas(v);
    }
    const s = Math.sin(this.phase);
    const bobY = -Math.abs(s) * 0.06 * this.amp + 0.03 * this.amp;
    const bobX = s * 0.035 * this.amp;
    const bobRoulis = s * 0.012 * this.amp;

    // Inclinaison en pas chassé + léger retard de la vue quand on tourne.
    this.roulis += (-e.lateral * 0.035 - this.roulis) * Math.min(1, dt * 6);
    this.retardYaw += (e.deltaYaw * 0.6 - this.retardYaw) * Math.min(1, dt * 10);
    this.retardPitch += (e.deltaPitch * 0.4 - this.retardPitch) * Math.min(1, dt * 10);

    // Ressort d'atterrissage.
    this.creuxV += (-this.creux * 85 - this.creuxV * 11) * dt;
    this.creux += this.creuxV * dt;

    // Secousses.
    this.trauma = Math.max(0, this.trauma - dt * 1.1);
    const tr = this.trauma * this.trauma;
    const n = (f, o) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 2.3 + o * 1.7) * 0.4;
    const sx = n(23, 1) * tr * 0.08;
    const sy = n(27, 4) * tr * 0.08;
    const sPitch = n(19, 2) * tr * 0.05;
    const sYaw = n(21, 7) * tr * 0.05;
    const sRoll = n(17, 9) * tr * 0.07;

    // Respiration à l'arrêt.
    const resp = Math.sin(this.t * 1.7) * 0.008 * (1 - Math.min(1, this.amp));
    const respPitch = Math.sin(this.t * 0.9) * 0.004 * (1 - Math.min(1, this.amp));

    // Champ de vision.
    let fov = this.fovBase + (e.sprint && v > 4 ? 9 : 0) - (e.lent ? 7 : 0) + this.coupFov;
    if (e.enAir && e.vy < -6) fov += Math.min(8, (-e.vy - 6) * 0.8);
    this.coupFov *= Math.exp(-dt * 4.5);
    const nf = this.cam.fov + (fov - this.cam.fov) * Math.min(1, dt * 6);
    if (Math.abs(nf - this.cam.fov) > 0.01) { this.cam.fov = nf; this.cam.updateProjectionMatrix(); }

    this.droite.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw));
    const p = e.oeil;
    this.cam.position.set(
      p.x + this.droite.x * bobX * k + sx * k,
      p.y + (bobY + resp + this.creux * 0.5) * k + sy * k,
      p.z + this.droite.z * bobX * k,
    );
    this.cam.rotation.order = 'YXZ';
    this.cam.rotation.set(
      e.pitch + (respPitch - this.retardPitch * 0.05 + this.creux * 0.06 + sPitch) * k,
      e.yaw + (-this.retardYaw * 0.05 + sYaw) * k,
      (this.roulis + bobRoulis + sRoll - this.retardYaw * 0.04) * k,
    );
  }
}
