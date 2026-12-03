// Nilo : déplacements, sauts, pouvoirs.
import { THREE, R } from './gfx.js';
import { PHY, POUVOIRS } from './config.js';
import { creerNilo, habillerNilo, animerNilo } from './models.js';
import { C } from './niveau.js';
import { Projectile, ombresUtiles } from './entites.js';
import { CometeFX } from './comete.js';
import { Dragon, Foudre, Vortex } from './pouvoirs2.js';

const ARC = ['#ff5a5a', '#ffb14a', '#ffe14a', '#5DBB63', '#4ab8ff', '#b07aff'];

export class Joueur {
  constructor(niv, entrees, pouvoir) {
    this.niv = niv; this.entrees = entrees; this.joueur = true;
    this.x = 2.5; this.y = 2; this.vx = 0; this.vy = 0; this.w = 0.7; this.h = 0.9;
    this.face = 1; this.sol = false; this.coyote = 0; this.tampon = 0; this.sautTenu = false;
    this.invul = 0; this.etoile = 0; this.roulade = 0; this.plonge = null; this.charge = 0; this.sautAir = false;
    this.dash = 0; this.verrou = 0; this.mort = false; this.auto = null; this.accroupi = false; this.lancer = 0; this.ressorts = 0;
    this.mesh = creerNilo(); this.mesh.rotation.order = 'ZYX'; ombresUtiles(this.mesh, 0.15); niv.scene.add(this.mesh);
    this.cometeEtat = null; this.cometeT = 0; this.cometeCd = 0; this.sautsComete = 2; this.cometeDir = [1, 0];
    this.definirPouvoir(pouvoir || 'petit', true);
  }

  get grand() { return this.pouvoir !== 'petit'; }

  definirPouvoir(p, silencieux) {
    this.pouvoir = p;
    const h = this.grand ? 1.65 : 0.9;
    this.h = h; this.w = this.grand ? 0.75 : 0.7;
    this.echelle = this.grand ? 0.68 : 0.46;
    habillerNilo(this.mesh, p, POUVOIRS[p].veste);
    if (p === 'comete' && !this.fx) this.fx = new CometeFX(this.niv);
    if (p === 'dragon' && !this.dragon) this.dragon = new Dragon(this.niv, this);
    if (this.dragon) this.dragon.visible(p === 'dragon');
    if (p === 'foudre' && !this.foudre) this.foudre = new Foudre(this.niv);
    if (p !== 'comete') this.cometeEtat = null;
    if (!silencieux) { this.flash = 0.6; for (let i = 0; i < 12; i++) this.niv.particule(this.x, this.y + this.h / 2, 0.5, R(-4, 4), R(-1, 6), '#ffe46a', 0.6, 0.8, 4, 2); }
  }

  placer(x, y) { this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.mesh.position.set(x, y, 0); }

  // ------------------------------------------------------------------
  update(dt) {
    const n = this.niv, E = this.entrees, e = E.etat;
    if (this.mort) return this.majMort(dt);
    if (this.auto) return this.majAuto(dt);
    this.invul = Math.max(0, this.invul - dt);
    this.etoile = Math.max(0, this.etoile - dt);
    this.verrou = Math.max(0, this.verrou - dt);
    this.lancer = Math.max(0, this.lancer - dt);
    this.flash = Math.max(0, (this.flash || 0) - dt);
    if (this.pouvoir === 'comete') {
      this.cometeCd = Math.max(0, this.cometeCd - dt);
      if (!this.cometeEtat && this.cometeCd <= 0 && E.appuye('action')) {
        this.cometeEtat = 'charge'; this.cometeT = 0; this.plonge = null; this.roulade = 0;
        n.evts.push(['son', 'cometeCharge']);
      }
      if (this.cometeEtat) return this.majComete(dt);
    }
    const eau = n.data.eau, glace = n.data.glace && this.sol;
    let dir = (e.droite ? 1 : 0) - (e.gauche ? 1 : 0);
    if (this.verrou > 0) dir = 0;

    // Accroupi / glissade (seulement au sol)
    const voulaitAccroupi = e.bas && this.sol && !eau;
    if (voulaitAccroupi !== this.accroupi) {
      if (!voulaitAccroupi && this.grand && this.niv.solide(this.x, this.y + 1.2)) { /* plafond bas : on reste accroupi */ }
      else this.accroupi = voulaitAccroupi;
    }
    this.h = this.grand && !this.accroupi && this.roulade <= 0 ? 1.65 : 0.9;

    // Horizontal
    const vmax = (E.course ? PHY.course : PHY.marche) * (eau ? 0.55 : 1);
    if (this.dash > 0) {
      this.dash -= dt; this.vx = this.face * 22; this.vy = 0;
      n.particule(this.x - this.face * 0.4, this.y + R(0.2, this.h), 0.3, 0, 0, Math.random() < 0.5 ? '#ffe46a' : '#fff6c0', 0.3, 0.8, 0, 2);
    } else if (this.roulade > 0) {
      this.roulade -= dt; this.vx = this.face * 13;
      if (Math.random() < 0.5) n.poussiere(this.x, this.y, 1);
    } else if (this.accroupi) {
      const fr = (glace ? 3 : 12) * dt; this.vx = Math.abs(this.vx) < fr ? 0 : this.vx - Math.sign(this.vx) * fr;
    } else if (dir !== 0) {
      let acc = this.sol ? PHY.accelSol : PHY.accelAir;
      if (glace) acc *= 0.3;
      if (Math.sign(this.vx) === -dir && this.sol) { acc *= 1.8; if (Math.abs(this.vx) > 5 && Math.random() < 0.3) n.poussiere(this.x, this.y, 1); }
      this.vx += dir * acc * dt;
      if (Math.abs(this.vx) > vmax) this.vx = Math.sign(this.vx) * Math.max(vmax, Math.abs(this.vx) - acc * dt * 2);
      this.face = dir;
    } else {
      const fr = (this.sol ? PHY.freinSol * (glace ? 0.12 : 1) : 6) * dt;
      this.vx = Math.abs(this.vx) < fr ? 0 : this.vx - Math.sign(this.vx) * fr;
    }
    if (n.ventForce) this.vx += n.ventForce * dt * (this.sol ? 0.5 : 1);

    // Saut (avec tampon et temps de grâce)
    if (E.appuye('saut')) this.tampon = PHY.tampon;
    else this.tampon = Math.max(0, this.tampon - dt);
    this.coyote = this.sol ? PHY.coyote : Math.max(0, this.coyote - dt);
    const murCote = !this.sol && !eau ? this.contreMur(dir) : 0;

    if (eau) {
      if (this.tampon > 0) { this.vy = PHY.nage; this.tampon = 0; n.evts.push(['son', 'nage']); n.particule(this.x, this.y + this.h, 0.3, 0, 2, '#dff6ff', 1, 0.6, -1); }
      this.vy -= PHY.graviteEau * dt; this.vy = Math.max(this.vy, -PHY.chuteEau);
      if (e.haut) this.vy = Math.max(this.vy, -1);
    } else {
      if (this.tampon > 0 && (this.sol || this.coyote > 0) && this.plonge === null) {
        const accroupiSaut = this.accroupi;
        this.vy = PHY.saut + Math.abs(this.vx) * PHY.bonusCourse / 10 * 1.6;
        if (this.pouvoir === 'ressort' && this.charge > 0.3) this.vy += 9 * this.charge;
        this.sol = false; this.coyote = 0; this.tampon = 0; this.sautTenu = true; this.sautAir = false;
        n.evts.push(['son', this.vy > 19 ? 'grandSaut' : 'saut']); n.poussiere(this.x, this.y, 3);
        if (accroupiSaut) this.accroupi = true;
      } else if (this.tampon > 0 && murCote) {
        this.vx = -murCote * PHY.sautMurX; this.vy = PHY.sautMurY; this.face = -murCote; this.verrou = 0.16;
        this.tampon = 0; this.sautTenu = true; this.sautAir = false; n.evts.push(['son', 'saut']); n.poussiere(this.x + murCote * 0.4, this.y + 0.5, 3);
      } else if (this.tampon > 0 && this.pouvoir === 'comete' && this.sautsComete > 0 && !this.sol) {
        this.vy = 13.5; this.sautsComete--; this.tampon = 0; this.sautTenu = true; n.evts.push(['son', 'aile']);
        this.mesh.userData.rig.acc.comete.battement = 1;
        for (let i = 0; i < 16; i++) { const a = R(Math.PI * 1.1, Math.PI * 1.9); n.particule(this.x, this.y + 0.4, R(-0.4, 0.4), Math.cos(a) * R(3, 7), Math.sin(a) * R(2, 5), ['#ffd36a', '#ff8a3a', '#ff4fa0', '#5ad8ff'][i % 4], 0.6, 0.8, 2, 3); }
      } else if (this.tampon > 0 && this.pouvoir === 'plume' && !this.sautAir && !this.sol) {
        this.vy = 11; this.sautAir = true; this.tampon = 0; this.sautTenu = true; n.evts.push(['son', 'saut']);
        for (let i = 0; i < 6; i++) n.particule(this.x, this.y, 0.2, R(-2, 2), R(-2, 0), '#fffbea', 0.6, 0.6, 1);
      }
      if (!e.saut) this.sautTenu = false;
      if (this.vy <= 0) this.heliceMontee = false;
      let g = this.vy > 0 && (this.sautTenu || this.heliceMontee) ? PHY.graviteSautTenu : PHY.gravite;
      if (this.plonge === 'pause' || this.dash > 0) g = 0;
      this.vy -= g * dt;
      let chute = PHY.chuteMax;
      if (murCote && this.vy < 0) { chute = PHY.glisseMur; if (Math.random() < 0.3) n.poussiere(this.x + murCote * 0.35, this.y + 0.6, 1); }
      if (this.pouvoir === 'plume' && e.saut && this.vy < 0 && !murCote) chute = 2.2;
      if (this.pouvoir === 'helice' && e.action && this.vy < 0 && !murCote && !this.sol) chute = 1.4;
      if (this.plonge === 'chute') chute = PHY.plongeon;
      this.vy = Math.max(this.vy, -chute);
      if (this.plonge === 'chute') this.vy = -PHY.plongeon;
      this.murCote = murCote;
    }

    // Plongeon (bas en l'air)
    if (!this.sol && !eau && E.appuye('bas') && this.plonge === null && this.roulade <= 0) { this.plonge = 'pause'; this.plongeT = 0.18; this.vx = 0; this.vy = 0; n.evts.push(['son', 'plongeon']); }
    if (this.plonge === 'pause') { this.vx = 0; this.vy = 0; this.plongeT -= dt; if (this.plongeT <= 0) this.plonge = 'chute'; }

    // Pouvoir
    this.utiliserPouvoir(dt, dir);

    // Déplacement
    const vyAvant = this.vy, etaitSol = this.sol;
    n.deplacer(this, dt);
    if (this.plafond && vyAvant > 0) {
      n.cogner(this.cogneX, this.cogneY, this, this.grand);
      this.sautTenu = false;
    }
    if (this.mur && this.roulade > 0) {
      if (n.get(this.murX, this.murY) === C.BRIQUE || n.get(this.murX, this.murY) === C.FISSURE) { n.casser(this.murX, this.murY); if (n.get(this.murX, this.murY + 1) === C.BRIQUE || n.get(this.murX, this.murY + 1) === C.FISSURE) n.casser(this.murX, this.murY + 1); this.vx = this.face * 13; }
      else { this.roulade = 0; n.evts.push(['son', 'cogne']); }
    }
    if (this.sol && !etaitSol) this.atterrir(vyAvant);
    if (this.sol) { this.sautAir = false; this.heliceUtilisee = false; this.dashUtilise = false; this.sautsComete = 2; if (this.plonge) this.plonge = null; }

    // Dangers du décor
    const sous = n.get(this.x, this.y - 0.1);
    if (this.sol && sous === C.PICS) this.blesser();
    for (const [dx, dy] of [[-this.w / 2, 0.2], [this.w / 2, 0.2], [0, this.h * 0.5], [-this.w / 2, this.h - 0.2], [this.w / 2, this.h - 0.2]]) {
      const v = n.get(this.x + dx * 1.02, this.y + dy);
      if (v === C.RONCES) { if (this.etoile <= 0) this.blesser(); }
      if (v === C.PICS && Math.abs(dx) > 0 && this.mur) this.blesser();
    }
    if (this.y < -2) this.mourir();
    if ((n.th.theme === 'forteresse' || n.th.theme === 'usine') && this.y < 0.6 && !n.solide(this.x, this.y - 0.1)) this.mourir();

    // Ramassage
    this.ramasserCases();

    // Tuyaux
    if (!e.bas) this.basLibre = true;
    if (this.sol && e.bas && this.basLibre && this.roulade <= 0) this.essayerTuyau();
    this.majVisuel(dt, dir);
  }

  contreMur(dir) {
    if (dir === 0 || this.vy > 4) return 0;
    const x = this.x + dir * (this.w / 2 + 0.06);
    return this.niv.solide(x, this.y + 0.3) && this.niv.solide(x, this.y + this.h - 0.2) ? dir : 0;
  }

  atterrir(vy) {
    const n = this.niv;
    if (vy < -12) n.poussiere(this.x, this.y, 4);
    if (this.plonge === 'chute') {
      n.secousse = 0.18; n.evts.push(['son', 'impact']); n.poussiere(this.x, this.y, 8);
      const ty = Math.floor(this.y - 0.5);
      for (const dx of [-0.3, 0.3]) {
        const tx = Math.floor(this.x + dx), v = n.get(tx, ty);
        if (v === C.BRIQUE && this.grand) n.casser(tx, ty);
        else if (v === C.FISSURE) n.casser(tx, ty);
        else if (v === C.BLOC) n.cogner(tx, ty, this, false);
      }
      if (this.pouvoir === 'ressort' || this.grand) {
        const portee = this.pouvoir === 'ressort' ? 3.5 : 1.4;
        for (const e of n.entites) if (e.ennemi && !e.boss && !e.morte && Math.abs(e.x - this.x) < portee && Math.abs(e.y - this.y) < 1 && e.frappe) e.frappe('etoile', this);
        if (this.pouvoir === 'ressort') for (let i = 0; i < 14; i++) n.particule(this.x, this.y + 0.1, R(-1, 1), (i % 2 ? 1 : -1) * R(4, 9), R(0.5, 2), '#d8b46a', 0.5, 0.8, 3);
      }
      this.plonge = null;
    }
  }

  utiliserPouvoir(dt, dir) {
    const n = this.niv, E = this.entrees, p = this.pouvoir;
    if ((p === 'feu' || p === 'glace') && E.appuye('action')) {
      const nb = n.entites.filter((q) => q.ami && !q.mort).length;
      if (nb < 2) {
        const s = p === 'feu' ? 11 : 9;
        n.entites.push(new Projectile(n, this.x + this.face * 0.5, this.y + this.h * 0.55, this.face * s + this.vx * 0.3, p === 'feu' ? -2 : 3, p, true));
        n.evts.push(['son', p]); this.lancer = 0.2;
      }
    }
    if (p === 'eclair' && E.appuye('action') && this.dash <= 0 && !this.dashUtilise) {
      this.dash = 0.26; this.plonge = null; if (!this.sol) this.dashUtilise = true; n.evts.push(['son', 'eclair']);
    }
    if (p === 'helice' && E.appuye('action') && !this.heliceUtilisee) {
      this.vy = 18; this.sol = false; this.sautTenu = false; this.heliceMontee = true; this.heliceUtilisee = true; this.plonge = null; n.evts.push(['son', 'helice']);
      for (let i = 0; i < 8; i++) n.particule(this.x, this.y, 0.3, R(-3, 3), R(-3, -1), '#fffbea', 0.5, 0.6, 0);
    }
    if (p === 'boomerang' && E.appuye('action') && !n.entites.some((q) => q.ami && q.sorte === 'boomerang' && !q.mort)) {
      n.entites.push(new Projectile(n, this.x + this.face * 0.5, this.y + this.h * 0.55, this.face * 14, 0, 'boomerang', true)); n.evts.push(['son', 'roule']); this.lancer = 0.2;
    }
    if (p === 'bulle' && E.appuye('action') && n.entites.filter((q) => q.ami && q.sorte === 'bulle' && !q.mort).length < 3) {
      n.entites.push(new Projectile(n, this.x + this.face * 0.7, this.y + this.h * 0.5, this.face * 7, 0, 'bulle', true)); n.evts.push(['son', 'bulle']); this.lancer = 0.2;
    }
    if (p === 'aimant') {
      this.aimantT = Math.max(0, (this.aimantT || 0) - dt);
      let rayon = 3.5;
      if (E.appuye('action') && this.aimantT <= 0) { this.aimantT = 2.5; this.impulsion = 0.6; n.evts.push(['son', 'aimant']); }
      if (this.impulsion > 0) { this.impulsion -= dt; rayon = 9; }
      this.attirer(rayon);
    }
    if (p === 'dragon' && E.appuye('action') && this.dragon) this.dragon.souffler();
    if (p === 'foudre' && E.appuye('action') && this.foudre) { if (this.foudre.frapper(this)) this.lancer = 0.35; }
    if (p === 'vortex' && E.appuye('action') && !n.entites.some((q) => q.vortex && !q.mort)) { n.entites.push(new Vortex(n, this)); this.lancer = 0.3; }
    if (p === 'coque' && E.appuye('action') && this.roulade <= 0) {
      this.roulade = this.sol ? 0.9 : 0.5; this.vx = this.face * 13; n.evts.push(['son', 'roule']);
    }
    if (p === 'ressort') {
      if (E.etat.action && this.sol) { this.charge = Math.min(1, this.charge + dt / 0.7); if (this.charge > 0.95 && Math.random() < 0.3) n.particule(this.x, this.y + 0.2, 0.3, R(-1, 1), R(1, 3), '#d8b46a', 0.4, 0.6, 2, 1); }
      else if (!E.etat.action && this.charge > 0) {
        if (this.sol && this.charge > 0.3) { this.vy = PHY.saut + 10 * this.charge; this.sol = false; this.sautTenu = true; n.evts.push(['son', 'ressort']); n.poussiere(this.x, this.y, 6); }
        this.charge = 0;
      }
    } else this.charge = 0;
  }

  // ------------------------------------------------------------------
  // Aile-Comète : charge (Nilo flotte, l'énergie converge), ruée, supernova.
  majComete(dt) {
    const n = this.niv, e = this.entrees.etat;
    this.cometeT += dt;
    const dx = (e.droite ? 1 : 0) - (e.gauche ? 1 : 0), dy = (e.haut ? 1 : 0) - (e.bas ? 1 : 0);
    if (this.cometeEtat === 'charge') {
      this.vx *= 0.85; this.vy = 0.6;
      if (dx) this.face = dx;
      if (dx || dy) { const l = Math.hypot(dx, dy); this.cometeDir = [dx / l, dy / l]; } else this.cometeDir = [this.face, 0];
      n.deplacer(this, dt);
      if (this.cometeT >= 0.32) { this.cometeEtat = 'fonce'; this.cometeT = 0; n.secousse = 0.2; n.evts.push(['son', 'comete']); }
    } else {
      const [cx, cy] = this.cometeDir;
      this.vx = cx * 24; this.vy = cy * 24;
      // Tout ce qui est devant est pulvérisé.
      const fx = this.x + cx * 0.7, fy = this.y + this.h * 0.5 + cy * 0.9;
      for (const ox of [-0.4, 0, 0.4]) for (const oy of [-0.5, 0, 0.5]) this.pulveriser(Math.floor(fx + ox), Math.floor(fy + oy));
      const sol0 = this.sol; n.deplacer(this, dt);
      const fini = this.cometeT > 0.55 || this.mur || this.plafond || (this.sol && cy <= 0 && this.cometeT > 0.04);
      if (fini) this.supernova();
    }
    this.ramasserCases();
    if (this.y < -2) { this.cometeEtat = null; this.mourir(); }
    this.majVisuel(dt, dx);
  }
  pulveriser(tx, ty) {
    const n = this.niv, v = n.get(tx, ty);
    if (v === C.BRIQUE || v === C.FISSURE || v === C.RONCES) { if (v === C.RONCES) n.bruler(tx, ty); else n.casser(tx, ty); }
    else if (v === C.BLOC || v === C.CACHE) n.cogner(tx, ty, this, true);
  }
  supernova() {
    const n = this.niv, cx = this.x, cy = this.y + this.h * 0.5;
    this.cometeEtat = null; this.cometeCd = 0.9; this.invul = Math.max(this.invul, 0.5);
    this.vx *= 0.2; this.vy = 9; this.sol = false; this.sautsComete = 2;
    n.secousse = 0.6; n.evts.push(['son', 'supernova']);
    if (this.fx) this.fx.supernova(cx, cy);
    for (const e of n.entites) {
      if (!e.ennemi || e.mort || e.morte) continue;
      const d = Math.hypot(e.x - cx, e.y + (e.h || 1) / 2 - cy);
      if (d < 7) { if (e.boss) { if (d < 4.5) e.blesse(1); } else e.frappe && e.frappe('etoile', this); }
    }
    for (let ox = -2; ox <= 2; ox++) for (let oy = -2; oy <= 2; oy++) if (ox * ox + oy * oy <= 5) this.pulveriser(Math.floor(cx) + ox, Math.floor(cy) + oy);
  }

  attirer(rayon) {
    const n = this.niv, cx = this.x, cy = this.y + this.h / 2;
    for (let i = 0; i < n.instGraines.count; i++) {
      const g = n.posGraines[i];
      if (!g.vis) continue;
      const d = Math.hypot(g.x - cx, g.y - cy);
      if (d < rayon) {
        g.x += (cx - g.x) * 0.18; g.y += (cy - g.y) * 0.18;
        if (d < 0.6) { n.cacherGraine(i); n.evts.push(['graine', g.x, g.y]); }
      }
    }
    if (this.impulsion > 0 && Math.random() < 0.5) { const a = R(0, 6.28); n.particule(cx + Math.cos(a) * rayon * 0.6, cy + Math.sin(a) * rayon * 0.6, 0.3, -Math.cos(a) * 8, -Math.sin(a) * 8, '#c9d0ff', 0.4, 0.5, 0, 1); }
  }

  essayerTuyau() {
    const n = this.niv;
    for (const t of n.tuyaux) {
      if ((t.type !== 'U' && t.type !== 'u') || Math.abs(this.x - (t.x + 1)) > 0.6 || Math.abs(this.y - t.haut) > 0.05) continue;
      this.auto = { type: 'tuyau', t: 0, tuyau: t, y0: this.y }; this.vx = 0; this.basLibre = false;
      n.evts.push(['son', 'tuyau']);
      return;
    }
  }

  majAuto(dt) {
    const a = this.auto, n = this.niv;
    a.t += dt;
    if (a.type === 'tuyau') {
      this.y = a.y0 - Math.min(1.6, a.t * 2);
      if (a.t > 0.8) {
        const b = n.data.bonus;
        if (a.tuyau.type === 'U') { this.placer(b.x0 + 3.5, 10); this.retour = a.tuyau; }
        else { const t = this.retour || n.tuyaux.find((q) => q.type === 'U'); this.auto = { type: 'sortie', t: 0, y0: t.haut - 1.6, x: t.x + 1 }; this.placer(t.x + 1, t.haut - 1.6); n.majCamera(0, this, true); n.evts.push(['son', 'tuyau']); return; }
        this.auto = null; n.majCamera(0, this, true);
      }
    } else if (a.type === 'sortie') {
      this.y = a.y0 + Math.min(1.6, a.t * 2);
      if (a.t > 0.8) { this.y = a.y0 + 1.6; this.auto = null; this.sol = true; }
    } else if (a.type === 'mat') {
      // Glisse le long du mât puis marche vers la sortie.
      if (a.etape === 0) { this.y = Math.max(2, this.y - dt * 7); this.x = a.x - 0.35; if (this.y <= 2.01) { a.etape = 1; a.t = 0; this.face = 1; } }
      else if (a.etape === 1) { if (a.t > 0.4) { this.vx = 4; this.vy -= PHY.gravite * dt; this.niv.deplacer(this, dt); this.face = 1; } if (a.t > 2.6) a.etape = 2; }
      else this.vx = 0;
    } else if (a.type === 'victoire') { this.vx = 0; }
    this.majVisuel(dt, 0, a.type === 'victoire' || (a.type === 'mat' && a.etape === 2) ? 'victoire' : a.type === 'mat' && a.etape === 0 ? 'mur' : null);
  }

  ramasserCases() {
    const n = this.niv;
    for (let y = Math.floor(this.y); y <= Math.floor(this.y + this.h); y++) for (let x = Math.floor(this.x - this.w / 2); x <= Math.floor(this.x + this.w / 2); x++) {
      const k = x + ',' + y, g = n.graines.get(k);
      if (g != null && g >= 0 && n.posGraines[g].vis) { n.cacherGraine(g); n.evts.push(['graine', x + 0.5, y + 0.5]); }
    }
    for (const g of n.gouttes) if (!g.prise && Math.abs(g.x - this.x) < 0.8 && g.y + 0.5 > this.y - 0.3 && g.y < this.y + this.h + 0.2) {
      g.prise = true; g.mesh.visible = false; n.evts.push(['goutte', g.i, g.x, g.y]);
      for (let i = 0; i < 14; i++) n.particule(g.x, g.y + 0.5, 0.3, R(-4, 4), R(0, 6), '#8ED6F2', 0.8, 0.8, 6, 1.5);
    }
  }

  // ------------------------------------------------------------------
  blesser() {
    if (this.invul > 0 || this.etoile > 0 || this.mort || this.auto || this.cometeEtat) return;
    const n = this.niv;
    if (this.pouvoir === 'petit') return this.mourir();
    this.definirPouvoir(POUVOIRS[this.pouvoir].niveau === 2 ? 'grand' : 'petit', true);
    this.invul = 2; this.roulade = 0;
    n.evts.push(['son', 'perte'], ['pouvoir', this.pouvoir]);
  }
  rebondir(fort) {
    this.vy = fort ? 17 : this.entrees.etat.saut ? 14.5 : 10; this.sol = false; this.sautTenu = this.entrees.etat.saut; this.sautAir = false;
    if (this.plonge) this.plonge = null;
  }
  ramasser(sorte, obj) {
    const n = this.niv;
    if (sorte === 'vie') { n.evts.push(['vie', this.x, this.y + 1]); return; }
    if (sorte === 'etoile') { this.etoile = 10; n.evts.push(['etoile']); return; }
    if (sorte === 'grand') {
      if (this.pouvoir === 'petit') { this.definirPouvoir('grand'); n.evts.push(['son', 'pouvoir'], ['pouvoir', 'grand']); }
      else n.evts.push(['reserve', 'grand']);
      return;
    }
    if (POUVOIRS[this.pouvoir].niveau === 2 && this.pouvoir !== sorte) n.evts.push(['reserve', this.pouvoir]);
    this.definirPouvoir(sorte); n.evts.push(['son', 'pouvoir'], ['pouvoir', sorte]);
  }
  mourir() {
    if (this.mort) return;
    this.mort = true; this.vy = 14; this.vx = 0; this.tMort = 0; this.etoile = 0;
    this.niv.evts.push(['mort']);
  }
  majMort(dt) {
    this.tMort += dt;
    if (this.tMort > 0.4) { this.vy -= 38 * dt; this.y += this.vy * dt; }
    this.majVisuel(dt, 0, 'mort');
    this.mesh.rotation.y = THREE.MathUtils.lerp(this.mesh.rotation.y, 0, 0.2);
  }

  // ------------------------------------------------------------------
  majVisuel(dt, dir, forcer) {
    const m = this.mesh, e = this.entrees.etat;
    let mode = 'repos';
    if (forcer) mode = forcer;
    else if (this.niv.data.eau && !this.sol) mode = 'nage';
    else if (this.roulade > 0) mode = 'roule';
    else if (this.dash > 0) mode = 'plane';
    else if (this.plonge) mode = 'plonge';
    else if (this.accroupi) mode = Math.abs(this.vx) > 2 ? 'glisse' : 'accroupi';
    else if (!this.sol && this.murCote && this.vy < 0) mode = 'mur';
    else if (!this.sol && this.pouvoir === 'plume' && e.saut && this.vy < 0) mode = 'plane';
    else if (!this.sol) mode = this.vy > 0 ? 'saut' : 'chute';
    else if (Math.abs(this.vx) > 0.5) mode = Math.abs(this.vx) > 7.5 ? 'course' : 'marche';
    if (this.charge > 0.2) mode = 'accroupi';
    const modeComete = this.cometeEtat === 'fonce' ? 'comete' : this.cometeEtat === 'charge' ? 'charge' : null;
    if (modeComete === 'comete') mode = 'plane';
    if (modeComete === 'charge') mode = 'victoire';
    // Expression et regard : Nilo regarde l'ennemi le plus proche et réagit.
    let proche = null, dmin = 7;
    for (const q of this.niv.entites) { if (!q.ennemi || q.mort || q.morte) continue; const d = Math.hypot(q.x - this.x, q.y - this.y); if (d < dmin) { dmin = d; proche = q; } }
    let expr = 'normal';
    if (this.mort || this.invul > 1.2) expr = 'aie';
    else if (mode === 'victoire') expr = 'joie';
    else if (this.charge > 0.2 || this.cometeEtat === 'charge') expr = 'effort';
    else if (!this.sol && this.vy > 3) expr = 'saut';
    else if (proche && dmin < 2.2) expr = 'peur';
    const regard = proche ? [THREE.MathUtils.clamp((proche.x - this.x) * this.face * 0.15, -0.6, 0.6), THREE.MathUtils.clamp((proche.y - this.y) / 3, -1, 1)] : [Math.sin(this.niv.temps * 0.5) * 0.3, 0];
    animerNilo(m, { mode, vx: this.vx, helice: this.pouvoir === 'helice' && !this.sol, comete: modeComete, expr, regard }, dt);
    const inclin = modeComete === 'comete' ? Math.atan2(-this.cometeDir[0], this.cometeDir[1]) * 0.9 : 0;
    m.rotation.z += (inclin - m.rotation.z) * (1 - Math.exp(-dt * 18));
    if (this.dragon) this.dragon.update(dt);
    if (this.foudre) this.foudre.update(dt, this, this.pouvoir === 'foudre' && !this.mort);
    if (this.fx) { this.fx.actif = this.pouvoir === 'comete' && !this.mort; this.fx.update(dt, this, modeComete, this.cometeDir[0], this.cometeDir[1]); }
    if (this.lancer > 0) m.userData.rig.brasD.rotation.x = -2.2;
    const cible = mode === 'mort' ? 0 : mode === 'victoire' ? 0.3 : this.face > 0 ? 0.78 : -0.78;
    m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, cible, 1 - Math.exp(-dt * 16));
    let s = this.echelle;
    if (this.flash > 0) s *= 1 + Math.sin(this.flash * 40) * 0.12;
    m.scale.setScalar(s);
    m.position.set(this.x, this.y, 0);
    m.visible = this.invul > 0 ? Math.floor(this.invul * 15) % 2 === 0 : true;
    if (this.etoile > 0) {
      m.userData.rig.veste.color.set(ARC[Math.floor(this.etoile * 12) % ARC.length]);
      if (Math.random() < 0.5) this.niv.particule(this.x + R(-0.4, 0.4), this.y + R(0, this.h), 0.4, 0, 1, ARC[Math.floor(R(0, 6))], 0.4, 0.5, 0, 2);
      if (this.etoile < dt * 2) habillerNilo(m, this.pouvoir, POUVOIRS[this.pouvoir].veste);
    }
  }
}
