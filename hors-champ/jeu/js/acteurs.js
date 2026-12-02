// Figurants et régisseurs.
// À l'antenne : ils jouent (chemins en boucle, sourires, répliques identiques), leur tête suit Noé.
// Regard caméra : ils se figent et le fixent.
// Caméra coupée : visage vide ; ils n'avancent QUE quand Noé ne les regarde pas.
import * as THREE from 'three';
import { creerHumain, animerHumain } from './modeles.js';

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const TENUES = [
  ['#7FB8A4', '#3d3a4a', '#5b3b2b'], ['#F2D9A0', '#2B2233', '#2a1b14'], ['#f0b7a4', '#3d3a4a', '#c9a877'],
  ['#c96a4a', '#2f4a3e', '#1d1418'], ['#9fd3e0', '#3d3a4a', '#8a5a3b'], ['#e9b94f', '#2B2233', '#d9d0bd'],
];
const PEAUX = ['#f0c9a5', '#d9a27c', '#b5835a', '#8a5c3c', '#f6d8bf'];

export class Figurant {
  constructor(def, scene, monde) {
    this.def = def;
    this.id = def.id;
    this.nom = def.nom || 'Figurant';
    this.monde = monde;
    const t = def.tenue || TENUES[def.n % TENUES.length];
    this.peau = def.peau || PEAUX[def.n % PEAUX.length];
    this.h = creerHumain({ peau: this.peau, haut: t[0], bas: t[1], cheveux: t[2], visage: def.visage || 'sourire', taille: def.taille || (0.95 + (def.n % 4) * 0.03), chauve: def.chauve });
    this.racine = this.h.racine;
    scene.add(this.racine);
    this.pos = this.racine.position;
    this.origine = def.pos.clone();
    this.yawOrigine = def.yaw || 0;
    this.chemin = def.chemin || null;
    this.voix = 180 + (def.n % 7) * 40;
    this.repliques = def.repliques || ['Bonjour Noé ! Belle journée, comme d\'habitude !'];
    this.indexReplique = 0;
    this.actif = true;
    this.reset();
  }

  reset() {
    this.pos.copy(this.origine);
    this.yaw = this.yawOrigine;
    this.racine.rotation.y = this.yaw;
    this.etape = 0;
    this.vitesse = 0;
    this.mode = 'joue';
    this.vu = true;
    this.figeDepuis = 0;
    this.agitation = 0;
    this.h.setVisage(this.def.visage || 'sourire');
    this.cibleBloque = null;
    this.h.figeAnim = false;
  }

  setActif(a) { this.actif = a; this.racine.visible = a; }

  tourneVers(x, z, dt, k = 6) {
    const c = Math.atan2(x - this.pos.x, z - this.pos.z);
    let d = c - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.yaw += d * (1 - Math.exp(-dt * k));
    this.racine.rotation.y = this.yaw;
  }

  allerVers(cible, v, dt) {
    v1.set(cible.x - this.pos.x, 0, cible.z - this.pos.z);
    const d = v1.length();
    if (d < 0.05) { this.vitesse = 0; return d; }
    const pas = Math.min(d, v * dt);
    this.pos.x += v1.x / d * pas; this.pos.z += v1.z / d * pas;
    this.monde.resoudre(this.pos, 0.3);
    this.vitesse = v;
    this.tourneVers(cible.x, cible.z, dt, 8);
    return d;
  }

  // Est-ce que Noé regarde ce figurant ? (dans le champ de vision et sans mur entre eux)
  estVu(cam, lampe) {
    cam.getWorldDirection(v2);
    v1.set(this.pos.x, 1.3, this.pos.z).sub(cam.position);
    const d = v1.length();
    if (d > (lampe ? 22 : 9)) return false;
    v1.divideScalar(d);
    if (v1.dot(v2) < Math.cos(THREE.MathUtils.degToRad(lampe ? 34 : 40))) return false;
    v3.set(this.pos.x, 1.3, this.pos.z);
    return this.monde.rayon(cam.position, v3, false) > 0.98;
  }

  maj(dt, ctx) {
    if (!this.actif) return null;
    const j = ctx.joueur.pos;
    const dj = Math.hypot(j.x - this.pos.x, j.z - this.pos.z);
    let brasD = 0, brasG = 0;
    this.h.figeAnim = false;

    if (ctx.horsAntenne && this.def.chasse !== false && dj < 30) {
      // ----- Caméra coupée : ils ne bougent que quand on ne les voit pas.
      if (this.mode !== 'chasse') { this.mode = 'chasse'; this.h.setVisage('vide'); this.agitation = 0; this.reveil = 2.5; }
      const vu = this.estVu(ctx.camera, true);
      if (this.reveil > 0) {
        // Quelques secondes de flottement : ils « sortent de leur rôle » avant de bouger.
        this.reveil -= dt;
        this.h.figeAnim = true;
        this.tourneVers(j.x, j.z, dt, 2);
        this.vu = vu;
        return null;
      }
      if (vu) {
        this.h.figeAnim = true;
        if (!this.vu) ctx.evenement('fige', this);
      } else {
        this.agitation = Math.min(1, this.agitation + dt * 0.08);
        this.allerVers(j, 2.6 + this.agitation * 1.6, dt);
        brasG = brasD = -1.2; // bras tendus
      }
      this.vu = vu;
      if (dj < 0.85) return 'attrape';
      if (!this.h.figeAnim) animerHumain(this.h, this.vitesse, dt, { brasG, brasD });
      return null;
    }
    if (this.mode === 'chasse') this.reset();

    if (ctx.incident) {
      // Tout le monde se fige et fixe Noé.
      this.tourneVers(j.x, j.z, dt, 10);
      this.h.figeAnim = true;
      this.h.tete.rotation.set(0, 0, 0);
      return null;
    }

    if (ctx.regardCam && dj < 16) {
      // Ils savent qu'il regarde la caméra : arrêt net, regard fixe.
      this.vitesse = 0;
      this.tourneVers(j.x, j.z, dt, 3);
      this.h.figeAnim = true;
      this.h.tete.rotation.y = 0;
      return null;
    }

    if (this.cibleBloque) {
      // Vient se placer devant un passage interdit.
      const d = this.allerVers(this.cibleBloque, 3.2, dt);
      if (d < 0.2) { this.vitesse = 0; this.tourneVers(j.x, j.z, dt); }
      animerHumain(this.h, this.vitesse, dt);
      return null;
    }

    // ----- À l'antenne : il joue son rôle.
    if (this.chemin && !this.def.assis) {
      const c = this.chemin[this.etape];
      const d = this.allerVers(c, this.def.vitesse || 1.2, dt);
      if (d < 0.3) this.etape = (this.etape + 1) % this.chemin.length;
    } else {
      this.vitesse = 0;
      if (dj < 6 && !this.def.assis) this.tourneVers(j.x, j.z, dt, 2);
      else {
        let d = this.yawOrigine - this.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * (1 - Math.exp(-dt * 2)); this.racine.rotation.y = this.yaw;
      }
      if (this.def.geste === 'arrose') brasD = -0.9 + Math.sin(performance.now() * 0.002) * 0.1;
      if (this.def.geste === 'salue' && dj < 7) brasD = -2.6 + Math.sin(performance.now() * 0.012) * 0.35;
    }
    if (ctx.applaudir && this.def.assis) { brasG = brasD = -1.3 + Math.sin(performance.now() * 0.03) * 0.25; }
    if (ctx.mainsLevees && this.def.assis) { brasG = brasD = -3.0; }
    if (this.def.assis) {
      this.h.hanches.position.y = 0.5;
      this.h.jambeG.rotation.x = this.h.jambeD.rotation.x = -1.5;
      this.h.brasG.rotation.x = brasG - 0.4; this.h.brasD.rotation.x = brasD - 0.4;
    } else animerHumain(this.h, this.vitesse, dt, { brasG, brasD });
    // La tête suit Noé, un peu trop loin (au-delà de ce qu'un cou humain ferait).
    if (dj < 10) {
      let a = Math.atan2(j.x - this.pos.x, j.z - this.pos.z) - this.yaw;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      a = Math.max(-2.1, Math.min(2.1, a));
      this.h.tete.rotation.y += (a - this.h.tete.rotation.y) * (1 - Math.exp(-dt * 4));
    } else this.h.tete.rotation.y *= 1 - Math.min(1, dt * 3);
    return null;
  }

  replique() {
    const r = this.repliques[Math.min(this.indexReplique, this.repliques.length - 1)];
    this.indexReplique++;
    return r;
  }
}

// Régisseurs : en noir, casque sur les oreilles. Envoyés quand l'Audimat s'effondre.
export class Regisseurs {
  constructor(scene, monde) {
    this.liste = [];
    for (let i = 0; i < 2; i++) {
      const h = creerHumain({ peau: PEAUX[i + 1], haut: '#18131c', bas: '#18131c', cheveux: '#111111', visage: 'casque', taille: 1.05 });
      h.racine.visible = false;
      scene.add(h.racine);
      this.liste.push({ h, actif: false, yaw: 0 });
    }
    this.monde = monde;
  }

  appeler(joueur, cam) {
    let n = 0;
    for (const r of this.liste) {
      if (r.actif) continue;
      // Ils arrivent hors champ : derrière la caméra, à une dizaine de mètres.
      const a = Math.atan2(cam.position.x - joueur.pos.x, cam.position.z - joueur.pos.z) + (n ? 0.7 : -0.7);
      r.h.racine.position.set(joueur.pos.x + Math.sin(a) * 11, 0, joueur.pos.z + Math.cos(a) * 11);
      this.monde.resoudre(r.h.racine.position, 0.3);
      r.actif = true; r.h.racine.visible = true; n++;
    }
  }

  renvoyer() { for (const r of this.liste) { r.actif = false; r.h.racine.visible = false; } }

  actifs() { return this.liste.some((r) => r.actif); }

  maj(dt, joueur, vitesse) {
    for (const r of this.liste) {
      if (!r.actif) continue;
      const p = r.h.racine.position;
      const dx = joueur.pos.x - p.x, dz = joueur.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.8) return 'attrape';
      const v = Math.min(d, vitesse * dt);
      p.x += dx / d * v; p.z += dz / d * v;
      this.monde.resoudre(p, 0.3);
      r.yaw = Math.atan2(dx, dz); r.h.racine.rotation.y = r.yaw;
      animerHumain(r.h, vitesse, dt);
    }
    return null;
  }
}
