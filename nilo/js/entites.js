// Ennemis, objets, plates-formes, pièges et boss.
import { THREE, R } from './gfx.js';
import * as MOD from './models.js';
import { C } from './niveau.js';

const G = 40;

// Les petites pièces (yeux, reflets, antennes) ne projettent pas d'ombre : deux fois moins de dessins.
export function ombresUtiles(racine, seuil = 0.2) {
  racine.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.scale, r = o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z);
    o.castShadow = r > seuil; o.receiveShadow = false;
  });
}

export class Ent {
  constructor(niv, x, y, w, h) {
    Object.assign(this, { niv, x, y, w, h, vx: 0, vy: 0, mort: false, t: R(0, 10), sol: false, actif: false });
  }
  ajouter(m) { this.mesh = m; ombresUtiles(m); this.niv.scene.add(m); this.sync(); return this; }
  sync() { if (this.mesh) this.mesh.position.set(this.x, this.y, 0); }
  retirer() { this.mort = true; if (this.mesh) this.niv.scene.remove(this.mesh); const i = this.niv.plateformes.indexOf(this); if (i >= 0) this.niv.plateformes.splice(i, 1); }
  visible(cam) { return Math.abs(this.x - cam.x) < 17; }
}

// =====================================================================
// Ennemis
// =====================================================================
class Ennemi extends Ent {
  constructor(niv, x, y, sorte) {
    super(niv, x + 0.5, y, 0.8, 0.75);
    this.sorte = sorte; this.ennemi = true; this.dir = -1; this.vitesse = 1.7; this.ecrasable = true; this.tourneBord = false; this.gele = 0; this.vol = false;
    const eau = niv.data.eau;
    const m = { e: MOD.creerGrignon, h: MOD.creerHerisson, r: MOD.creerRouillot, b: () => MOD.creerBourdon(eau) }[sorte] || MOD.creerGrignon;
    this.ajouter(m());
    if (sorte === 'h') { this.ecrasable = false; this.tourneBord = true; this.vitesse = 1.3; }
    if (sorte === 'r') { this.vitesse = 1.2; this.tourneBord = true; this.tir = 2; }
    if (sorte === 'b') { this.vol = true; this.y0 = y + 0.2; this.x0 = x + 0.5; this.vitesse = eau ? 1.8 : 1.4; this.h = 0.8; }
  }
  update(dt, j) {
    this.t += dt;
    if (this.ecrasee) { if (this.t > 0.4) this.retirer(); return; }
    if (this.captif > 0) {
      this.captif -= dt; this.y += dt * 1.6; this.mesh.rotation.z = Math.sin(this.t * 4) * 0.3; this.sync();
      if (this.captif <= 0) { this.niv.scene.remove(this.bulleM); this.niv.eclats(this.x, this.y + 0.5, '#f0e0ff', 8, 4); this.frappe('etoile'); }
      return;
    }
    if (this.morte) { this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.mesh.rotation.z += dt * 8; this.sync(); if (this.y < -6) this.retirer(); return; }
    if (this.gele > 0) {
      this.gele -= dt;
      if (this.gele < 1.5) this.glacon.visible = Math.floor(this.gele * 10) % 2 === 0;
      if (this.gele <= 0) { this.niv.scene.remove(this.glacon); const i = this.niv.plateformes.indexOf(this); if (i >= 0) this.niv.plateformes.splice(i, 1); this.y -= 0; }
      if (!this.sol) { this.vy -= G * dt; this.niv.deplacer(this, dt); this.sync(); if (this.y < -4) this.retirer(); }
      return;
    }
    if (this.vol) {
      this.x = this.x0 + Math.sin(this.t * 0.9) * 3; this.y = this.y0 + Math.sin(this.t * 2.2) * 0.9;
      this.vx = Math.cos(this.t * 0.9) * 3; this.dir = Math.sign(this.vx) || -1;
    } else {
      this.vx = this.dir * this.vitesse;
      if (this.sorte === 'r') { this.tir -= dt; if (this.tir < 0.5) this.vx = 0; if (this.tir <= 0) { this.tir = 2.6; this.dir = Math.sign(j.x - this.x) || -1; this.niv.entites.push(new Projectile(this.niv, this.x, this.y + 0.9, this.dir * 4.5, 9, 'boulon', false)); this.niv.evts.push(['son', 'pas']); } }
      this.vy -= G * dt;
      if (this.tourneBord && this.sol) { const avant = this.x + this.dir * 0.5; if (!this.niv.solide(avant, this.y - 0.5) && this.niv.get(avant, this.y - 0.5) !== C.SEMI) { this.dir *= -1; this.vx = this.dir * this.vitesse; } }
      this.niv.deplacer(this, dt);
      if (this.mur) this.dir *= -1;
      if (this.y < -4) this.retirer();
    }
    this.mesh.userData.anim && this.mesh.userData.anim(this.t, this.vx, j ? { dx: j.x - this.x, dy: j.y - this.y, lance: this.sorte === 'r' && this.tir < 0.6 } : null);
    this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, this.dir > 0 ? 0.62 : -0.62, 0.15);
    this.sync();
  }
  contact(j) {
    if (this.morte || this.ecrasee || this.gele > 0 || this.captif > 0) return;
    if (j.etoile > 0 || j.roulade > 0 || j.dash > 0 || j.cometeEtat) return this.frappe('etoile', j);
    const dessus = j.vy < 0.5 && j.y > this.y + this.h * 0.4;
    if (dessus && this.ecrasable) { this.ecrase(j); j.rebondir(); }
    else j.blesser();
  }
  ecrase() {
    this.niv.evts.push(['son', 'ecrase'], ['ennemi', this.x, this.y]);
    this.mesh.scale.y *= 0.25; this.vy = 0; this.vx = 0; this.ecrasee = true; this.t = 0;
  }
  frappe(type, j) {
    if (this.morte) return;
    if (type === 'bulle') {
      if (this.captif > 0 || this.gele > 0) return;
      this.captif = 1.8; this.vx = 0; this.vol = false; if (this.etat) this.etat = 'marche';
      this.bulleM = MOD.creerProjectile('bulle'); this.bulleM.scale.setScalar(2.1); this.bulleM.position.y = 0.5; this.mesh.add(this.bulleM);
      this.niv.evts.push(['son', 'gel']); return;
    }
    if (type === 'glace' && this.gele <= 0) return this.geler();
    if (type === 'glace') return;
    this.morte = true; this.vy = 9; this.vx = (j ? Math.sign(this.x - j.x) : R(-1, 1)) * 2.5;
    this.niv.evts.push(['son', 'coup'], ['ennemi', this.x, this.y]);
    const i = this.niv.plateformes.indexOf(this); if (i >= 0) this.niv.plateformes.splice(i, 1);
    if (this.glacon) this.niv.scene.remove(this.glacon);
  }
  geler() {
    this.gele = 6; this.vx = 0; this.vy = 0; this.vol = false;
    this.glacon = new THREE.Mesh(MOD.GEO.bloc, MOD.MAT.glace || (MOD.MAT.glace = new THREE.MeshPhysicalMaterial({ color: '#cfefff', roughness: 0.05, transmission: 0.5, thickness: 0.5, clearcoat: 1, transparent: true, opacity: 0.85 })));
    this.glacon.scale.set(1.05, 1.05, 1.4); this.glacon.position.y = 0.5; this.mesh.add(this.glacon);
    this.w = 1; this.h = 1; this.niv.plateformes.push(this); this.dx = 0;
    this.niv.evts.push(['son', 'gel']);
  }
  get yHaut() { return this.y + this.h; }
}
// Les ennemis gelés servent de plate-forme : le dessus est à y + h.
Object.defineProperty(Ennemi.prototype, 'surface', { get() { return this.y + this.h; } });

class Coccinelle extends Ennemi {
  constructor(niv, x, y) { super(niv, x, y, 'e'); this.niv.scene.remove(this.mesh); this.ajouter(MOD.creerCoccinelle()); this.etat = 'marche'; this.vitesse = 1.5; }
  update(dt, j) {
    if (this.captif > 0) return super.update(dt, j);
    if (this.etat === 'carapace') {
      this.t += dt; this.attente = (this.attente || 0) + (this.vx === 0 ? dt : 0);
      if (this.vx === 0 && this.attente > 7) { this.etat = 'marche'; this.mesh.userData.tete.visible = true; this.mesh.userData.pattes.forEach((p) => (p.visible = true)); this.attente = 0; }
      if (this.gele > 0) return super.update(dt, j);
      if (this.morte) return super.update(dt, j);
      this.vy -= G * dt; const vx = this.vx; this.niv.deplacer(this, dt);
      if (this.mur) {
        const mx = this.murX, my = this.murY; this.vx = -vx;
        if (this.niv.get(mx, my) === C.BRIQUE || this.niv.get(mx, my) === C.BLOC) this.niv.cogner(mx, my, this, true);
        this.niv.casserFissure(mx, my); this.niv.evts.push(['son', 'cogne']);
      }
      if (this.vx !== 0) {
        this.mesh.userData.coque.rotation.y += dt * 14;
        for (const e of this.niv.entites) if (e !== this && e.ennemi && !e.morte && !e.mort && !e.boss && this.niv.chevauche(e, this.x, this.y, this.w, this.h)) e.frappe('etoile', this);
      }
      this.boucliers = Math.max(0, (this.boucliers || 0) - dt);
      if (this.y < -4) this.retirer();
      this.sync(); return;
    }
    super.update(dt, j);
  }
  contact(j) {
    if (this.morte || this.gele > 0 || this.captif > 0) return;
    if (j.etoile > 0 || j.roulade > 0 || j.dash > 0 || j.cometeEtat) return this.frappe('etoile', j);
    const dessus = j.vy < 0.5 && j.y > this.y + this.h * 0.4;
    if (this.etat === 'marche') {
      if (dessus) { this.etat = 'carapace'; this.vx = 0; this.attente = 0; this.mesh.userData.tete.visible = false; this.mesh.userData.pattes.forEach((p) => (p.visible = false)); j.rebondir(); this.niv.evts.push(['son', 'ecrase']); this.boucliers = 0.2; }
      else j.blesser();
      return;
    }
    if (this.boucliers > 0) return;
    if (this.vx === 0) { this.vx = (j.x < this.x ? 1 : -1) * 11; this.boucliers = 0.25; this.niv.evts.push(['son', 'coup']); if (dessus) j.rebondir(); }
    else if (dessus) { this.vx = 0; this.attente = 0; j.rebondir(); this.niv.evts.push(['son', 'ecrase']); this.boucliers = 0.2; }
    else j.blesser();
  }
}

class Plante extends Ent {
  constructor(niv, x, y) {
    super(niv, x + 1, y + 1, 0.8, 1.6); this.ennemi = true; this.base = y + 1; this.decal = -2; this.phase = 'bas'; this.chrono = R(0.5, 2);
    this.ajouter(MOD.creerPlanteCroc());
  }
  update(dt, j) {
    this.t += dt; this.chrono -= dt;
    if (this.morte) { this.decal -= dt * 4; this.mesh.position.y = this.base + this.decal; if (this.decal < -2.5) this.retirer(); return; }
    if (this.chrono <= 0) {
      if (this.phase === 'bas') { if (Math.abs(j.x - this.x) > 1.6) { this.phase = 'monte'; } else this.chrono = 0.5; }
      else if (this.phase === 'haut') { this.phase = 'descend'; }
    }
    if (this.phase === 'monte') { this.decal += dt * 3; if (this.decal >= 0) { this.decal = 0; this.phase = 'haut'; this.chrono = 1.6; } }
    if (this.phase === 'descend') { this.decal -= dt * 3; if (this.decal <= -2) { this.decal = -2; this.phase = 'bas'; this.chrono = 1.8; } }
    this.y = this.base + this.decal;
    this.mesh.userData.anim(this.t);
    this.mesh.position.set(this.x, this.y, 0);
  }
  contact(j) {
    if (this.morte || this.decal < -1.2) return;
    if (j.etoile > 0) return this.frappe('etoile');
    j.blesser();
  }
  frappe(type) { if (this.decal < -1.2 || type === 'dessous') return; this.morte = true; this.niv.evts.push(['son', 'coup'], ['ennemi', this.x, this.y + 1]); }
}

// =====================================================================
// Projectiles
// =====================================================================
export class Projectile extends Ent {
  constructor(niv, x, y, vx, vy, sorte, ami) {
    super(niv, x, y, 0.4, 0.4); Object.assign(this, { vx, vy, sorte, ami, vie: sorte === 'boulet' ? 9 : sorte === 'bulle' ? 4 : sorte === 'boomerang' ? 3 : 2.2, rebonds: 0 });
    if (sorte === 'bulle') { this.w = this.h = 0.8; }
    if (sorte === 'boomerang') { this.w = this.h = 0.7; }
    this.t = 0;
    this.ajouter(MOD.creerProjectile(sorte));
    if (sorte === 'boulet') { this.w = this.h = 0.8; this.mesh.rotation.y = vx > 0 ? 1.2 : -1.2; }
    if (sorte === 'onde') { this.w = 0.7; this.h = 0.7; this.mesh.scale.set(1.5, 2, 3); }
  }
  update(dt, j) {
    this.vie -= dt; this.t += dt;
    if (this.vie <= 0) return this.retirer();
    const n = this.niv;
    if (this.sorte === 'boomerang' || this.sorte === 'bulle') return this.majSpecial(dt, j);
    if (this.sorte === 'boulet' || this.sorte === 'onde') { this.x += this.vx * dt; this.sync(); if (this.sorte === 'onde' && n.solide(this.x + Math.sign(this.vx) * 0.4, this.y + 0.3)) this.retirer(); return; }
    this.vy -= (this.sorte === 'boulon' ? 22 : this.sorte === 'feu' ? 50 : 30) * dt;
    const vx = this.vx; n.deplacer(this, dt);
    if (this.sorte === 'feu') {
      if (this.sol) this.vy = 8.5;
      if (this.mur) { n.bruler(this.murX, this.murY); n.etincelles(this.x, this.y + 0.2, '#ff8a2a'); return this.retirer(); }
      for (const [dx, dy] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4]]) if (n.bruler(Math.floor(this.x + dx), Math.floor(this.y + 0.2 + dy))) return this.retirer();
      if (Math.random() < 0.5) n.particule(this.x, this.y + 0.2, 0, 0, 1, '#ff9a3a', 0.25, 0.6, 0, 2);
    } else if (this.sorte === 'glace') {
      if (this.sol) { this.vy = 6; if (++this.rebonds > 2) return this.retirer(); }
      if (this.mur) { n.etincelles(this.x, this.y, '#bfeaff'); return this.retirer(); }
      // Sur l'eau (fosse du Lagon) : crée un pont de glace.
      if (this.y < 1.2 && this.vy < 0 && n.th.theme === 'lagon' && !n.solide(this.x, 0.5)) { n.geler(Math.floor(this.x), 0); n.geler(Math.floor(this.x) + Math.sign(vx), 0); n.evts.push(['son', 'gel']); return this.retirer(); }
    } else if (this.sorte === 'boulon') { this.mesh.rotation.z += dt * 10; if (this.mur || this.sol) return this.retirer(); }
    if (this.y < -3) return this.retirer();
    this.mesh.rotation.x += dt * 10;
    if (this.ami) {
      for (const e of n.entites) {
        if (!e.ennemi || e.mort || e.morte || e === this || (e.gele > 0)) continue;
        if (n.chevauche(e, this.x, this.y, this.w, this.h)) {
          if (e.boss) e.blesse(this.sorte === 'glace' ? 0.2 : 0.25);
          else e.frappe(this.sorte === 'glace' ? 'glace' : 'feu', this);
          n.etincelles(this.x, this.y, this.sorte === 'glace' ? '#bfeaff' : '#ff8a2a');
          return this.retirer();
        }
      }
    }
    this.sync();
  }
  majSpecial(dt, j) {
    const n = this.niv;
    if (this.sorte === 'boomerang') {
      const retour = this.t > 0.45;
      if (!retour) this.vx *= 1 - dt * 1.2;
      else { const dx = j.x - this.x, dy = j.y + j.h * 0.5 - this.y, d = Math.hypot(dx, dy) || 1; this.vx += (dx / d * 16 - this.vx) * dt * 6; this.vy = (dy / d) * 14; if (d < 0.7) return this.retirer(); }
      this.x += this.vx * dt; this.y += (retour ? this.vy : 0) * dt;
      this.mesh.rotation.z += dt * 22;
      const k = Math.floor(this.x) + ',' + Math.floor(this.y + 0.2), g = n.graines.get(k);
      if (g != null && g >= 0 && n.posGraines[g].vis) { n.cacherGraine(g); n.evts.push(['graine', Math.floor(this.x) + 0.5, Math.floor(this.y + 0.2) + 0.5]); }
      n.bruler(Math.floor(this.x), Math.floor(this.y + 0.2));
    } else {
      this.vx *= 1 - dt * 0.9; this.y += Math.sin(this.t * 3) * dt * 0.6 + dt * 0.3; this.x += this.vx * dt;
      this.mesh.scale.setScalar(1 + Math.sin(this.t * 6) * 0.06);
      if (this.vie < 0.3) { n.eclats(this.x, this.y, '#f0e0ff', 5, 3); return this.retirer(); }
    }
    for (const e of n.entites) {
      if (!e.ennemi || e.mort || e.morte || e.captif > 0 || e.gele > 0) continue;
      if (n.chevauche(e, this.x, this.y - 0.2, this.w + 0.2, this.h + 0.2)) {
        if (e.boss) { e.blesse(0.25); if (this.sorte === 'bulle') return this.retirer(); continue; }
        if (this.sorte === 'bulle') { e.frappe(e.constructor.name === 'Plante' ? 'feu' : 'bulle', this); return this.retirer(); }
        e.frappe('feu', this);
      }
    }
    this.sync();
  }
  contact(j) {
    if (this.ami && this.sorte === 'bulle' && j.vy < 0 && j.y > this.y) { j.rebondir(); this.niv.eclats(this.x, this.y, '#f0e0ff', 6, 3); this.niv.evts.push(['son', 'ressort']); this.retirer(); return; }
    if (this.ami) return;
    if (j.etoile > 0) { this.retirer(); return; }
    if (this.sorte === 'boulet' && j.vy < 0.5 && j.y > this.y + 0.4) { j.rebondir(); this.retirer(); this.niv.evts.push(['son', 'ecrase']); return; }
    j.blesser();
  }
  get ennemiTire() { return !this.ami; }
}

// =====================================================================
// Objets (sortent des blocs)
// =====================================================================
export class Objet extends Ent {
  constructor(niv, x, y, sorte, sortie = true) {
    super(niv, x, y - (sortie ? 1 : 0), 0.8, 0.8); this.sorte = sorte; this.objet = true;
    this.phase = sortie ? 'sortie' : 'libre'; this.y1 = y; this.dir = 1;
    this.ajouter(MOD.creerObjet(sorte));
    this.mobile = sorte === 'grand' || sorte === 'vie' || sorte === 'etoile';
  }
  update(dt) {
    this.t += dt;
    if (this.phase === 'sortie') { this.y += dt * 2; if (this.y >= this.y1) { this.y = this.y1; this.phase = 'libre'; } this.sync(); return; }
    if (this.mobile) {
      this.vx = this.dir * (this.sorte === 'etoile' ? 3.5 : 2.6); this.vy -= G * dt;
      this.niv.deplacer(this, dt);
      if (this.mur) this.dir *= -1;
      if (this.sol && this.sorte === 'etoile') this.vy = 11;
      if (this.y < -4) this.retirer();
    }
    this.mesh.rotation.y = this.t * 2;
    if (this.mesh.userData.anim) this.mesh.userData.anim(this.t);
    this.sync();
    if (!this.mobile) this.mesh.position.y = this.y + Math.sin(this.t * 3) * 0.08;
  }
  contact(j) { if (this.phase === 'sortie' && this.y < this.y1 - 0.5) return; j.ramasser(this.sorte, this); this.retirer(); }
}

// =====================================================================
// Plates-formes, pièges, drapeaux
// =====================================================================
class Plateforme extends Ent {
  constructor(niv, x, y, sorte) {
    const w = sorte === 'F' ? 2 : 3;
    super(niv, x + w / 2, y + 1, w, 0.4); this.sorte = sorte; this.x0 = this.x; this.y0 = this.y; this.dx = 0; this.chrono = 0;
    this.ajouter(niv.th.theme === 'ciel' && sorte !== 'F' ? MOD.creerNuagePlateforme(w) : MOD.creerPlateforme(w, sorte));
    this.mesh.children.forEach((c) => (c.position.x -= w / 2));
    niv.plateformes.push(this); this.actif = true;
  }
  update(dt) {
    this.t += dt; const ox = this.x;
    if (this.sorte === 'M') this.x = this.x0 + Math.sin(this.t * 0.8) * 3;
    if (this.sorte === 'V') this.y = this.y0 + 2 + Math.sin(this.t * 0.9) * 2.3;
    if (this.sorte === 'F') {
      if (this.porte && this.phase !== 'chute') { this.chrono += dt; this.mesh.position.x = this.x + R(-0.05, 0.05); if (this.chrono > 0.45) { this.phase = 'chute'; this.vy = 0; } }
      if (this.phase === 'chute') { this.vy -= 25 * dt; this.y += this.vy * dt; if (this.y < -6) { this.phase = 'retour'; this.chrono = 0; this.mesh.visible = false; } }
      if (this.phase === 'retour') { this.chrono += dt; this.y = -50; if (this.chrono > 3) { this.phase = null; this.chrono = 0; this.y = this.y0; this.mesh.visible = true; } }
    }
    this.dx = this.x - ox; this.porte = false;
    this.mesh.position.set(this.x, this.y, 0);
  }
}

class Braise extends Ent {
  constructor(niv, x, y) {
    super(niv, x + 0.5, y + 0.5, 0, 0); this.boules = []; this.sens = (x % 2) ? 1 : -1; this.actif = true;
    const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = MOD.creerBraise(); g.add(b); this.boules.push(b); }
    const l = new THREE.PointLight('#ff7a2a', 3, 5); g.add(l);
    this.ajouter(g); this.mesh.position.set(this.x, this.y, 0.6);
  }
  update(dt) {
    this.t += dt; const a = this.t * 1.5 * this.sens;
    this.boules.forEach((b, i) => b.position.set(Math.cos(a) * i * 0.48, Math.sin(a) * i * 0.48, 0));
  }
  sync() {}
  contact() {}
  toucheJoueur(j) {
    const a = this.t * 1.5 * this.sens;
    for (let i = 1; i < 6; i++) { const bx = this.x + Math.cos(a) * i * 0.48, by = this.y + Math.sin(a) * i * 0.48; if (Math.abs(bx - j.x) < j.w / 2 + 0.15 && by > j.y - 0.15 && by < j.y + j.h + 0.15) return true; }
    return false;
  }
}

class Ecraseur extends Ent {
  constructor(niv, x, y) {
    super(niv, x + 1, y - 1, 1.9, 1.9); this.y0 = this.y; this.phase = 'attente'; this.chrono = 0; this.ennemi = false; this.dx = 0; this.actif = true;
    this.ajouter(MOD.creerEcraseur()); niv.plateformes.push(this);
  }
  sync() { this.mesh.position.set(this.x, this.y + 0.95, 0); }
  get surface() { return this.y + this.h; }
  update(dt, j) {
    this.chrono += dt;
    if (this.phase === 'attente' && Math.abs(j.x - this.x) < 2 && j.y < this.y) { this.phase = 'chute'; this.vy = 0; }
    if (this.phase === 'chute') {
      this.vy -= 60 * dt; const ny = this.y + this.vy * dt;
      if (this.niv.solide(this.x - 0.6, ny) || this.niv.solide(this.x + 0.6, ny) || ny < 0) { this.y = Math.ceil(ny); this.phase = 'sol'; this.chrono = 0; this.niv.secousse = 0.3; this.niv.evts.push(['son', 'impact']); this.niv.poussiere(this.x, this.y, 8); }
      else this.y = ny;
    }
    if (this.phase === 'sol' && this.chrono > 1.2) this.phase = 'remonte';
    if (this.phase === 'remonte') { this.y += dt * 2.5; if (this.y >= this.y0) { this.y = this.y0; this.phase = 'attente'; } }
    this.sync();
  }
  contact(j) { if (j.porteur === this) return; if (j.y + j.h > this.y + 0.1 && j.y < this.y + this.h - 0.3) j.blesser(); }
}

class Canon extends Ent {
  constructor(niv, x, y) { super(niv, x + 0.5, y, 1, 1); this.chrono = R(1, 3); this.ajouter(MOD.creerCanon()); }
  update(dt, j) {
    this.chrono -= dt; const d = j.x - this.x;
    if (this.chrono <= 0 && Math.abs(d) < 15 && Math.abs(d) > 1.5) {
      this.chrono = 3.4; const s = Math.sign(d);
      this.niv.entites.push(new Projectile(this.niv, this.x + s * 0.7, this.y + 0.15, s * 5, 0, 'boulet', false));
      this.niv.evts.push(['son', 'canon']); this.niv.poussiere(this.x + s * 0.6, this.y + 0.5, 4);
    }
  }
  contact() {}
}

class Drapeau extends Ent {
  constructor(niv, x, y) { super(niv, x + 0.5, y, 1, 3); this.ajouter(MOD.creerDrapeau()); this.pris = false; this.actif = true; }
  update(dt) { this.t += dt; const p = this.mesh.userData.toile.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(this.t * 5 + p.getX(i) * 4) * 0.08 * (p.getX(i) + 0.5)); p.needsUpdate = true; }
  contact() {
    if (this.pris) return; this.pris = true;
    this.mesh.userData.toile.material = this.mesh.userData.toile.material.clone(); this.mesh.userData.toile.material.color.set('#5DBB63');
    this.niv.evts.push(['checkpoint', this.x, this.y]);
  }
}

class Mat extends Ent {
  constructor(niv, x, y) { super(niv, x + 0.5, y, 0.4, 10); this.ajouter(MOD.creerMatFleur()); this.actif = true; }
  update(dt) { this.t += dt; this.mesh.userData.fleur.rotation.z = this.t; }
  contact() {}
}

// =====================================================================
// Boss : un Rouillard par monde, le Roi Rouille au monde 7.
// =====================================================================
class Boss extends Ent {
  constructor(niv, x, y) {
    super(niv, x + 0.5, y, 2.2, 4); this.boss = true; this.ennemi = true; this.m = niv.data.m;
    this.pv = 3 + Math.floor(this.m / 2); this.pvMax = this.pv; this.phase = 'attente'; this.chrono = 2; this.invul = 0; this.dir = -1;
    this.ajouter(MOD.creerBoss(this.m)); this.mode = 'marche'; this.actif = true;
  }
  update(dt, j) {
    this.t += dt; this.invul = Math.max(0, this.invul - dt);
    const n = this.niv;
    if (this.vaincu) {
      this.chrono -= dt; this.mesh.rotation.z += dt * 2; this.vy -= 20 * dt; this.y += this.vy * dt;
      if (Math.random() < 0.4) n.eclats(this.x + R(-1, 1), this.y + R(1, 4), '#b06a3a', 2);
      if (this.chrono <= 0 && !this.goutte) { this.goutte = true; n.entites.push(new GoutteRoyale(n, n.arene.x0 + 15, 3)); this.retirer(); }
      return;
    }
    if (!n.arene.fermee) { this.sync(); return; }
    const rage = 1 + (this.pvMax - this.pv) * 0.18;
    this.chrono -= dt * rage;
    this.dir = Math.sign(j.x - this.x) || this.dir;
    if (this.mode === 'marche') {
      this.vx = this.dir * 2.2 * rage;
      if (this.chrono <= 0) {
        const choix = ['saut'];
        if (this.m >= 1) choix.push('lance');
        if (this.m >= 3) choix.push('charge');
        this.mode = choix[Math.floor(R(0, choix.length))]; this.chrono = 1.2;
        if (this.mode === 'saut' && this.sol) { this.vy = 17; this.vx = this.dir * 5; n.evts.push(['son', 'grandSaut']); }
        if (this.mode === 'charge') { this.vx = this.dir * 10; this.chrono = 2.4; }
      }
    } else if (this.mode === 'lance') {
      this.vx = 0;
      if (this.chrono < 0.8 && !this.aLance) { this.aLance = true; for (let k = 0; k < 2 + Math.floor(this.m / 2); k++) n.entites.push(new Projectile(n, this.x, this.y + 3.6, this.dir * (3 + k * 1.8), 12 + k, 'boulon', false)); n.evts.push(['son', 'canon']); }
      if (this.chrono <= 0) { this.mode = 'marche'; this.chrono = 2.2; this.aLance = false; }
    } else if (this.mode === 'saut') {
      if (this.sol && this.chrono < 1.0) {
        n.secousse = 0.4; n.evts.push(['son', 'impact']); n.poussiere(this.x, this.y, 12);
        if (this.m >= 2) for (const s of [-1, 1]) n.entites.push(new Projectile(n, this.x + s * 1.3, this.y, s * 6.5, 0, 'onde', false));
        this.mode = 'marche'; this.chrono = 2.4;
      }
    } else if (this.mode === 'charge') {
      if (this.mur) { this.vx = -this.vx; n.secousse = 0.3; n.evts.push(['son', 'impact']); }
      if (this.chrono <= 0) { this.mode = 'marche'; this.chrono = 2; }
    }
    this.vy -= G * dt;
    n.deplacer(this, dt);
    this.mesh.userData.anim(this.t, this.vx, this.mode === 'lance' ? 'lance' : this.mode);
    this.fumee = (this.fumee || 0) - dt;
    if (this.fumee <= 0 && this.mesh.userData.cheminee) { this.fumee = 0.12; const p = this.mesh.userData.cheminee(); n.particule(p.x, p.y + 0.4, p.z, R(-0.4, 0.4), R(1.5, 2.5), Math.random() < 0.5 ? '#5a5060' : '#7a7080', 1.4, R(1, 1.8), -0.6); }
    this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, this.dir > 0 ? 0.6 : -0.6, 0.1);
    this.mesh.visible = this.invul > 0 ? Math.floor(this.t * 16) % 2 === 0 : true;
    this.sync();
  }
  contact(j) {
    if (this.vaincu) return;
    const dessus = j.vy < 0.5 && j.y > this.y + this.h * 0.75;
    if (dessus) { j.rebondir(true); if (this.invul <= 0) this.blesse(1); return; }
    if ((j.etoile > 0 || j.cometeEtat) && this.invul <= 0) { this.blesse(1); return; }
    if (j.cometeEtat) return;
    j.blesser();
  }
  blesse(d) {
    if (this.invul > 0 && d >= 1) return;
    this.pv -= d; this.niv.evts.push(['son', 'boss'], ['boss', this.pv / this.pvMax]);
    if (this.mesh.userData.toucher) this.mesh.userData.toucher();
    this.niv.eclats(this.x, this.y + 2.5, '#ffd24a', 12, 8);
    if (d >= 1) { this.invul = 1.3; this.mode = 'marche'; this.chrono = 1.5; }
    if (this.pv <= 0) { this.vaincu = true; this.chrono = 1.6; this.vy = 8; this.niv.evts.push(['bossVaincu']); }
  }
  frappe() { this.blesse(1); }
}

class GoutteRoyale extends Ent {
  constructor(niv, x, y) { super(niv, x, y + 4, 1.2, 1.4); this.ajouter(MOD.creerGoutte(2.2)); this.actif = true; this.y1 = y; }
  update(dt) { this.t += dt; if (this.y > this.y1) this.y -= dt * 2; this.mesh.rotation.y = this.t * 2; this.sync(); this.mesh.position.y = this.y + 0.6; }
  contact() { if (!this.prise) { this.prise = true; this.niv.evts.push(['goutteRoyale']); this.retirer(); } }
}

// =====================================================================
export function creerEntite(niv, code, x, y) {
  switch (code) {
    case 'e': case 'h': case 'r': case 'b': return new Ennemi(niv, x, y, code);
    case 'k': return new Coccinelle(niv, x, y);
    case 'p': return new Plante(niv, x, y);
    case 'M': case 'V': case 'F': return new Plateforme(niv, x, y, code);
    case 'f': return new Braise(niv, x, y);
    case 'z': return new Ecraseur(niv, x, y);
    case 'c': return new Canon(niv, x, y);
    case 'C': return new Drapeau(niv, x, y);
    case 'E': return new Mat(niv, x, y);
    case 'Z': { const b = new Boss(niv, x, y); niv.arene.boss = b; return b; }
    case '1': return new Objet(niv, x + 0.5, y, 'vie', false);
    case 'S': return new Ressort(niv, x, y);
    default: return null;
  }
}

class Ressort extends Ent {
  constructor(niv, x, y) { super(niv, x + 0.5, y, 0.9, 0.7); this.ajouter(MOD.creerRessort()); this.actif = true; this.ecrase = 0; }
  update(dt) { this.ecrase = Math.max(0, this.ecrase - dt * 3); this.mesh.userData.tete.scale.y = 0.6 * (1 - this.ecrase * 0.5); }
  contact(j) {
    if (j.vy <= 0 && j.y > this.y + 0.2) { j.y = this.y + 0.7; j.vy = j.entrees && j.entrees.etat.saut ? 26 : 20; j.sol = false; j.sautTenu = true; this.ecrase = 1; this.niv.evts.push(['son', 'ressort']); j.ressorts = 1; }
  }
}
